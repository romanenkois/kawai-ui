import type {
  KawaiLabelDefaultsConfig,
  KawaiLabelOptions,
} from '../../directives/label/label.model';
import type {
  KawaiCheckboxBoxValues,
  KawaiCheckboxFilledBoxValues,
  KawaiCheckboxMarkValues,
} from '../../shared/checkbox/checkbox.model';
import type { KawaiHaptics } from '../../shared/haptics/haptics.model';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import type { KawaiVariantConfig } from '../../shared/styling/styling.model';

/**
 * How a read-only checkbox stands apart from one that can be used:
 * - `hollow`: no fill, the mark in the checked color; an empty one has a dashed border. Every
 *   other checkbox looks as usual.
 * - `filled`: every other empty box gets a faint fill, so the read-only one is the only outlined
 *   box; its mark is as with `hollow`.
 */
export type KawaiCheckboxReadonlyStyle = 'hollow' | 'filled';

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
 * The checkbox variants, for declaration merging: an app that adds its own in
 * `provideKawaiDefaults({ checkbox: { variants } })` registers the names here, so templates and the
 * registry type-check them (see `KawaiButtonVariantRegistry`). Built in: `primary` (the default),
 * an outlined box that fills with the primary color when on, and `glass`, a frosted, see-through
 * box that still fills with the primary color when on, for a checkbox over an image or a busy
 * background.
 */
export interface KawaiCheckboxVariantRegistry {
  primary: true;
  glass: true;
}

/** A checkbox variant name: a built-in one or one an app registered in {@link KawaiCheckboxVariantRegistry}. */
export type KawaiCheckboxVariant = Extract<keyof KawaiCheckboxVariantRegistry, string>;

/** The variants the library defines. */
export type KawaiCheckboxBuiltInVariant = 'primary' | 'glass';

/**
 * Every color of a checkbox variant, by part and state, and the optional looks (blur, shadow,
 * gradient border) of the box. "Some chosen" takes the `checked` values. Values are CSS values,
 * normally `var(--kawai-sys-…)` references.
 */
export interface KawaiCheckboxVariantValues {
  focusRingColor: string;
  box: KawaiCheckboxBoxValues;
  /** The empty box of `readonlyStyle: 'filled'`. */
  filledBox: KawaiCheckboxFilledBoxValues;
  mark: KawaiCheckboxMarkValues;
  label: {
    color: string;
    disabled: {
      color: string;
    };
  };
  hint: {
    color: string;
  };
  errorText: {
    color: string;
  };
}

/**
 * A checkbox variant as `provideKawaiDefaults({ checkbox: { variants } })` takes it: any values,
 * `extends` to start from another variant, `class` for a host class. See
 * {@link KawaiVariantConfig}.
 */
export type KawaiCheckboxVariantConfig = KawaiVariantConfig<
  KawaiCheckboxVariantValues,
  KawaiCheckboxVariant
>;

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
  variant: KawaiCheckboxVariant;
  variants: Record<KawaiCheckboxBuiltInVariant, KawaiCheckboxVariantValues>;
  size: KawaiCheckboxSize;
  sizes: Record<KawaiCheckboxBuiltInSize, KawaiCheckboxSizeOptions>;
  motion: KawaiMotion;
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
  /** A name from `variants` at any level. An unknown name warns in dev mode and falls back to the default. */
  variant?: KawaiCheckboxVariant;
  /** New variants, or changes to existing ones, merged value by value per level. See {@link KawaiCheckboxVariantConfig}. */
  variants?: Partial<Record<KawaiCheckboxVariant, KawaiCheckboxVariantConfig>>;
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
   * What the user feels on a phone; combines with the shared `haptics` key, which it beats at any
   * level. See {@link KawaiHaptics}.
   */
  haptics?: KawaiHaptics;
  /** Beats the shared `label` key, whichever level either is set at; that one moves this label too. */
  label?: KawaiLabelDefaultsConfig;
  readonlyStyle?: KawaiCheckboxReadonlyStyle;
}
