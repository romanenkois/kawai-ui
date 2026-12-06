import type {
  KawaiLabelDefaultsConfig,
  KawaiLabelOptions,
} from '../../directives/label/label.model';
import type { KawaiDeepPartial } from '../../../utils/options';
import type {
  SliderDisplayKind,
  SliderDisplayOptions,
  SliderEndLabels,
  SliderFormat,
  SliderHandleContext,
  SliderHandleShape,
  SliderOrientation,
  SliderReadonlyStyle,
  SliderTickOptions,
} from '../slider/slider.model';

/** The range slider's value: its start (lower) and end (upper) handle. `start <= end` always. */
export interface SliderRange {
  start: number;
  end: number;
}

/**
 * What a handle dragged (or keyed) into the other does: `block` stops it there (`minGap` away);
 * `push` moves the other handle along, keeping `minGap` between them, until it reaches its end.
 * A number typed into a field always pushes, so a new range can be typed in any order.
 */
export type RangeSliderCollision = 'block' | 'push';

/** What a `kawaiRangeSliderHandle` template gets: the slider's context, plus which handle. */
export interface RangeSliderHandleContext extends SliderHandleContext {
  /** Which handle this is: `start` (the lower value) or `end`. */
  handle: 'start' | 'end';
}

/** The range slider's configuration with every value filled in: the shape of its library defaults. */
export interface RangeSliderDefaults {
  label: KawaiLabelOptions;
  /**
   * Accessible name of the start handle and its field. `{label}` is replaced with the label text,
   * so a translation can put it anywhere: `'{label} von'`.
   */
  startHandleLabel: string;
  /** Accessible name of the end handle and its field. `{label}` is replaced with the label text. */
  endHandleLabel: string;
  /** The value display. `null` at a level turns it off. */
  display: SliderDisplayOptions;
  /** Each value above its handle (beside it when vertical) while dragging or keyboard-focused. */
  tooltip: boolean;
  /**
   * Tick marks, or `null` for none. When a level turns them on, it merges over
   * `KAWAI_RANGE_SLIDER_TICK_DEFAULTS`.
   */
  ticks: SliderTickOptions | null;
  /** The formatted `floor` and `ceiling` at the track's ends, or `null` for none. */
  endLabels: SliderEndLabels | null;
  /** Both handles' shape. A `kawaiRangeSliderHandle` template replaces it. */
  handle: SliderHandleShape;
  /** How a read-only range slider looks. */
  readonlyStyle: SliderReadonlyStyle;
  orientation: SliderOrientation;
  /** How values are written, or `null` for the number with as many decimals as `step`. */
  format: SliderFormat | null;
  /** What a handle dragged into the other does. */
  collision: RangeSliderCollision;
}

/**
 * The `rangeSlider` part of `provideKawaiDefaults()`. Same values as the inputs, minus content
 * (`label.text`). Anything left out comes from the level above.
 */
export interface RangeSliderDefaultsConfig {
  label?: KawaiLabelDefaultsConfig;
  startHandleLabel?: string;
  endHandleLabel?: string;
  display?: SliderDisplayKind | KawaiDeepPartial<SliderDisplayOptions> | null;
  tooltip?: boolean;
  ticks?: 'steps' | number[] | KawaiDeepPartial<SliderTickOptions> | null;
  endLabels?: SliderEndLabels | null;
  handle?: SliderHandleShape;
  readonlyStyle?: SliderReadonlyStyle;
  orientation?: SliderOrientation;
  format?: SliderFormat | null;
  collision?: RangeSliderCollision;
}
