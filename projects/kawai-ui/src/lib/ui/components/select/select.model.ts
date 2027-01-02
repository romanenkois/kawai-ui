import type { KawaiDeepPartial } from '../../../utils/options/options';
import type {
  KawaiLabelDefaultsConfig,
  KawaiLabelOptions,
} from '../../directives/label/label.model';
import type {
  KawaiCheckboxBoxValues,
  KawaiCheckboxMarkValues,
} from '../../shared/checkbox/checkbox.model';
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
import type {
  KawaiPopupPositionOptions,
  KawaiPopupRender,
  KawaiPopupSide,
} from '../../shared/popup/popup.model';
import type {
  KawaiSelectCompare,
  KawaiSelectMessagePosition,
  KawaiSelectOptionMark,
  KawaiSelectOptionOverflow,
  KawaiSelectReadonlyOpen,
  KawaiSelectUnknownValue,
} from '../../shared/select/select.model';
import type { KawaiVariantConfig, KawaiVariantLooks } from '../../shared/styling/styling.model';

/** When the clear button is there: never, not on a `required` select, or `always`. */
export type KawaiSelectClearButton = boolean | 'always';

/** The text the select writes itself, for translation. `{label}` is the label text. */
export interface KawaiSelectStrings {
  /** Shown while nothing is chosen, without a `placeholder`. */
  placeholder: string;
  /** The clear button's name. */
  clear: string;
  /** Options are on their way: in the list, and heard. */
  loading: string;
  /** The list has no options: in it, and heard. */
  empty: string;
  /** Heard with the field while read-only: screen readers mostly don't say it by themselves. */
  readonly: string;
}

/**
 * The select variants every built-in look has, for declaration merging. An app that adds one to
 * those looks registers its name here, so templates and `looks` in `provideKawaiDefaults()`
 * type-check it; a look of the app's own lists its variants itself (see {@link KawaiLookRegistry}).
 * Built in: `primary`, a field like the text field's and a list below it.
 */
export interface KawaiSelectVariantRegistry {
  primary: true;
}

/** A select variant's name: one the look has, the app's own look unless given. */
export type KawaiSelectVariant<Look = KawaiAppLookName> = KawaiLookVariant<'select', Look>;

/** The variants the library defines, in each of its looks. */
export type KawaiSelectBuiltInVariant = 'primary';

/**
 * Every color of a select variant, and the optional looks (blur, shadow, gradient border) of its
 * field and its list's box. Values are CSS values, normally `var(--kawai-sys-…)` references.
 */
export interface KawaiSelectVariantValues extends KawaiVariantLooks {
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
  /** The arrow. */
  indicator: {
    color: string;
    disabled: {
      color: string;
    };
  };
  /** The clear button. */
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
  /** The popup's box. */
  list: KawaiVariantLooks & {
    /** What your own content in it inherits. */
    color: string;
    background: string;
    borderColor: string;
  };
  /** An option; `hover` is the one the mouse or the keyboard is on, `checked` the chosen one. */
  option: {
    color: string;
    background: string;
    hover: {
      background: string;
    };
    checked: {
      color: string;
      background: string;
      hover: {
        background: string;
      };
    };
    disabled: {
      color: string;
    };
  };
  /** "Loading" and "Nothing to choose from". */
  status: {
    color: string;
  };
  /** The check mark of `optionMark="check"`. */
  check: {
    color: string;
    disabled: {
      color: string;
    };
  };
  /**
   * The box of `optionMark="checkbox"`, as the checkbox's; `hover` is the active option's. The list
   * has no read-only or invalid look of its own.
   */
  box: Omit<KawaiCheckboxBoxValues, 'readonly' | 'hollow' | 'error'>;
  /** The check in that box. */
  mark: Omit<KawaiCheckboxMarkValues, 'readonly'>;
}

/**
 * A select variant as a look takes it (`looks` in `provideKawaiDefaults()`): any values,
 * `extends` to start from another variant, `class` for a host class. See
 * {@link KawaiVariantConfig}.
 */
export type KawaiSelectVariantConfig = KawaiVariantConfig<KawaiSelectVariantValues>;

/**
 * The select sizes, for declaration merging (see {@link KawaiSelectVariantRegistry}). Built in:
 * `sm`, `md` (the default) and `lg`, 24, 32 and 40px tall like the text field, with options as tall
 * as the field.
 */
export interface KawaiSelectSizeRegistry {
  sm: true;
  md: true;
  lg: true;
}

/** A select size name: a built-in one or one an app registered in {@link KawaiSelectSizeRegistry}. */
export type KawaiSelectSize = Extract<keyof KawaiSelectSizeRegistry, string>;

