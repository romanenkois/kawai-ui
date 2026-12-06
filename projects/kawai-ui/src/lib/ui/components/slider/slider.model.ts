import type {
  KawaiLabelDefaultsConfig,
  KawaiLabelOptions,
} from '../../directives/label/label.model';
import type { KawaiDeepPartial } from '../../../utils/options';

/** What shows the value next to the track: the formatted number, or a box to type one into. */
export type SliderDisplayKind = 'text' | 'field';

/**
 * Where the value display sits: `end` beside the track, after it (to its right in left-to-right
 * text, also beside a vertical slider); `top` / `bottom` above or below the track.
 */
export type SliderDisplayPosition = 'end' | 'top' | 'bottom';

/** Where the value display sits within its area. */
export type SliderDisplayAlign = 'start' | 'center' | 'end';

/** The value display. Shorthand: the `kind`. `null` turns it off. */
export interface SliderDisplayOptions {
  /**
   * `text`: the formatted number, from `format`. `field`: a box to type an exact number into; it
   * shows the raw number and changes the value once the user leaves it or presses Enter.
   */
  kind: SliderDisplayKind;
  /** `end`: beside the track, after it; `top` / `bottom`: above or below the track. */
  position: SliderDisplayPosition;
  /**
   * Where it sits in its area: above or below the track, across the track's width; beside it,
   * within the width it reserves (the widest of the formatted `min` and `max`).
   */
  align: SliderDisplayAlign;
}

/** Where tick marks go and whether they're labelled. Shorthand: `at`. `null` turns them off. */
export interface SliderTickOptions {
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
export type SliderEndLabels = 'below' | 'beside';

/**
 * How a read-only slider looks: `outlined` (the handle and fill are outlined, not filled),
 * `normal` (as usual) or `track` (the fill without a handle).
 */
export type SliderReadonlyStyle = 'outlined' | 'normal' | 'track';

/**
 * The built-in handle shapes. `circle`, `square`, `bar` (a narrow upright pill) and `diamond` sit
 * on the line; `triangle` and `pin` (a rounded tag with a point) sit above it and point down at
 * it, or from the start side at a vertical slider's line. `triangle-opposite` and `pin-opposite` are
 * the same from the other side: below the line pointing up, or at a vertical line's end side.
 */
export type SliderHandleShape =
  | 'circle'
  | 'square'
  | 'bar'
  | 'diamond'
  | 'triangle'
  | 'triangle-opposite'
  | 'pin'
  | 'pin-opposite';

/** What a `kawaiSliderHandle` template gets: `let-value`, `let-text="text"`, … */
export interface SliderHandleContext {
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
export type SliderOrientation = 'horizontal' | 'vertical';

/**
 * Turns a value into the text shown and heard for it: the value display, tooltip, tick and end
 * labels, and what screen readers say (`aria-valuetext`). E.g. `(value) => \`${value} MB\``.
 */
export type SliderFormat = (value: number) => string;

/** The slider's configuration with every value filled in: the shape of its library defaults. */
export interface SliderDefaults {
  label: KawaiLabelOptions;
  /** The value display. `null` at a level turns it off. */
  display: SliderDisplayOptions;
  /** The value above the handle (beside it when vertical) while dragging or keyboard-focused. */
  tooltip: boolean;
  /**
   * Tick marks, or `null` for none. When a level turns them on, it merges over
   * `KAWAI_SLIDER_TICK_DEFAULTS`.
   */
  ticks: SliderTickOptions | null;
  /** The formatted `min` and `max` at the track's ends, or `null` for none. */
  endLabels: SliderEndLabels | null;
  /** The handle's shape. A `kawaiSliderHandle` template replaces it. */
  handle: SliderHandleShape;
  /** How a read-only slider looks. */
  readonlyStyle: SliderReadonlyStyle;
  orientation: SliderOrientation;
  /** How values are written, or `null` for the number with as many decimals as `step`. */
  format: SliderFormat | null;
}

/**
 * The `slider` part of `provideKawaiDefaults()`. Same values as the inputs, minus content
 * (`label.text`). Anything left out comes from the level above.
 */
export interface SliderDefaultsConfig {
  label?: KawaiLabelDefaultsConfig;
  display?: SliderDisplayKind | KawaiDeepPartial<SliderDisplayOptions> | null;
  tooltip?: boolean;
  ticks?: 'steps' | number[] | KawaiDeepPartial<SliderTickOptions> | null;
  endLabels?: SliderEndLabels | null;
  handle?: SliderHandleShape;
  readonlyStyle?: SliderReadonlyStyle;
  orientation?: SliderOrientation;
  format?: SliderFormat | null;
}
