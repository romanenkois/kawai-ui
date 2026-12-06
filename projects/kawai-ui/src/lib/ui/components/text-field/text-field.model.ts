import type {
  KawaiLabelDefaultsConfig,
  KawaiLabelOptions,
} from '../../directives/label/label.model';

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

/** The text field's configuration with every value filled in: the shape of its library defaults. */
export interface TextFieldDefaults {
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
