import type {
  KawaiLabelDefaultsConfig,
  KawaiLabelOptions,
} from '../../directives/label/label.model';
import type { KawaiVariantConfig } from '../../shared/styling/styling.model';

/**
 * The number stepper variants, for declaration merging: an app that adds its own in
 * `provideKawaiDefaults({ numberStepper: { variants } })` registers the names here, so templates and the
 * registry type-check them (see `KawaiButtonVariants`). Built in: `primary-hollow` (the default), bordered, with primary-colored − and + buttons.
 */
export interface KawaiNumberStepperVariants {
  'primary-hollow': true;
}

/** A number stepper variant name: a built-in one or one an app registered in {@link KawaiNumberStepperVariants}. */
export type NumberStepperVariant = Extract<keyof KawaiNumberStepperVariants, string>;

/** The variants the library defines. */
export type NumberStepperBuiltInVariant = 'primary-hollow';

/**
 * Every color of a number stepper variant, by part and state. Values are CSS values, normally
 * `var(--kawai-sys-…)` references.
 */
export interface NumberStepperVariantValues {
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
  button: {
    color: string;
    hover: {
      background: string;
      color: string;
    };
    disabled: {
      color: string;
    };
  };
}

/**
 * A number stepper variant as `provideKawaiDefaults({ numberStepper: { variants } })` takes it: any values,
 * `extends` to start from another variant, `class` for a host class. See
 * {@link KawaiVariantConfig}.
 */
export type NumberStepperVariantConfig = KawaiVariantConfig<
  NumberStepperVariantValues,
  NumberStepperVariant
>;

/**
 * The number stepper sizes, for declaration merging (see {@link KawaiNumberStepperVariants}).
 * Built in: `sm`, `md` (the default) and `lg`, 24, 32 and 40px tall like the text field and the
 * button. `sm` may be smaller than the 24px pointer target WCAG 2.5.8 asks for (its − and +
 * buttons are narrower): using it is the app's choice.
 */
export interface KawaiNumberStepperSizes {
  sm: true;
  md: true;
  lg: true;
}

/** A number stepper size name: a built-in one or one an app registered in {@link KawaiNumberStepperSizes}. */
export type NumberStepperSize = Extract<keyof KawaiNumberStepperSizes, string>;

/** The sizes the library defines. */
export type NumberStepperBuiltInSize = 'sm' | 'md' | 'lg';

/**
 * What a number stepper size sets. Any CSS value, `var(...)` and `clamp()` included. They only become
 * fallbacks of the comp tokens, so an app's `--kawai-comp-number-stepper-*` still wins.
 */
export interface NumberStepperSizeOptions {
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
export interface NumberStepperDefaults {
  variant: NumberStepperVariant;
  variants: Record<NumberStepperBuiltInVariant, NumberStepperVariantValues>;
  size: NumberStepperSize;
  sizes: Record<NumberStepperBuiltInSize, NumberStepperSizeOptions>;
  label: KawaiLabelOptions;
  /**
   * Accessible name of the − button. `{label}` is replaced with the label text, so a
   * translation can put it anywhere: `'{label} verringern'`.
   */
  decreaseLabel: string;
  /** Accessible name of the + button. `{label}` is replaced with the label text. */
  increaseLabel: string;
}

/**
 * The `numberStepper` part of `provideKawaiDefaults()`. Same values as the inputs, minus content
 * (`label.text`). Anything left out comes from the level above.
 */
export interface NumberStepperDefaultsConfig {
  /** A name from `variants` at any level. An unknown name warns in dev mode and falls back to the default. */
  variant?: NumberStepperVariant;
  /** New variants, or changes to existing ones, merged value by value per level. See {@link NumberStepperVariantConfig}. */
  variants?: Partial<Record<NumberStepperVariant, NumberStepperVariantConfig>>;
  /**
   * A name from `sizes` at any level; beats the shared `size` key. An unknown name warns in dev
   * mode and falls back to `md`.
   */
  size?: NumberStepperSize;
  /** New sizes, or changes to existing ones, merged field by field per level; missing fields come from `md`. */
  sizes?: Partial<Record<NumberStepperSize, Partial<NumberStepperSizeOptions>>>;
  label?: KawaiLabelDefaultsConfig;
  decreaseLabel?: string;
  increaseLabel?: string;
}
