// Types the slider and the range slider share. Each keeps the slider's name (`KawaiSlider*`):
// this folder is the slider family's, so the name is its own.

/** What shows the value next to the track: the formatted number, or a box to type one into. */
export type KawaiSliderDisplayKind = 'text' | 'field';

/**
 * Where the value display sits: `end` beside the track, after it (to its right in left-to-right
 * text, also beside a vertical slider); `top` / `bottom` above or below the track.
 */
export type KawaiSliderDisplayPosition = 'end' | 'top' | 'bottom';

/** Where the value display sits within its area. */
export type KawaiSliderDisplayAlign = 'start' | 'center' | 'end';

/** The value display. Shorthand: the `kind`. `null` turns it off. */
export interface KawaiSliderDisplayOptions {
  /**
   * `text`: the formatted number, from `format`. `field`: a box to type an exact number into; it
   * shows the raw number and changes the value once the user leaves it or presses Enter.
   */
  kind: KawaiSliderDisplayKind;
  /** `end`: beside the track, after it; `top` / `bottom`: above or below the track. */
  position: KawaiSliderDisplayPosition;
  /**
   * Where it sits in its area: above or below the track, across the track's width; beside it,
   * within the width it reserves (the widest of the formatted `min` and `max`).
   */
  align: KawaiSliderDisplayAlign;
}

/** Where tick marks go and whether they're labelled. Shorthand: `at`. `null` turns them off. */
export interface KawaiSliderTickOptions {
  /**
   * `steps`: a mark at every step, thinned evenly to at most `max` marks (the ends always kept);
   * or the values to mark (values outside `min`..`max` are left out).
   */
  at: 'steps' | number[];
  /** Show the formatted value under each mark (beside it on a vertical slider). */
  labels: boolean;
  /** At most this many marks for `at: 'steps'`; denser steps are thinned evenly. */
  max: number;
}

/**
 * The formatted `min` and `max` at the track's ends: `below` under each end (beside it on a
 * vertical slider), `beside` before and after the track (above and below a vertical one).
 */
export type KawaiSliderEndLabels = 'below' | 'beside';

/**
 * How a read-only slider looks: `locked` (the default: gray, its handle without the ring), `hollow`
 * (the handle and fill are outlined, not filled), `normal` (as usual) or `track` (the fill without a
 * handle).
 */
export type KawaiSliderReadonlyStyle = 'locked' | 'hollow' | 'normal' | 'track';

/**
 * The built-in handle shapes. `circle`, `square`, `bar` (a narrow upright pill) and `diamond` sit
 * on the line; `triangle` and `pin` (a rounded tag with a point) sit above it and point down at
 * it, or from the start side at a vertical slider's line. `triangle-opposite` and `pin-opposite` are
 * the same from the other side: below the line pointing up, or at a vertical line's end side.
 */
export type KawaiSliderHandleShape =
  | 'circle'
  | 'square'
  | 'bar'
  | 'diamond'
  | 'triangle'
  | 'triangle-opposite'
  | 'pin'
  | 'pin-opposite';

/**
 * What a `kawaiSliderHandle` template gets: `let-value`, `let-text="text"`, … The range slider's
 * `kawaiRangeSliderHandle` gets more ({@link KawaiRangeSliderHandleContext}).
 */
export interface KawaiSliderHandleContext {
  /** The value the handle shows. */
  $implicit: number;
  value: number;
  /** The value written by `format`, as the display and screen readers have it. */
  text: string;
  /** The handle is being dragged. */
  dragging: boolean;
  disabled: boolean;
  readonly: boolean;
}

/** `horizontal`: `min` at the start; `vertical`: `min` at the bottom. */
export type KawaiSliderOrientation = 'horizontal' | 'vertical';

/**
 * Turns a value into the text shown and heard for it: the value display, tooltip, tick and end
 * labels, and what screen readers say (`aria-valuetext`). E.g. `(value) => \`${value} MB\``.
 */
export type KawaiSliderFormat = (value: number) => string;
