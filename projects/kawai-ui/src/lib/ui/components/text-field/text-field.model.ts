import type { KawaiDeepPartial } from '../../../utils/options/options';
import type {
  KawaiLabelDefaultsConfig,
  KawaiLabelOptions,
} from '../../directives/label/label.model';
import type { KawaiDisabledStyle } from '../../shared/disabled/disabled.model';
import type {
  KawaiAppLookName,
  KawaiLook,
  KawaiLookAnyVariant,
  KawaiLookBuiltIn,
  KawaiLookVariant,
} from '../../shared/look/look.model';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import type { KawaiVariantConfig, KawaiVariantLooks } from '../../shared/styling/styling.model';

/** The native kinds of text field. Only `text` can grow; the others always scroll sideways. */
export type KawaiTextFieldType = 'text' | 'password' | 'email' | 'url' | 'tel' | 'search';

/** What text wider than the box does: scrolls sideways, or wraps while the field gets taller. */
export type KawaiTextFieldOverflowMode = 'scroll' | 'grow';

/** Options for the text field's `overflow`. Pass the mode alone as a shorthand. */
export interface KawaiTextFieldOverflowOptions {
  /** The shorthand: `overflow="grow"`. */
  mode: KawaiTextFieldOverflowMode;
  /** Height of an empty growing field, in lines. */
  minLines: number;
  /** The most lines it grows to; then it scrolls up and down. `null`: no limit. */
  maxLines: number | null;
}

/**
 * Where the hint or the error goes: in the bottom border, on one line, or below the box, wrapping.
 * More places may come later.
 */
export type KawaiTextFieldMessagePosition = 'border' | 'below';

/**
 * What happens at `maxLength`:
 * - `allow`: the text may be longer, and the field is then invalid.
 * - `stop`: nothing more can be typed, and pasted text is cut off (the native `maxlength`).
 */
export type KawaiTextFieldMaxLengthBehavior = 'allow' | 'stop';

/** When the counter appears: after this many typed characters, or this share of `maxLength`. */
export type KawaiTextFieldCounter = number | `${number}%`;

/** What screen readers hear for the counter. `{count}` is replaced; worded to need no plural. */
export interface KawaiTextFieldCounterStrings {
  /** Up to the limit. */
  left: string;
  /** Over the limit. */
  over: string;
}

/** Texts of the show/hide password button. `{label}` is replaced with the label text. */
export interface KawaiTextFieldPasswordStrings {
  /** Name of the button while the password is hidden. */
  show: string;
  /** Name of the button while the password is visible. */
  hide: string;
  /** Heard after it becomes visible. */
  shown: string;
  /** Heard after it is hidden with the button. */
  hidden: string;
}

/**
 * The text the text field writes itself. Translated through `strings`, `textField.strings` or the
 * shared `strings` key of `provideKawaiDefaults()`.
 */
export interface KawaiTextFieldStrings {
  /** Name of the clear button. `{label}` is replaced with the label text. */
  clear: string;
  /** What screen readers hear for the counter. */
  counter: KawaiTextFieldCounterStrings;
  /** Texts of the show/hide password button. */
  password: KawaiTextFieldPasswordStrings;
}

/**
 * One entry of `errors`, as Angular's forms hand it over. Signal Forms errors may carry a
 * `message`; reactive forms and `ngModel` give only the `kind`.
 */
export interface KawaiTextFieldError {
  readonly kind: string;
  readonly message?: string;
}

/** What the prefix and suffix templates get: `let-value`, `let-disabled="disabled"`. */
export interface KawaiTextFieldTemplateContext {
  /** The current text. */
  $implicit: string;
  /** The current text. */
  value: string;
  /** Whether the field is disabled, so a button in the template can follow it. */
  disabled: boolean;
  /** Whether the field is read-only. */
  readonly: boolean;
}

/**
 * The text field variants every built-in look has, for declaration merging. An app that adds one to
 * those looks registers its name here, so templates and `looks` in `provideKawaiDefaults()`
 * type-check it; a look of the app's own lists its variants itself (see {@link KawaiLookRegistry}).
 * Built in: `primary`, a box around the text.
 */
export interface KawaiTextFieldVariantRegistry {
  primary: true;
}

/** A text field variant's name: one the look has, the app's own look unless given. */
export type KawaiTextFieldVariant<Look = KawaiAppLookName> = KawaiLookVariant<'textField', Look>;

/** The variants the library defines, in each of its looks. */
export type KawaiTextFieldBuiltInVariant = 'primary';

/**
 * Every color of a text field variant, by part and state, and the optional looks of the frame
 * (top level). A `backdropFilter` blurs behind the box and behind each text in the border, which
 * then also gets the box's background. A `borderGradient` leaves the same gaps under those texts as
 * the border. Values are CSS values, normally `var(--kawai-sys-…)` references.
 */
export interface KawaiTextFieldVariantValues extends KawaiVariantLooks {
  color: string;
  background: string;
  borderColor: string;
  focusRingColor: string;
  hover: KawaiVariantLooks & {
    borderColor: string;
  };
  readonly: KawaiVariantLooks & {
    background: string;
    borderColor: string;
  };
  error: KawaiVariantLooks & {
    borderColor: string;
  };
  /** What is in the field also fades (`--kawai-sys-opacity-disabled`). */
  disabled: KawaiVariantLooks & {
    color: string;
    background: string;
    borderColor: string;
  };
  label: {
    color: string;
    /** The `*` of a required control. Left out: the default variant's, else the label's color. */
    requiredMarkColor?: string;
  };
  placeholder: {
    color: string;
  };
  prefix: {
    color: string;
  };
  suffix: {
    color: string;
  };
  button: {
    color: string;
    hover: {
      background: string;
      color: string;
    };
  };
  hint: {
    color: string;
  };
  errorText: {
    color: string;
  };
  counter: {
    color: string;
    error: {
      color: string;
    };
  };
}

