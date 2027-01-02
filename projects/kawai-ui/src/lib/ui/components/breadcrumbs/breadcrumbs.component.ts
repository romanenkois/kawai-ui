import { DOCUMENT, NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  ElementRef,
  PLATFORM_ID,
  TemplateRef,
  afterRenderEffect,
  computed,
  contentChild,
  contentChildren,
  effect,
  inject,
  input,
  isDevMode,
  linkedSignal,
  output,
  signal,
  untracked,
  viewChild,
  viewChildren,
} from '@angular/core';

import { injectKawaiDefaults } from '../../../defaults/kawai-defaults';
import { warnAboutHostAria } from '../../../utils/control/host-aria';
import { KawaiDeepPartial, resolveValueChain } from '../../../utils/options/options';
import { HOST_STYLING, HostStyling } from '../../../utils/styling/host-styling';
import { injectKawaiStyling } from '../../../utils/styling/styling';
import type { KawaiAppLookName, KawaiLook } from '../../shared/look/look.model';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import { resolveStringsChain } from '../../shared/strings/strings.util';
import {
  KawaiBreadcrumbsIconDirective,
  KawaiBreadcrumbsSeparatorDirective,
} from './breadcrumbs-templates.directive';
import { BreadcrumbsTooltipDirective } from './breadcrumbs-tooltip.directive';
import { KAWAI_BREADCRUMBS_DEFAULTS } from './breadcrumbs.constant';
import {
  KawaiBreadcrumbsButtonItem,
  KawaiBreadcrumbsDefaultsConfig,
  KawaiBreadcrumbsIconTemplateContext,
  KawaiBreadcrumbsItem,
  KawaiBreadcrumbsLinkClick,
  KawaiBreadcrumbsLinkItem,
  KawaiBreadcrumbsOverflow,
  KawaiBreadcrumbsSize,
  KawaiBreadcrumbsSizeOptions,
  KawaiBreadcrumbsStrings,
  KawaiBreadcrumbsVariant,
  KawaiBreadcrumbsVariantValues,
} from './breadcrumbs.model';
import { ROUNDING_PX, crumbsToCut, crumbsToHide, samePath } from './breadcrumbs.util';

/** The native attributes the breadcrumbs take as inputs and hand to their `<nav>` or group. */
const NATIVE_ATTRIBUTES = ['aria-label'] as const;

/** Some browsers stop scrolling up to a pixel before the end. */
const SCROLL_ROUNDING_PX = 1;

/** A crumb as drawn. */
interface Crumb<T> {
  item: KawaiBreadcrumbsItem<T>;
  icon: TemplateRef<KawaiBreadcrumbsIconTemplateContext> | null;
  iconOnly: boolean;
  context: KawaiBreadcrumbsIconTemplateContext;
}

/**
 * A path of crumbs, root first, whose last one is the current item. The ones before it are links
 * (`link`, page navigation) or buttons (an in-place path, such as the ancestors of a map tile).
 *
 * Stateless: the parent owns `items`. A button crumb emits `itemClicked`, and the parent passes the
 * shorter path. A link crumb emits `linkClicked`: to navigate with the Angular router, call
 * `event.preventDefault()` and `router.navigateByUrl(item.link)`; left alone, the browser follows
 * the link and reloads the page. Clicks that open a new tab or window are never emitted.
 *
 * With any `link` in `items` the path is a navigation landmark and its last crumb the "current
 * page"; without one it is a group, and its last crumb the "current location". So give the current
 * item of a page path its `link` too (it isn't rendered as a link). Name each path with
 * `aria-label` when a page has several.
 *
 * `overflow` says what a path too long for its row does: `scroll` (default), `wrap`, or `expand`
 * from a `…`. A crumb is never wider than its row; cut off, its full text is in a tooltip. A
 * scrolling row fades out where it goes on (`--kawai-comp-breadcrumbs-fade-size: 0px` turns that
 * off).
 *
 * When the crumb that has focus goes away, because it became the current one or was hidden, focus
 * moves to what took its place: the current crumb, the `…`, or the first crumb the `…` had hidden.
 * While `items` is empty (the next path is loading) it waits, and goes to the new current crumb.
 *
 * Templates: `kawaiBreadcrumbsIcon="name"` for an item's `icon`, `kawaiBreadcrumbsSeparator` for
 * the separator. Configuration left out comes from `provideKawaiDefaults()` levels, then
 * `KAWAI_BREADCRUMBS_DEFAULTS`.
 */
