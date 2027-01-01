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
import type { KawaiVariantConfig } from '../../shared/styling/styling.model';

/**
 * How a read-only checkbox stands apart from one that can be used:
 * - `locked` (the default): a flat gray box with no outline, its mark in the text color.
 * - `hollow`: no fill, the mark and the outline in the checked color; an empty one has a dashed
 *   outline.
 */
export type KawaiCheckboxReadonlyStyle = 'locked' | 'hollow';

/** What the box shows a mark for: `value` is on, or "some chosen". */
export type KawaiCheckboxMarkState = 'checked' | 'indeterminate';

/** What the mark's template gets: `let-state`, or `let-state="state"`. */
export interface KawaiCheckboxMarkContext {
  $implicit: KawaiCheckboxMarkState;
  state: KawaiCheckboxMarkState;
}

/**
 * One entry of `errors`, as Angular's forms hand it over. Signal Forms errors may carry a
 * `message`; reactive forms and `ngModel` give only the `kind`.
 */
export interface KawaiCheckboxError {
  readonly kind: string;
  readonly message?: string;
}

/**
 * The checkbox variants every built-in look has, for declaration merging. An app that adds one to
 * those looks registers its name here, so templates and `looks` in `provideKawaiDefaults()`
 * type-check it; a look of the app's own lists its variants itself (see {@link KawaiLookRegistry}).
 * Built in: `primary`, a box that fills with the primary color when on.
 */
export interface KawaiCheckboxVariantRegistry {
  primary: true;
}

/** A checkbox variant's name: one the look has, the app's own look unless given. */
export type KawaiCheckboxVariant<Look = KawaiAppLookName> = KawaiLookVariant<'checkbox', Look>;

/** The variants the library defines, in each of its looks. */
export type KawaiCheckboxBuiltInVariant = 'primary';

/**
 * Every color of a checkbox variant, by part and state, and the optional looks (blur, shadow,
 * gradient border) of the box. "Some chosen" takes the `checked` values. Values are CSS values,
 * normally `var(--kawai-sys-…)` references.
 */
export interface KawaiCheckboxVariantValues {
  focusRingColor: string;
  box: KawaiCheckboxBoxValues;
  mark: KawaiCheckboxMarkValues;
  label: {
    color: string;
    /** The `*` of a required control. Left out: the default variant's, else the label's color. */
    requiredMarkColor?: string;
  };
  hint: {
    color: string;
  };
  errorText: {
    color: string;
  };
}

/**
 * A checkbox variant as a look takes it (`looks` in `provideKawaiDefaults()`): any values,
 * `extends` to start from another variant, `class` for a host class. See
 * {@link KawaiVariantConfig}.
 */
export type KawaiCheckboxVariantConfig = KawaiVariantConfig<KawaiCheckboxVariantValues>;

/**
 * The checkbox sizes, for declaration merging (see {@link KawaiCheckboxVariantRegistry}). Built in:
 * `sm`, `md` (the default) and `lg`, with boxes of 16, 20 and 24px. `sm` is smaller than the 24px
 * pointer target WCAG 2.5.8 asks for: using it is the app's choice.
 */
export interface KawaiCheckboxSizeRegistry {
  sm: true;
  md: true;
  lg: true;
}

/** A checkbox size name: a built-in one or one an app registered in {@link KawaiCheckboxSizeRegistry}. */
export type KawaiCheckboxSize = Extract<keyof KawaiCheckboxSizeRegistry, string>;

/** The sizes the library defines. */
export type KawaiCheckboxBuiltInSize = 'sm' | 'md' | 'lg';

/**
 * What a checkbox size sets. Any CSS value, `var(...)` and `clamp()` included. They only become
 * fallbacks of the comp tokens, so an app's `--kawai-comp-checkbox-*` still wins.
 */
export interface KawaiCheckboxSizeOptions {
  /** The box's width and height; the mark follows. */
  boxSize: string;
  /** The smallest width and height of the area around the box that takes clicks. */
  minSize: string;
  /** The label's font size. */
  labelFontSize: string;
  /** The hint's font size. */
  hintFontSize: string;
  /** The error message's font size. */
  errorFontSize: string;
}

/** The checkbox's configuration with every value filled in: the shape of its library defaults. */
export interface KawaiCheckboxDefaults {
  look: KawaiLook;
  variant: KawaiCheckboxBuiltInVariant;
  /** The built-in values by look, then by variant. */
  looks: Record<KawaiLookBuiltIn, Record<KawaiCheckboxBuiltInVariant, KawaiCheckboxVariantValues>>;
  size: KawaiCheckboxSize;
  sizes: Record<KawaiCheckboxBuiltInSize, KawaiCheckboxSizeOptions>;
  motion: KawaiMotion;
  disabledStyle: KawaiDisabledStyle;
  haptics: KawaiHaptics;
  label: KawaiLabelOptions;
  /** How a read-only checkbox stands apart from one that can be used. */
  readonlyStyle: KawaiCheckboxReadonlyStyle;
}

/**
 * The `checkbox` part of `provideKawaiDefaults()`. Same values as the inputs, minus content
 * (`label.text`). Anything left out comes from the level above.
 */
export interface KawaiCheckboxDefaultsConfig {
  /**
   * The look: `plain`, `raised`, `glass` or one of the app's own; beats the shared `look` key. An
   * unknown name warns in dev mode and falls back.
   */
  look?: KawaiLook;
  /** A variant the look has. An unknown name warns in dev mode and falls back to the default. */
  variant?: KawaiLookAnyVariant<'checkbox'>;
  /**
   * A name from `sizes` at any level; beats the shared `size` key. An unknown name warns in dev
   * mode and falls back to `md`.
   */
  size?: KawaiCheckboxSize;
  /** New sizes, or changes to existing ones, merged field by field per level; missing fields come from `md`. */
  sizes?: Partial<Record<KawaiCheckboxSize, Partial<KawaiCheckboxSizeOptions>>>;
  /**
   * How much the checkbox moves: `none`, `subtle` or `expressive`; beats the shared `motion`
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
  /** Beats the shared `label` key, whichever level either is set at; that one moves this label too. */
  label?: KawaiLabelDefaultsConfig;
  readonlyStyle?: KawaiCheckboxReadonlyStyle;
}