/**
 * A text field variant as a look takes it (`looks` in `provideKawaiDefaults()`): any values,
 * `extends` to start from another variant, `class` for a host class. See
 * {@link KawaiVariantConfig}.
 */
export type KawaiTextFieldVariantConfig = KawaiVariantConfig<KawaiTextFieldVariantValues>;

/**
 * The text field sizes, for declaration merging (see {@link KawaiTextFieldVariantRegistry}). Built in: `sm`, `md` (the default) and `lg`, 24, 32 and 40px tall like the button. The label, hint, error and counter stay 12px at `sm` and `md`, 14px at `lg`.
 */
export interface KawaiTextFieldSizeRegistry {
  sm: true;
  md: true;
  lg: true;
}

/** A text field size name: a built-in one or one an app registered in {@link KawaiTextFieldSizeRegistry}. */
export type KawaiTextFieldSize = Extract<keyof KawaiTextFieldSizeRegistry, string>;

/** The sizes the library defines. */
export type KawaiTextFieldBuiltInSize = 'sm' | 'md' | 'lg';

/**
 * What a text field size sets. Any CSS value, `var(...)` and `clamp()` included. They only become
 * fallbacks of the comp tokens, so an app's `--kawai-comp-text-field-*` still wins.
 */
export interface KawaiTextFieldSizeOptions {
  /** The field's smallest height. */
  minSize: string;
  /** The padding at the field's start and end. */
  paddingX: string;
  /** The padding above and below the text. */
  paddingY: string;
  /** The typed text's font size. */
  fontSize: string;
  /** The corner radius. */
  radius: string;
  /** The label's font size. */
  labelFontSize: string;
  /** The hint's font size. */
  hintFontSize: string;
  /** The error message's font size. */
  errorFontSize: string;
  /** The character counter's font size. */
  counterFontSize: string;
}

/** The text field's configuration with every value filled in: the shape of its library defaults. */
export interface KawaiTextFieldDefaults {
  look: KawaiLook;
  variant: KawaiTextFieldBuiltInVariant;
  /** The built-in values by look, then by variant. */
  looks: Record<
    KawaiLookBuiltIn,
    Record<KawaiTextFieldBuiltInVariant, KawaiTextFieldVariantValues>
  >;
  size: KawaiTextFieldSize;
  sizes: Record<KawaiTextFieldBuiltInSize, KawaiTextFieldSizeOptions>;
  motion: KawaiMotion;
  disabledStyle: KawaiDisabledStyle;
  label: KawaiLabelOptions;
  /** Where the hint goes. */
  hintPosition: KawaiTextFieldMessagePosition;
  /** Where the error goes. In the border it takes the place of a hint there. */
  errorPosition: KawaiTextFieldMessagePosition;
  /** What text wider than the box does. */
  overflow: KawaiTextFieldOverflowOptions;
  /** What happens at `maxLength`. */
  maxLengthBehavior: KawaiTextFieldMaxLengthBehavior;
  /** When the counter appears, with a `maxLength`: `0` always, `null` never. */
  counter: KawaiTextFieldCounter | null;
  /** Whether there is a clear button, shown while there is text that can be edited. */
  clearButton: boolean;
  /** Whether `type="password"` has a show/hide button. */
  passwordButton: boolean;
  strings: KawaiTextFieldStrings;
}

/**
 * The `textField` part of `provideKawaiDefaults()`. Same values as the inputs, minus content
 * (`label.text`, `hint`, `error`) and `lineBreaks`, which is set on the instance only. Anything
 * left out comes from the level above.
 */
export interface KawaiTextFieldDefaultsConfig {
  /**
   * The look: `plain`, `raised`, `glass` or one of the app's own; beats the shared `look` key. An
   * unknown name warns in dev mode and falls back.
   */
  look?: KawaiLook;
  /** A variant the look has. An unknown name warns in dev mode and falls back to the default. */
  variant?: KawaiLookAnyVariant<'textField'>;
  /**
   * A name from `sizes` at any level; beats the shared `size` key. An unknown name warns in dev
   * mode and falls back to `md`.
   */
  size?: KawaiTextFieldSize;
  /** New sizes, or changes to existing ones, merged field by field per level; missing fields come from `md`. */
  sizes?: Partial<Record<KawaiTextFieldSize, Partial<KawaiTextFieldSizeOptions>>>;
  /**
   * How much the text field moves: `none`, `subtle` or `expressive`; beats the shared `motion`
   * key at any level. See {@link KawaiMotion}.
   */
  motion?: KawaiMotion;
  /**
   * What fades while it is disabled: `control`, or `all`, the label too; beats the shared
   * `disabledStyle` key at any level. See {@link KawaiDisabledStyle}.
   */
  disabledStyle?: KawaiDisabledStyle;
  label?: KawaiLabelDefaultsConfig;
  hintPosition?: KawaiTextFieldMessagePosition;
  errorPosition?: KawaiTextFieldMessagePosition;
  overflow?: KawaiTextFieldOverflowMode | Partial<KawaiTextFieldOverflowOptions>;
  maxLengthBehavior?: KawaiTextFieldMaxLengthBehavior;
  counter?: KawaiTextFieldCounter | null;
  clearButton?: boolean;
  passwordButton?: boolean;
  /** Beats the shared `strings.textField`, whichever level either is set at. */
  strings?: KawaiDeepPartial<KawaiTextFieldStrings>;
}
