import type { KawaiDeepPartial } from '../../../utils/options/options';
import type {
  KawaiLabelDefaultsConfig,
  KawaiLabelOptions,
} from '../../directives/label/label.model';
import type { KawaiDisabledStyle } from '../../shared/disabled/disabled.model';
import type { KawaiHaptics } from '../../shared/haptics/haptics.model';
import type {
  KawaiAppLookName,
  KawaiLook,
  KawaiLookAnyVariant,
  KawaiLookBuiltIn,
  KawaiLookVariant,
} from '../../shared/look/look.model';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import type { KawaiVariantConfig, KawaiVariantLooks } from '../../shared/styling/styling.model';

/**
 * What the button is doing. The parent owns it: `loading` while work runs, then `success` or
 * `error`, then back to `idle`. Only `loading` blocks clicks, so a user can retry right after
 * an error.
 */
export type KawaiButtonStatus = 'idle' | 'loading' | 'success' | 'error';

/**
 * The button variants every built-in look has, for declaration merging. An app that adds one to
 * those looks registers its name here, so templates and `looks` in `provideKawaiDefaults()`
 * type-check it; a look of the app's own lists its variants itself (see {@link KawaiLookRegistry}).
 *
 * ```ts
 * declare module 'kawai-ui' {
 *   interface KawaiButtonVariantRegistry {
 *     cta: true;
 *   }
 * }
 * ```
 *
 * Built in: `primary` (filled with the primary color: the one main action of a view, so at most
 * one per view; the default), `primary-hollow` (outlined, primary-colored text), `secondary` and
 * `secondary-hollow` (the same with the secondary color), `danger` and `danger-hollow` (for
 * destructive actions), `tertiary` (text only, the quietest) and `bare` (no fill, no border, the
 * text color of what it sits in: for making an icon or a word clickable; pair it with size
 * `none`).
 */
export interface KawaiButtonVariantRegistry {
  primary: true;
  'primary-hollow': true;
  secondary: true;
  'secondary-hollow': true;
  danger: true;
  'danger-hollow': true;
  tertiary: true;
  bare: true;
}

/** A button variant's name: one the look has, the app's own look unless given. */
export type KawaiButtonVariant<Look = KawaiAppLookName> = KawaiLookVariant<'button', Look>;

/** The variants the library defines, in each of its looks. */
export type KawaiButtonBuiltInVariant =
  | 'primary'
  | 'primary-hollow'
  | 'secondary'
  | 'secondary-hollow'
  | 'danger'
  | 'danger-hollow'
  | 'tertiary'
  | 'bare';

/** The colors of the button face in one state. */
export interface KawaiButtonColors {
  color: string;
  background: string;
  borderColor: string;
}

/** The button face in one state: its colors, and optional looks beyond them (blur, shadow). */
export interface KawaiButtonFace extends KawaiButtonColors, KawaiVariantLooks {}

/**
 * Every value of a button variant: the face's colors and looks, and their changes on hover and in
 * each status (while `loading`, `success` or `error`, and while `disabled`, hovering changes
 * nothing). Values are CSS values, normally `var(--kawai-sys-…)` references.
 */
export interface KawaiButtonVariantValues extends KawaiButtonFace {
  hover: KawaiButtonFace;
  loading: KawaiButtonFace;
  success: KawaiButtonFace;
  error: KawaiButtonFace;
  /** The button's content also fades (`--kawai-sys-opacity-disabled`). */
  disabled: KawaiButtonFace;
  /** The optional field label. */
  label: { color: string };
  focusRingColor: string;
}

/**
 * A button variant as a look takes it (`looks` in `provideKawaiDefaults()`): any values,
 * `extends` to start from another variant, `class` for a host class. See
 * {@link KawaiVariantConfig}.
 */
export type KawaiButtonVariantConfig = KawaiVariantConfig<KawaiButtonVariantValues>;

/** The native `type` of the inner `<button>`. `button` unless set, so it never submits by accident. */
export type KawaiButtonType = 'button' | 'submit' | 'reset';

/** Values of `aria-haspopup`: what the button opens. `true` means `menu`. */
export type KawaiButtonHaspopup = 'menu' | 'listbox' | 'tree' | 'grid' | 'dialog' | boolean;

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
export type KawaiButtonWidth = 'content' | 'full' | (string & Record<never, never>);

