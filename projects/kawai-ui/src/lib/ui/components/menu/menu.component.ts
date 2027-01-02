import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  ElementRef,
  OnChanges,
  SimpleChanges,
  afterRenderEffect,
  computed,
  contentChild,
  effect,
  inject,
  input,
  isDevMode,
  linkedSignal,
  model,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';

import { injectKawaiDefaults } from '../../../defaults/kawai-defaults';
import { injectKawaiHaptics } from '../../../utils/control/haptics';
import { warnAboutHostAria } from '../../../utils/control/host-aria';
import { Typeahead, findByText, isTyping } from '../../../utils/list/typeahead';
import { optionalBooleanAttribute } from '../../../utils/options/attributes';
import {
  KawaiDeepPartial,
  resolveOptionsChain,
  resolveValueChain,
} from '../../../utils/options/options';
import { isPoint } from '../../../utils/popup/popup-anchor';
import { focusedElement } from '../../../utils/popup/popup-dom';
import { resolvePopupDismiss } from '../../../utils/popup/popup-options';
import { PopupController } from '../../../utils/popup/popup.controller';
import { HOST_STYLING, HostStyling } from '../../../utils/styling/host-styling';
import { injectKawaiStyling } from '../../../utils/styling/styling';
import type { KawaiHaptics } from '../../shared/haptics/haptics.model';
import type { KawaiAppLookName, KawaiLook } from '../../shared/look/look.model';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import { OptionTextDirective } from '../../shared/option-text/option-text.directive';
import {
  KawaiPopupAnchor,
  KawaiPopupDismissOptions,
  KawaiPopupPositionOptions,
  KawaiPopupRender,
  KawaiPopupSide,
} from '../../shared/popup/popup.model';
import { KawaiMenuItemDirective } from './menu-templates.directive';
import { KAWAI_MENU_DEFAULTS } from './menu.constant';
import {
  KawaiMenuActionId,
  KawaiMenuDefaultsConfig,
  KawaiMenuItemKeys,
  KawaiMenuShowOptions,
  KawaiMenuSize,
  KawaiMenuSizeOptions,
  KawaiMenuVariant,
  KawaiMenuVariantValues,
} from './menu.model';
import { MenuRow, MenuStart, followRow, menuRowOf, registerMenu } from './menu.util';

/** The menu's own attributes among the inputs: a static one also stays on the host otherwise. */
const NATIVE_ATTRIBUTES = ['aria-label', 'aria-labelledby'];

let nextId = 0;

/**
 * A list of actions that pops out next to its button, or where the user right-clicks. Give it
 * `items`, as plain strings or as objects ({@link KawaiMenuItem}), and it tells you which one was
 * pressed:
 *
 * ```html
 * <kawai-button [kawaiMenuTrigger]="actions" aria-label="More actions">⋯</kawai-button>
 * <kawai-menu #actions [items]="['Edit', 'Copy', 'Delete']" (action)="run($event)" />
 * ```
 *
 * A press closes the menu first, which gives the focus back, and then emits `action` (the item's
 * `actionId`, or the string) and `itemClicked` (the whole item). Bind the one you need: with both, a
 * press is handled twice. One menu can serve many buttons: remember which row it is about in the
 * button's `(click)`, or in `(menuRequested)` of the area.
 *
 * `kawaiMenuTrigger` on your button opens and closes it, `kawaiMenuContextTrigger` on any element
 * opens it on a right-click there. From code, call `show()`, `hide()` or `toggle()`, or bind
 * `[(open)]`; `show({ anchor: { x, y } })` opens it at a point. Put `<kawai-menu>` right after its
 * trigger.
 *
 * An `<ng-template kawaiMenuItem>` draws the inside of each item. The keyboard, the disabled state
 * and the press stay the menu's: the arrow keys go round, Home and End go to the ends, letters find
 * an item by its `label`, Enter and Space press it, Escape closes, Tab closes and moves on.
 *
 * It is for actions. For links to other pages, a form or anything else with controls in it, use
 * `<kawai-dropdown>`.
 *
 * Configuration inputs left out come from `provideKawaiDefaults()` levels, then
 * `KAWAI_MENU_DEFAULTS`.
 */
