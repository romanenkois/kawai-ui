import { DOCUMENT } from '@angular/common';
import {
  DestroyRef,
  ElementRef,
  Signal,
  afterRenderEffect,
  computed,
  inject,
  signal,
} from '@angular/core';

import { injectKawaiDefaults } from '../../../defaults/kawai-defaults';
import { KAWAI_CONTRAST_ATTRIBUTE, KAWAI_THEME_ATTRIBUTE } from '../../../theme/tokens';
import {
  KawaiDeepPartial,
  isPlainObject,
  resolveOptionsChain,
} from '../../../utils/options/options';
import { HOST_STYLING } from '../../../utils/styling/host-styling';
import { KawaiStyling, injectKawaiStyling } from '../../../utils/styling/styling';
import type { KawaiLook, KawaiLookAnyVariant } from '../../shared/look/look.model';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import { KAWAI_TOOLTIP_DEFAULTS, KAWAI_TOOLTIP_STYLE_DEFAULTS } from './tooltip.constant';
import {
  KawaiTooltipOptions,
  KawaiTooltipPosition,
  KawaiTooltipSize,
  KawaiTooltipSizeOptions,
  KawaiTooltipVariantValues,
} from './tooltip.model';

const OPPOSITE: Record<KawaiTooltipPosition, KawaiTooltipPosition> = {
  top: 'bottom',
  bottom: 'top',
  left: 'right',
  right: 'left',
};
/** Gap between the host and the tooltip, and minimum distance to the viewport edge. */
const GAP_PX = 6;
/** Hosts that take keyboard focus themselves, so their own `focusin` opens the tooltip. */
const FOCUSABLE =
  'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable]';
/** Controls whose focus opens the tooltip of text inside them (a heading inside a button). */
const OWNING_CONTROL = 'a[href], button, summary, [role="button"], [role="link"], [role="tab"]';
/** Native controls a host can name through their `aria-labelledby`. */
const NATIVE_CONTROL = 'a[href], button, input, select, textarea, summary';
/**
 * Roles of controls a host can name through their `aria-labelledby`: widgets, and composite
 * widgets that keep focus inside them (a radiogroup). Containers named by their heading
 * (sections, dialogs, articles, forms, groups) aren't controls: focus inside them is no reason
 * to open the heading's tooltip.
 */
const CONTROL_ROLES: ReadonlySet<string> = new Set<string>([
  'button',
  'checkbox',
  'combobox',
  'grid',
  'gridcell',
  'link',
  'listbox',
  'menu',
  'menubar',
  'menuitem',
  'menuitemcheckbox',
  'menuitemradio',
  'option',
  'radio',
  'radiogroup',
  'searchbox',
  'slider',
  'spinbutton',
  'switch',
  'tab',
  'tablist',
  'textbox',
  'toolbar',
  'tree',
  'treegrid',
  'treeitem',
]);
/**
 * Set on a host the controller made focusable because its text is clipped. `kawai-theme.css`
 * draws its focus ring.
 */
const TRUNCATED_ATTRIBUTE = 'data-kawai-truncated';
/** A closed tooltip while it fades out (`motion: 'expressive'`). */
const CLOSING_CLASS = 'kawai-tooltip-closing';

/** The private property the focus ring of such a host reads: the tooltip variant's ring color. */
const FOCUS_RING_PROPERTY = '--_kawai-tooltip-variant-focus-ring-color';

/** Start of every tooltip's id, so code that reads `aria-describedby` can tell them apart. */
export const TOOLTIP_ID_PREFIX = 'kawai-tooltip-';

let nextId = 0;

/** The default for a controller's `tabStop`: a clipped host may become a tab stop. */
const TAB_STOP_ALLOWED: Signal<boolean> = signal<boolean>(true).asReadonly();

/** What the shared resize observer asks of each host it watches. */
interface TabStopTarget {
  /**
   * Reads only, no DOM writes: whether the host should be a tab stop now (it also follows the
   * control that names the host, which only moves event listeners).
   */
  measure(): boolean;
  /** Writes only: makes the host a tab stop or not. */
  apply(tabStop: boolean): void;
}

