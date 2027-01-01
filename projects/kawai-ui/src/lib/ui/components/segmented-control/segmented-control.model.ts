import type {
  KawaiLabelDefaultsConfig,
  KawaiLabelOptions,
} from '../../directives/label/label.model';
import type { KawaiHaptics } from '../../shared/haptics/haptics.model';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import type { KawaiVariantConfig, KawaiVariantLooks } from '../../shared/styling/styling.model';

/** One option of a segmented control. */
export interface KawaiSegmentedControlOption<T extends string> {
  value: T;
  /** Shown on one line; truncated with a tooltip when it doesn't fit. */
  label: string;
  /**
   * The option can't be pressed. It stays focusable (`aria-disabled`); when it is the selected
   * one, it stays selected. Arrow keys that select skip it; arrow keys that only move focus
   * don't.
   */
  disabled?: boolean;
}

/**
 * What the options are to assistive technology:
 * - `radio` (default): radio buttons in a radio group. Screen readers say "Small, radio button,
 *   selected, 1 of 3"; the group is one Tab stop (the selected option, else the first), and Up
 *   and Down work like Left and Right. Suits a single choice.
 * - `toggle` (default with `deselectable`): toggle buttons in a group. Screen readers say
 *   "Small, toggle button, pressed"; every option is a Tab stop. Suits filters that can be
 *   switched off: a toggle button promises that pressing it again unpresses it.
 */
export type KawaiSegmentedControlSemantics = 'toggle' | 'radio';

/**
 * What the arrow keys do, in either `semantics`:
 * - `select` (default): move to the neighbouring option and select it, skipping disabled
 *   options, as in a native radio group. They never clear the value.
 * - `focus`: only move focus; Enter or Space selects.
 *
 * While the whole control is disabled, they only move focus.
 */
export type KawaiSegmentedControlArrowKeys = 'select' | 'focus';

/**
 * How the options are laid out:
 * - `horizontal` (default): in a row.
 * - `vertical`: in a column, one option under the other. Up and Down move between options in
 *   either `semantics`; Left and Right only with `radio`, as in a row Up and Down only do.
 */
export type KawaiSegmentedControlOrientation = 'horizontal' | 'vertical';

/**
 * Where each option's text sits within the option: `start`, `center` or `end` (`start` is the
 * left in left-to-right layouts and the right in right-to-left ones).
 */
export type KawaiSegmentedControlOptionAlign = 'start' | 'center' | 'end';

/**
 * The segmented control variants, for declaration merging: an app that adds its own in
 * `provideKawaiDefaults({ segmentedControl: { variants } })` registers the names here, so templates and the
 * registry type-check them (see `KawaiButtonVariantRegistry`). Built in: `tertiary` (the default),
 * a bordered group of primary-colored options, the checked one filled with the neutral hover
 * surface and bold, and `glass`, a frosted, see-through track with options in the text color, for
 * a control over an image or a busy background.
 */
export interface KawaiSegmentedControlVariantRegistry {
  tertiary: true;
  glass: true;
}

/** A segmented control variant name: a built-in one or one an app registered in {@link KawaiSegmentedControlVariantRegistry}. */
export type KawaiSegmentedControlVariant = Extract<
  keyof KawaiSegmentedControlVariantRegistry,
  string
>;

/** The variants the library defines. */
export type KawaiSegmentedControlBuiltInVariant = 'tertiary' | 'glass';

/**
 * Every color of a segmented control variant, by part and state, and the optional looks (blur,
 * shadow, gradient border) of the track (top level) and the options. Values are CSS values,
 * normally `var(--kawai-sys-…)` references.
 */
export interface KawaiSegmentedControlVariantValues extends KawaiVariantLooks {
  /** The track behind the options. Left out: transparent. */
  background?: string;
  borderColor: string;
  focusRingColor: string;
  label: {
    color: string;
    disabled: {
      color: string;
    };
  };
  option: KawaiVariantLooks & {
    color: string;
    hover: KawaiVariantLooks & {
      background: string;
      color: string;
    };
    checked: KawaiVariantLooks & {
      background: string;
      color: string;
      fontWeight: string;
    };
    disabled: KawaiVariantLooks & {
      color: string;
    };
  };
}

/**
 * A segmented control variant as `provideKawaiDefaults({ segmentedControl: { variants } })` takes it: any values,
 * `extends` to start from another variant, `class` for a host class. See
 * {@link KawaiVariantConfig}.
 */