@Component({
  selector: 'kawai-menu',
  styleUrl: './menu.component.scss',
  templateUrl: './menu.component.html',
  imports: [NgTemplateOutlet, OptionTextDirective],
  viewProviders: [
    {
      provide: HOST_STYLING,
      useFactory: (): HostStyling => inject(KawaiMenuComponent),
    },
  ],
  host: {
    '[style]': 'styling.style()',
    '[class]': 'styling.hostClass()',
    '[class.side-top]': "popup.side() === 'top'",
    '[class.side-right]': "popup.side() === 'right'",
    '[class.side-bottom]': "popup.side() === 'bottom'",
    '[class.side-left]': "popup.side() === 'left'",
    '(click)': 'clicked($event)',
    '(contextmenu)': 'rightClicked($event)',
    '(keydown)': 'keyed($event)',
    '(pointermove)': 'pointed($event)',
  },
})
export class KawaiMenuComponent<
  I,
  Keys extends KawaiMenuItemKeys<I> = KawaiMenuItemKeys<I>,
  Look extends KawaiLook = KawaiAppLookName,
> implements OnChanges {
  private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly _defaultLevels = injectKawaiDefaults();

  // #region Inputs

  /**
   * The actions, top to bottom: strings, or objects like {@link KawaiMenuItem}. Your own fields on
   * an object reach the template and `itemClicked`. May change while the menu is open: the focus
   * stays on its item, known by its `actionId` (or the string, or else the object itself). Once that
   * is gone, it goes to the one in its place, or the last.
   */
  readonly items = input.required<readonly I[]>();
  /**
   * For objects that keep these elsewhere: `{ actionId: 'id', label: 'title' }`, only what differs.
   * See {@link KawaiMenuItemKeys}. For this menu only: there is no app-wide default.
   */
  readonly itemKeys = input<Keys>();
  /**
   * Whether it is open. The triggers, a press on an item, `show()`, `hide()` and each way in
   * `dismiss` set it and emit `openChange`, so `[(open)]` keeps a parent's signal in step. Default
   * `false`. A bound `[open]` decides, as on the dropdown: when the parent doesn't follow a change,
   * the menu stays as bound. Closing and the focus going back then wait for the parent's next render,
   * so they come after `action`.
   */
  readonly open = model<boolean>(false);
  /**
   * What it opens next to, instead of its trigger: an element, or a point as a click gives it
   * (`{ x: event.clientX, y: event.clientY }`), which moves with an `element` if you name one.
   * `show({ anchor })` and a right-click beat it.
   */
  readonly anchor = input<KawaiPopupAnchor | undefined>();
  /**
   * The preferred side (`top`, `right`, `bottom` or `left`), or {@link KawaiPopupPositionOptions}.
   * Default: below, lined up with the anchor's start edge.
   */
  readonly position = input<KawaiPopupSide | KawaiDeepPartial<KawaiPopupPositionOptions>>();
  /**
   * What closes it, besides a press on an item and your code: {@link KawaiPopupDismissOptions}, or a
   * boolean for `outsideClick` alone.
   */
  readonly dismiss = input<boolean | KawaiDeepPartial<KawaiPopupDismissOptions>>();
  /**
   * Where it is drawn: `top-layer` (default) above everything, `inline` in the page's own stacking,
   * `contained` inside its scroll container. See {@link KawaiPopupRender}. With `inline` and
   * `contained`, each trigger needs its own menu right after it. They are drawn at `z-index: 1`
   * (`--kawai-comp-menu-z-index`).
   */
  readonly render = input<KawaiPopupRender>();
  /**
   * Keeps clicks in the menu and on its trigger from reaching the elements around them, such as a
   * table row that opens on click. Default `false`, since nothing else outside hears those clicks
   * then.
   */
  readonly stopClicks = input<boolean | undefined, unknown>(undefined, {
    transform: optionalBooleanAttribute,
  });
  /**
   * What the menu is made of: `plain`, `raised`, `glass` or a look of the app's own, defined under
   * `looks` in `provideKawaiDefaults()`. Default `plain`. See {@link KawaiLookRegistry}.
   */
  readonly look = input<Look>();
  /**
   * The colors: a variant its look has. Default `primary`. See {@link KawaiMenuVariantRegistry}.
   */
  readonly variant = input<KawaiMenuVariant<Look>>();
  /**
   * A name from `menu.sizes` in `provideKawaiDefaults()`: `sm`, `md` (default) or `lg` built in. Its
   * items are as tall as a button of that size. See {@link KawaiMenuSizeRegistry}.
   */
  readonly size = input<KawaiMenuSize>();
  /**
   * How it appears and disappears: `none` at once, `subtle` (default) with a short fade,
   * `expressive` also growing from its anchor. Beats `menu.motion` and the shared `motion` key in
   * `provideKawaiDefaults()`. See {@link KawaiMotion}.
   */
  readonly motion = input<KawaiMotion>();
  /**
   * What the user feels on a phone: `false` (default), `true` for the browser's vibration, or your
   * own. Plays `open` and `close` for a press on its trigger, `open` for a right-click, `close` for
   * Escape and a click outside, and `press` for an item; nothing for `show()`, `hide()` and
   * `toggle()`. A `kawai-button` as the trigger plays its own `press` first, and `open` or `close`
   * is then dropped, unless it comes more than 30 ms later. Beats `menu.haptics` and the shared
   * `haptics` key in `provideKawaiDefaults()`. See {@link KawaiHaptics}.
   */
  readonly haptics = input<KawaiHaptics>();
  /**
   * Native `aria-label` of the menu. Left out, its name is its trigger's, so one that opens with no
   * trigger button (a right-click, `show()`) needs it.
   */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });
  /** Native `aria-labelledby` of the menu: the id of an element that names it. */
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' });

  /**
   * An item was pressed: its `actionId`, or the string itself. The menu has closed by then. Not
   * emitted for an object that has no id.
   */
  readonly action = output<KawaiMenuActionId<I, Keys>>();
  /** The same press, with the whole item as you gave it. */
  readonly itemClicked = output<I>();

  // #endregion Inputs

  // #region Queries

  protected readonly itemTemplate = contentChild<KawaiMenuItemDirective<I>>(
    KawaiMenuItemDirective,
    { descendants: false },
  );
  private readonly _box = viewChild.required<ElementRef<HTMLElement>>('box');
  private readonly _surface = viewChild.required<ElementRef<HTMLElement>>('surface');
  private readonly _content = viewChild.required<ElementRef<HTMLElement>>('content');
  /** What the app's template draws, in the items' order. */
  private readonly _drawn = viewChildren<ElementRef<HTMLElement>>('drawn');

  // #endregion Queries

  // #region Internal state

  /**
   * The items whose template doesn't show their label (an icon alone): they get it unseen, so they
   * are heard by it. The others are heard as they are shown.
   */
  protected readonly unnamed = signal<ReadonlySet<number>>(new Set<number>());

  private readonly _typeahead = new Typeahead();
  /** Where the opening asked for puts the focus; `null` while nothing said. */
  private _start: MenuStart | null = null;
  /** The focus is on the menu itself, where no ring has to say so. */
  private _hidesRing = false;
  /** Where the mouse was: a menu that opens under a resting one gets its place too. */
  private _pointer: { x: number; y: number } | null = null;
  /** The focus was in the menu just before changed items were drawn. */
  private _hadFocus = false;

  // #endregion Internal state

  // #region Derived state

  protected readonly rows = computed<readonly MenuRow<I>[]>(() => {
    const keys = this.itemKeys();
    return this.items().map((item) => menuRowOf<I>({ item: item, keys: keys }));
  });
  /**
   * The place of the item the keyboard or the mouse went to last, which is marked and has the focus
   * while the menu has it; `null` for none. Follows its item when the items change.
   */
  protected readonly active = linkedSignal<readonly MenuRow<I>[], number | null>({
    source: () => this.rows(),
    computation: (rows, previous) =>
      previous ? followRow({ rows: rows, before: previous.source, active: previous.value }) : null,
  });

  /** The variant's colors and the size's lengths, as private properties on the host. */
  protected readonly styling = injectKawaiStyling<KawaiMenuVariantValues, KawaiMenuSizeOptions>({
    component: 'menu',
    key: 'menu',
    look: this.look,
    variant: this.variant,
    size: this.size,
    motion: this.motion,
    defaults: KAWAI_MENU_DEFAULTS,
  });
  /** Plays the haptic of a user's action; see {@link injectKawaiHaptics}. */
  private readonly _playHaptic = injectKawaiHaptics({
    key: (level) => level.menu,
    haptics: this.haptics,
    defaults: KAWAI_MENU_DEFAULTS,
  });
  /** `provideKawaiDefaults()` levels above this menu, app level first. */
  private readonly _defaults = computed<readonly (KawaiMenuDefaultsConfig | undefined)[]>(() =>
    this._defaultLevels().map((level) => level.menu),
  );
  protected readonly renderValue = computed<KawaiPopupRender>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.render), this.render()],
      fallback: KAWAI_MENU_DEFAULTS.render,
    }),
  );
  private readonly _positionOptions = computed<KawaiPopupPositionOptions>(() =>
    resolveOptionsChain({
      levels: [...this._defaults().map((level) => level?.position), this.position()],
      defaults: KAWAI_MENU_DEFAULTS.position,
      shorthandKey: 'side',
    }),
  );
  private readonly _dismissOptions = computed<KawaiPopupDismissOptions>(() =>
    resolvePopupDismiss({
      levels: [...this._defaults().map((level) => level?.dismiss), this.dismiss()],
      render: this.renderValue(),
      defaults: KAWAI_MENU_DEFAULTS.dismiss,
    }),
  );
  private readonly _stopClicks = computed<boolean>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.stopClicks), this.stopClicks()],
      fallback: KAWAI_MENU_DEFAULTS.stopClicks,
    }),
  );
  /** Opening, closing, placing, dismissing and focus: what every popup shares. */
  protected readonly popup = new PopupController({
    component: this,
    name: 'kawai-menu',
    boxId: `kawai-menu-${nextId++}-box`,
    open: this.open,
    anchor: this.anchor,
    position: this._positionOptions,
    dismiss: this._dismissOptions,
    render: this.renderValue,
    stopClicks: this._stopClicks,
    styles: this.styling.style,
    box: this._box,
    content: this._content,
    layers: (): readonly HTMLElement[] => [
      this._surface().nativeElement,
      this._content().nativeElement,
    ],
    initialFocus: (): HTMLElement => this._startingPoint(),
    hidesFirstRing: (): boolean => this._hidesRing,
    userToggled: (open): void => {
      this._playHaptic(open ? 'open' : 'close');
    },
  });
  /** Named by the trigger it opened from unless the app named it. */
  protected readonly labelledBy = computed<string | null>(() => {
    const own = this.ariaLabelledby();
    if (own || this.ariaLabel()) {
      return own ?? null;
    }
    return this.popup.trigger()?.element().id ?? null;
  });

  // #endregion Derived state

  // #region Lifecycle

  constructor() {
    // Static attributes are already on the host here; their inputs keep the values.
    const host = this._elementRef.nativeElement;
    for (const name of NATIVE_ATTRIBUTES) {
      host.removeAttribute(name);
    }

    registerMenu({
      component: this,
      focus: {
        startAt: (start) => {
          this._startAt(start);
        },
      },
    });

    // Runs before the new items are drawn: taking the one with the focus away loses it.
    effect(() => {
      this.rows();
      untracked(() => {
        this._hadFocus = this.popup.state() === 'open' && this._hasFocus();
      });
    });
    afterRenderEffect(() => {
      this.rows();
      untracked(() => {
        if (!this._hadFocus || this.popup.state() !== 'open') {
          return;
        }
        this._hadFocus = false;
        const content = this._content().nativeElement;
        const active = this.active();
        const target = active === null ? content : this._element(active);
        const focused = focusedElement(content);
        // Unless something outside took it meanwhile.
        if (focused !== target && (!focused || content.contains(focused))) {
          this._focusActive();
        }
      });
    });

    afterRenderEffect(() => {
      const rows = this.rows();
      const drawn = this._drawn();
      if (!this.itemTemplate() || drawn.length !== rows.length) {
        return;
      }
      const unnamed = rows.flatMap(({ label }, index) =>
        drawn[index].nativeElement.textContent.includes(label) ? [] : [index],
      );
      this.unnamed.set(new Set<number>(unnamed));
    });

    if (isDevMode()) {
      this._warnAboutMistakes();
      warnAboutHostAria({
        host: host,
        selector: 'kawai-menu',
        inputs: ['aria-label', 'aria-labelledby'],
        target: 'menu',
      });
    }
  }

  /** Keeps the value last bound from outside: from then on it decides (see `open`). */
  ngOnChanges(changes: SimpleChanges): void {
    if ('open' in changes) {
      this.popup.bindOpen(this.open());
    }
  }

  // #endregion Lifecycle

  // #region Public methods

  /**
   * Opens it: next to `anchor`, else the `anchor` input, else its trigger (the last one used, or
   * the first in the page). While open, moves it to `anchor`. Called from a click outside it, it
   * moves it instead of closing it. The focus goes into the menu.
   */
  show(options?: KawaiMenuShowOptions): void {
    const anchor = options?.anchor;
    const wasOpen = untracked(this.open);

    this.popup.show(anchor);
    if (!wasOpen || anchor) {
      this._startAt(anchor && isPoint(anchor) ? 'menu' : null);
    }
  }

  /** Closes it. Focus goes back to its trigger, or to what was focused before it opened. */
  hide(): void {
    this.popup.hide();
  }

  /** Opens it like `show()`, or closes it. Works from any button of yours, not only a trigger. */
  toggle(options?: KawaiMenuShowOptions): void {
    if (untracked(this.open)) {
      this.hide();
    } else {
      this.show(options);
    }
  }

  // #endregion Public methods

  // #region Template methods

  protected clicked(event: Event): void {
    this.popup.clicked(event);

    const index = this._indexAt(event);
    if (index !== null) {
      this._point(index);
      this._press(index);
    }
  }

  /**
   * On the open menu it does nothing, and an area around it must not take the item for something of
   * its own. Popups still hear it, in the capture phase.
   */
  protected rightClicked(event: Event): void {
    event.preventDefault();
    event.stopPropagation();
  }

  protected keyed(event: KeyboardEvent): void {
    if (event.defaultPrevented) {
      return;
    }
    if (isTyping({ event: event, typeahead: this._typeahead })) {
      event.preventDefault();
      const text = this._typeahead.add(event.key);
      const found = findByText({ rows: this.rows(), text: text, active: this.active() ?? -1 });
      if (found !== -1) {
        this._moveTo(found);
      }
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }

    if (event.key === 'Tab') {
      // Not prevented: with the focus back on the trigger, the browser moves on from there.
      if (this._dismissOptions().focusOut) {
        this.popup.dismiss('focus-out');
      }
      return;
    }
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      const active = this.active();
      // Not while held down since the press that opened the menu.
      if (active !== null && !event.repeat) {
        this._press(active);
      }
      return;
    }

    const target = this._targetOf(event.key);
    if (target === null) {
      return;
    }
    event.preventDefault();
    this._typeahead.clear();
    this._moveTo(target);
  }

  /**
   * The mouse makes an item active only by moving, so the keyboard isn't fought by a resting one. Its
   * first event only says where it is.
   */
  protected pointed(event: PointerEvent): void {
    const { clientX: x, clientY: y } = event;
    const last = this._pointer;
    this._pointer = { x: x, y: y };

    const moved = last !== null && (last.x !== x || last.y !== y);
    const index = this._indexAt(event);
    if (!moved || event.pointerType !== 'mouse' || index === null || index === this.active()) {
      return;
    }
    this._point(index);
  }

  // #endregion Template methods

  // #region Private methods

  /** Closes first, so an action that opens a dialog keeps the focus it takes. */
  private _press(index: number): void {
    const { item, actionId, disabled } = this.rows()[index];
    if (disabled) {
      return;
    }

    this.popup.hide();
    if (actionId !== undefined && actionId !== null) {
      this.action.emit(actionId as KawaiMenuActionId<I, Keys>);
    }
    this.itemClicked.emit(item);
    this._playHaptic('press');
  }

  /** Where a key goes, round at the ends; `null` for one the menu has no use for. */
  private _targetOf(key: string): number | null {
    const active = this.active();
    const count = this.rows().length;
    if (!count) {
      return null;
    }

    switch (key) {
      case 'ArrowDown':
        return active === null ? 0 : (active + 1) % count;
      case 'ArrowUp':
        return active === null ? count - 1 : (active + count - 1) % count;
      case 'Home':
        return 0;
      case 'End':
        return count - 1;
      default:
        return null;
    }
  }

  private _moveTo(index: number): void {
    this.active.set(index);
    this._focusActive();
  }

  /** The mouse is on an item. The focus follows only within the menu, never from a field elsewhere. */
  private _point(index: number): void {
    this.active.set(index);
    if (this._hasFocus()) {
      this._element(index)?.focus({ preventScroll: true, focusVisible: false });
    }
  }

  private _hasFocus(): boolean {
    return this._content().nativeElement.matches(':focus-within');
  }

  private _focusActive(): void {
    const active = this.active();
    const element = active === null ? null : this._element(active);
    (element ?? this._content().nativeElement).focus({ preventScroll: true });
    if (element) {
      this._scrollTo(element);
    }
  }

  /** See {@link MenuFocus}. `null`: an item if the keyboard opened it, else the menu itself. */
  private _startAt(start: MenuStart | null): void {
    untracked(() => {
      if (!this.open()) {
        return;
      }
      this._start = start;
      if (this.popup.state() === 'open') {
        const target = this._startingPoint();
        target.focus({ preventScroll: true, focusVisible: this._hidesRing ? false : undefined });
      }
    });
  }

  /** Begins an opening, and gives what gets the focus in it. */
  private _startingPoint(): HTMLElement {
    const content = this._content().nativeElement;
    const start = this._start ?? (isOpenedByKeyboard(content) ? 'first' : 'menu');
    const last = this.rows().length - 1;
    const index = start === 'menu' || last < 0 ? null : start === 'first' ? 0 : last;
    const element = index === null ? null : this._element(index);

    this._start = null;
    this._pointer = null;
    this._typeahead.clear();
    this._hidesRing = element === null;
    this.active.set(index);
    content.scrollTop = 0;
    if (element) {
      this._scrollTo(element);
    }
    return element ?? content;
  }

  private _element(index: number): HTMLElement | null {
    return this._content().nativeElement.querySelector<HTMLElement>(
      `[data-kawai-menu-item="${index}"]`,
    );
  }

  /** By an attribute of the library's own: the app's template may have any class. */
  private _indexAt(event: Event): number | null {
    const target = event.target instanceof Element ? event.target : null;
    const item = target?.closest('[data-kawai-menu-item]');
    return item ? Number(item.getAttribute('data-kawai-menu-item')) : null;
  }

  /** Scrolls only the menu: `scrollIntoView()` would scroll the page too. */
  private _scrollTo(element: HTMLElement): void {
    const content = this._content().nativeElement;
    const top = element.offsetTop;
    const bottom = top + element.offsetHeight;
    // With the menu's padding, so the first and last items end at the very top and bottom.
    const padding =
      content.querySelector<HTMLElement>('[data-kawai-menu-item="0"]')?.offsetTop ?? 0;

    if (top - padding < content.scrollTop) {
      content.scrollTop = top - padding;
    } else if (bottom + padding > content.scrollTop + content.clientHeight) {
      content.scrollTop = bottom + padding - content.clientHeight;
    }
  }

  /** Dev mode: what an app has to give, said once each. */
  private _warnAboutMistakes(): void {
    const warned = new Set<string>();
    const warn = (message: string): void => {
      if (warned.has(message)) {
        return;
      }
      warned.add(message);
      if (isDevMode()) {
        console.warn(`kawai-menu: ${message}`);
      }
    };

    afterRenderEffect(() => {
      if (this.popup.state() !== 'open') {
        return;
      }
      const rows = this.rows();
      if (!rows.length) {
        warn('it opened with no `items`, so there is nothing in it.');
      }
      if (rows.some(({ label }) => !label.trim())) {
        warn(
          'an item has no label, so screen readers have nothing to say for it. Give it `label`, or ' +
            'name the key that holds it: `[itemKeys]="{ label: \'title\' }"`.',
        );
      }
      if (!this.ariaLabel() && !this.labelledBy()) {
        warn(
          'it opened without a trigger button, so it has no accessible name. Give it `aria-label`, ' +
            'or `aria-labelledby` with the id of what names it.',
        );
      }
    });
  }

  // #endregion Private methods
}

/** Whether what has the focus as a menu opens shows a ring, i.e. the keyboard was last used. */
function isOpenedByKeyboard(content: HTMLElement): boolean {
  return focusedElement(content)?.matches(':focus-visible') ?? false;
}