/**
 * One `ResizeObserver` for every host a controller may make a tab stop, instead of one each (an
 * info panel table can have dozens). A batch of resizes is measured first and written after,
 * so the whole batch costs one layout.
 */
let sharedResizeObserver: ResizeObserver | null = null;
const resizeTargets = new WeakMap<Element, TabStopTarget>();

function observeResize(params: { host: Element; target: TabStopTarget }): void {
  const { host, target } = params;

  if (typeof ResizeObserver !== 'function') {
    return;
  }
  sharedResizeObserver ??= new ResizeObserver((entries) => {
    const targets = entries.flatMap((entry) => resizeTargets.get(entry.target) ?? []);
    const tabStops = targets.map((each) => each.measure());
    targets.forEach((each, index) => {
      each.apply(tabStops[index]);
    });
  });
  resizeTargets.set(host, target);
  sharedResizeObserver.observe(host);
}

function unobserveResize(host: Element): void {
  if (!resizeTargets.delete(host)) {
    return;
  }
  sharedResizeObserver?.unobserve(host);
}

/**
 * The tooltip behaviour behind `kawaiTooltip`, for any directive that shows a tooltip on its own
 * host (`kawaiLabel` uses it for the full text of a truncated label). Library internal.
 *
 * It resolves the options through the tooltip defaults chain, creates and places the tooltip,
 * and finds how the keyboard reaches it. The owning directive binds the host's `mouseenter`,
 * `mouseleave`, `focusin` and `focusout` to {@link scheduleShow}, {@link scheduleHide},
 * {@link showOnFocus} and {@link hide}.
 *
 * A tooltip that isn't truncation-only also describes (`aria-describedby`) the element a screen
 * reader is on: the focused element when focus is on or inside the host or its control (the
 * inner `<button>` of a `kawai-button`), otherwise the host.
 */
export class TooltipController {
  private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly _document = inject(DOCUMENT);

  private readonly _defaultLevels = injectKawaiDefaults();
  /** The motion input of the component whose template renders this tooltip, if any. */
  private readonly _host = inject(HOST_STYLING, { optional: true });

  // #region Internal state

  private readonly _tabStop: Signal<boolean>;
  private readonly _describes: boolean;
  private readonly _owner: Signal<HTMLElement> | undefined;
  private readonly _clipped: Signal<HTMLElement> | undefined;
  private readonly _resolved: Signal<KawaiTooltipOptions | null>;
  /** The variant's colors and the size's lengths, set on the tooltip as private properties. */
  private readonly _styling: KawaiStyling;
  private readonly _id = `${TOOLTIP_ID_PREFIX}${nextId++}`;
  private _tooltip?: HTMLElement;
  private _showTimer?: ReturnType<typeof setTimeout>;
  private _hideTimer?: ReturnType<typeof setTimeout>;
  /** Set after the first render, when the DOM around the host exists. */
  private _connected = false;
  /** The control whose keyboard focus opens this tooltip, when the host can't take focus. */
  private _control: HTMLElement | null = null;
  /** The element whose `aria-describedby` holds this tooltip's id while it is open. */
  private _described: Element | null = null;
  /**
   * True when neither the host nor a control around it takes focus. The host may then be named
   * by a control elsewhere (looked up again on every measure, since it can render later), and
   * otherwise becomes a tab stop while clipped.
   */
  private _managesTabindex = false;

  // #endregion Internal state

  // #region Lifecycle

