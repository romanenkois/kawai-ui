import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  ElementRef,
  afterEveryRender,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  isDevMode,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

import { injectKawaiDefaults } from '../../../defaults/kawai-defaults';
import { injectKawaiHaptics } from '../../../utils/control/haptics';
import { optionalBooleanAttribute } from '../../../utils/options/attributes';
import {
  KawaiDeepPartial,
  resolveOptionsChain,
  resolveValueChain,
} from '../../../utils/options/options';
import { HOST_STYLING, HostStyling } from '../../../utils/styling/host-styling';
import { injectKawaiStyling } from '../../../utils/styling/styling';
import { KawaiLabelDirective } from '../../directives/label/label.directive';
import { KawaiLabelOptions } from '../../directives/label/label.model';
import { resolveLabelChain } from '../../directives/label/label.util';
import { KAWAI_TOOLTIP_DEFAULTS } from '../../directives/tooltip/tooltip.constant';
import { TOOLTIP_ID_PREFIX } from '../../directives/tooltip/tooltip.controller';
import { KawaiTooltipDirective } from '../../directives/tooltip/tooltip.directive';
import { KawaiTooltipOptions } from '../../directives/tooltip/tooltip.model';
import type { KawaiDisabledStyle } from '../../shared/disabled/disabled.model';
import type { KawaiHaptics } from '../../shared/haptics/haptics.model';
import type { KawaiAppLookName, KawaiLook } from '../../shared/look/look.model';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import { resolveStringsChain } from '../../shared/strings/strings.util';
import { KawaiSpinnerComponent } from '../spinner/spinner.component';
import {
  KawaiButtonErrorDirective,
  KawaiButtonLoadingDirective,
  KawaiButtonSuccessDirective,
} from './button-templates.directive';
import { KAWAI_BUTTON_DEFAULTS } from './button.constant';
import {
  KawaiButtonDefaultsConfig,
  KawaiButtonHaspopup,
  KawaiButtonOverflow,
  KawaiButtonSize,
  KawaiButtonSizeOptions,
  KawaiButtonStatus,
  KawaiButtonStatusTemplateContext,
  KawaiButtonStrings,
  KawaiButtonType,
  KawaiButtonVariant,
  KawaiButtonVariantValues,
  KawaiButtonWidth,
} from './button.model';
import {
  buttonOverflowLines,
  buttonWidthValue,
  hasNamingContent,
  haspopupAttribute,
  isValidButtonWidth,
} from './button.util';

let nextId = 0;

/**
 * The native attributes the button takes as inputs (`disabled` included) and hands to the inner
 * `<button>`. On `<kawai-button>` a static one would also stay on the host, where it means
 * nothing, so it's removed there.
 */
const NATIVE_ATTRIBUTES = [
  'type',
  'disabled',
  'aria-label',
  'aria-expanded',
  'aria-controls',
  'aria-haspopup',
  'aria-describedby',
] as const;

/**
 * A button, or a link that looks like one. Stateless: the parent owns `status` and `disabled`
 * and reacts to `clicked`.
 *
 * `<kawai-button>` renders a native `<button>` around the app's content, an optional field
 * `label` above it (or beside it with `label.position: 'start'`), and the status content: while
 * `status` is `loading`, `success` or `error`, the content turns transparent (it keeps its space
 * and stays the accessible name) and a spinner, ✓ or ! sits over it, replaceable with
 * `kawaiButtonLoading`, `kawaiButtonSuccess` and `kawaiButtonError` templates. Each status
 * change is announced once (`strings`). `disabled` and `loading` keep the button focusable
 * (`aria-disabled`) and block clicks and form submits; `success` and `error` stay clickable. A
 * blocked click also stops there, as on a native disabled button: a `(click)` on
 * `<kawai-button>` doesn't run, and neither do bubbling listeners above it. Page-level listeners
 * ("click outside closes the menu") see it when they listen in the capture phase or on
 * `pointerdown`.
 *
 * The button is as wide as its content (`width` changes that) and grows when status content is
 * wider. Content wider than the button may be wraps (`overflow` can cut it off after one or more
 * lines instead). A field label on top is as wide as its own text, up to the full row, and
 * truncates only there; the button below keeps its own width.
 *
 * ARIA reaches the inner `<button>` only through the native inputs (`aria-label`,
 * `aria-expanded`, `aria-controls`, `aria-haspopup`, `aria-describedby`): bind them as
 * `[aria-expanded]`, not `[attr.aria-expanded]`, which would stay on `<kawai-button>` (a
 * dev-mode warning says so). `focus()` focuses the inner button, e.g. to return focus to a
 * menu's trigger.
 *
 * `<a kawai-button>` styles the app's own link, so `routerLink`, `href` and `target` work as
 * usual. `look`, `variant`, `size`, `width`, `disabled` and the ARIA inputs apply there (a
 * disabled link keeps its focus and doesn't navigate); `label`, `status`, `strings` and
 * `type` don't. ARIA the app writes on the link itself, `[attr.aria-*]` included, stays as it is.
 *
 * Configuration left out (`look`, `variant`, `size`, `width`, `overflow`, label options, `strings`)
 * comes from `provideKawaiDefaults()` levels, then `KAWAI_BUTTON_DEFAULTS`. Looks and sizes are
 * defined there too (`looks`, `button.sizes`): a look holds the variants, each with every color,
 * and a size every length, which only become fallbacks of the `--kawai-comp-button-*` size tokens.
 */
