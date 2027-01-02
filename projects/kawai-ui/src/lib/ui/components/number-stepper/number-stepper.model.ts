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
 * The number stepper variants every built-in look has, for declaration merging. An app that adds
 * one to those looks registers its name here, so templates and `looks` in `provideKawaiDefaults()`
 * type-check it; a look of the app's own lists its variants itself (see {@link KawaiLookRegistry}).
 * Built in: `primary`, one box around the value and its − and + buttons.
 */
export interface KawaiNumberStepperVariantRegistry {
  primary: true;
}

/** A number stepper variant's name: one the look has, the app's own look unless given. */
export type KawaiNumberStepperVariant<Look = KawaiAppLookName> = KawaiLookVariant<
  'numberStepper',
  Look
>;

/** The variants the library defines, in each of its looks. */
export type KawaiNumberStepperBuiltInVariant = 'primary';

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
  readonly: KawaiVariantLooks & {
    background?: string;
    borderColor: string;
  };
  /** The value and the signs also fade (`--kawai-sys-opacity-disabled`). */
  disabled: KawaiVariantLooks & {
    background?: string;
    borderColor: string;
  };
  focusRingColor: string;
  label: {
    color: string;
    /** The `*` of a required control. Left out: the default variant's, else the label's color. */
    requiredMarkColor?: string;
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
 * A number stepper variant as a look takes it (`looks` in `provideKawaiDefaults()`): any values,
 * `extends` to start from another variant, `class` for a host class. See
 * {@link KawaiVariantConfig}.
 */
export type KawaiNumberStepperVariantConfig = KawaiVariantConfig<KawaiNumberStepperVariantValues>;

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
  look: KawaiLook;
  variant: KawaiNumberStepperBuiltInVariant;
  /** The built-in values by look, then by variant. */
  looks: Record<
    KawaiLookBuiltIn,
    Record<KawaiNumberStepperBuiltInVariant, KawaiNumberStepperVariantValues>
  >;
  size: KawaiNumberStepperSize;
  sizes: Record<KawaiNumberStepperBuiltInSize, KawaiNumberStepperSizeOptions>;
  motion: KawaiMotion;
  disabledStyle: KawaiDisabledStyle;
  haptics: KawaiHaptics;
  label: KawaiLabelOptions;
  strings: KawaiNumberStepperStrings;
}

/**
 * The `numberStepper` part of `provideKawaiDefaults()`. Same values as the inputs, minus content
 * (`label.text`). Anything left out comes from the level above.
 */
export interface KawaiNumberStepperDefaultsConfig {
  /**
   * The look: `plain`, `raised`, `glass` or one of the app's own; beats the shared `look` key. An
   * unknown name warns in dev mode and falls back.
   */
  look?: KawaiLook;
  /** A variant the look has. An unknown name warns in dev mode and falls back to the default. */
  variant?: KawaiLookAnyVariant<'numberStepper'>;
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
   * What fades while it is disabled: `control`, or `all`, the label too; beats the shared
   * `disabledStyle` key at any level. See {@link KawaiDisabledStyle}.
   */
  disabledStyle?: KawaiDisabledStyle;
  /**
   * What the user feels on a phone; combines with the shared `haptics` key, which it beats at any
   * level. See {@link KawaiHaptics}.
   */
  haptics?: KawaiHaptics;
  label?: KawaiLabelDefaultsConfig;
  /** Beats the shared `strings.numberStepper`, whichever level either is set at. */
  strings?: KawaiDeepPartial<KawaiNumberStepperStrings>;
}