  /**
   * Must be created in an injection context (a field initializer or constructor of the
   * directive on the host). `options` is the same value `kawaiTooltip` takes. `tabStop` false
   * keeps a clipped host that nothing else makes reachable from becoming a tab stop (the info
   * panel's `truncatedTabStops`); hover still opens the tooltip. `describes` false never links
   * the tooltip as a description, for text the host's accessible name already has (a progress
   * bar checkpoint). `owner` is the element whose focus, or focus inside it, opens the tooltip,
   * for a host nothing in the DOM links to its control (the text field's hint and error); such a
   * host is never a tab stop. `clipped` is the element that cuts the text off, where that is one
   * inside the host (a label with a required mark after its text).
   */
  constructor(params: {
    options: Signal<string | KawaiDeepPartial<KawaiTooltipOptions> | null>;
    tabStop?: Signal<boolean>;
    describes?: boolean;
    owner?: Signal<HTMLElement>;
    clipped?: Signal<HTMLElement>;
  }) {
    const { options, tabStop = TAB_STOP_ALLOWED, describes = true, owner, clipped } = params;

    this._tabStop = tabStop;
    this._describes = describes;
    this._owner = owner;
    this._clipped = clipped;

    this._resolved = computed<KawaiTooltipOptions | null>(() =>
      resolveOptionsChain({
        levels: [...this._defaultLevels().map((level) => level.tooltip), options()],
        defaults: KAWAI_TOOLTIP_DEFAULTS,
        shorthandKey: 'text',
      }),
    );

    // Only this tooltip's own `look`, `variant`, `size` and `motion` count as the input: the levels
    // are read by the styling itself, so the shared `look`, `size` and `motion` keys apply to
    // tooltips too. Inside a component's template, its instance `look` and `motion` stand in for
    // missing own ones.
    this._styling = injectKawaiStyling<KawaiTooltipVariantValues, KawaiTooltipSizeOptions>({
      component: 'tooltip',
      key: 'tooltip',
      look: computed<KawaiLook | undefined>(() => {
        const own = options();
        return (isPlainObject(own) ? own.look : undefined) ?? this._host?.look();
      }),
      variant: computed<KawaiLookAnyVariant<'tooltip'> | undefined>(() => {
        const own = options();
        return isPlainObject(own) ? own.variant : undefined;
      }),
      size: computed<KawaiTooltipSize | undefined>(() => {
        const own = options();
        return isPlainObject(own) ? own.size : undefined;
      }),
      motion: computed<KawaiMotion | undefined>(() => {
        const own = options();
        return (isPlainObject(own) ? own.motion : undefined) ?? this._host?.motion();
      }),
      defaults: KAWAI_TOOLTIP_STYLE_DEFAULTS,
    });

    // After each render that changed the options: keep the host's tab stop and an open tooltip
    // in step with them. Every controller measures in the early read phase and writes in the
    // write phase, so many hosts (table cells) cost one layout, not one each. Never runs on the
    // server.
    // `earlyRead` returns a new object each time, so `write` always runs after it: the shared
    // resize observer also writes the tab stop, so the last measured value may already be on
    // the host or may not.
    afterRenderEffect({
      earlyRead: (): { tabStop: boolean } => {
        this._resolved();
        this._tabStop();
        this._clipped?.();
        if (!this._connected) {
          this._connect();
        }
        return { tabStop: this._measureTabStop() };
      },
      write: (measured: Signal<{ tabStop: boolean }>): void => {
        if (this._managesTabindex) {
          this._applyTabStop(measured().tabStop);
        }
      },
      mixedReadWrite: (): void => {
        this._resolved();
        this._styling.style();
        this._update();
        this._applyFocusRing();
      },
    });

    inject(DestroyRef).onDestroy(() => {
      this.hide();
      unobserveResize(this._elementRef.nativeElement);
      this._listenTo(null);
    });
  }

  // #endregion Lifecycle

  // #region Public methods

  /** Hover: opens after `showDelay`. */
  scheduleShow(): void {
    this._clearTimers();

    if (this._tooltip) {
      return;
    }

    const delay = this._resolved()?.showDelay ?? 0;
    if (delay <= 0) {
      this._show();
      return;
    }

    this._showTimer = setTimeout(() => {
      this._show();
    }, delay);
  }

  /** Pointer left the host or the tooltip: closes after `hideDelay`, unless it enters the other. */
  scheduleHide(): void {
    this._clearTimers();

    if (!this._tooltip) {
      return;
    }

    const delay = this._resolved()?.hideDelay ?? 0;
    if (delay <= 0) {
      this.hide();
      return;
    }

    this._hideTimer = setTimeout(() => {
      this.hide();
    }, delay);
  }

  /**
   * Keyboard focus opens at once. Focus from a click doesn't: hover already handles the pointer.
   * A tooltip already open from hover moves its description to the newly focused element.
   */
  showOnFocus(): void {
    const focused = this._document.activeElement;
    if (focused && !isKeyboardFocus(focused)) {
      return;
    }
    this._clearTimers();
    if (this._tooltip) {
      this._syncDescription();
    } else {
      this._show();
    }
  }

