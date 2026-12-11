import type {
  KawaiLabelDefaultsConfig,
  KawaiLabelOptions,
} from '../../directives/label/label.model';
import type { KawaiVariantConfig } from '../../shared/styling/styling.model';

/** The native kinds of text field. Only `text` can grow; the others always scroll sideways. */
export type TextFieldType = 'text' | 'password' | 'email' | 'url' | 'tel' | 'search';

/** What text wider than the box does: scrolls sideways, or wraps while the field gets taller. */
export type TextFieldOverflowMode = 'scroll' | 'grow';

/** Options for the text field's `overflow`. Pass the mode alone as a shorthand. */
export interface TextFieldOverflowOptions {
  /** The shorthand: `overflow="grow"`. */
  mode: TextFieldOverflowMode;
  /** Height of an empty growing field, in lines. */
  minLines: number;
  /** The most lines it grows to; then it scrolls up and down. `null`: no limit. */
  maxLines: number | null;
}

/**
 * Where the hint or the error goes: in the bottom border, on one line, or below the box, wrapping.
 * More places may come later.
 */
export type TextFieldMessagePosition = 'border' | 'below';

/**
 * What happens at `maxLength`:
 * - `allow`: the text may be longer, and the field is then invalid.
 * - `stop`: nothing more can be typed, and pasted text is cut off (the native `maxlength`).
 */
export type TextFieldAtMaxLength = 'allow' | 'stop';

/** When the counter appears: after this many typed characters, or this share of `maxLength`. */
export type TextFieldCounter = number | `${number}%`;

/** What screen readers hear for the counter. `{count}` is replaced; worded to need no plural. */
export interface TextFieldCounterLabels {
  /** Up to the limit. */
  left: string;
  /** Over the limit. */
  over: string;
}

/** Texts of the show/hide password button. `{label}` is replaced with the label text. */
export interface TextFieldPasswordLabels {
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
 * One entry of `errors`, as Angular's forms hand it over. Signal Forms errors may carry a
 * `message`; reactive forms and `ngModel` give only the `kind`.
 */
export interface TextFieldError {
  readonly kind: string;
  readonly message?: string;
}

/** What the prefix and suffix templates get: `let-value`, `let-disabled="disabled"`. */
export interface TextFieldTemplateContext {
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
 * The text field variants, for declaration merging: an app that adds its own in
 * `provideKawaiDefaults({ textField: { variants } })` registers the names here, so templates and the
 * registry type-check them (see `KawaiButtonVariants`). Built in: `primary-hollow` (the default), an outlined field on the page's background.
 */
export interface KawaiTextFieldVariants {
  'primary-hollow': true;
}

/** A text field variant name: a built-in one or one an app registered in {@link KawaiTextFieldVariants}. */
export type TextFieldVariant = Extract<keyof KawaiTextFieldVariants, string>;

/** The variants the library defines. */
export type TextFieldBuiltInVariant = 'primary-hollow';

/**
 * Every color of a text field variant, by part and state. Values are CSS values, normally
 * `var(--kawai-sys-…)` references.
 */
export interface TextFieldVariantValues {
  color: string;
  background: string;
  borderColor: string;
  focusRingColor: string;
  hover: {
    borderColor: string;
  };
  readonly: {
    background: string;
  };
  error: {
    borderColor: string;
  };
  disabled: {
    color: string;
  };
  label: {
    color: string;
    disabled: {
      color: string;
    };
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
 * A text field variant as `provideKawaiDefaults({ textField: { variants } })` takes it: any values,
 * `extends` to start from another variant, `class` for a host class. See
 * {@link KawaiVariantConfig}.
 */
export type TextFieldVariantConfig = KawaiVariantConfig<TextFieldVariantValues, TextFieldVariant>;

/**
 * The text field sizes, for declaration merging (see {@link KawaiTextFieldVariants}). Built in: `sm`, `md` (the default) and `lg`, 24, 32 and 40px tall like the button. The label, hint, error and counter stay 12px at `sm` and `md`, 14px at `lg`.
 */
export interface KawaiTextFieldSizes {
  sm: true;
  md: true;
  lg: true;
}

/** A text field size name: a built-in one or one an app registered in {@link KawaiTextFieldSizes}. */
export type TextFieldSize = Extract<keyof KawaiTextFieldSizes, string>;

/** The sizes the library defines. */
export type TextFieldBuiltInSize = 'sm' | 'md' | 'lg';

/**
 * What a text field size sets. Any CSS value, `var(...)` and `clamp()` included. They only become
 * fallbacks of the comp tokens, so an app's `--kawai-comp-text-field-*` still wins.
 */
export interface TextFieldSizeOptions {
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
export interface TextFieldDefaults {
  variant: TextFieldVariant;
  variants: Record<TextFieldBuiltInVariant, TextFieldVariantValues>;
  size: TextFieldSize;
  sizes: Record<TextFieldBuiltInSize, TextFieldSizeOptions>;
  label: KawaiLabelOptions;
  /** Where the hint goes. */
  hintPosition: TextFieldMessagePosition;
  /** Where the error goes. In the border it takes the place of a hint there. */
  errorPosition: TextFieldMessagePosition;
  /** What text wider than the box does. */
  overflow: TextFieldOverflowOptions;
  /** What happens at `maxLength`. */
  atMaxLength: TextFieldAtMaxLength;
  /** When the counter appears, with a `maxLength`: `0` always, `null` never. */
  counter: TextFieldCounter | null;
  /** What screen readers hear for the counter. */
  counterLabels: TextFieldCounterLabels;
  /** Whether there is a clear button, shown while there is text that can be edited. */
  clearButton: boolean;
  /** Whether `type="password"` has a show/hide button. */
  passwordButton: boolean;
  /** Name of the clear button. `{label}` is replaced with the label text. */
  clearLabel: string;
  /** Texts of the show/hide password button. */
  passwordLabels: TextFieldPasswordLabels;
}

/**
 * The `textField` part of `provideKawaiDefaults()`. Same values as the inputs, minus content
 * (`label.text`, `hint`, `error`) and `lineBreaks`, which is set on the instance only. Anything
 * left out comes from the level above.
 */
export interface TextFieldDefaultsConfig {
  /** A name from `variants` at any level. An unknown name warns in dev mode and falls back to the default. */
  variant?: TextFieldVariant;
  /** New variants, or changes to existing ones, merged value by value per level. See {@link TextFieldVariantConfig}. */
  variants?: Partial<Record<TextFieldVariant, TextFieldVariantConfig>>;
  /**
   * A name from `sizes` at any level; beats the shared `size` key. An unknown name warns in dev
   * mode and falls back to `md`.
   */
  size?: TextFieldSize;
  /** New sizes, or changes to existing ones, merged field by field per level; missing fields come from `md`. */
  sizes?: Partial<Record<TextFieldSize, Partial<TextFieldSizeOptions>>>;
  label?: KawaiLabelDefaultsConfig;
  hintPosition?: TextFieldMessagePosition;
  errorPosition?: TextFieldMessagePosition;
  overflow?: TextFieldOverflowMode | Partial<TextFieldOverflowOptions>;
  atMaxLength?: TextFieldAtMaxLength;
  counter?: TextFieldCounter | null;
  counterLabels?: Partial<TextFieldCounterLabels>;
  clearButton?: boolean;
  passwordButton?: boolean;
  clearLabel?: string;
  passwordLabels?: Partial<TextFieldPasswordLabels>;
}