export type KawaiSegmentedControlVariantConfig = KawaiVariantConfig<
  KawaiSegmentedControlVariantValues,
  KawaiSegmentedControlVariant
>;

/**
 * The segmented control sizes, for declaration merging (see {@link KawaiSegmentedControlVariantRegistry}). Built in: `sm`, `md` (the default, today's look) and `lg`. `sm` may be smaller than the 24px pointer target WCAG 2.5.8 asks for: using it is the app's choice.
 */
export interface KawaiSegmentedControlSizeRegistry {
  sm: true;
  md: true;
  lg: true;
}

/** A segmented control size name: a built-in one or one an app registered in {@link KawaiSegmentedControlSizeRegistry}. */
export type KawaiSegmentedControlSize = Extract<keyof KawaiSegmentedControlSizeRegistry, string>;

/** The sizes the library defines. */
export type KawaiSegmentedControlBuiltInSize = 'sm' | 'md' | 'lg';

/**
 * What a segmented control size sets. Any CSS value, `var(...)` and `clamp()` included. They only become
 * fallbacks of the comp tokens, so an app's `--kawai-comp-segmented-control-*` still wins.
 */
export interface KawaiSegmentedControlSizeOptions {
  /** The options' font size. */
  fontSize: string;
  /** The padding at an option's start and end. */
  optionPaddingX: string;
  /** The padding above and below an option's text. */
  optionPaddingY: string;
  /** An option's smallest height in a column (`orientation: 'vertical'`); a row has none. */
  optionMinSize: string;
}

/**
 * The segmented control's configuration with every value filled in: the shape of its library
 * defaults.
 */
export interface KawaiSegmentedControlDefaults {
  variant: KawaiSegmentedControlVariant;
  variants: Record<KawaiSegmentedControlBuiltInVariant, KawaiSegmentedControlVariantValues>;
  size: KawaiSegmentedControlSize;
  sizes: Record<KawaiSegmentedControlBuiltInSize, KawaiSegmentedControlSizeOptions>;
  motion: KawaiMotion;
  haptics: KawaiHaptics;
  label: KawaiLabelOptions;
  semantics: KawaiSegmentedControlSemantics;
  arrowKeys: KawaiSegmentedControlArrowKeys;
  orientation: KawaiSegmentedControlOrientation;
  optionAlign: KawaiSegmentedControlOptionAlign;
}

/**
 * The `segmentedControl` part of `provideKawaiDefaults()`. Same values as the inputs, minus
 * content (`label.text`) and the instance-only `deselectable`. Anything left out comes from the
 * level above.
 */
export interface KawaiSegmentedControlDefaultsConfig {
  /** A name from `variants` at any level. An unknown name warns in dev mode and falls back to the default. */
  variant?: KawaiSegmentedControlVariant;
  /** New variants, or changes to existing ones, merged value by value per level. See {@link KawaiSegmentedControlVariantConfig}. */
  variants?: Partial<Record<KawaiSegmentedControlVariant, KawaiSegmentedControlVariantConfig>>;
  /**
   * A name from `sizes` at any level; beats the shared `size` key. An unknown name warns in dev
   * mode and falls back to `md`.
   */
  size?: KawaiSegmentedControlSize;
  /** New sizes, or changes to existing ones, merged field by field per level; missing fields come from `md`. */
  sizes?: Partial<Record<KawaiSegmentedControlSize, Partial<KawaiSegmentedControlSizeOptions>>>;
  /**
   * How much the segmented control moves: `none`, `subtle` or `expressive`; beats the shared
   * `motion` key at any level. See {@link KawaiMotion}.
   */
  motion?: KawaiMotion;
  /**
   * What the user feels on a phone; combines with the shared `haptics` key, which it beats at any
   * level. See {@link KawaiHaptics}.
   */
  haptics?: KawaiHaptics;
  label?: KawaiLabelDefaultsConfig;
  semantics?: KawaiSegmentedControlSemantics;
  arrowKeys?: KawaiSegmentedControlArrowKeys;
  /** E.g. `vertical` for every control in a side panel; an instance's own `orientation` still wins. */
  orientation?: KawaiSegmentedControlOrientation;
  optionAlign?: KawaiSegmentedControlOptionAlign;
}
