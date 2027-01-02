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
import type { KawaiSelectStrings } from '../select/select.model';

/** When the clear button is there: never, not on a `required` multi-select, or `always`. */
export type KawaiMultiSelectClearButton = boolean | 'always';

/**
 * What the clear button takes back: every choice whose option isn't disabled (`enabled`), or `all`
 * of them.
 */
export type KawaiMultiSelectClearScope = 'enabled' | 'all';

/**
 * Where a new choice goes in the value: at its end, in the order `chosen`, or where the list has it
 * (`options`), after which come the choices with no option loaded. A value set from outside is
 * reordered only by the next choice.
 */
export type KawaiMultiSelectValueOrder = 'chosen' | 'options';

/** At `maxLength`: choose no more, or go over it, which only a form's own rule says is invalid. */
export type KawaiMultiSelectMaxLengthBehavior = 'stop' | 'allow';

/** When the counter appears: with this many chosen, or this share of `maxLength`. */
export type KawaiMultiSelectCounter = number | `${number}%`;

/**
 * What "select all" acts on while a search leaves options out of the list: the ones `shown`, or
 * `all`, or `both`, a checkbox for each. The multi-select has no search of its own yet, so for now
 * all three are one checkbox for the options there are.
 */
export type KawaiMultiSelectSelectAll = 'shown' | 'all' | 'both';

/**
 * "Select all" where `maxLength` leaves no room for all: `fill` chooses the first ones up to the
 * limit, `disable` turns the checkbox off.
 */
export type KawaiMultiSelectSelectAllOverflow = 'fill' | 'disable';

/**
 * The text the multi-select writes itself, for translation: the select's, and what several choices
 * add. `{label}` is the label text.
 */
export interface KawaiMultiSelectStrings extends KawaiSelectStrings {
  /** The field once the chosen texts don't fit in it; `{count}` is how many are chosen. */
  selected: string;
  /** Between the chosen texts, in the field, its tooltip and what screen readers hear. */
  separator: string;
  /** What screen readers hear for the counter; `{count}` are chosen, `{max}` is `maxLength`. */
  counter: string;
  /**
   * Why no more options can be chosen, once `maxLength` are: in the tooltip of the others, and heard
   * with them. `{count}` are chosen, `{max}` is `maxLength`.
   */
  limit: string;
  /** The checkbox over the list (`selectAll`). */
  selectAll: string;
  /**
   * Why that checkbox is off when `maxLength`, which is `{max}`, leaves no room: for all options with
   * `selectAllOverflow="disable"`, or for any while there is also none it can take back.
   */
  selectAllLimit: string;
}

/** What `kawaiMultiSelectValue` gets. */
export interface KawaiMultiSelectValueContext<T> {
  /**
   * The chosen options, in the value's order, without the ones no option is known for (yet): count
   * `values`, not these. Never empty: with none known the field shows its own text.
   */
  $implicit: readonly T[];
  options: readonly T[];
  /** Every chosen value. */
  values: readonly unknown[];
  /** The chosen texts, with `strings.separator` between them. */
  text: string;
}

/**
 * The multi-select variants every built-in look has, for declaration merging. An app that adds one
 * to those looks registers its name here, so templates and `looks` in `provideKawaiDefaults()`
 * type-check it; a look of the app's own lists its variants itself (see {@link KawaiLookRegistry}).
 * Built in: `primary`, a field and a list like the select's.
 */
export interface KawaiMultiSelectVariantRegistry {
  primary: true;
}

/** A multi-select variant's name: one the look has, the app's own look unless given. */
export type KawaiMultiSelectVariant<Look = KawaiAppLookName> = KawaiLookVariant<
  'multiSelect',
  Look
>;

/** The variants the library defines, in each of its looks. */
export type KawaiMultiSelectBuiltInVariant = 'primary';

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
  /** How many are chosen, in the border; `error` is over `maxLength`. */
  counter: {
    color: string;
    error: {
      color: string;
    };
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
  box: Omit<KawaiCheckboxBoxValues, 'readonly' | 'hollow' | 'error'>;
  /** The check in that box. */
  mark: Omit<KawaiCheckboxMarkValues, 'readonly'>;
}