  /** Opens at once, wherever the focus is: the answer to a press. */
  show(): void {
    this._clearTimers();
    if (this._tooltip) {
      this._syncDescription();
    } else {
      this._show();
    }
  }

  hide(): void {
    this._clearTimers();

    const tooltip = this._tooltip;
    if (!tooltip) {
      return;
    }

    this._tooltip = undefined;

    this._document.removeEventListener('scroll', this._onScroll, { capture: true });
    this._document.removeEventListener('keydown', this._onKeydown);
    this._document.defaultView?.removeEventListener('resize', this._onResize);

    this._describe(null);
    this._close(tooltip);
  }

  // #endregion Public methods

  // #region Private methods

  /**
   * The text, after the `.looks` layer the variant's gradient border is drawn on (kawai-theme.css),
   * which is empty and hidden from screen readers.
   */
  private _write(params: { tooltip: HTMLElement; text: string }): void {
    const { tooltip, text } = params;

    const looks = this._document.createElement('span');
    looks.className = 'looks';
    looks.setAttribute('aria-hidden', 'true');

    tooltip.textContent = text;
    tooltip.prepend(looks);
  }

  /**
   * Scroll events do not bubble, so any scrolling ancestor is caught in the capture phase. A text
   * box scrolling its own text, as it does while the user types, moves no host.
   */
  private readonly _onScroll = (event: Event): void => {
    if (event.target instanceof Element && event.target.matches('input, textarea')) {
      return;
    }
    this.hide();
  };
  private readonly _onKeydown = (event: KeyboardEvent): void => {
    if (event.key === 'Escape') {
      this.hide();
    }
  };
  private readonly _onResize = (): void => {
    this._update();
  };
  private readonly _onControlFocus = (): void => {
    this.showOnFocus();
  };
  private readonly _onControlBlur = (): void => {
    this.hide();
  };
  private readonly _onTooltipEnter = (): void => {
    this._clearTimers();
  };
  private readonly _onTooltipLeave = (): void => {
    this.scheduleHide();
  };

  private _show(): void {
    const options = this._resolved();
    if (this._tooltip || !options?.text) {
      return;
    }

    const { text, position, onlyWhenTruncated: truncationOnly } = options;
    const host = this._elementRef.nativeElement;
    if (truncationOnly && !isClipped(this._clipped?.() ?? host)) {
      return;
    }

    const tooltip = this._document.createElement('div');
    tooltip.id = this._id;
    tooltip.setAttribute('role', 'tooltip');
    // `manual`: only this controller opens and closes it. Opened below, it joins the top layer.
    tooltip.setAttribute('popover', 'manual');
    this._write({ tooltip: tooltip, text: text });

    // In <body>, it takes the theme and contrast of the subtree it came from.
    for (const attribute of [KAWAI_THEME_ATTRIBUTE, KAWAI_CONTRAST_ATTRIBUTE]) {
      const value = host.closest(`[${attribute}]`)?.getAttribute(attribute);
      if (value) {
        tooltip.setAttribute(attribute, value);
      }
    }

    // Styled by `.kawai-tooltip` in kawai-theme.css; the position and the variant's and size's
    // values (private properties the rule reads) are set from here.
    tooltip.className = 'kawai-tooltip';
    this._applyStyling(tooltip);

    tooltip.addEventListener('mouseenter', this._onTooltipEnter);
    tooltip.addEventListener('mouseleave', this._onTooltipLeave);
    this._document.body.appendChild(tooltip);

    // Missing only in engines without popover support, where the tooltip stays a fixed box.
    if (typeof tooltip.showPopover === 'function') {
      tooltip.showPopover();
    }

    this._tooltip = tooltip;
    this._place({ host: host, tooltip: tooltip, preferred: position });

    this._document.addEventListener('scroll', this._onScroll, { capture: true, passive: true });
    this._document.addEventListener('keydown', this._onKeydown);
    this._document.defaultView?.addEventListener('resize', this._onResize);
    this._syncDescription();
  }

