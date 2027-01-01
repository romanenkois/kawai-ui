import type { Type } from '@angular/core';

import type {
  KawaiAppLookName,
  KawaiLook,
  KawaiLookAnyVariant,
  KawaiLookVariant,
} from '../../shared/look/look.model';
import type { KawaiMotion } from '../../shared/motion/motion.model';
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
export type KawaiSpinnerBuiltInShape =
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
 * The spinner's shape: a built-in style ({@link KawaiSpinnerBuiltInShape}), or an app's own
 * component class, rendered inside the spinner instead of the built-in drawing.
 *
 * An app component fills the spinner's box (`--kawai-comp-spinner-size`, `1em` by default) and
 * is hidden from screen readers: `kawai-spinner` keeps its `aria-label` and `progressbar` role.
 * The component gets no inputs and must contain nothing focusable (it sits inside `aria-hidden`).
 * It handles its own motion, since the spinner's stylesheet can't reach into it: it slows down or
 * stops under `prefers-reduced-motion`, and stands still when `inject(KAWAI_SPINNER_MOTION)()` is
 * `none` (see `KAWAI_SPINNER_MOTION`). A `kawai-spinner` inside it never draws an app
 * component from `provideKawaiDefaults()`: it takes the nearest built-in style set above, else
 * `arc`.
 */
export type KawaiSpinnerShape = KawaiSpinnerBuiltInShape | Type<unknown>;

/**
 * The spinner variants every built-in look has, for declaration merging. An app that adds one to
 * those looks registers its name here, so templates and `looks` in `provideKawaiDefaults()`
 * type-check it; a look of the app's own lists its variants itself (see {@link KawaiLookRegistry}).
 * Built in: `current` (the default), the color of the text it sits in, so it matches a button's
 * label; and `primary`, the primary color, for a spinner on its own.
 */
export interface KawaiSpinnerVariantRegistry {
  current: true;
  primary: true;
}

/** A spinner variant's name: one the look has, the app's own look unless given. */
export type KawaiSpinnerVariant<Look = KawaiAppLookName> = KawaiLookVariant<'spinner', Look>;

/** The variants the library defines, in each of its looks. */
export type KawaiSpinnerBuiltInVariant = 'current' | 'primary';

/**
 * Every color of a spinner variant, by part and state. Values are CSS values, normally
 * `var(--kawai-sys-…)` references.
 */
export interface KawaiSpinnerVariantValues {
  color: string;
  ghost: {
    color: string;
  };
}

/**
 * A spinner variant as a look takes it (`looks` in `provideKawaiDefaults()`): any values,
 * `extends` to start from another variant, `class` for a host class. See
 * {@link KawaiVariantConfig}.
 */
export type KawaiSpinnerVariantConfig = KawaiVariantConfig<KawaiSpinnerVariantValues>;

/**
 * The spinner sizes, for declaration merging (see {@link KawaiSpinnerVariantRegistry}). Built in: `sm`, `md` (the default) and `lg`: 0.75, 1 and 1.5 times the size of the text it sits in.
 */
export interface KawaiSpinnerSizeRegistry {
  sm: true;
  md: true;
  lg: true;
}

/** A spinner size name: a built-in one or one an app registered in {@link KawaiSpinnerSizeRegistry}. */
export type KawaiSpinnerSize = Extract<keyof KawaiSpinnerSizeRegistry, string>;

/** The sizes the library defines. */
export type KawaiSpinnerBuiltInSize = 'sm' | 'md' | 'lg';

/**
 * What a spinner size sets. Any CSS value, `var(...)` and `clamp()` included. They only become
 * fallbacks of the comp tokens, so an app's `--kawai-comp-spinner-*` still wins.
 */
export interface KawaiSpinnerSizeOptions {
  /** The spinner's width and height. */
  size: string;
}

/** The spinner's configuration with every value filled in: the shape of its library defaults. */
export interface KawaiSpinnerDefaults {
  look: KawaiLook;
  variant: KawaiSpinnerBuiltInVariant;
  /** The built-in values by look, then by variant. */
  looks: { plain: Record<KawaiSpinnerBuiltInVariant, KawaiSpinnerVariantValues> };
  size: KawaiSpinnerSize;
  sizes: Record<KawaiSpinnerBuiltInSize, KawaiSpinnerSizeOptions>;
  motion: KawaiMotion;
  shape: KawaiSpinnerShape;
  ghost: boolean;
}

/**
 * The `spinner` part of `provideKawaiDefaults()`: the same values as the inputs. Anything left
 * out comes from the level above.
 */
export interface KawaiSpinnerDefaultsConfig {
  /**
   * The look: `plain`, `raised`, `glass` or one of the app's own; beats the shared `look` key. An
   * unknown name warns in dev mode and falls back.
   */
  look?: KawaiLook;
  /** A variant the look has. An unknown name warns in dev mode and falls back to the default. */
  variant?: KawaiLookAnyVariant<'spinner'>;
  /**
   * A name from `sizes` at any level; beats the shared `size` key. An unknown name warns in dev
   * mode and falls back to `md`.
   */
  size?: KawaiSpinnerSize;
  /** New sizes, or changes to existing ones, merged field by field per level; missing fields come from `md`. */
  sizes?: Partial<Record<KawaiSpinnerSize, Partial<KawaiSpinnerSizeOptions>>>;
  /**
   * How much the spinner moves: `none`, `subtle` or `expressive`; beats the shared `motion`
   * key at any level. See {@link KawaiMotion}.
   */
  motion?: KawaiMotion;
  /** The style, or an app component, see {@link KawaiSpinnerShape}. */
  shape?: KawaiSpinnerShape;
  /** A faint copy of a built-in style's shape behind it. An app component ignores it. */
  ghost?: boolean;
}
