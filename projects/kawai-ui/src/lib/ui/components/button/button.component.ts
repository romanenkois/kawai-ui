import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  ElementRef,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  isDevMode,
  output,
  viewChild,
} from '@angular/core';

import { injectKawaiDefaults } from '../../../defaults/kawai-defaults';
import { optionalBooleanAttribute } from '../../../utils/attributes';
import { KawaiDeepPartial, resolveOptionsChain, resolveValueChain } from '../../../utils/options';
import { LabelDirective } from '../../directives/label/label.directive';
import { KawaiLabelOptions } from '../../directives/label/label.model';
import { resolveLabelChain } from '../../directives/label/label.util';
import { SpinnerComponent } from '../spinner/spinner.component';
import {
  ButtonErrorDirective,
  ButtonLoadingDirective,
  ButtonSuccessDirective,
} from './button-templates.directive';
import { KAWAI_BUTTON_DEFAULTS } from './button.constant';
import {
  ButtonDefaultsConfig,
  ButtonHaspopup,
  ButtonSizeOptions,
  ButtonStatus,
  ButtonStatusLabels,
  ButtonStatusTemplateContext,
  ButtonType,
  ButtonVariant,
  ButtonWidth,
} from './button.model';
import {
  buttonWidthValue,
  hasNamingContent,
  haspopupAttribute,
  isValidButtonWidth,
  resolveButtonSize,
} from './button.util';

let nextId = 0;

/**
 * A button, or a link that looks like one. Stateless: the parent owns `status` and `disabled`
 * and reacts to `clicked`.
 *
 * `<kawai-button>` renders a native `<button>` around the app's content, an optional field
 * `label` above it (or beside it with `label.position: 'start'`), and the status content: while
 * `status` is `loading`, `success` or `error`, the content turns transparent (it keeps its space
 * and stays the accessible name) and a spinner, ✓ or ! sits over it, replaceable with
 * `kawaiButtonLoading`, `kawaiButtonSuccess` and `kawaiButtonError` templates. Each status
 * change is announced once (`statusLabels`). `disabled` and `loading` keep the button focusable
 * (`aria-disabled`) and block clicks and form submits; `success` and `error` stay clickable. A
 * blocked click also stops there, as on a native disabled button: a `(click)` on
 * `<kawai-button>` doesn't run, and neither do bubbling listeners above it. Page-level listeners
 * ("click outside closes the menu") see it when they listen in the capture phase or on
 * `pointerdown`.
 *
 * The button is as wide as its content (`width` changes that) and grows when status content is
 * wider. A field label on top is as wide as its own text, up to the full row, and truncates
 * only there; the button below keeps its own width.
 *
 * `<a kawai-button>` styles the app's own link, so `routerLink`, `href` and `target` work as
 * usual. `variant`, `size`, `width` and `disabled` apply there (a disabled link keeps its focus
 * and doesn't navigate); `label`, `status` and `statusLabels` don't.
 *
 * Configuration left out (`variant`, `size`, `width`, label options, `statusLabels`) comes from
 * `provideKawaiDefaults()` levels, then `KAWAI_BUTTON_DEFAULTS`. Sizes are defined there too
 * (`button.sizes`), and only become fallbacks of the `--kawai-comp-button-*` tokens.
 */