/**
 * A multi-select variant as a look takes it (`looks` in `provideKawaiDefaults()`): any values,
 * `extends` to start from another variant, `class` for a host class. See
 * {@link KawaiVariantConfig}.
 */
export type KawaiMultiSelectVariantConfig = KawaiVariantConfig<KawaiMultiSelectVariantValues>;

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
  /** The counter's font size. */
  counterFontSize: string;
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
  look: KawaiLook;
  variant: KawaiMultiSelectBuiltInVariant;
  /** The built-in values by look, then by variant. */
  looks: Record<
    KawaiLookBuiltIn,
    Record<KawaiMultiSelectBuiltInVariant, KawaiMultiSelectVariantValues>
  >;
  size: KawaiMultiSelectSize;
  sizes: Record<KawaiMultiSelectBuiltInSize, KawaiMultiSelectSizeOptions>;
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
  /** How the chosen options are marked in the list. */
  optionMark: KawaiSelectOptionMark;
  /** What option texts wider than the list do. */
  optionOverflow: KawaiSelectOptionOverflow;
  /** Whether a read-only multi-select opens its list. */
  readonlyOpen: KawaiSelectReadonlyOpen;
  /** Whether there is a clear button. */
  clearButton: KawaiMultiSelectClearButton;
  /** What the clear button takes back. */
  clearScope: KawaiMultiSelectClearScope;
  /** Where a new choice goes in the value. */
  valueOrder: KawaiMultiSelectValueOrder;
  /** What happens at `maxLength`. */
  maxLengthBehavior: KawaiMultiSelectMaxLengthBehavior;
  /** When the counter appears, with a `maxLength`: `0` always, `null` never. */
  counter: KawaiMultiSelectCounter | null;
  /** Whether a tooltip says why an option can't be chosen at `maxLength`. */
  limitTooltip: boolean;
  /** Whether there is a "select all" over the list, and what it acts on. */
  selectAll: boolean | KawaiMultiSelectSelectAll;
  /** What it does where `maxLength` leaves no room for all. */
  selectAllOverflow: KawaiMultiSelectSelectAllOverflow;
  position: KawaiPopupPositionOptions;
  render: KawaiPopupRender;
  stopClicks: boolean;
  strings: KawaiMultiSelectStrings;
}

/**
 * The `multiSelect` part of `provideKawaiDefaults()`. Same values as the inputs, minus state, content
 * (`label.text`, `placeholder`, `options` and what reads them) and the instance-only `multiple` and
 * `deselectable`. Anything left out comes from the level above.
 */
export interface KawaiMultiSelectDefaultsConfig {
  /**
   * The look: `plain`, `raised`, `glass` or one of the app's own; beats the shared `look` key. An
   * unknown name warns in dev mode and falls back.
   */
  look?: KawaiLook;
  /** A variant the look has. An unknown name warns in dev mode and falls back to the default. */
  variant?: KawaiLookAnyVariant<'multiSelect'>;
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
  clearButton?: KawaiMultiSelectClearButton;
  clearScope?: KawaiMultiSelectClearScope;
  valueOrder?: KawaiMultiSelectValueOrder;
  maxLengthBehavior?: KawaiMultiSelectMaxLengthBehavior;
  counter?: KawaiMultiSelectCounter | null;
  limitTooltip?: boolean;
  selectAll?: boolean | KawaiMultiSelectSelectAll;
  selectAllOverflow?: KawaiMultiSelectSelectAllOverflow;
  position?: KawaiPopupSide | KawaiDeepPartial<KawaiPopupPositionOptions>;
  render?: KawaiPopupRender;
  stopClicks?: boolean;
  /** Beats the shared `strings.multiSelect`, whichever level either is set at. */
  strings?: KawaiDeepPartial<KawaiMultiSelectStrings>;
}