  /**
   * Links the open tooltip as the description of the element a screen reader is on. A
   * truncation tooltip repeats text that is already there, so it is never linked.
   */
  private _syncDescription(): void {
    const options = this._resolved();
    if (!this._describes || !this._tooltip || !options || options.onlyWhenTruncated) {
      return;
    }

    const host = this._elementRef.nativeElement;
    const focused = this._document.activeElement;
    const onFocused =
      focused && (host.contains(focused) || this._control?.contains(focused)) ? focused : null;

    this._describe(onFocused ?? host);
  }

  /** Moves this tooltip's id in `aria-describedby` to `target`, or removes it with `null`. */
  private _describe(target: Element | null): void {
    if (target === this._described) {
      return;
    }
    if (this._described) {
      setDescribedBy({ element: this._described, id: this._id, described: false });
    }
    this._described = target;
    if (target) {
      setDescribedBy({ element: target, id: this._id, described: true });
    }
  }

  /** Brings an open tooltip in line with the current options and host position. */
  private _update(): void {
    if (!this._tooltip) {
      return;
    }

    const options = this._resolved();
    if (!options?.text) {
      this.hide();
      return;
    }

    this._write({ tooltip: this._tooltip, text: options.text });
    this._applyStyling(this._tooltip);
    this._place({
      host: this._elementRef.nativeElement,
      tooltip: this._tooltip,
      preferred: options.position,
    });
  }

  /**
   * Takes a closed tooltip out of the page. With `motion: 'expressive'` it fades out first (the
   * `.kawai-tooltip-closing` rule in kawai-theme.css), as a picture only: it gives its id and role
   * up, so a tooltip that opens again meanwhile is the only one screen readers and the pointer
   * find. Without a transition (other motion levels, reduced motion) it goes at once.
   */
  private _close(tooltip: HTMLElement): void {
    tooltip.removeEventListener('mouseenter', this._onTooltipEnter);
    tooltip.removeEventListener('mouseleave', this._onTooltipLeave);

    // Missing in engines without the Web Animations API (and in jsdom).
    if (this._styling.motion() !== 'expressive' || typeof tooltip.getAnimations !== 'function') {
      tooltip.remove();
      return;
    }

    tooltip.removeAttribute('id');
    tooltip.removeAttribute('role');
    tooltip.setAttribute('aria-hidden', 'true');
    tooltip.classList.add(CLOSING_CLASS);

    // Reading the animations applies the new class first, so its transitions have started.
    const fades = tooltip.getAnimations();
    if (!fades.length) {
      tooltip.remove();
      return;
    }
    void Promise.allSettled(fades.map((fade) => fade.finished)).then(() => {
      tooltip.remove();
    });
  }

  /**
   * Puts the variant's and size's values, and the variant's and motion's classes, on the
   * tooltip.
   */
  private _applyStyling(tooltip: HTMLElement): void {
    for (const [name, value] of Object.entries(this._styling.style())) {
      tooltip.style.setProperty(name, value);
    }
    const hostClass = this._styling.hostClass();
    tooltip.className = hostClass ? `kawai-tooltip ${hostClass}` : 'kawai-tooltip';
  }

  /** The focus ring of a host this made a tab stop takes the variant's ring color. */
  private _applyFocusRing(): void {
    const host = this._elementRef.nativeElement;
    if (!host.hasAttribute(TRUNCATED_ATTRIBUTE)) {
      return;
    }
    const color = this._styling.style()[FOCUS_RING_PROPERTY];
    if (color) {
      host.style.setProperty(FOCUS_RING_PROPERTY, color);
    }
  }

  private _clearTimers(): void {
    clearTimeout(this._showTimer);
    clearTimeout(this._hideTimer);
    this._showTimer = undefined;
    this._hideTimer = undefined;
  }

  /**
   * Finds how keyboard focus reaches this tooltip: the host itself; else an owning control (the
   * constructor's `owner`, the control of the `<label>` the host is or is in, or the button or
   * link around it), whose focus, or focus inside it, opens it. Else the host may be named by a control elsewhere, looked up
   * on every measure ({@link _measureTabStop}), and is a tab stop while clipped and unnamed.
   */
  private _connect(): void {
    this._connected = true;
    const host = this._elementRef.nativeElement;
    if (host.matches(FOCUSABLE)) {
      return;
    }

    const owner =
      this._owner?.() ??
      host.closest('label')?.control ??
      host.parentElement?.closest<HTMLElement>(OWNING_CONTROL);
    if (owner) {
      this._listenTo(owner);
      return;
    }

    this._managesTabindex = true;
    observeResize({
      host: host,
      target: {
        measure: () => this._measureTabStop(),
        apply: (tabStop) => {
          this._applyTabStop(tabStop);
        },
      },
    });
  }

