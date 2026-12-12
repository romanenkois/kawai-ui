import type { Type } from '@angular/core';

import type { KawaiVariantConfig } from '../../shared/styling/styling.model';

/**
 * The built-in spinner styles. Ring styles:
 * - `arc` (default): a three-quarter ring turning at a steady speed.
 * - `breathing`: an arc that grows and shrinks as it turns.
 * - `comet`: an arc that fades from its tail to a bright, round head.
 * - `dual`: two short arcs on opposite sides, turning together.
 * - `orbit`: a dot circling along the ring.
 * - `pulse`: a ring growing from the center and fading out.
 * - `ripple`: two rings growing from the center one after the other.
 *
 * Other shapes:
 * - `segments`: eight spokes around a circle, lighting up in turn.
 * - `dots`: three dots growing and brightening in turn.
 * - `bars`: three bars rising and falling in turn.
 * - `grid`: a 3×3 grid of squares lighting up in a diagonal wave.
 */
export type SpinnerBuiltInShape =
  | 'arc'
  | 'breathing'
  | 'comet'
  | 'dual'
  | 'orbit'
  | 'pulse'
  | 'ripple'
  | 'segments'
  | 'dots'
  | 'bars'
  | 'grid';

/**
 * The spinner's shape: a built-in style ({@link SpinnerBuiltInShape}), or an app's own
 * component class, rendered inside the spinner instead of the built-in drawing.
 *
 * An app component fills the spinner's box (`--kawai-comp-spinner-size`, `1em` by default) and
 * is hidden from screen readers: `kawai-spinner` keeps its `aria-label` and `progressbar` role.
 * The component handles `prefers-reduced-motion` itself, gets no inputs, and must contain nothing
 * focusable (it sits inside `aria-hidden`). A `kawai-spinner` inside it never draws an app
 * component from `provideKawaiDefaults()`: it takes the nearest built-in style set above, else
 * `arc`.
 */
export type SpinnerShape = SpinnerBuiltInShape | Type<unknown>;

/**
 * The spinner variants, for declaration merging: an app that adds its own in
 * `provideKawaiDefaults({ spinner: { variants } })` registers the names here, so templates and the
 * registry type-check them (see `KawaiButtonVariants`). Built in: `current` (the default), the color of the text it sits in, so it matches a button's label; and `primary`, the primary color, for a spinner on its own.
 */
export interface KawaiSpinnerVariants {
  current: true;
  primary: true;
}

/** A spinner variant name: a built-in one or one an app registered in {@link KawaiSpinnerVariants}. */
export type SpinnerVariant = Extract<keyof KawaiSpinnerVariants, string>;

/** The variants the library defines. */
export type SpinnerBuiltInVariant = 'current' | 'primary';

/**
 * Every color of a spinner variant, by part and state. Values are CSS values, normally
 * `var(--kawai-sys-…)` references.
 */
export interface SpinnerVariantValues {
  color: string;
  ghost: {
    color: string;
  };
}

/**
 * A spinner variant as `provideKawaiDefaults({ spinner: { variants } })` takes it: any values,
 * `extends` to start from another variant, `class` for a host class. See
 * {@link KawaiVariantConfig}.
 */
export type SpinnerVariantConfig = KawaiVariantConfig<SpinnerVariantValues, SpinnerVariant>;

/**
 * The spinner sizes, for declaration merging (see {@link KawaiSpinnerVariants}). Built in: `sm`, `md` (the default) and `lg`: 0.75, 1 and 1.5 times the size of the text it sits in.
 */
export interface KawaiSpinnerSizes {
  sm: true;
  md: true;
  lg: true;
}

/** A spinner size name: a built-in one or one an app registered in {@link KawaiSpinnerSizes}. */
export type SpinnerSize = Extract<keyof KawaiSpinnerSizes, string>;

/** The sizes the library defines. */
export type SpinnerBuiltInSize = 'sm' | 'md' | 'lg';

/**
 * What a spinner size sets. Any CSS value, `var(...)` and `clamp()` included. They only become
 * fallbacks of the comp tokens, so an app's `--kawai-comp-spinner-*` still wins.
 */
export interface SpinnerSizeOptions {
  /** The spinner's width and height. */
  size: string;
}

/** The spinner's configuration with every value filled in: the shape of its library defaults. */
export interface SpinnerDefaults {
  variant: SpinnerVariant;
  variants: Record<SpinnerBuiltInVariant, SpinnerVariantValues>;
  size: SpinnerSize;
  sizes: Record<SpinnerBuiltInSize, SpinnerSizeOptions>;
  shape: SpinnerShape;
  ghost: boolean;
}

/**
 * The `spinner` part of `provideKawaiDefaults()`: the same values as the inputs. Anything left
 * out comes from the level above.
 */
export interface SpinnerDefaultsConfig {
  /** A name from `variants` at any level. An unknown name warns in dev mode and falls back to the default. */
  variant?: SpinnerVariant;
  /** New variants, or changes to existing ones, merged value by value per level. See {@link SpinnerVariantConfig}. */
  variants?: Partial<Record<SpinnerVariant, SpinnerVariantConfig>>;
  /**
   * A name from `sizes` at any level; beats the shared `size` key. An unknown name warns in dev
   * mode and falls back to `md`.
   */
  size?: SpinnerSize;
  /** New sizes, or changes to existing ones, merged field by field per level; missing fields come from `md`. */
  sizes?: Partial<Record<SpinnerSize, Partial<SpinnerSizeOptions>>>;
  /** The style, or an app component, see {@link SpinnerShape}. */
  shape?: SpinnerShape;
  /** A faint copy of a built-in style's shape behind it. An app component ignores it. */
  ghost?: boolean;
}