@Component({
  // `a[kawai-button]` puts the component on the app's own link, so routerLink and href keep
  // working without the library depending on the router (button plan, "Links").
  selector: 'kawai-button, a[kawai-button]',
  styleUrl: './button.component.scss',
  templateUrl: './button.component.html',
  imports: [NgTemplateOutlet, KawaiLabelDirective, KawaiSpinnerComponent, KawaiTooltipDirective],
  viewProviders: [
    {
      provide: HOST_STYLING,
      useFactory: (): HostStyling => inject(KawaiButtonComponent),
    },
  ],
  host: {
    '[style]': 'styling.style()',
    '[class]': 'styling.hostClass()',
    '[class.kawai-button-size-none]': "styling.sizeName() === 'none'",
    '[class.kawai-button-disabled]': 'disabled()',
    '[class.kawai-button-loading]': "statusValue() === 'loading'",
    '[class.kawai-button-success]': "statusValue() === 'success'",
    '[class.kawai-button-error]': "statusValue() === 'error'",
    '[class.status-changed]': 'statusChanged()',
    '[class.kawai-button-full]': 'spansRow()',
    '[class.kawai-button-truncate]': 'overflowLines() === 1',
    '[class.kawai-button-clamp]': 'clampLines() !== null',
    '[style.--_kawai-button-lines]': 'clampLines()',
    '[class.label-start]': "labelOptions()?.position === 'start'",
    '[style.--_kawai-button-width]': 'widthCss()',
    // No host bindings for the native attributes: a constant one would also own the attribute,
    // and wipe what the app binds on a link with `[attr.aria-*]`. See the constructor.
  },
})
export class KawaiButtonComponent<Look extends KawaiLook = KawaiAppLookName> {
  private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  /** The app's own `kawaiTooltip` on this button, if any: it replaces the full-text one. */
  private readonly _tooltipDirective = inject<KawaiTooltipDirective>(KawaiTooltipDirective, {
    self: true,
    optional: true,
  });
  private readonly _defaultLevels = injectKawaiDefaults();

  // #region Inputs