/** The sizes the library defines. */
export type KawaiSelectBuiltInSize = 'sm' | 'md' | 'lg';

/**
 * What a select size sets. Any CSS value, `var(...)` and `clamp()` included. They only become
 * fallbacks of the comp tokens, so an app's `--kawai-comp-select-*` still wins.
 */
export interface KawaiSelectSizeOptions {
  /** The field's smallest height. */
  minSize: string;
  /** The padding at the field's start and end. */
  paddingX: string;
  /** The padding above and below the choice. */
  paddingY: string;
  /** The font size of the choice and the options. */
  fontSize: string;
  /** The field's corner radius. */
  radius: string;
  /** The label's font size. */
  labelFontSize: string;
  /** The hint's font size. */
  hintFontSize: string;
  /** The error message's font size. */
  errorFontSize: string;
  /** An option's smallest height. */
  optionMinSize: string;
  /** The padding at an option's start and end. */
  optionPaddingX: string;
  /** The padding above and below an option's text. */
  optionPaddingY: string;
  /** The box of `optionMark="checkbox"`. */
  boxSize: string;
}

/** The select's configuration with every value filled in: the shape of its library defaults. */
export interface KawaiSelectDefaults {
  look: KawaiLook;
  variant: KawaiSelectBuiltInVariant;
  /** The built-in values by look, then by variant. */
  looks: Record<KawaiLookBuiltIn, Record<KawaiSelectBuiltInVariant, KawaiSelectVariantValues>>;
  size: KawaiSelectSize;
  sizes: Record<KawaiSelectBuiltInSize, KawaiSelectSizeOptions>;
  motion: KawaiMotion;
  disabledStyle: KawaiDisabledStyle;
  haptics: KawaiHaptics;
  label: KawaiLabelOptions;
  /** Where the hint goes. */
  hintPosition: KawaiSelectMessagePosition;
  /** Where the error goes. In the border it takes the place of a hint there. */
  errorPosition: KawaiSelectMessagePosition;
  /** When two values are the same one, without an `optionId`. */
  compare: KawaiSelectCompare;
  /** What shows for a chosen value no option is known for. */
  unknownValue: KawaiSelectUnknownValue;
  /** How the chosen option is marked in the list. */
  optionMark: KawaiSelectOptionMark;
  /** What option texts wider than the list do. */
  optionOverflow: KawaiSelectOptionOverflow;
  /** Whether a read-only select opens its list. */
  readonlyOpen: KawaiSelectReadonlyOpen;
  /** Whether there is a clear button. */
  clearButton: KawaiSelectClearButton;
  position: KawaiPopupPositionOptions;
  render: KawaiPopupRender;
  stopClicks: boolean;
  strings: KawaiSelectStrings;
}

/**
 * The `select` part of `provideKawaiDefaults()`. Same values as the inputs, minus state and content
 * (`label.text`, `placeholder`, `options` and what reads them). Anything left out comes from the
 * level above.
 */
export interface KawaiSelectDefaultsConfig {
  /**
   * The look: `plain`, `raised`, `glass` or one of the app's own; beats the shared `look` key. An
   * unknown name warns in dev mode and falls back.
   */
  look?: KawaiLook;
  /** A variant the look has. An unknown name warns in dev mode and falls back to the default. */
  variant?: KawaiLookAnyVariant<'select'>;
  /**
   * A name from `sizes` at any level; beats the shared `size` key. An unknown name warns in dev
   * mode and falls back to `md`.
   */
  size?: KawaiSelectSize;
  /** New sizes, or changes to existing ones, merged field by field per level; missing fields come from `md`. */
  sizes?: Partial<Record<KawaiSelectSize, Partial<KawaiSelectSizeOptions>>>;
  /**
   * How much the select moves: `none`, `subtle` or `expressive`; beats the shared `motion` key at
   * any level. See {@link KawaiMotion}.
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
  hintPosition?: KawaiSelectMessagePosition;
  errorPosition?: KawaiSelectMessagePosition;
  /** An app whose objects carry more than their identity sets its own rule once. */
  compare?: KawaiSelectCompare;
  unknownValue?: KawaiSelectUnknownValue;
  optionMark?: KawaiSelectOptionMark;
  optionOverflow?: KawaiSelectOptionOverflow;
  readonlyOpen?: KawaiSelectReadonlyOpen;
  clearButton?: KawaiSelectClearButton;
  position?: KawaiPopupSide | KawaiDeepPartial<KawaiPopupPositionOptions>;
  render?: KawaiPopupRender;
  stopClicks?: boolean;
  /** Beats the shared `strings.select`, whichever level either is set at. */
  strings?: KawaiDeepPartial<KawaiSelectStrings>;
}
