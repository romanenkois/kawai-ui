import type {
  KawaiLabelDefaultsConfig,
  KawaiLabelOptions,
} from '../../directives/label/label.model';
import type { KawaiVariantConfig } from '../../shared/styling/styling.model';

/** One option of a segmented control. */
export interface SegmentedOption<T extends string> {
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
export type SegmentedControlSemantics = 'toggle' | 'radio';

/**
 * What the arrow keys do, in either `semantics`:
 * - `select` (default): move to the neighbouring option and select it, skipping disabled
 *   options, as in a native radio group. They never clear the value.
 * - `focus`: only move focus; Enter or Space selects.
 *
 * While the whole control is disabled, they only move focus.
 */
export type SegmentedControlArrowKeys = 'select' | 'focus';

/**
 * How the options are laid out:
 * - `horizontal` (default): in a row.
 * - `vertical`: in a column, one option under the other. Up and Down move between options in
 *   either `semantics`; Left and Right only with `radio`, as in a row Up and Down only do.
 */
export type SegmentedControlOrientation = 'horizontal' | 'vertical';

/**
 * Where each option's text sits within the option: `start`, `center` or `end` (`start` is the
 * left in left-to-right layouts and the right in right-to-left ones).
 */
export type SegmentedControlOptionAlign = 'start' | 'center' | 'end';

/**
 * The segmented control variants, for declaration merging: an app that adds its own in
 * `provideKawaiDefaults({ segmentedControl: { variants } })` registers the names here, so templates and the
 * registry type-check them (see `KawaiButtonVariants`). Built in: `tertiary` (the default), a bordered group of primary-colored options, the checked one filled with the neutral hover surface and bold.
 */
export interface KawaiSegmentedControlVariants {
  tertiary: true;
}

/** A segmented control variant name: a built-in one or one an app registered in {@link KawaiSegmentedControlVariants}. */
export type SegmentedControlVariant = Extract<keyof KawaiSegmentedControlVariants, string>;

/** The variants the library defines. */
export type SegmentedControlBuiltInVariant = 'tertiary';

/**
 * Every color of a segmented control variant, by part and state. Values are CSS values, normally
 * `var(--kawai-sys-…)` references.
 */
export interface SegmentedControlVariantValues {
  borderColor: string;
  focusRingColor: string;
  label: {
    color: string;
    disabled: {
      color: string;
    };
  };
  option: {
    color: string;
    hover: {
      background: string;
      color: string;
    };
    checked: {
      background: string;
      color: string;
      fontWeight: string;
    };
    disabled: {
      color: string;
    };
  };
}

/**
 * A segmented control variant as `provideKawaiDefaults({ segmentedControl: { variants } })` takes it: any values,
 * `extends` to start from another variant, `class` for a host class. See
 * {@link KawaiVariantConfig}.
 */
export type SegmentedControlVariantConfig = KawaiVariantConfig<
  SegmentedControlVariantValues,
  SegmentedControlVariant
>;

/**
 * The segmented control sizes, for declaration merging (see {@link KawaiSegmentedControlVariants}). Built in: `sm`, `md` (the default, today's look) and `lg`. `sm` may be smaller than the 24px pointer target WCAG 2.5.8 asks for: using it is the app's choice.
 */
export interface KawaiSegmentedControlSizes {
  sm: true;
  md: true;
  lg: true;
}

/** A segmented control size name: a built-in one or one an app registered in {@link KawaiSegmentedControlSizes}. */
export type SegmentedControlSize = Extract<keyof KawaiSegmentedControlSizes, string>;

/** The sizes the library defines. */
export type SegmentedControlBuiltInSize = 'sm' | 'md' | 'lg';

/**
 * What a segmented control size sets. Any CSS value, `var(...)` and `clamp()` included. They only become
 * fallbacks of the comp tokens, so an app's `--kawai-comp-segmented-control-*` still wins.
 */
export interface SegmentedControlSizeOptions {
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
export interface SegmentedControlDefaults {
  variant: SegmentedControlVariant;
  variants: Record<SegmentedControlBuiltInVariant, SegmentedControlVariantValues>;
  size: SegmentedControlSize;
  sizes: Record<SegmentedControlBuiltInSize, SegmentedControlSizeOptions>;
  label: KawaiLabelOptions;
  semantics: SegmentedControlSemantics;
  arrowKeys: SegmentedControlArrowKeys;
  optionAlign: SegmentedControlOptionAlign;
}

/**
 * The `segmentedControl` part of `provideKawaiDefaults()`. Same values as the inputs, minus
 * content (`label.text`) and the instance-only `deselectable` and `orientation`. Anything left
 * out comes from the level above.
 */
export interface SegmentedControlDefaultsConfig {
  /** A name from `variants` at any level. An unknown name warns in dev mode and falls back to the default. */
  variant?: SegmentedControlVariant;
  /** New variants, or changes to existing ones, merged value by value per level. See {@link SegmentedControlVariantConfig}. */
  variants?: Partial<Record<SegmentedControlVariant, SegmentedControlVariantConfig>>;
  /**
   * A name from `sizes` at any level; beats the shared `size` key. An unknown name warns in dev
   * mode and falls back to `md`.
   */
  size?: SegmentedControlSize;
  /** New sizes, or changes to existing ones, merged field by field per level; missing fields come from `md`. */
  sizes?: Partial<Record<SegmentedControlSize, Partial<SegmentedControlSizeOptions>>>;
  label?: KawaiLabelDefaultsConfig;
  semantics?: SegmentedControlSemantics;
  arrowKeys?: SegmentedControlArrowKeys;
  optionAlign?: SegmentedControlOptionAlign;
}
