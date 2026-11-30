import type { KawaiDeepPartial } from '../../../utils/options';
import type {
  KawaiLabelDefaultsConfig,
  KawaiLabelOptions,
} from '../../directives/label/label.model';

/**
 * What the button is doing. The parent owns it: `loading` while work runs, then `success` or
 * `error`, then back to `default`. Only `loading` blocks clicks, so a user can retry right after
 * an error.
 */
export type ButtonStatus = 'default' | 'loading' | 'success' | 'error';

/**
 * Emphasis of a button, by role: `primary` (filled) is the one main action of a view, so use at
 * most one per view; `secondary` (outlined) is the default; `tertiary` (text only) is the
 * quietest.
 */
export type ButtonVariant = 'primary' | 'secondary' | 'tertiary';

/**
 * The color of a button, on top of its variant: `neutral` (default) uses the primary color;
 * `danger` the danger color, for destructive actions ("Delete account"). Filled, outlined or
 * text-only, as the variant says. Set per button: it has no `provideKawaiDefaults()` key, since
 * a whole app or route of danger buttons makes no sense.
 */
export type ButtonTone = 'neutral' | 'danger';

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

/** The sizes the library defines. Apps add their own names in `provideKawaiDefaults()`. */
export type ButtonBuiltInSize = 'sm' | 'md' | 'lg';

/**
 * What a size sets. Any CSS value, `var(...)` and `clamp()` included (media queries aren't
 * possible here). They only become fallbacks of the comp tokens, so an app's
 * `--kawai-comp-button-*` still wins. Keep `minSize` at least 24px (`--kawai-sys-size-target-min`):
 * smaller pointer targets fail WCAG 2.5.8.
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
  /** Any name in `sizes`; the built-in ones are `sm`, `md` and `lg`. */
  size: string;
  sizes: Record<ButtonBuiltInSize, ButtonSizeOptions>;
  width: ButtonWidth;
  overflow: ButtonOverflow;
  statusLabels: ButtonStatusLabels;
}

/**
 * The `button` part of `provideKawaiDefaults()`. Same values as the inputs, minus content
 * (`label.text`) and state (`status`, `disabled`), plus `sizes`. Anything left out comes from the
 * level above.
 */
export interface ButtonDefaultsConfig {
  label?: KawaiLabelDefaultsConfig;
  variant?: ButtonVariant;
  /** A name from `sizes` at any level. An unknown name warns in dev mode and falls back to `md`. */
  size?: string;
  /**
   * New sizes, or changes to existing ones, merged field by field per level: a route can change
   * only `sm.fontSize`. A new size's missing fields come from the library's `md`.
   */
  sizes?: Record<string, Partial<ButtonSizeOptions>>;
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
