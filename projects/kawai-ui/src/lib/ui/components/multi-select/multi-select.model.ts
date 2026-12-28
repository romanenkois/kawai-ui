import type { KawaiDeepPartial } from '../../../utils/options';
import type {
  KawaiLabelDefaultsConfig,
  KawaiLabelOptions,
} from '../../directives/label/label.model';
import type {
  KawaiCheckboxBoxValues,
  KawaiCheckboxMarkValues,
} from '../../shared/checkbox/checkbox.model';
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

/** When the clear button is there: never, not on a `required` multi-select, or `always`. */
export type KawaiMultiSelectClearButton = boolean | 'always';

/** The text the multi-select writes itself, for translation. `{label}` is the label text. */
export interface KawaiMultiSelectStrings {
  /** Shown while nothing is chosen, without a `placeholder`. */
  placeholder: string;
  /** The clear button's name. */
  clear: string;
  /** Options are on their way: in the list, and heard. */
  loading: string;
  /** The list has no options: in it, and heard. */
  empty: string;
  /** The field with more chosen than `maxShown`; `{count}` is how many. */
  count: string;
  /** Heard in the list once `maxLength` are chosen; `{count}` is that limit. */
  limit: string;
  /** Heard with the field while read-only: screen readers mostly don't say it by themselves. */
  readonly: string;
}

/** What `kawaiMultiSelectValue` gets. */
export interface KawaiMultiSelectValueContext<T> {
  /** The chosen options, in the order they were chosen, without the ones no option is known for. */
  $implicit: readonly T[];
  options: readonly T[];
  /** Every chosen value. */
  values: readonly unknown[];
  /** What the field shows without a template: the options' texts, or how many (`maxShown`). */
  text: string;
}

/**
 * The multi-select variants, for declaration merging: an app that adds its own in
 * `provideKawaiDefaults({ multiSelect: { variants } })` registers the names here, so templates and the
 * registry type-check them (see `KawaiButtonVariantRegistry`). Built in: `primary-hollow` (the
 * default), outlined like the text field, and `glass`, a frosted, see-through field and list.
 */
export interface KawaiMultiSelectVariantRegistry {
  'primary-hollow': true;
  glass: true;
}

/** A multi-select variant name: a built-in one or one an app registered in {@link KawaiMultiSelectVariantRegistry}. */
export type KawaiMultiSelectVariant = Extract<keyof KawaiMultiSelectVariantRegistry, string>;

/** The variants the library defines. */
export type KawaiMultiSelectBuiltInVariant = 'primary-hollow' | 'glass';

/**
 * Every color of a multi-select variant, and the optional looks (blur, shadow, gradient border) of its
 * field and its list's box. Values are CSS values, normally `var(--kawai-sys-…)` references.
 */
