import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  ElementRef,
  OnChanges,
  SimpleChanges,
  TemplateRef,
  afterRenderEffect,
  computed,
  contentChild,
  effect,
  inject,
  input,
  isDevMode,
  model,
  viewChild,
} from '@angular/core';

import { injectKawaiDefaults } from '../../../defaults/kawai-defaults';
import { injectKawaiHaptics } from '../../../utils/control/haptics';
import { warnAboutHostAria } from '../../../utils/control/host-aria';
import { optionalBooleanAttribute } from '../../../utils/options/attributes';
import {
  KawaiDeepPartial,
  resolveOptionsChain,
  resolveValueChain,
} from '../../../utils/options/options';
import { resolvePopupDismiss } from '../../../utils/popup/popup-options';
import { PARENT_POPUP, PopupController, popupOf } from '../../../utils/popup/popup.controller';
import { HOST_STYLING, HostStyling } from '../../../utils/styling/host-styling';
import { injectKawaiStyling } from '../../../utils/styling/styling';
import type { KawaiHaptics } from '../../shared/haptics/haptics.model';
import type { KawaiAppLookName, KawaiLook } from '../../shared/look/look.model';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import {
  KawaiPopupAnchor,
  KawaiPopupDismissOptions,
  KawaiPopupPositionOptions,
  KawaiPopupRender,
  KawaiPopupSide,
} from '../../shared/popup/popup.model';
import { KawaiDropdownContentDirective } from './dropdown-templates.directive';
import { KAWAI_DROPDOWN_DEFAULTS } from './dropdown.constant';
import {
  KawaiDropdownDefaultsConfig,
  KawaiDropdownShowOptions,
  KawaiDropdownSize,
  KawaiDropdownSizeOptions,
  KawaiDropdownVariant,
  KawaiDropdownVariantValues,
} from './dropdown.model';

/** The box's own attributes among the inputs: a static one also stays on the host otherwise. */
const NATIVE_ATTRIBUTES = ['role', 'aria-label', 'aria-labelledby'];

let nextId = 0;

/**
 * A small window that pops out over the page, next to its trigger or at a point, for any content:
 * a few actions, a filter form, a card. It draws only the box; everything in it is yours.
 *
 * ```html
 * <kawai-button [kawaiDropdownTrigger]="actions" aria-label="More actions">⋯</kawai-button>
 * <kawai-dropdown #actions>
 *   <kawai-button (click)="actions.hide(); rename()">Rename</kawai-button>
 * </kawai-dropdown>
 * ```
 *
 * `kawaiDropdownTrigger` on your button opens and closes it. From code, call `show()`, `hide()` or
 * `toggle()`, or bind `[(open)]`; `show({ anchor: { x, y } })` opens it at a point. A click inside
 * never closes it: call `hide()` in your action, before what the action does, so focus is back on
 * the trigger by then.
 *
 * Put `<kawai-dropdown>` right after its trigger: screen readers read it where it is in the page.
 * So a click in it or on its trigger also reaches the elements around them, like a table row with
 * its own `(click)`; `stopClicks` keeps it from them.
 *
 * Opening leaves focus on the trigger, and Tab goes in. To start inside, on the first field of a
 * form say, put `autofocus` on it: `<input autofocus>`, or a kawai control
 * (`<kawai-text-field autofocus>`).
 *
 * Escape, a click outside, Tab leaving it and a scroll that moves its anchor close it (`dismiss`;
 * `[dismiss]="false"` makes it stay open and follow its anchor). Opening one closes the others,
 * except those that stay open and the ones it is inside of.
 *
 * Content in the element is created with the page and kept while closed. An
 * `<ng-template kawaiDropdownContent>` is created on opening and destroyed after closing.
 * `@defer (when actions.open())` in the element creates it on first open, keeps it, and loads its
 * code only then.
 *
 * It has no role of its own: the trigger says "expanded" and the content reads as itself. For a
 * window that is more like a dialog (a date picker), give it `role="dialog"` and an `aria-label`.
 *
 * Configuration inputs left out come from `provideKawaiDefaults()` levels, then
 * `KAWAI_DROPDOWN_DEFAULTS`.
 */
