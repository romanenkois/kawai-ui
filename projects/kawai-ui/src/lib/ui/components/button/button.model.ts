import type { KawaiDeepPartial } from '../../../utils/options';
import type {
  KawaiLabelDefaultsConfig,
  KawaiLabelOptions,
} from '../../directives/label/label.model';
import type { KawaiVariantConfig } from '../../shared/styling/styling.model';

/**
 * What the button is doing. The parent owns it: `loading` while work runs, then `success` or
 * `error`, then back to `default`. Only `loading` blocks clicks, so a user can retry right after
 * an error.
 */
export type ButtonStatus = 'default' | 'loading' | 'success' | 'error';

/**
 * The button variants, for declaration merging: an app that adds its own in
 * `provideKawaiDefaults({ button: { variants } })` registers the names here, so templates and
 * the registry type-check them.
 *
 * ```ts
 * declare module 'kawai-ui' {
 *   interface KawaiButtonVariants {
 *     cta: true;
 *   }
 * }
 * ```
 *
 * Built in: `primary` (filled with the primary color: the one main action of a view, so at most
 * one per view), `primary-hollow` (outlined, primary-colored text; the default), `secondary` and
 * `secondary-hollow` (the same with the secondary color), `danger` and `danger-hollow` (for
 * destructive actions), `tertiary` (text only, the quietest) and `bare` (no fill, no border, the
 * text color of what it sits in: for making an icon or a word clickable; pair it with size
 * `none`).
 */
export interface KawaiButtonVariants {
  primary: true;
  'primary-hollow': true;
  secondary: true;
  'secondary-hollow': true;
  danger: true;
  'danger-hollow': true;
  tertiary: true;
  bare: true;
}

/** A button variant name: a built-in one or one an app registered in {@link KawaiButtonVariants}. */
export type ButtonVariant = Extract<keyof KawaiButtonVariants, string>;

/** The variants the library defines. */
export type ButtonBuiltInVariant =
  | 'primary'
  | 'primary-hollow'
  | 'secondary'
  | 'secondary-hollow'
  | 'danger'
  | 'danger-hollow'
  | 'tertiary'
  | 'bare';

/** The colors of the button face in one state. */
export interface ButtonColors {
  color: string;
  background: string;
  borderColor: string;
}

/**
 * Every value of a button variant: the face's colors, and their changes on hover and in each
 * status (while `loading`, `success` or `error`, and while `disabled`, hovering changes nothing).
 * Values are CSS values, normally `var(--kawai-sys-…)` references.
 */
export interface ButtonVariantValues extends ButtonColors {
  hover: ButtonColors;
  loading: ButtonColors;
  success: ButtonColors;
  error: ButtonColors;
  disabled: ButtonColors;
  /** The optional field label. */
  label: { color: string };
  focusRingColor: string;
}

/**
 * A button variant as `provideKawaiDefaults({ button: { variants } })` takes it: any values,
 * `extends` to start from another variant, `class` for a host class. See
 * {@link KawaiVariantConfig}.
 */
export type ButtonVariantConfig = KawaiVariantConfig<ButtonVariantValues, ButtonVariant>;

/** The native `type` of the inner `<button>`. `button` unless set, so it never submits by accident. */
export type ButtonType = 'button' | 'submit' | 'reset';

/** Values of `aria-haspopup`: what the button opens. `true` means `menu`. */
export type ButtonHaspopup = 'menu' | 'listbox' | 'tree' | 'grid' | 'dialog' | boolean;

/**
 * How wide the button is:
 * - `content` (default): as wide as its content.
 * - `full`: the full width of its container.
 * - any other value: a CSS width for the button, e.g. `12rem` or `50%`. A value CSS rejects
 *   warns in dev mode and acts as `content`.
 *
 * Never wider than its container: the content wraps instead. With a field label on top, it is
 * the width of the button alone; the label is as wide as its own text, up to the full row.
 *
 * A percentage is of the container. On `<kawai-button>` the field (label and button) then spans
 * the container, and the button takes its share. In a flex row every such field claims the
 * whole row and they shrink together, so two `50%` buttons side by side end up a quarter each:
 * there, size each `<kawai-button>` with CSS (`flex: 1`) and give it `width="full"`.
 */
export type ButtonWidth = 'content' | 'full' | (string & Record<never, never>);

/** `overflow` as a number of lines: the content wraps onto at most `lines` lines. */
export interface ButtonOverflowLines {
  /**
   * The most lines the content takes; the last one ends in an ellipsis when there is more. A
   * whole number, 1 or more (`1` is the same as `truncate`); anything else warns in dev mode and
   * acts as `wrap`.
   */
  lines: number;
}