  /**
   * Optional field label above or beside the button: its text, or {@link KawaiLabelOptions}. It
   * joins the button's accessible name before the content ("Avatar, Upload file"). Not on a link.
   */
  readonly label = input<string | KawaiDeepPartial<KawaiLabelOptions>>();
  /** What the button is doing. The parent sets it back to `idle`. Not on a link. */
  readonly status = input<KawaiButtonStatus>();
  /**
   * The text the button writes itself, for translation ({@link KawaiButtonStrings}): what screen
   * readers hear when the status changes (`status.loading`, `.success`, `.error`). Default
   * `Loading`, `Done` and `Failed`. Not on a link.
   */
  readonly strings = input<KawaiDeepPartial<KawaiButtonStrings>>();
  /**
   * Blocks activation and form submits but keeps the button focusable (`aria-disabled`), so a
   * tooltip can say why.
   */
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * What the button is made of: `plain`, `raised`, `glass` or a look of the app's own, defined
   * under `looks` in `provideKawaiDefaults()`. Default `plain`. See {@link KawaiLookRegistry}.
   */
  readonly look = input<Look>();
  /**
   * What the button is for: a variant its look has. Default `primary`. See
   * {@link KawaiButtonVariantRegistry}.
   */
  readonly variant = input<KawaiButtonVariant<Look>>();
  /**
   * A name from `button.sizes` in `provideKawaiDefaults()`: `sm`, `md` (default), `lg` or `none`
   * built in. See {@link KawaiButtonSizeRegistry}.
   */
  readonly size = input<KawaiButtonSize>();
  /**
   * What fades while it is disabled: `control` (default), or `all`, the label too. Beats
   * `button.disabledStyle` and the shared `disabledStyle` key in `provideKawaiDefaults()`. See
   * {@link KawaiDisabledStyle}.
   */
  readonly disabledStyle = input<KawaiDisabledStyle>();
  /**
   * How much the button moves: `none`, `subtle` (default) or `expressive`. Beats
   * `button.motion` and the shared `motion` key in `provideKawaiDefaults()`. See
   * {@link KawaiMotion}.
   */
  readonly motion = input<KawaiMotion>();
  /**
   * What the user feels on a phone when they press it: `false` (default), `true` for the browser's
   * vibration, or your own. Plays `press`; never while blocked, and nothing on a link. Beats
   * `button.haptics` and the shared `haptics` key in `provideKawaiDefaults()`. See
   * {@link KawaiHaptics}.
   */
  readonly haptics = input<KawaiHaptics>();
  /**
   * `content` (default), `full` or a CSS width such as `12rem`. Never wider than the container.
   * See {@link KawaiButtonWidth}.
   */
  readonly width = input<KawaiButtonWidth>();
  /**
   * What content wider than the button does: `wrap` (default), `truncate` (one line and an
   * ellipsis) or `{ lines: n }`. Cut-off content shows its full text in a tooltip. Not on a link.
   * See {@link KawaiButtonOverflow}.
   */
  readonly overflow = input<KawaiButtonOverflow>();
  /** Native `type` of the inner `<button>`. `button` when left out. Not on a link. */
  readonly type = input<KawaiButtonType>();
  /**
   * Native `aria-label`: a name for content that isn't words, such as `×` or an icon
   * (`aria-label="Close dialog"`). It replaces the content in the name; a field label still comes
   * first ("Avatar, Remove"). Keep the visible text in it, if there is any.
   */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });
  /** Native `aria-expanded`, for a button that opens a menu, dialog or panel. */
  readonly ariaExpanded = input<boolean | undefined, unknown>(undefined, {
    alias: 'aria-expanded',
    transform: optionalBooleanAttribute,
  });
  /** Native `aria-controls`: the id of what the button opens or changes. */
  readonly ariaControls = input<string | undefined>(undefined, { alias: 'aria-controls' });
  /** Native `aria-haspopup`: what the button opens. */
  readonly ariaHaspopup = input<KawaiButtonHaspopup | undefined, unknown>(undefined, {
    alias: 'aria-haspopup',
    transform: haspopupAttribute,
  });
  /** Native `aria-describedby`, e.g. the id of the app's error message after a failed save. */
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' });
  /**
   * The inner button was activated. Never while `disabled` or `loading` (that click stops at the
   * button), and never on a link.
   */
  readonly clicked = output<void>();

  // #endregion Inputs

  // #region Queries

  protected readonly loadingTemplate = contentChild<KawaiButtonLoadingDirective>(
    KawaiButtonLoadingDirective,
  );
  protected readonly successTemplate = contentChild<KawaiButtonSuccessDirective>(
    KawaiButtonSuccessDirective,
  );
  protected readonly errorTemplate =
    contentChild<KawaiButtonErrorDirective>(KawaiButtonErrorDirective);
  private readonly _button = viewChild<ElementRef<HTMLButtonElement>>('button');
  private readonly _content = viewChild<ElementRef<HTMLElement>>('content');

  // #endregion Queries

  // #region Internal state

  /** On the app's own `<a>`: no label, no status, the content goes straight into the link. */
  protected readonly isLink = this._elementRef.nativeElement.localName === 'a';
  private readonly _idBase = `kawai-button-${nextId++}`;
  protected readonly labelId = `${this._idBase}-label`;
  protected readonly contentId = `${this._idBase}-content`;
  protected readonly buttonId = `${this._idBase}-button`;
  /** The content's text, read after each render while it may be cut off, for its tooltip. */
  private readonly _contentText = signal<string>('');
  /**
   * True once the status changes after the first render. Only then the success check draws and
   * the error shakes (`motion: 'expressive'`), so a status there from the start, such as a saved
   * state restored on a route, doesn't play on page load.
   */
  protected readonly statusChanged = signal<boolean>(false);
  /** Set after the first render, for {@link statusChanged}. */
  private _rendered = false;

  // #endregion Internal state

  // #region Derived state

  /** `provideKawaiDefaults()` levels above this button, app level first. */
  private readonly _defaults = computed<readonly (KawaiButtonDefaultsConfig | undefined)[]>(() =>
    this._defaultLevels().map((level) => level.button),
  );
  /** The field label, or `null` when there is none (or on a link). */
  protected readonly labelOptions = computed<KawaiLabelOptions | null>(() => {
    const label = this.label();
    if (this.isLink || label === undefined) {
      return null;
    }
    const options = resolveLabelChain({
      levels: this._defaultLevels(),
      own: (level) => level.button?.label,
      input: label,
      defaults: KAWAI_BUTTON_DEFAULTS.label,
    });
    return options.text ? options : null;
  });
  /** The variant's colors and the size's lengths, as private properties on the host. */
  protected readonly styling = injectKawaiStyling<KawaiButtonVariantValues, KawaiButtonSizeOptions>(
    {
      component: 'button',
      key: 'button',
      look: this.look,
      variant: this.variant,
      size: this.size,
      motion: this.motion,
      disabledStyle: this.disabledStyle,
      defaults: KAWAI_BUTTON_DEFAULTS,
    },
  );
  /** Plays the haptic of a user's action; see {@link injectKawaiHaptics}. */
  private readonly _playHaptic = injectKawaiHaptics({
    key: (level) => level.button,
    haptics: this.haptics,
    defaults: KAWAI_BUTTON_DEFAULTS,
  });
  protected readonly widthValue = computed<KawaiButtonWidth>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.width), this.width()],
      fallback: KAWAI_BUTTON_DEFAULTS.width,
    }),
  );
  private readonly _overflowValue = computed<KawaiButtonOverflow>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.overflow), this.overflow()],
      fallback: KAWAI_BUTTON_DEFAULTS.overflow,
    }),
  );
  /** How many lines the content may take, or `null` to wrap freely (and on a link). */
  protected readonly overflowLines = computed<number | null>(() => {
    if (this.isLink) {
      return null;
    }
    return buttonOverflowLines(this._overflowValue());
  });
  /** More than one line: the line count of the clamp; `null` for one line or none. */
  protected readonly clampLines = computed<number | null>(() => {
    const lines = this.overflowLines();
    return lines !== null && lines > 1 ? lines : null;
  });
  protected readonly widthCss = computed<string | null>(() => buttonWidthValue(this.widthValue()));
  /**
   * The host spans its container: for `full`, and for a percentage on `<kawai-button>`, which
   * would otherwise resolve against the host, sized from the button's own content.
   */
  protected readonly spansRow = computed<boolean>(() => {
    const width = this.widthValue();
    if (width === 'full') {
      return true;
    }
    return !this.isLink && width.includes('%') && isValidButtonWidth(width);
  });
  protected readonly statusValue = computed<KawaiButtonStatus>(() =>
    this.isLink ? 'idle' : (this.status() ?? 'idle'),
  );
  private readonly _stringsValue = computed<KawaiButtonStrings>(() =>
    resolveStringsChain({
      levels: this._defaultLevels(),
      component: 'button',
      own: (level) => level.button?.strings,
      input: this.strings(),
      defaults: KAWAI_BUTTON_DEFAULTS.strings,
    }),
  );
  /** The text of the status region: announced once each time the status changes. */
  protected readonly statusMessage = computed<string>(() => {
    const status = this.statusValue();
    return status === 'idle' ? '' : this._stringsValue().status[status];
  });
  /** Disabled and loading block activation; success and error don't. */
  protected readonly blocked = computed<boolean>(
    () => this.disabled() || this.statusValue() === 'loading',
  );
  protected readonly typeValue = computed<KawaiButtonType>(() => this.type() ?? 'button');
  /** The `aria-label`, or `null` when it's empty. */
  protected readonly ariaLabelValue = computed<string | null>(() => {
    const label = this.ariaLabel()?.trim();
    if (!label) {
      return null;
    }
    return label;
  });
  protected readonly context = computed<KawaiButtonStatusTemplateContext>(() => ({
    $implicit: this.statusValue(),
    status: this.statusValue(),
  }));
  /**
   * With a field label, the label and then the content name the button. With `aria-label` too,
   * the button itself stands for the content: a reference to itself reads its `aria-label`.
   */
  protected readonly labelledBy = computed<string | null>(() => {
    if (!this.labelOptions()) {
      return null;
    }
    return `${this.labelId} ${this.ariaLabelValue() ? this.buttonId : this.contentId}`;
  });
  /** What a link writes back onto itself; `null` leaves the app's own attribute alone. */
  private readonly _linkAttributes = computed<Readonly<Record<string, string | null>>>(() => {
    const haspopup = this.ariaHaspopup();
    const expanded = this.ariaExpanded();
    return {
      'aria-label': this.ariaLabel() ?? null,
      'aria-expanded': expanded === undefined ? null : String(expanded),
      'aria-controls': this.ariaControls() ?? null,
      'aria-haspopup': haspopup === undefined ? null : String(haspopup),
      'aria-describedby': this.ariaDescribedby() ?? null,
      'aria-disabled': this.disabled() ? 'true' : null,
    };
  });
  /**
   * Whether the app's own `kawaiTooltip` opens on this button, resolved as the directive does: a
   * truncation-only one never does, since the host itself is never cut off.
   */
  private readonly _hostTooltipShows = computed<boolean>(() => {
    if (!this._tooltipDirective) {
      return false;
    }
    const own = resolveOptionsChain({
      levels: [
        ...this._defaultLevels().map((level) => level.tooltip),
        this._tooltipDirective.options(),
      ],
      defaults: KAWAI_TOOLTIP_DEFAULTS,
      shorthandKey: 'text',
    });
    return !!own?.text && !own.onlyWhenTruncated;
  });
  /**
   * The full content in a tooltip while `overflow` cuts it off; none when it wraps freely, while a
   * status hides the content, or when the app's own `kawaiTooltip` opens (two would open at once,
   * one over the other).
   */
  protected readonly contentTooltip = computed<Partial<KawaiTooltipOptions> | null>(() => {
    if (
      this.overflowLines() === null ||
      this.statusValue() !== 'idle' ||
      this._hostTooltipShows()
    ) {
      return null;
    }
    return { text: this._contentText(), onlyWhenTruncated: true };
  });

  // #endregion Derived state

  // #region Lifecycle

  constructor() {
    const host = this._elementRef.nativeElement;
    if (this.isLink) {
      // Capture phase on the link itself runs before RouterLink's own click listener, so a
      // disabled link neither navigates nor routes. Other keys and focus are left alone.
      const block = (event: MouseEvent): void => {
        if (!this.disabled()) {
          return;
        }
        event.preventDefault();
        event.stopImmediatePropagation();
      };
      host.addEventListener('click', block, { capture: true });
      host.addEventListener('auxclick', block, { capture: true });

      // The native inputs are the link's own attributes: written while set, and removed only
      // when this wrote them, so the app's `[attr.aria-*]` bindings keep working.
      host.removeAttribute('disabled');
      const written = new Set<string>();
      effect(() => {
        for (const [name, value] of Object.entries(this._linkAttributes())) {
          if (value !== null) {
            host.setAttribute(name, value);
            written.add(name);
          } else if (written.delete(name)) {
            host.removeAttribute(name);
          }
        }
      });
    } else {
      // Static attributes are already on the host here; their inputs keep the values.
      for (const name of NATIVE_ATTRIBUTES) {
        host.removeAttribute(name);
      }
    }

    // The first run is before the first render, so the status shown on it never counts.
    afterNextRender(() => {
      this._rendered = true;
    });
    effect(() => {
      this.statusValue();
      if (this._rendered && !untracked(this.statusChanged)) {
        this.statusChanged.set(true);
      }
    });

    // Projected content changes without a signal, so its text is read after every render.
    afterEveryRender({
      read: () => {
        if (this.overflowLines() === null) {
          return;
        }
        const text = this._content()?.nativeElement.textContent.trim() ?? '';
        if (text !== this._contentText()) {
          this._contentText.set(text);
        }
      },
    });

    if (isDevMode()) {
      effect(() => {
        const overflow = this._overflowValue();
        if (typeof overflow === 'string' || buttonOverflowLines(overflow) !== null) {
          return;
        }
        console.warn(
          `kawai-button: overflow \`{ lines: ${String(overflow.lines)} }\` needs a whole number ` +
            'of 1 or more; using `wrap`.',
        );
      });
      effect(() => {
        const width = this.widthValue();
        if (isValidButtonWidth(width)) {
          return;
        }
        console.warn(
          `kawai-button: width \`${width}\` is not \`content\`, \`full\` or a CSS width; ` +
            'using `content`.',
        );
      });
      if (this.isLink) {
        effect(() => {
          const unused = [
            this.label() !== undefined && '`label`',
            this.status() !== undefined && '`status`',
            this.strings() !== undefined && '`strings`',
            this.type() !== undefined && '`type`',
            this.overflow() !== undefined && '`overflow`',
            this.haptics() !== undefined && '`haptics`',
          ].filter(Boolean);
          if (!unused.length) {
            return;
          }
          console.warn(
            `kawai-button: ${unused.join(', ')} do nothing on <a kawai-button>; only ` +
              '`variant`, `size`, `width`, `disabled` and the ARIA inputs apply to a link.',
          );
        });
      } else {
        // ARIA bound with `[attr.aria-*]` (or added later) stays on the host, unread.
        const warned = new Set<string>();
        afterEveryRender({
          read: () => {
            for (const { name, value } of Array.from(host.attributes)) {
              if (!name.startsWith('aria-') || warned.has(name)) {
                continue;
              }
              if (name === 'aria-describedby' && isTooltipDescription(value)) {
                continue;
              }
              warned.add(name);
              console.warn(hostAriaWarning(name));
            }
          },
        });
      }
      afterRenderEffect(() => {
        if (this.ariaLabelValue()) {
          return;
        }
        const element = this.isLink ? host : this._content()?.nativeElement;
        if (!element || hasNamingContent(element)) {
          return;
        }
        console.warn(
          'kawai-button: the button has no text (or `aria-label`, or `alt` or `aria-label` ' +
            'inside), so it has no accessible name.',
        );
      });
    }
  }

  // #endregion Lifecycle

  // #region Public methods

  /**
   * Moves focus to the inner button, or to the link itself: e.g. back to the trigger of a menu or
   * dialog once it closes.
   */
  focus(options?: FocusOptions): void {
    (this.isLink ? this._elementRef.nativeElement : this._button()?.nativeElement)?.focus(options);
  }

  // #endregion Public methods

  // #region Template methods

  protected activate(event: MouseEvent): void {
    if (this.blocked()) {
      // Like a native disabled button: no form submit, and the click goes nowhere.
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    this.clicked.emit();
    this._playHaptic('press');
  }

  // #endregion Template methods
}

/** Whether every id in `aria-describedby` is a `kawaiTooltip` describing the host while open. */
function isTooltipDescription(value: string): boolean {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .every((id) => id.startsWith(TOOLTIP_ID_PREFIX));
}

/** The dev-mode warning for an `aria-*` attribute left on the `<kawai-button>` host. */
function hostAriaWarning(name: string): string {
  const input = (NATIVE_ATTRIBUTES as readonly string[]).includes(name);
  return input
    ? `kawai-button: \`${name}\` is on <kawai-button>, not its inner <button>. Bind the input, ` +
        `\`[${name}]\`, not \`[attr.${name}]\`.`
    : `kawai-button: \`${name}\` on <kawai-button> doesn't reach its inner <button>. Only ` +
        '`aria-label`, `aria-expanded`, `aria-controls`, `aria-haspopup` and `aria-describedby` ' +
        'do, as inputs.';
}