  /**
   * Makes `control` the one whose focus opens this tooltip, or none with `null`. `focusin` and
   * `focusout` bubble, so focus inside it counts too (a radio in a radiogroup).
   */
  private _listenTo(control: HTMLElement | null): void {
    if (control === this._control) {
      return;
    }

    this._control?.removeEventListener('focusin', this._onControlFocus);
    this._control?.removeEventListener('focusout', this._onControlBlur);

    this._control = control;
    this._control?.addEventListener('focusin', this._onControlFocus);
    this._control?.addEventListener('focusout', this._onControlBlur);
  }

  /**
   * For a host nothing around makes reachable: first looks up the control that names it (it can
   * appear or go after the first render), then whether the host is a tab stop: exactly while
   * nothing names it, its text is clipped and `tabStop` allows it. Reads layout only when it has
   * to: never for a tooltip that isn't truncation-only, or with tab stops off.
   */
  private _measureTabStop(): boolean {
    if (!this._managesTabindex) {
      return false;
    }
    const host = this._elementRef.nativeElement;
    this._listenTo(namedControl(host));

    const options = this._resolved();
    return (
      !this._control &&
      this._tabStop() &&
      !!options?.text &&
      options.onlyWhenTruncated &&
      isClipped(this._clipped?.() ?? host)
    );
  }

  /** Writes the result of {@link _measureTabStop}: no layout reads. */
  private _applyTabStop(clipped: boolean): void {
    const host = this._elementRef.nativeElement;
    if (clipped === host.hasAttribute(TRUNCATED_ATTRIBUTE)) {
      return;
    }
    if (clipped) {
      host.setAttribute(TRUNCATED_ATTRIBUTE, '');
      host.setAttribute('tabindex', '0');
      this._applyFocusRing();
    } else {
      host.removeAttribute(TRUNCATED_ATTRIBUTE);
      host.removeAttribute('tabindex');
      host.style.removeProperty(FOCUS_RING_PROPERTY);
    }
  }

  /**
   * Puts the tooltip on the preferred side, or on the opposite one when the preferred side lacks
   * room or would cover the control that owns the host (the button a label names, the input of a
   * `<label for>`), then clamps it to the viewport. A control the host sits inside (a heading in
   * its button) is no obstacle: any side touches it.
   */
  private _place(params: {
    host: HTMLElement;
    tooltip: HTMLElement;
    preferred: KawaiTooltipPosition;
  }): void {
    const { host, tooltip, preferred } = params;

    const anchor = host.getBoundingClientRect();
    // Its layout size: the rectangle includes `scale`, still 0.96 as an expressive tooltip opens.
    const width = tooltip.offsetWidth;
    const height = tooltip.offsetHeight;
    const viewWidth = this._document.documentElement.clientWidth;
    const viewHeight = this._document.documentElement.clientHeight;
    const obstacle =
      this._control && !this._control.contains(host) ? this._control.getBoundingClientRect() : null;

    const clampX = (x: number): number =>
      clamp({ value: x, min: GAP_PX, max: viewWidth - width - GAP_PX });
    const clampY = (y: number): number =>
      clamp({ value: y, min: GAP_PX, max: viewHeight - height - GAP_PX });

    // Centred on the host, then moved along it into the viewport: a tooltip wider than its host
    // near the edge still has room above and below.
    const centredX = clampX(anchor.left + (anchor.width - width) / 2);
    const centredY = clampY(anchor.top + (anchor.height - height) / 2);

    const coordinates = (side: KawaiTooltipPosition): { x: number; y: number } => {
      switch (side) {
        case 'top':
          return { x: centredX, y: anchor.top - height - GAP_PX };
        case 'bottom':
          return { x: centredX, y: anchor.bottom + GAP_PX };
        case 'left':
          return { x: anchor.left - width - GAP_PX, y: centredY };
        case 'right':
          return { x: anchor.right + GAP_PX, y: centredY };
      }
    };

    const fits = ({ x, y }: { x: number; y: number }): boolean =>
      x >= GAP_PX &&
      y >= GAP_PX &&
      x + width <= viewWidth - GAP_PX &&
      y + height <= viewHeight - GAP_PX;

    const clear = ({ x, y }: { x: number; y: number }): boolean =>
      !obstacle ||
      x >= obstacle.right ||
      x + width <= obstacle.left ||
      y >= obstacle.bottom ||
      y + height <= obstacle.top;

    const sides = [coordinates(preferred), coordinates(OPPOSITE[preferred])];
    const point = sides.find((side) => fits(side) && clear(side)) ?? sides.find(fits) ?? sides[0];
    tooltip.style.left = `${clampX(point.x)}px`;
    tooltip.style.top = `${clampY(point.y)}px`;
  }