/**
 * What the content does when it is wider than the button may be:
 * - `wrap` (default): wraps onto as many lines as it needs.
 * - `truncate`: stays on one line, cut off with an ellipsis.
 * - `{ lines: n }`: wraps onto at most `n` lines, the last cut off with an ellipsis.
 *
 * Cut-off content shows its full text in a tooltip, on hover and keyboard focus, unless the
 * button has its own `kawaiTooltip`: then that one opens alone, and the full text is still the
 * button's accessible name. Not on a link.
 */
export type ButtonOverflow = 'wrap' | 'truncate' | ButtonOverflowLines;

/**
 * The button sizes, for declaration merging (see {@link KawaiButtonVariants}). Built in: `sm`,
 * `md` (the default) and `lg`, 24, 32 and 40px tall; and `none`, with no padding, border or minimum
 * size, in the font of what it sits in (for the `bare` variant). `sm` and `none` may be smaller
 * than the 24px pointer target WCAG 2.5.8 asks for: using them is the app's choice.
 */
export interface KawaiButtonSizes {
  sm: true;
  md: true;
  lg: true;
  none: true;
}

/** A button size name: a built-in one or one an app registered in {@link KawaiButtonSizes}. */
export type ButtonSize = Extract<keyof KawaiButtonSizes, string>;

/** The sizes the library defines. */
export type ButtonBuiltInSize = 'sm' | 'md' | 'lg' | 'none';

/**
 * What a size sets. Any CSS value, `var(...)` and `clamp()` included (media queries aren't
 * possible here). They only become fallbacks of the comp tokens, so an app's
 * `--kawai-comp-button-*` still wins. A `minSize` under 24px (`--kawai-sys-size-target-min`) fails
 * WCAG 2.5.8 unless the button has room around it.
 */
export interface ButtonSizeOptions {
  /** Smallest height (`min-block-size`). */
  minSize: string;
  /** Padding at the inline start and end. */
  paddingX: string;
  /** Padding at the block start and end. */
  paddingY: string;
  fontSize: string;
  /** Corner radius. */
  radius: string;
}

/**
 * What screen readers hear when the status changes to each value. Library-written text, so apps
 * translate it through `provideKawaiDefaults()`. `default` says nothing.
 */
export interface ButtonStatusLabels {
  loading: string;
  success: string;
  error: string;
}

/** The button's configuration with every value filled in: the shape of its library defaults. */
export interface ButtonDefaults {
  /** The optional field label above or beside the button. */
  label: KawaiLabelOptions;
  variant: ButtonVariant;
  variants: Record<ButtonBuiltInVariant, ButtonVariantValues>;
  size: ButtonSize;
  sizes: Record<ButtonBuiltInSize, ButtonSizeOptions>;
  width: ButtonWidth;
  overflow: ButtonOverflow;
  statusLabels: ButtonStatusLabels;
}

/**
 * The `button` part of `provideKawaiDefaults()`. Same values as the inputs, minus content
 * (`label.text`) and state (`status`, `disabled`), plus the `variants` and `sizes` registries.
 * Anything left out comes from the level above.
 */
export interface ButtonDefaultsConfig {
  label?: KawaiLabelDefaultsConfig;
  /** A name from `variants` at any level. An unknown name warns in dev mode and falls back to the default. */
  variant?: ButtonVariant;
  /**
   * New variants, or changes to existing ones, merged value by value per level: a route can change
   * only `primary.hover.background`. See {@link ButtonVariantConfig}.
   */
  variants?: Partial<Record<ButtonVariant, ButtonVariantConfig>>;
  /**
   * A name from `sizes` at any level; beats the shared `size` key. An unknown name warns in dev
   * mode and falls back to `md`.
   */
  size?: ButtonSize;
  /**
   * New sizes, or changes to existing ones, merged field by field per level: a route can change
   * only `sm.fontSize`. A new size's missing fields come from `md`.
   */
  sizes?: Partial<Record<ButtonSize, Partial<ButtonSizeOptions>>>;
  /** E.g. `full` for every button of a section; an instance's own `width` still wins. */
  width?: ButtonWidth;
  /** E.g. `truncate` for the buttons of a dense toolbar; an instance's own `overflow` still wins. */
  overflow?: ButtonOverflow;
  statusLabels?: KawaiDeepPartial<ButtonStatusLabels>;
}

/** Context of the `kawaiButtonLoading`, `kawaiButtonSuccess` and `kawaiButtonError` templates. */
export interface ButtonStatusTemplateContext {
  /** The current status, also available as `let-status`. */
  $implicit: ButtonStatus;
  status: ButtonStatus;
}