@Component({
  selector: 'kawai-dropdown',
  styleUrl: './dropdown.component.scss',
  templateUrl: './dropdown.component.html',
  imports: [NgTemplateOutlet],
  providers: [
    {
      provide: PARENT_POPUP,
      useFactory: (): PopupController | null => popupOf(inject(KawaiDropdownComponent)),
    },
  ],
  viewProviders: [
    {
      provide: HOST_STYLING,
      useFactory: (): HostStyling => inject(KawaiDropdownComponent),
    },
  ],
  host: {
    '[style]': 'styling.style()',
    '[class]': 'styling.hostClass()',
    '[class.has-looks]': 'styling.drawsLooks()',
    '[class.has-open-child]': 'popup.hasOpenChild()',
    '[class.side-top]': "popup.side() === 'top'",
    '[class.side-right]': "popup.side() === 'right'",
    '[class.side-bottom]': "popup.side() === 'bottom'",
    '[class.side-left]': "popup.side() === 'left'",
    '(click)': 'popup.clicked($event)',
  },
})
export class KawaiDropdownComponent<
  Look extends KawaiLook = KawaiAppLookName,
> implements OnChanges {
  private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly _defaultLevels = injectKawaiDefaults();

  // #region Inputs

  /**
   * Whether it is open. The trigger, `show()`, `hide()` and each way in `dismiss` set it and emit
   * `openChange`, so `[(open)]` keeps a parent's signal in step. Default `false`.
   *
   * Without a binding, the dropdown keeps the state itself. A bound `[open]` decides: when the
   * parent doesn't follow a change (a one-way `[open]` with no handler, or a handler that refuses),
   * the dropdown stays as bound, with nothing seen to close or open in between, and emits the bound
   * value in `openChange`, so ignore a change equal to your own value. With a binding, closing and
   * the focus going back wait for the parent's next render.
   */
  readonly open = model<boolean>(false);
  /**
   * What it opens next to, instead of its trigger: an element, or a point as a click gives it
   * (`{ x: event.clientX, y: event.clientY }`), which moves with an `element` if you name one.
   * `show({ anchor })` beats it. The trigger keeps the focus return and `aria-expanded`.
   */
  readonly anchor = input<KawaiPopupAnchor | undefined>();
  /**
   * The preferred side (`top`, `right`, `bottom` or `left`), or {@link KawaiPopupPositionOptions}.
   * Default: below, lined up with the anchor's start edge.
   */
  readonly position = input<KawaiPopupSide | KawaiDeepPartial<KawaiPopupPositionOptions>>();
  /**
   * What closes it, besides your code: {@link KawaiPopupDismissOptions}, or a boolean for
   * `outsideClick` alone. `[dismiss]="false"` makes it stay open: other dropdowns and Tab don't
   * close it either and it follows its anchor, but Escape still closes it, the topmost one first.
   */
  readonly dismiss = input<boolean | KawaiDeepPartial<KawaiPopupDismissOptions>>();
  /**
   * Where it is drawn: `top-layer` (default) above everything, `inline` in the page's own stacking
   * (a `z-index` drawer covers it), `contained` inside its scroll container. See
   * {@link KawaiPopupRender}. With `inline` and `contained`, each trigger needs its own dropdown
   * right after it, since Tab then follows the order of the page. They are drawn at `z-index: 1`
   * (`--kawai-comp-dropdown-z-index`).
   */
  readonly render = input<KawaiPopupRender>();
  /**
   * Keeps clicks in the box and on its trigger from reaching the elements around them: without it,
   * a press on "Rename" in a table row that opens on click also opens the row. Default `false`,
   * since nothing else outside hears those clicks then, such as click analytics or another
   * library's open menu. `(click)` on the trigger and inside the box always works.
   */
  readonly stopClicks = input<boolean | undefined, unknown>(undefined, {
    transform: optionalBooleanAttribute,
  });
  /**
   * What the dropdown is made of: `plain`, `raised`, `glass` or a look of the app's own, defined
   * under `looks` in `provideKawaiDefaults()`. Default `plain`. See {@link KawaiLookRegistry}.
   */
  readonly look = input<Look>();
  /**
   * The colors: a variant its look has. Default `primary`. See
   * {@link KawaiDropdownVariantRegistry}.
   */
  readonly variant = input<KawaiDropdownVariant<Look>>();
  /**
   * A name from `dropdown.sizes` in `provideKawaiDefaults()`: `sm`, `md` (default) or `lg` built in.
   * It sets the padding; the box is as wide as its content (`--kawai-comp-dropdown-width`). See
   * {@link KawaiDropdownSizeRegistry}.
   */
  readonly size = input<KawaiDropdownSize>();
  /**
   * How it appears and disappears: `none` at once, `subtle` (default) with a short fade,
   * `expressive` also growing from its anchor. Beats `dropdown.motion` and the shared `motion` key
   * in `provideKawaiDefaults()`. See {@link KawaiMotion}.
   */
  readonly motion = input<KawaiMotion>();
  /**
   * What the user feels on a phone when they open or close it: `false` (default), `true` for the
   * browser's vibration, or your own. Plays `open` and `close` for a press on its trigger, and
   * `close` for Escape and a click outside; nothing for `show()`, `hide()` and `toggle()`. A
   * `kawai-button` as the trigger plays its own `press` first, and `open` or `close` is then
   * dropped, unless it comes more than 30 ms later. Beats `dropdown.haptics` and the shared
   * `haptics` key in `provideKawaiDefaults()`. See {@link KawaiHaptics}.
   */
  readonly haptics = input<KawaiHaptics>();
  /**
   * Native `role` of the box: none by default. `dialog`, with a name, for a window with a task of
   * its own, such as a date picker.
   */
  readonly role = input<string | undefined>();
  /** Native `aria-label` of the box: its name, for a `role` that needs one. */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });
  /** Native `aria-labelledby` of the box: the id of a heading in it, say. */
  readonly ariaLabelledby = input<string | undefined>(undefined, { alias: 'aria-labelledby' });

  // #endregion Inputs

  // #region Queries

  /** Only its own: a dropdown inside this one has its own template. */
  protected readonly contentTemplate = contentChild<KawaiDropdownContentDirective>(
    KawaiDropdownContentDirective,
    { descendants: false },
  );
  private readonly _projected = viewChild.required<TemplateRef<void>>('projected');
  private readonly _box = viewChild.required<ElementRef<HTMLElement>>('box');
  private readonly _surface = viewChild.required<ElementRef<HTMLElement>>('surface');
  private readonly _content = viewChild.required<ElementRef<HTMLElement>>('content');

  // #endregion Queries

  // #region Derived state

  /** The variant's colors and the size's lengths, as private properties on the host. */
  protected readonly styling = injectKawaiStyling<
    KawaiDropdownVariantValues,
    KawaiDropdownSizeOptions
  >({
    component: 'dropdown',
    key: 'dropdown',
    look: this.look,
    variant: this.variant,
    size: this.size,
    motion: this.motion,
    defaults: KAWAI_DROPDOWN_DEFAULTS,
  });
  /** Plays the haptic of a user's action; see {@link injectKawaiHaptics}. */
  private readonly _playHaptic = injectKawaiHaptics({
    key: (level) => level.dropdown,
    haptics: this.haptics,
    defaults: KAWAI_DROPDOWN_DEFAULTS,
  });
  /** `provideKawaiDefaults()` levels above this dropdown, app level first. */
  private readonly _defaults = computed<readonly (KawaiDropdownDefaultsConfig | undefined)[]>(() =>
    this._defaultLevels().map((level) => level.dropdown),
  );
  protected readonly renderValue = computed<KawaiPopupRender>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.render), this.render()],
      fallback: KAWAI_DROPDOWN_DEFAULTS.render,
    }),
  );
  private readonly _positionOptions = computed<KawaiPopupPositionOptions>(() =>
    resolveOptionsChain({
      levels: [...this._defaults().map((level) => level?.position), this.position()],
      defaults: KAWAI_DROPDOWN_DEFAULTS.position,
      shorthandKey: 'side',
    }),
  );
  private readonly _dismissOptions = computed<KawaiPopupDismissOptions>(() =>
    resolvePopupDismiss({
      levels: [...this._defaults().map((level) => level?.dismiss), this.dismiss()],
      render: this.renderValue(),
      defaults: KAWAI_DROPDOWN_DEFAULTS.dismiss,
    }),
  );
  private readonly _stopClicks = computed<boolean>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.stopClicks), this.stopClicks()],
      fallback: KAWAI_DROPDOWN_DEFAULTS.stopClicks,
    }),
  );
  /** Opening, closing, placing, dismissing and focus: what every popup shares. */
  protected readonly popup = new PopupController({
    component: this,
    name: 'kawai-dropdown',
    boxId: `kawai-dropdown-${nextId++}-box`,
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
    userToggled: (open): void => {
      this._playHaptic(open ? 'open' : 'close');
    },
  });
  /** As a tab stop, the box needs a role that takes a name. */
  protected readonly roleValue = computed<string | null>(
    () => this.role() ?? (this.popup.scrollsText() ? 'group' : null),
  );
  /** As a tab stop, the box is named by its trigger unless the app named it. */
  protected readonly labelledBy = computed<string | null>(() => {
    const own = this.ariaLabelledby();
    if (own || this.ariaLabel() || !this.popup.scrollsText()) {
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

    if (isDevMode()) {
      effect(() => {
        if (this.role() !== 'dialog' || this.ariaLabel() || this.ariaLabelledby()) {
          return;
        }
        console.warn(
          'kawai-dropdown: `role="dialog"` needs a name. Give it `aria-label`, or ' +
            '`aria-labelledby` with the id of its heading.',
        );
      });
      let warnedAboutName = false;
      effect(() => {
        const isNamed = Boolean(this.ariaLabel()) || this.labelledBy() !== null;
        if (warnedAboutName || !this.popup.scrollsText() || isNamed) {
          return;
        }
        warnedAboutName = true;
        console.warn(
          'kawai-dropdown: it scrolls with nothing in it to focus, so it is a tab stop itself, and ' +
            'with no trigger it has no name for screen readers. Give it `aria-label`, or ' +
            '`aria-labelledby` with the id of its heading.',
        );
      });
      afterRenderEffect(() => {
        if (!this.contentTemplate() || !this._hasProjectedContent()) {
          return;
        }
        console.warn(
          'kawai-dropdown: it has a `kawaiDropdownContent` template, so the other content in it ' +
            'is not shown. Move it into the template.',
        );
      });
      warnAboutHostAria({
        host: host,
        selector: 'kawai-dropdown',
        inputs: ['aria-label', 'aria-labelledby'],
        target: 'box',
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
   * the first in the page). While open, moves it to `anchor` and keeps its content. Called from a
   * click outside it, it moves it instead of closing it.
   */
  show(options?: KawaiDropdownShowOptions): void {
    this.popup.show(options?.anchor);
  }

  /**
   * Closes it. Focus inside it goes back to its trigger, or to what was focused before it opened:
   * at once, or with a bound `[open]` after the parent's next render.
   */
  hide(): void {
    this.popup.hide();
  }

  /** Opens it like `show()`, or closes it. Works from any button of yours, not only a trigger. */
  toggle(options?: KawaiDropdownShowOptions): void {
    this.popup.toggle(options?.anchor);
  }

  // #endregion Public methods

  // #region Private methods

  /** Dev mode: whether the element holds anything besides its content template and whitespace. */
  private _hasProjectedContent(): boolean {
    const view = this._projected().createEmbeddedView();
    const nodes: unknown[] = view.rootNodes;
    const found = nodes.some(
      (node) => node instanceof Element || (node instanceof Text && node.data.trim() !== ''),
    );
    view.destroy();
    return found;
  }

  // #endregion Private methods
}