export interface KawaiMultiSelectVariantValues extends KawaiVariantLooks {
  color: string;
  background: string;
  borderColor: string;
  focusRingColor: string;
  hover: KawaiVariantLooks & {
    borderColor: string;
  };
  readonly: KawaiVariantLooks & {
    background: string;
  };
  error: KawaiVariantLooks & {
    borderColor: string;
  };
  disabled: KawaiVariantLooks & {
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
  /** An option; `hover` is the one the mouse or the keyboard is on, `checked` a chosen one. */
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
  box: Omit<KawaiCheckboxBoxValues, 'readonly' | 'error'>;
  /** The check in that box. */
  mark: KawaiCheckboxMarkValues;
}

/**
 * A multi-select variant as `provideKawaiDefaults({ multiSelect: { variants } })` takes it: any values,
 * `extends` to start from another variant, `class` for a host class. See
 * {@link KawaiVariantConfig}.
 */
export type KawaiMultiSelectVariantConfig = KawaiVariantConfig<
  KawaiMultiSelectVariantValues,
  KawaiMultiSelectVariant
>;

/**
 * The multi-select sizes, for declaration merging (see {@link KawaiMultiSelectVariantRegistry}). Built in:
 * `sm`, `md` (the default) and `lg`, 24, 32 and 40px tall like the text field, with options as tall
 * as the field.
 */
export interface KawaiMultiSelectSizeRegistry {
  sm: true;
  md: true;
  lg: true;
}

/** A multi-select size name: a built-in one or one an app registered in {@link KawaiMultiSelectSizeRegistry}. */
export type KawaiMultiSelectSize = Extract<keyof KawaiMultiSelectSizeRegistry, string>;

/** The sizes the library defines. */
export type KawaiMultiSelectBuiltInSize = 'sm' | 'md' | 'lg';

/**
 * What a multi-select size sets. Any CSS value, `var(...)` and `clamp()` included. They only become
 * fallbacks of the comp tokens, so an app's `--kawai-comp-multi-select-*` still wins.
 */
export interface KawaiMultiSelectSizeOptions {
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

/** The multi-select's configuration with every value filled in: the shape of its library defaults. */
export interface KawaiMultiSelectDefaults {
  variant: KawaiMultiSelectVariant;
  variants: Record<KawaiMultiSelectBuiltInVariant, KawaiMultiSelectVariantValues>;
  size: KawaiMultiSelectSize;
  sizes: Record<KawaiMultiSelectBuiltInSize, KawaiMultiSelectSizeOptions>;
  motion: KawaiMotion;
  label: KawaiLabelOptions;
  /** Where the hint goes. */
  hintPosition: KawaiSelectMessagePosition;
  /** Where the error goes. In the border it takes the place of a hint there. */
  errorPosition: KawaiSelectMessagePosition;
  /** When two values are the same one, without an `optionId`. */
  compare: KawaiSelectCompare;
  /** What shows for a chosen value no option is known for. */
  unknownValue: KawaiSelectUnknownValue;
  /** How the chosen options are marked in the list. */
  optionMark: KawaiSelectOptionMark;
  /** What option texts wider than the list do. */
  optionOverflow: KawaiSelectOptionOverflow;
  /** The most chosen texts the field shows before it counts them; `null` never counts. */
  maxShown: number | null;
  /** Whether a read-only multi-select opens its list. */
  readonlyOpen: KawaiSelectReadonlyOpen;
  /** Whether there is a clear button. */
  clearButton: KawaiMultiSelectClearButton;
  position: KawaiPopupPositionOptions;
  render: KawaiPopupRender;
  stopClicks: boolean;
  strings: KawaiMultiSelectStrings;
}

/**
 * The `multiSelect` part of `provideKawaiDefaults()`. Same values as the inputs, minus state and content
 * (`label.text`, `placeholder`, `options` and what reads them). Anything left out comes from the
 * level above.
 */
export interface KawaiMultiSelectDefaultsConfig {
  /** A name from `variants` at any level. An unknown name warns in dev mode and falls back to the default. */
  variant?: KawaiMultiSelectVariant;
  /** New variants, or changes to existing ones, merged value by value per level. See {@link KawaiMultiSelectVariantConfig}. */
  variants?: Partial<Record<KawaiMultiSelectVariant, KawaiMultiSelectVariantConfig>>;
  /**
   * A name from `sizes` at any level; beats the shared `size` key. An unknown name warns in dev
   * mode and falls back to `md`.
   */
  size?: KawaiMultiSelectSize;
  /** New sizes, or changes to existing ones, merged field by field per level; missing fields come from `md`. */
  sizes?: Partial<Record<KawaiMultiSelectSize, Partial<KawaiMultiSelectSizeOptions>>>;
  /**
   * How much the multi-select moves: `none`, `subtle` or `expressive`; beats the shared `motion` key at
   * any level. See {@link KawaiMotion}.
   */
  motion?: KawaiMotion;
  label?: KawaiLabelDefaultsConfig;
  hintPosition?: KawaiSelectMessagePosition;
  errorPosition?: KawaiSelectMessagePosition;
  /** An app whose objects carry more than their identity sets its own rule once. */
  compare?: KawaiSelectCompare;
  unknownValue?: KawaiSelectUnknownValue;
  optionMark?: KawaiSelectOptionMark;
  optionOverflow?: KawaiSelectOptionOverflow;
  /** `null` always shows the texts. */
  maxShown?: number | null;
  readonlyOpen?: KawaiSelectReadonlyOpen;
  clearButton?: KawaiMultiSelectClearButton;
  position?: KawaiPopupSide | KawaiDeepPartial<KawaiPopupPositionOptions>;
  render?: KawaiPopupRender;
  stopClicks?: boolean;
  /** Beats the shared `strings.multiSelect`, whichever level either is set at. */
  strings?: KawaiDeepPartial<KawaiMultiSelectStrings>;
}
