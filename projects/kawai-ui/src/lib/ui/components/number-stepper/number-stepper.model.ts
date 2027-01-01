import type { KawaiDeepPartial } from '../../../utils/options';
import type {
  KawaiLabelDefaultsConfig,
  KawaiLabelOptions,
} from '../../directives/label/label.model';
import type { KawaiHaptics } from '../../shared/haptics/haptics.model';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import type { KawaiVariantConfig, KawaiVariantLooks } from '../../shared/styling/styling.model';

/**
 * The text the stepper writes itself: the accessible names of its buttons. `{label}` is replaced
 * with the label text, so a translation can put it anywhere: `'{label} verringern'`. Translated
 * through `strings`, `numberStepper.strings` or the shared `strings` key of
 * `provideKawaiDefaults()`.
 */
export interface KawaiNumberStepperStrings {
  /** Accessible name of the − button. */
  decrease: string;
  /** Accessible name of the + button. */
  increase: string;
}

/**
 * The number stepper variants, for declaration merging: an app that adds its own in
 * `provideKawaiDefaults({ numberStepper: { variants } })` registers the names here, so templates and the
 * registry type-check them (see `KawaiButtonVariantRegistry`). Built in: `primary-hollow` (the
 * default), bordered, with primary-colored − and + buttons, and `glass`, a frosted, see-through
 * box in the text color, for a stepper over an image or a busy background.
 */
export interface KawaiNumberStepperVariantRegistry {
  'primary-hollow': true;
  glass: true;
}

/** A number stepper variant name: a built-in one or one an app registered in {@link KawaiNumberStepperVariantRegistry}. */
export type KawaiNumberStepperVariant = Extract<keyof KawaiNumberStepperVariantRegistry, string>;

/** The variants the library defines. */
export type KawaiNumberStepperBuiltInVariant = 'primary-hollow' | 'glass';

/** The − and + buttons in one state: their colors, and optional looks beyond them. */
export interface KawaiNumberStepperButtonColors extends KawaiVariantLooks {
  color: string;
}

/**
 * Every color of a number stepper variant, by part and state, and the optional looks (blur,
 * shadow, gradient border) of the box (top level) and the buttons. Values are CSS values,
 * normally `var(--kawai-sys-…)` references.
 */
export interface KawaiNumberStepperVariantValues extends KawaiVariantLooks {
  /** The box behind the field and the buttons. Left out: transparent. */
  background?: string;
  borderColor: string;
  focusRingColor: string;
  label: {
    color: string;
    disabled: {
      color: string;
    };
  };
  input: {
    color: string;
    disabled: {
      color: string;
    };
  };
  button: KawaiNumberStepperButtonColors & {
    hover: KawaiNumberStepperButtonColors & {
      background: string;
    };
    disabled: KawaiNumberStepperButtonColors;
  };
}

/**
 * A number stepper variant as `provideKawaiDefaults({ numberStepper: { variants } })` takes it: any values,
 * `extends` to start from another variant, `class` for a host class. See
 * {@link KawaiVariantConfig}.
 */
export type KawaiNumberStepperVariantConfig = KawaiVariantConfig<
  KawaiNumberStepperVariantValues,
  KawaiNumberStepperVariant
>;

/**
 * The number stepper sizes, for declaration merging (see {@link KawaiNumberStepperVariantRegistry}).
 * Built in: `sm`, `md` (the default) and `lg`, 24, 32 and 40px tall like the text field and the
 * button. `sm` may be smaller than the 24px pointer target WCAG 2.5.8 asks for (its − and +
 * buttons are narrower): using it is the app's choice.
 */
export interface KawaiNumberStepperSizeRegistry {
  sm: true;
  md: true;
  lg: true;
}

/** A number stepper size name: a built-in one or one an app registered in {@link KawaiNumberStepperSizeRegistry}. */
export type KawaiNumberStepperSize = Extract<keyof KawaiNumberStepperSizeRegistry, string>;

/** The sizes the library defines. */
export type KawaiNumberStepperBuiltInSize = 'sm' | 'md' | 'lg';

/**
 * What a number stepper size sets. Any CSS value, `var(...)` and `clamp()` included. They only become
 * fallbacks of the comp tokens, so an app's `--kawai-comp-number-stepper-*` still wins.
 */
export interface KawaiNumberStepperSizeOptions {
  /** The smallest height of the field and its buttons. */
  minSize: string;
  /** The font size of the field and its buttons. */
  fontSize: string;
  /** The outer corner radius. */
  radius: string;
  /** The padding at the field's start and end. */
  inputPaddingX: string;
  /** The padding at the start and end of the − and + buttons. */
  buttonPaddingX: string;
}

/** The stepper's configuration with every value filled in: the shape of its library defaults. */
export interface KawaiNumberStepperDefaults {
  variant: KawaiNumberStepperVariant;
  variants: Record<KawaiNumberStepperBuiltInVariant, KawaiNumberStepperVariantValues>;
  size: KawaiNumberStepperSize;
  sizes: Record<KawaiNumberStepperBuiltInSize, KawaiNumberStepperSizeOptions>;
  motion: KawaiMotion;
  haptics: KawaiHaptics;
  label: KawaiLabelOptions;
  strings: KawaiNumberStepperStrings;
}

/**
 * The `numberStepper` part of `provideKawaiDefaults()`. Same values as the inputs, minus content
 * (`label.text`). Anything left out comes from the level above.
 */
export interface KawaiNumberStepperDefaultsConfig {
  /** A name from `variants` at any level. An unknown name warns in dev mode and falls back to the default. */
  variant?: KawaiNumberStepperVariant;
  /** New variants, or changes to existing ones, merged value by value per level. See {@link KawaiNumberStepperVariantConfig}. */
  variants?: Partial<Record<KawaiNumberStepperVariant, KawaiNumberStepperVariantConfig>>;
  /**
   * A name from `sizes` at any level; beats the shared `size` key. An unknown name warns in dev
   * mode and falls back to `md`.
   */
  size?: KawaiNumberStepperSize;
  /** New sizes, or changes to existing ones, merged field by field per level; missing fields come from `md`. */
  sizes?: Partial<Record<KawaiNumberStepperSize, Partial<KawaiNumberStepperSizeOptions>>>;
  /**
   * How much the number stepper moves: `none`, `subtle` or `expressive`; beats the shared `motion`
   * key at any level. See {@link KawaiMotion}.
   */
  motion?: KawaiMotion;
  /**
   * What the user feels on a phone; combines with the shared `haptics` key, which it beats at any
   * level. See {@link KawaiHaptics}.
   */
  haptics?: KawaiHaptics;
  label?: KawaiLabelDefaultsConfig;
  /** Beats the shared `strings.numberStepper`, whichever level either is set at. */
  strings?: KawaiDeepPartial<KawaiNumberStepperStrings>;
}