@Component({
  // `a[kawai-button]` puts the component on the app's own link, so routerLink and href keep
  // working without the library depending on the router (button plan, "Links").
  selector: 'kawai-button, a[kawai-button]',
  imports: [NgTemplateOutlet, LabelDirective, SpinnerComponent],
  host: {
    '[class.kawai-button-primary]': "variantValue() === 'primary'",
    '[class.kawai-button-secondary]': "variantValue() === 'secondary'",
    '[class.kawai-button-tertiary]': "variantValue() === 'tertiary'",
    '[class.kawai-button-disabled]': 'disabled()',
    '[class.kawai-button-loading]': "statusValue() === 'loading'",
    '[class.kawai-button-success]': "statusValue() === 'success'",
    '[class.kawai-button-error]': "statusValue() === 'error'",
    '[class.kawai-button-full]': "widthValue() === 'full'",
    '[class.label-start]': "labelOptions()?.position === 'start'",
    '[style.--_kawai-button-min-size]': 'sizeOptions().minSize',
    '[style.--_kawai-button-padding-x]': 'sizeOptions().paddingX',
    '[style.--_kawai-button-padding-y]': 'sizeOptions().paddingY',
    '[style.--_kawai-button-font-size]': 'sizeOptions().fontSize',
    '[style.--_kawai-button-radius]': 'sizeOptions().radius',
    '[style.--_kawai-button-width]': 'widthCss()',
    // The native inputs belong on the inner <button>. A static attribute stays on the host too,
    // where it means nothing on <kawai-button>, so it's removed there; on <a kawai-button> they
    // are the link's own attributes and are written back.
    '[attr.type]': 'isLink ? (type() ?? null) : null',
    '[attr.aria-expanded]': 'isLink ? (ariaExpanded() ?? null) : null',
    '[attr.aria-controls]': 'isLink ? (ariaControls() ?? null) : null',
    '[attr.aria-haspopup]': 'isLink ? (ariaHaspopup() ?? null) : null',
    '[attr.aria-describedby]': 'isLink ? (ariaDescribedby() ?? null) : null',
    '[attr.aria-disabled]': "isLink && disabled() ? 'true' : null",
    '[attr.disabled]': 'null',
  },
  templateUrl: './button.component.html',
  styleUrl: './button.component.scss',
})
export class ButtonComponent {
  /**
   * Optional field label above or beside the button: its text, or {@link KawaiLabelOptions}. It
   * joins the button's accessible name before the content ("Avatar, Upload file"). Not on a link.
   */
  readonly label = input<string | KawaiDeepPartial<KawaiLabelOptions>>();
  /** What the button is doing. The parent sets it back to `default`. Not on a link. */
  readonly status = input<ButtonStatus>();
  /**
   * What screen readers hear when the status changes, for translation. Default `Loading`, `Done`
   * and `Failed`. Not on a link.
   */
  readonly statusLabels = input<KawaiDeepPartial<ButtonStatusLabels>>();
  /**
   * Blocks activation and form submits but keeps the button focusable (`aria-disabled`), so a
   * tooltip can say why.
   */
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  /** Emphasis: `primary`, `secondary` or `tertiary`. Default `secondary`. */
  readonly variant = input<ButtonVariant>();
  /** A size name from `button.sizes` in `provideKawaiDefaults()`: `sm`, `md` or `lg` built in. */
  readonly size = input<string>();
  /**
   * `content` (default), `full` or a CSS width such as `12rem`. Never wider than the container.
   * See {@link ButtonWidth}.
   */
  readonly width = input<ButtonWidth>();
  /** Native `type` of the inner `<button>`. `button` when left out. */
  readonly type = input<ButtonType>();
  /** Native `aria-expanded`, for a button that opens a menu, dialog or panel. */
  readonly ariaExpanded = input<boolean | undefined, unknown>(undefined, {
    alias: 'aria-expanded',
    transform: optionalBooleanAttribute,
  });
  /** Native `aria-controls`: the id of what the button opens or changes. */
  readonly ariaControls = input<string | undefined>(undefined, { alias: 'aria-controls' });
  /** Native `aria-haspopup`: what the button opens. */
  readonly ariaHaspopup = input<ButtonHaspopup | undefined, unknown>(undefined, {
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

  protected readonly loadingTemplate = contentChild<ButtonLoadingDirective>(ButtonLoadingDirective);
  protected readonly successTemplate = contentChild<ButtonSuccessDirective>(ButtonSuccessDirective);
  protected readonly errorTemplate = contentChild<ButtonErrorDirective>(ButtonErrorDirective);

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** On the app's own `<a>`: no label, no status, the content goes straight into the link. */
  protected readonly isLink = this.host.nativeElement.localName === 'a';

  private readonly defaultLevels = injectKawaiDefaults();
  /** `provideKawaiDefaults()` levels above this button, app level first. */
  private readonly defaults = computed<readonly (ButtonDefaultsConfig | undefined)[]>(() =>
    this.defaultLevels().map((level) => level.button),
  );

  /** The field label, or `null` when there is none (or on a link). */
  protected readonly labelOptions = computed<KawaiLabelOptions | null>(() => {
    const label = this.label();
    if (this.isLink || label === undefined) return null;
    const options = resolveLabelChain(
      this.defaultLevels(),
      (level) => level.button?.label,
      label,
      KAWAI_BUTTON_DEFAULTS.label,
    );
    return options.text ? options : null;
  });
  protected readonly variantValue = computed<ButtonVariant>(() =>
    resolveValueChain(
      [...this.defaults().map((level) => level?.variant), this.variant()],
      KAWAI_BUTTON_DEFAULTS.variant,
    ),
  );
  private readonly sizeName = computed<string>(() =>
    resolveValueChain(
      [...this.defaults().map((level) => level?.size), this.size()],
      KAWAI_BUTTON_DEFAULTS.size,
    ),
  );
  /** The size's values, or `null` when no level defines that size. */
  private readonly knownSize = computed<ButtonSizeOptions | null>(() =>
    resolveButtonSize(this.defaults(), this.sizeName()),
  );
  protected readonly sizeOptions = computed<ButtonSizeOptions>(
    () =>
      this.knownSize() ??
      resolveButtonSize(this.defaults(), 'md') ??
      KAWAI_BUTTON_DEFAULTS.sizes.md,
  );
  protected readonly widthValue = computed<ButtonWidth>(() =>
    resolveValueChain(
      [...this.defaults().map((level) => level?.width), this.width()],
      KAWAI_BUTTON_DEFAULTS.width,
    ),
  );
  protected readonly widthCss = computed<string | null>(() => buttonWidthValue(this.widthValue()));
  protected readonly statusValue = computed<ButtonStatus>(() =>
    this.isLink ? 'default' : (this.status() ?? 'default'),
  );
  private readonly statusLabelsValue = computed<ButtonStatusLabels>(() =>
    resolveOptionsChain(
      [...this.defaults().map((level) => level?.statusLabels), this.statusLabels()],
      KAWAI_BUTTON_DEFAULTS.statusLabels,
      'loading',
    ),
  );
  /** The text of the status region: announced once each time the status changes. */
  protected readonly statusMessage = computed<string>(() => {
    const status = this.statusValue();
    return status === 'default' ? '' : this.statusLabelsValue()[status];
  });
  /** Disabled and loading block activation; success and error don't. */
  protected readonly blocked = computed<boolean>(
    () => this.disabled() || this.statusValue() === 'loading',
  );
  protected readonly typeValue = computed<ButtonType>(() => this.type() ?? 'button');
  protected readonly context = computed<ButtonStatusTemplateContext>(() => ({
    $implicit: this.statusValue(),
    status: this.statusValue(),
  }));

  protected readonly labelId = `kawai-button-${nextId}-label`;
  protected readonly contentId = `kawai-button-${nextId++}-content`;
  /** With a field label, the label and then the content name the button. */
  protected readonly labelledBy = computed<string | null>(() =>
    this.labelOptions() ? `${this.labelId} ${this.contentId}` : null,
  );

  private readonly content = viewChild<ElementRef<HTMLElement>>('content');

  constructor() {
    if (this.isLink) {
      // Capture phase on the link itself runs before RouterLink's own click listener, so a
      // disabled link neither navigates nor routes. Other keys and focus are left alone.
      const block = (event: MouseEvent): void => {
        if (!this.disabled()) return;
        event.preventDefault();
        event.stopImmediatePropagation();
      };
      this.host.nativeElement.addEventListener('click', block, { capture: true });
      this.host.nativeElement.addEventListener('auxclick', block, { capture: true });
    }

    if (isDevMode()) {
      effect(() => {
        const size = this.sizeName();
        if (this.knownSize()) return;
        console.warn(
          `kawai-button: size \`${size}\` has no values at any level; using \`md\`. Define it in ` +
            '`provideKawaiDefaults({ button: { sizes } })`.',
        );
      });
      effect(() => {
        const width = this.widthValue();
        if (isValidButtonWidth(width)) return;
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
            this.statusLabels() !== undefined && '`statusLabels`',
          ].filter(Boolean);
          if (!unused.length) return;
          console.warn(
            `kawai-button: ${unused.join(', ')} do nothing on <a kawai-button>; only ` +
              '`variant`, `size`, `width` and `disabled` apply to a link.',
          );
        });
      }
      afterRenderEffect(() => {
        const element = this.isLink ? this.host.nativeElement : this.content()?.nativeElement;
        if (!element || hasNamingContent(element)) return;
        console.warn(
          'kawai-button: the button has no text (or `alt`, `aria-label` inside), so it has no ' +
            'accessible name.',
        );
      });
    }
  }

  protected activate(event: MouseEvent): void {
    if (this.blocked()) {
      // Like a native disabled button: no form submit, and the click goes nowhere.
      event.preventDefault();
      event.stopPropagation();
      return;
    }
    this.clicked.emit();
  }
}