/** `overflow` as a number of lines: the content wraps onto at most `lines` lines. */
export interface KawaiButtonOverflowLines {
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
export type KawaiButtonOverflow = 'wrap' | 'truncate' | KawaiButtonOverflowLines;

/**
 * The button sizes, for declaration merging (see {@link KawaiButtonVariantRegistry}). Built in: `sm`,
 * `md` (the default) and `lg`, 24, 32 and 40px tall; and `none`, with no padding, border or minimum
 * size, in the font of what it sits in (for the `bare` variant). `sm` and `none` may be smaller
 * than the 24px pointer target WCAG 2.5.8 asks for: using them is the app's choice.
 */
export interface KawaiButtonSizeRegistry {
  sm: true;
  md: true;
  lg: true;
  none: true;
}

/** A button size name: a built-in one or one an app registered in {@link KawaiButtonSizeRegistry}. */
export type KawaiButtonSize = Extract<keyof KawaiButtonSizeRegistry, string>;

/** The sizes the library defines. */
export type KawaiButtonBuiltInSize = 'sm' | 'md' | 'lg' | 'none';

/**
 * What a size sets. Any CSS value, `var(...)` and `clamp()` included (media queries aren't
 * possible here). They only become fallbacks of the comp tokens, so an app's
 * `--kawai-comp-button-*` still wins. A `minSize` under 24px (`--kawai-sys-size-target-min`) fails
 * WCAG 2.5.8 unless the button has room around it.
 */
export interface KawaiButtonSizeOptions {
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

/** What screen readers hear when the status changes to each value (`idle` says nothing). */
export interface KawaiButtonStatusStrings {
  loading: string;
  success: string;
  error: string;
}

/**
 * The text the button writes itself. Translated through `strings`, `button.strings` or the shared
 * `strings` key of `provideKawaiDefaults()`.
 */
export interface KawaiButtonStrings {
  /** Heard when the status changes. */
  status: KawaiButtonStatusStrings;
}

/** The button's configuration with every value filled in: the shape of its library defaults. */
export interface KawaiButtonDefaults {
  /** The optional field label above or beside the button. */
  label: KawaiLabelOptions;
  look: KawaiLook;
  variant: KawaiButtonBuiltInVariant;
  /** The built-in values by look, then by variant. */
  looks: Record<
    KawaiLookBuiltIn,
    Partial<Record<KawaiButtonBuiltInVariant, KawaiButtonVariantValues>>
  >;
  size: KawaiButtonSize;
  sizes: Record<KawaiButtonBuiltInSize, KawaiButtonSizeOptions>;
  motion: KawaiMotion;
  disabledStyle: KawaiDisabledStyle;
  haptics: KawaiHaptics;
  width: KawaiButtonWidth;
  overflow: KawaiButtonOverflow;
  strings: KawaiButtonStrings;
}

/**
 * The `button` part of `provideKawaiDefaults()`. Same values as the inputs, minus content
 * (`label.text`) and state (`status`, `disabled`), plus the `sizes` registry.
 * Anything left out comes from the level above.
 */
export interface KawaiButtonDefaultsConfig {
  label?: KawaiLabelDefaultsConfig;
  /**
   * The look: `plain`, `raised`, `glass` or one of the app's own; beats the shared `look` key. An
   * unknown name warns in dev mode and falls back.
   */
  look?: KawaiLook;
  /** A variant the look has. An unknown name warns in dev mode and falls back to the default. */
  variant?: KawaiLookAnyVariant<'button'>;
  /**
   * A name from `sizes` at any level; beats the shared `size` key. An unknown name warns in dev
   * mode and falls back to `md`.
   */
  size?: KawaiButtonSize;
  /**
   * New sizes, or changes to existing ones, merged field by field per level: a route can change
   * only `sm.fontSize`. A new size's missing fields come from `md`.
   */
  sizes?: Partial<Record<KawaiButtonSize, Partial<KawaiButtonSizeOptions>>>;
  /**
   * How much the button moves: `none`, `subtle` or `expressive`; beats the shared `motion`
   * key at any level. See {@link KawaiMotion}.
   */
  motion?: KawaiMotion;
  /**
   * What fades while it is disabled: `control`, or `all`, the label too; beats the shared
   * `disabledStyle` key at any level. See {@link KawaiDisabledStyle}.
   */
  disabledStyle?: KawaiDisabledStyle;
  /**
   * What the user feels on a phone; combines with the shared `haptics` key, which it beats at any
   * level. See {@link KawaiHaptics}.
   */
  haptics?: KawaiHaptics;
  /** E.g. `full` for every button of a section; an instance's own `width` still wins. */
  width?: KawaiButtonWidth;
  /** E.g. `truncate` for the buttons of a dense toolbar; an instance's own `overflow` still wins. */
  overflow?: KawaiButtonOverflow;
  /** Beats the shared `strings.button`, whichever level either is set at. */
  strings?: KawaiDeepPartial<KawaiButtonStrings>;
}

/** Context of the `kawaiButtonLoading`, `kawaiButtonSuccess` and `kawaiButtonError` templates. */
export interface KawaiButtonStatusTemplateContext {
  /** The current status, also available as `let-status`. */
  $implicit: KawaiButtonStatus;
  status: KawaiButtonStatus;
}
