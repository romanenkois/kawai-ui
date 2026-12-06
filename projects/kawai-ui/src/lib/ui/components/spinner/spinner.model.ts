import type { Type } from '@angular/core';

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
export type SpinnerBuiltInVariant =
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
 * How the spinner looks: a built-in style ({@link SpinnerBuiltInVariant}), or an app's own
 * component class, rendered inside the spinner instead of the built-in drawing.
 *
 * An app component fills the spinner's box (`--kawai-comp-spinner-size`, `1em` by default) and
 * is hidden from screen readers: `kawai-spinner` keeps its `aria-label` and `progressbar` role.
 * The component handles `prefers-reduced-motion` itself, gets no inputs, and must contain nothing
 * focusable (it sits inside `aria-hidden`). A `kawai-spinner` inside it never draws an app
 * component from `provideKawaiDefaults()`: it takes the nearest built-in style set above, else
 * `arc`.
 */
export type SpinnerVariant = SpinnerBuiltInVariant | Type<unknown>;

/** The spinner's configuration with every value filled in: the shape of its library defaults. */
export interface SpinnerDefaults {
  variant: SpinnerVariant;
  ghost: boolean;
}

/**
 * The `spinner` part of `provideKawaiDefaults()`: the same values as the inputs. Anything left
 * out comes from the level above.
 */
export interface SpinnerDefaultsConfig {
  /** The style, or an app component, see {@link SpinnerVariant}. */
  variant?: SpinnerVariant;
  /** A faint copy of a built-in style's shape behind it. An app component ignores it. */
  ghost?: boolean;
}