  // #endregion Private methods
}

function clamp(params: { value: number; min: number; max: number }): number {
  const { value, min, max } = params;
  return Math.min(Math.max(value, min), Math.max(min, max));
}

/**
 * Clipped at the end of the line, or at the bottom (a line clamp). The bottom allows 1px, since
 * the two heights are rounded separately and can differ by one on unclipped text, and counts only
 * for text that wraps: one line that fits still overflows at the bottom under a tight
 * `line-height` or with a larger inline font, and isn't cut off.
 */
export function isClipped(element: HTMLElement): boolean {
  if (element.scrollWidth > element.clientWidth) {
    return true;
  }
  return element.scrollHeight > element.clientHeight + 1 && wraps(element);
}

/** Whether the element's text wraps onto more lines (not `white-space: nowrap` or `pre`). */
function wraps(element: HTMLElement): boolean {
  const style = element.ownerDocument.defaultView?.getComputedStyle(element);
  if (!style) {
    return true;
  }
  // `text-wrap-mode` is the longhand `white-space: nowrap` sets, which older browsers lack.
  return (
    style.whiteSpace !== 'nowrap' &&
    style.whiteSpace !== 'pre' &&
    style.getPropertyValue('text-wrap-mode') !== 'nowrap'
  );
}

/**
 * The first control that takes its accessible name from `host` through `aria-labelledby`. Only
 * controls count (see {@link isControl}), and never an element the host is inside.
 */
function namedControl(host: HTMLElement): HTMLElement | null {
  if (!host.id) {
    return null;
  }

  // `~=` matches one id of the space-separated list; inside the quotes only `"` and `\` need
  // escaping.
  const id = host.id.replace(/["\\]/g, '\\$&');
  const candidates = host.ownerDocument.querySelectorAll<HTMLElement>(`[aria-labelledby~="${id}"]`);

  for (const candidate of candidates) {
    if (!candidate.contains(host) && isControl(candidate)) {
      return candidate;
    }
  }

  return null;
}

/** A native control, or an element whose role is a widget's ({@link CONTROL_ROLES}). */
function isControl(element: HTMLElement): boolean {
  const role = element.getAttribute('role')?.trim().split(/\s+/)[0];
  return role ? CONTROL_ROLES.has(role) : element.matches(NATIVE_CONTROL);
}

/** Whether the element shows a focus ring, i.e. focus came from the keyboard. */
function isKeyboardFocus(element: Element): boolean {
  try {
    return element.matches(':focus-visible');
  } catch {
    // An engine that can't parse `:focus-visible`: treat every focus as keyboard focus.
    return true;
  }
}

/** Adds or removes one id in the element's `aria-describedby`, keeping any other ids there. */
function setDescribedBy(params: { element: Element; id: string; described: boolean }): void {
  const { element, id, described } = params;

  const ids = (element.getAttribute('aria-describedby') ?? '').split(/\s+/).filter(Boolean);
  const others = ids.filter((existing) => existing !== id);
  const next = described ? [...others, id] : others;

  if (next.length === ids.length && !described) {
    return;
  }

  if (next.length) {
    element.setAttribute('aria-describedby', next.join(' '));
  } else {
    element.removeAttribute('aria-describedby');
  }
}