@Component({
  selector: 'kawai-breadcrumbs',
  styleUrl: './breadcrumbs.component.scss',
  templateUrl: './breadcrumbs.component.html',
  imports: [NgTemplateOutlet, BreadcrumbsTooltipDirective],
  viewProviders: [
    {
      provide: HOST_STYLING,
      useFactory: (): HostStyling => inject(KawaiBreadcrumbsComponent),
    },
  ],
  host: {
    '[style]': 'styling.style()',
    '[class]': 'styling.hostClass()',
  },
})
export class KawaiBreadcrumbsComponent<
  T = string | null,
  Look extends KawaiLook = KawaiAppLookName,
> {
  private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly _document = inject(DOCUMENT);
  private readonly _changeDetectorRef = inject(ChangeDetectorRef);

  private readonly _defaultLevels = injectKawaiDefaults();

  // #region Inputs

  /**
   * The path, root first and the current item last. Type it as `KawaiBreadcrumbsItem<T>[]` to type the
   * values the outputs emit. Empty: nothing is rendered. A path counts as changed, and scrolls to
   * its current crumb or collapses again, when a text, `link` or `value` in it differs; objects as
   * values are compared by reference.
   */
  readonly items = input.required<readonly KawaiBreadcrumbsItem<T>[]>();
  /** What a path too long for its row does. Default `scroll`. */
  readonly overflow = input<KawaiBreadcrumbsOverflow>();
  /**
   * Text between crumbs, hidden from screen readers. Default `›`, which mirrors itself in
   * right-to-left text. For an icon, project a `kawaiBreadcrumbsSeparator` template.
   */
  readonly separator = input<string>();
  /**
   * The text the breadcrumbs write themselves, for screen readers and translation
   * ({@link KawaiBreadcrumbsStrings}). Default `{ path: 'Breadcrumbs', more: 'Show {count} more' }`.
   */
  readonly strings = input<KawaiDeepPartial<KawaiBreadcrumbsStrings>>();
  /** Accessible name of this path. Left out or empty: `strings.path`. */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });
  /**
   * What the breadcrumbs are made of: `plain`, `raised`, `glass` or a look of the app's own,
   * defined under `looks` in `provideKawaiDefaults()`. Default `plain`. See
   * {@link KawaiLookRegistry}.
   */
  readonly look = input<Look>();
  /**
   * The colors: a variant its look has. Default `primary`. See
   * {@link KawaiBreadcrumbsVariantRegistry}.
   */
  readonly variant = input<KawaiBreadcrumbsVariant<Look>>();
  /**
   * A name from `breadcrumbs.sizes` in `provideKawaiDefaults()`: `sm`, `md` (default) or `lg` built in.
   * See {@link KawaiBreadcrumbsSizeRegistry}.
   */
  readonly size = input<KawaiBreadcrumbsSize>();
  /**
   * How much the breadcrumbs moves: `none`, `subtle` (default) or `expressive`. Beats
   * `breadcrumbs.motion` and the shared `motion` key in `provideKawaiDefaults()`. See
   * {@link KawaiMotion}.
   */
  readonly motion = input<KawaiMotion>();
  /** A button crumb was activated. Never for links. */
  readonly itemClicked = output<KawaiBreadcrumbsButtonItem<T>>();
  /**
   * A link crumb was clicked plainly, or activated with Enter. `event.preventDefault()` keeps the
   * browser from following it. Not emitted with Ctrl, Cmd, Shift or Alt, or the middle button.
   */
  readonly linkClicked = output<KawaiBreadcrumbsLinkClick<T>>();

  // #endregion Inputs

  // #region Queries

  private readonly _iconTemplates = contentChildren<KawaiBreadcrumbsIconDirective>(
    KawaiBreadcrumbsIconDirective,
  );
  protected readonly separatorTemplate = contentChild<KawaiBreadcrumbsSeparatorDirective>(
    KawaiBreadcrumbsSeparatorDirective,
  );
  private readonly _list = viewChild<ElementRef<HTMLElement>>('list');
  private readonly _more = viewChild<ElementRef<HTMLElement>>('more');
  private readonly _listItems = viewChildren<ElementRef<HTMLElement>>('listItem');
  private readonly _tooltips = viewChildren<BreadcrumbsTooltipDirective>(
    BreadcrumbsTooltipDirective,
  );

  // #endregion Queries

  // #region Internal state

  /** How many crumbs had to be hidden when the row was last measured. */
  private readonly _measuredHidden = signal<number>(0);
  /** What had focus inside the breadcrumbs just before they rendered a change, or went empty. */
  private _focusedBefore: HTMLElement | null = null;
  /** What had focus in the row when the window lost it: the browser focuses it again later. */
  private _focusedInWindow: EventTarget | null = null;
  /** `scroll`: the row stays at its end, the current crumb, until the user scrolls away. */
  private _atEnd = true;
  /** Focus moved within this frame, so a scroll event now comes from that. */
  private _focusMoved = false;

  // #endregion Internal state

  // #region Derived state

  /** The variant's colors and the size's lengths, as private properties on the host. */
  protected readonly styling = injectKawaiStyling<
    KawaiBreadcrumbsVariantValues,
    KawaiBreadcrumbsSizeOptions
  >({
    component: 'breadcrumbs',
    key: 'breadcrumbs',
    look: this.look,
    variant: this.variant,
    size: this.size,
    motion: this.motion,
    defaults: KAWAI_BREADCRUMBS_DEFAULTS,
  });
  /** `provideKawaiDefaults()` levels above these breadcrumbs, app level first. */
  private readonly _defaults = computed<readonly (KawaiBreadcrumbsDefaultsConfig | undefined)[]>(
    () => this._defaultLevels().map((level) => level.breadcrumbs),
  );
  private readonly _overflowValue = computed<KawaiBreadcrumbsOverflow>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.overflow), this.overflow()],
      fallback: KAWAI_BREADCRUMBS_DEFAULTS.overflow,
    }),
  );
  protected readonly separatorValue = computed<string>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.separator), this.separator()],
      fallback: KAWAI_BREADCRUMBS_DEFAULTS.separator,
    }),
  );
  private readonly _stringsValue = computed<KawaiBreadcrumbsStrings>(() =>
    resolveStringsChain({
      levels: this._defaultLevels(),
      component: 'breadcrumbs',
      own: (level) => level.breadcrumbs?.strings,
      input: this.strings(),
      defaults: KAWAI_BREADCRUMBS_DEFAULTS.strings,
    }),
  );
  private readonly _iconsByName = computed<
    ReadonlyMap<string, TemplateRef<KawaiBreadcrumbsIconTemplateContext>>
  >(() => new Map(this._iconTemplates().map((icon) => [icon.name(), icon.template])));
  protected readonly crumbs = computed<Crumb<T>[]>(() => {
    const items = this.items();
    return items.map((item, index) => {
      const icon = this._iconsByName().get(item.icon ?? '') ?? null;
      return {
        item: item,
        icon: icon,
        iconOnly: !!item.iconOnly && !!icon && index < items.length - 1,
        context: { $implicit: item, item: item },
      };
    });
  });
  /** Goes to pages, so it is a landmark; otherwise a group. */
  protected readonly navigation = computed<boolean>(() =>
    this.items().some(({ link }) => link !== undefined),
  );
  protected readonly name = computed<string>(() => {
    const own = this.ariaLabel()?.trim();
    if (own) {
      return own;
    }
    return this._stringsValue().path.trim();
  });
  protected readonly moreName = computed<string>(() =>
    this._stringsValue().more.replaceAll('{count}', String(this.hiddenCount())),
  );
  /** `items`, but only a new value when the path itself changed ({@link samePath}). */
  private readonly _changedPath = computed<readonly KawaiBreadcrumbsItem<T>[]>(() => this.items(), {
    equal: samePath,
  });
  /** How the row is laid out now: an expanded path wraps. */
  protected readonly layout = computed<KawaiBreadcrumbsOverflow>(() => {
    const overflow = this._overflowValue();
    return overflow === 'expand' && this.expanded() ? 'wrap' : overflow;
  });
  /** How many crumbs after the first are hidden behind the `…`. */
  protected readonly hiddenCount = computed<number>(() =>
    this.layout() === 'expand'
      ? Math.min(this._measuredHidden(), Math.max(0, this.items().length - 2))
      : 0,
  );
  /** The `…` was used: every crumb shows, until the path changes. */
  protected readonly expanded = linkedSignal<readonly KawaiBreadcrumbsItem<T>[], boolean>({
    source: this._changedPath,
    computation: () => false,
  });
  /**
   * How many crumbs the `…` hid when it was used, which then fade in (`motion: 'expressive'`);
   * 0 again when the path changes.
   */
  protected readonly revealedCount = linkedSignal<readonly KawaiBreadcrumbsItem<T>[], number>({
    source: this._changedPath,
    computation: () => 0,
  });

  // #endregion Derived state

  // #region Lifecycle

  constructor() {
    // Static attributes are already on the host here; their inputs keep the values.
    for (const name of NATIVE_ATTRIBUTES) {
      this._elementRef.nativeElement.removeAttribute(name);
    }

    // An effect runs before the component's own template updates: the focused crumb is still there.
    if (isPlatformBrowser(inject(PLATFORM_ID))) {
      effect(() => {
        this._trackView();
        this._rememberFocus();
      });
    }
    afterRenderEffect({
      mixedReadWrite: () => {
        this._changedPath();
        this._atEnd = true;
      },
    });
    afterRenderEffect({
      mixedReadWrite: () => {
        this._trackView();
        untracked(() => {
          this._layOut();
          this._restoreFocus();
        });
      },
    });
    this._watchRow();

    this._warnAboutItems();
    if (isDevMode()) {
      warnAboutHostAria({
        host: this._elementRef.nativeElement,
        selector: 'kawai-breadcrumbs',
        inputs: NATIVE_ATTRIBUTES,
        target: 'path',
      });
    }
  }

  // #endregion Lifecycle

  // #region Template methods

  /** The `…`: shows every crumb. */
  protected expand(): void {
    this.revealedCount.set(this.hiddenCount());
    this.expanded.set(true);
  }

  protected clickLink(params: { item: KawaiBreadcrumbsLinkItem<T>; event: MouseEvent }): void {
    const { item, event } = params;

    // The browser opens these in a new tab or window, or downloads the page.
    if (event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) {
      return;
    }
    this.linkClicked.emit({ item: item, event: event });
  }

  // #endregion Template methods

  // #region Private methods

  /** Reads every signal that can change which crumbs are rendered, or how wide they are. */
  private _trackView(): void {
    this.crumbs();
    this.layout();
    this.hiddenCount();
    this.separatorValue();
    this.separatorTemplate();
  }

  /** Follows the row's size, its crumbs' sizes (late fonts, icons) and its scrolling. */
  private _watchRow(): void {
    afterRenderEffect({
      mixedReadWrite: (onCleanup) => {
        const list = this._list()?.nativeElement;
        if (!list) {
          return;
        }

        const onScroll = (): void => {
          this._atEnd = hiddenAfter(list) <= SCROLL_ROUNDING_PX;
          this._updateFade(list);
          if (this._focusMoved) {
            this._reopenTooltip();
          }
        };

        const onFocus = ({ target }: FocusEvent): void => {
          const returned = target === this._focusedInWindow;
          this._focusedInWindow = null;
          // The user came back to the window: what they had scrolled to stays.
          if (returned) {
            return;
          }

          this._focusMoved = true;

          // Not for the mouse: the crumb would move away from under the click.
          if (
            this.layout() === 'scroll' &&
            target instanceof Element &&
            target.matches(':focus-visible')
          ) {
            scrollClearOfFade({ list: list, element: target });
          }

          // Scroll events come before animation frame callbacks.
          requestAnimationFrame(() => {
            this._focusMoved = false;
          });
        };

        const onBlur = ({ target }: FocusEvent): void => {
          // Only when the window loses focus is the element still the active one here.
          this._focusedInWindow = this._focusedInside() === target ? target : null;
        };

        list.addEventListener('scroll', onScroll, { passive: true });
        list.addEventListener('focusin', onFocus);
        list.addEventListener('focusout', onBlur);

        onCleanup(() => {
          list.removeEventListener('scroll', onScroll);
          list.removeEventListener('focusin', onFocus);
          list.removeEventListener('focusout', onBlur);
        });
      },
    });
    afterRenderEffect({
      mixedReadWrite: (onCleanup) => {
        const elements = [this._list(), this._more(), ...this._listItems()];
        if (typeof ResizeObserver !== 'function') {
          return;
        }

        const observer = new ResizeObserver(() => {
          this._onResize();
        });

        for (const element of elements) {
          if (element) {
            observer.observe(element.nativeElement);
          }
        }

        onCleanup(() => {
          observer.disconnect();
        });
      },
    });
  }

  /** Renders a change at once, so no frame shows a path that doesn't fit. */
  private _onResize(): void {
    const hidden = this.hiddenCount();
    this._layOut();
    if (this.hiddenCount() === hidden) {
      return;
    }

    this._rememberFocus();
    this._changeDetectorRef.detectChanges();
    this._restoreFocus();
  }

  /** Does what CSS can't for the current layout. Nothing while the row isn't displayed. */
  private _layOut(): void {
    const list = this._list()?.nativeElement;
    if (!list?.offsetWidth) {
      return;
    }

    const layout = this.layout();
    if (layout === 'expand') {
      this._collapse(list);
    }

    if (layout === 'scroll') {
      this._limitCrumbs(list);
      if (this._atEnd) {
        list.scrollLeft = list.scrollWidth * (isRightToLeft(list) ? -1 : 1);
      }
      this._updateFade(list);
    }
  }

  /**
   * Shortens crumbs to fit between the faded edges, only in a path too long for its row. Measured
   * without the limits, so the answer can't flip back and forth.
   */
  private _limitCrumbs(list: HTMLElement): void {
    list.classList.remove('limited');
    const tooLong = list.scrollWidth - list.clientWidth > SCROLL_ROUNDING_PX;
    list.classList.toggle('limited', tooLong);
  }

  /**
   * Decides how many crumbs to hide, and which of the two that always stay to cut off. `measuring`
   * keeps those two from shrinking, so every crumb has the same width whether the path is collapsed
   * or not, and the answer can't flip back and forth.
   */
  private _collapse(list: HTMLElement): void {
    const width = (element: HTMLElement): number => element.getBoundingClientRect().width;

    list.classList.add('measuring');

    const crumbs = this._listItems().map(({ nativeElement }) => width(nativeElement));
    const moreItem = this._more()?.nativeElement;
    const more = moreItem ? width(moreItem) : 0;
    const row = width(list);
    const first = this._listItems().at(0)?.nativeElement.querySelector<HTMLElement>('.control');
    const separator = first ? crumbs[0] - width(first) : 0;

    this._measuredHidden.set(crumbsToHide({ crumbs: crumbs, more: more, row: row }));
    list.classList.remove('measuring');

    const last = crumbs.length - 1;
    const hidden = this.hiddenCount();
    const cut =
      last > 0 && hidden === last - 1
        ? crumbsToCut({ first: crumbs[0], current: crumbs[last], room: row - (hidden && more) })
        : { first: false, current: false };
    this._listItems().forEach(({ nativeElement }, index) => {
      const isCut = (index === 0 && cut.first) || (index === last && cut.current);
      nativeElement.classList.toggle('cut', isCut);
    });

    // The whole path's width, which a collapsed path keeps asking for: where the content decides
    // the width (a toolbar), it could otherwise never grow back. No more than that: the row would
    // then fit the path only while it is collapsed, and flip back and forth. And the separator's
    // width, which the first crumb keeps when it shrinks. The ratio undoes a CSS `scale()` or `zoom`
    // around the component; `offsetWidth`, a whole number, isn't exact enough for it.
    const unscaled = parseFloat(getComputedStyle(list).width);
    const ratio = Math.abs(unscaled - row) < ROUNDING_PX ? 1 : unscaled / row;
    const total = crumbs.reduce((sum, crumb) => sum + crumb, 0) * ratio;

    const { style } = this._elementRef.nativeElement;
    style.setProperty('--_kawai-breadcrumbs-length', `${total + ROUNDING_PX}px`);
    style.setProperty('--_kawai-breadcrumbs-separator', `${Math.floor(separator * ratio)}px`);
  }

  /** Tells the stylesheet how much of the row is scrolled out of view at each side. */
  private _updateFade(list: HTMLElement): void {
    const after = hiddenAfter(list);
    const before = list.scrollWidth - list.clientWidth - after;
    const [left, right] = isRightToLeft(list) ? [after, before] : [before, after];

    const set = (params: { name: string; pixels: number }): void => {
      const { name, pixels } = params;
      list.style.setProperty(`--_kawai-breadcrumbs-${name}`, `${Math.max(0, pixels)}px`);
    };

    set({ name: 'hidden-left', pixels: left - SCROLL_ROUNDING_PX });
    set({ name: 'hidden-right', pixels: right - SCROLL_ROUNDING_PX });
    set({ name: 'scrollbar', pixels: list.offsetHeight - list.clientHeight });
    list.classList.toggle('overflowing', before + after > SCROLL_ROUNDING_PX);
  }

  /** Scrolling closes tooltips, also when it only brought the newly focused crumb into view. */
  private _reopenTooltip(): void {
    const focused = this._focusedInside();
    this._tooltips()
      .find(({ element }) => focused?.contains(element))
      ?.tooltip.showOnFocus();
  }

  private _focusedInside(): HTMLElement | null {
    const root = this._elementRef.nativeElement.getRootNode();
    const focused =
      root instanceof Document || root instanceof ShadowRoot ? root.activeElement : null;
    return focused instanceof HTMLElement && this._elementRef.nativeElement.contains(focused)
      ? focused
      : null;
  }

  /** An empty path has nothing to focus: what had focus before it went empty stays remembered. */
  private _rememberFocus(): void {
    if (untracked(this._list)) {
      this._focusedBefore = this._focusedInside();
    }
  }

  /**
   * Moves focus on when the element that had it was removed or hidden by the last render. Focus the
   * app moved elsewhere stays there. The page doesn't scroll: the user may have moved on.
   */
  private _restoreFocus(): void {
    const before = this._focusedBefore;
    this._focusedBefore = null;
    if (!before || (before.isConnected && !before.closest('li.hidden'))) {
      return;
    }

    const { activeElement, body } = this._document;
    if (activeElement && activeElement !== body && this._focusedInside() !== before) {
      return;
    }

    if (!this._list()) {
      this._focusedBefore = before;
      return;
    }

    const crumbs = this._listItems().map(({ nativeElement }) => nativeElement);
    const control = (element?: HTMLElement): HTMLElement | null =>
      element?.querySelector<HTMLElement>('.control') ?? null;

    let target: HTMLElement | null = null;
    if (before.classList.contains('more')) {
      // Used, or no longer needed. Not when it went away with its whole path.
      if (before.isConnected || this.expanded()) {
        target = control(crumbs.at(1));
      }
    } else if (before.isConnected) {
      target = control(this._more()?.nativeElement);
    }

    target ??= crumbs.at(-1)?.querySelector<HTMLElement>('.current') ?? null;
    target?.focus({ preventScroll: true });
  }

  /** Dev mode: a path or crumbs without a name, and icons that can't be shown. */
  private _warnAboutItems(): void {
    if (isDevMode()) {
      effect(() => {
        if (!this.items().length || this.name()) {
          return;
        }
        console.warn(
          'kawai-breadcrumbs: `aria-label` and `strings.path` are empty, so the path has no ' +
            'accessible name.',
        );
      });
      effect(() => {
        if (this.items().every(({ text }) => text)) {
          return;
        }
        console.warn('kawai-breadcrumbs: an item has no `text`, so it has no accessible name.');
      });
      effect(() => {
        const names = this.items().flatMap(({ icon }) => (icon ? [icon] : []));
        const missing = [...new Set(names)].filter((name) => !this._iconsByName().has(name));
        if (!missing.length) {
          return;
        }
        console.warn(
          `kawai-breadcrumbs: no <ng-template kawaiBreadcrumbsIcon> named ${missing
            .map((name) => `\`${name}\``)
            .join(', ')}; those crumbs show only their text.`,
        );
      });
      effect(() => {
        if (!this.items().some(({ icon, iconOnly }) => iconOnly && !icon)) {
          return;
        }
        console.warn('kawai-breadcrumbs: an item is `iconOnly` without an `icon`; it shows text.');
      });
    }
  }

  // #endregion Private methods
}

function isRightToLeft(element: HTMLElement): boolean {
  return getComputedStyle(element).direction === 'rtl';
}

/** How much of a scrolling row is out of view after its visible part, in reading direction. */
function hiddenAfter(list: HTMLElement): number {
  // `scrollLeft` counts from the start, and is negative in right-to-left rows.
  return list.scrollWidth - list.clientWidth - Math.abs(list.scrollLeft);
}

/**
 * Scrolls the row, and never the page, until `element` is clear of the faded edges. Browsers ignore
 * the fade (`scroll-padding`) when they focus something already in view.
 */
function scrollClearOfFade(params: { list: HTMLElement; element: Element }): void {
  const { list, element } = params;

  const row = list.getBoundingClientRect();
  const box = element.getBoundingClientRect();

  // Undoes a CSS `scale()` around the component.
  const ratio = list.offsetWidth / row.width;
  const fade = parseFloat(getComputedStyle(list).scrollPaddingLeft) || 0;
  const before = (box.left - row.left) * ratio - fade;
  const after = (row.right - box.right) * ratio - fade;

  if (before < 0) {
    list.scrollLeft += before;
  } else if (after < 0) {
    list.scrollLeft -= after;
  }
}
