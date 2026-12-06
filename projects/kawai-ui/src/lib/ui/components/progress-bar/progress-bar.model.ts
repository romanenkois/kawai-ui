import type {
  KawaiLabelDefaultsConfig,
  KawaiLabelOptions,
} from '../../directives/label/label.model';
import type { KawaiDeepPartial } from '../../../utils/options';

/**
 * `active`: the task is running. `success`: the bar is full, with a check mark and the `success`
 * label. `error`: the fill stays where it stopped (empty while `indeterminate`), with an exclamation
 * mark and the `error` label.
 */
export type ProgressBarStatus = 'active' | 'success' | 'error';

/** A point on the bar. */
export interface ProgressBarCheckpoint {
  /** Where it sits, on the `min`..`max` scale. One outside it isn't shown. */
  value: number;
  /** Its text: the tooltip, its accessible name and the announcement when reached. */
  label: string;
}

/**
 * The built-in checkpoint looks. Each fills in once reached. `circle`, `square` and `diamond` are
 * dots; `bar` is a narrow upright pill; `check` is a larger circle that gets a check mark once
 * reached; `number` is the largest, a circle with the checkpoint's place along the bar (1, 2, 3…).
 */
export type ProgressBarCheckpointShape =
  'circle' | 'square' | 'diamond' | 'bar' | 'check' | 'number';

/**
 * How a checkpoint sits at the end of a segment: `gap` opens the track around it, so the segments
 * stand out; `overlay` puts it on top of the track.
 */
export type ProgressBarCheckpointOnSegments = 'gap' | 'overlay';

/** How checkpoints look. Shorthand: `shape`. */
export interface ProgressBarCheckpointStyle {
  /** The built-in look. A `kawaiProgressBarCheckpoint` template replaces it. */
  shape: ProgressBarCheckpointShape;
  /**
   * Only for a checkpoint where a segment starts or ends; one inside a segment, or on a bar
   * without `segments`, is always on top of the track. The gap on each side is the
   * `--kawai-comp-progress-bar-checkpoint-gap` token.
   */
  onSegments: ProgressBarCheckpointOnSegments;
}

/** Context of the `kawaiProgressBarCheckpoint` template. */
export interface ProgressBarCheckpointTemplateContext {
  /** Whether the progress got there, also available as `let-reached="reached"`. */
  $implicit: boolean;
  reached: boolean;
  /** The checkpoint's text. */
  label: string;
  /** Where it sits, on the `min`..`max` scale. */
  value: number;
  /** Its place along the bar, from 0. */
  index: number;
  /** The bar's status. */
  status: ProgressBarStatus;
}

/** Where the value text sits: `end` beside the bar, after it; `top` / `bottom` above or below it. */
export type ProgressBarDisplayPosition = 'end' | 'top' | 'bottom';

/** Where the value text sits within its area. */
export type ProgressBarDisplayAlign = 'start' | 'center' | 'end';

/** The value text. Shorthand: `position`. `null` turns it off. */
export interface ProgressBarDisplayOptions {
  /** `end`: beside the bar, after it; `top` / `bottom`: above or below it. */
  position: ProgressBarDisplayPosition;
  /**
   * Where it sits in its area: above or below the bar, across the bar's width; beside it, within
   * the width it reserves (the widest of the formatted `min` and `max` and the status labels).
   */
  align: ProgressBarDisplayAlign;
}

/** The text shown and announced when the task ends, for translation. */
export interface ProgressBarStatusLabels {
  success: string;
  error: string;
}

/** Accessible name of a checkpoint by state; `{label}` is replaced with its text. */
export interface ProgressBarCheckpointLabels {
  /** Before the progress gets there. */
  pending: string;
  /** Once it got there; also what is announced then. */
  reached: string;
}

/** What screen readers hear without going to the bar. Shorthand: `every`. `null`: nothing. */
export interface ProgressBarAnnounceOptions {
  /**
   * The label, when a task starts: the bar appears, returns to `active`, or its `value` goes down
   * after having gone up.
   */
  start: boolean;
  /**
   * The value, as `format` writes it, each time the progress crosses a multiple of this many
   * percent of `min`..`max` going up (each once per task); `null`: never. Nothing while
   * `indeterminate`.
   */
  every: number | null;
  /** The `statusLabels` text, when `status` becomes `success` or `error`. */
  end: boolean;
  /** `checkpointLabels.reached`, once, when `value` first gets to a checkpoint. */
  checkpoints: boolean;
}

/**
 * How announcements are worded; `{label}` is the bar's label. Without it, the announcements of
 * several bars on a page can't be told apart.
 */
export interface ProgressBarAnnounceLabels {
  /** A milestone, reached checkpoints, or both: `{value}` is their text. */
  progress: string;
  /** The end of the task: `{status}` is the `statusLabels` text. */
  end: string;
}

/**
 * Turns a value into the text shown and heard for it: the value text, the announced milestones
 * and what screen readers say (`aria-valuetext`). E.g.
 * `(value, _min, max) => \`rank ${value} of ${max}\``.
 */
export type ProgressBarFormat = (value: number, min: number, max: number) => string;

/** The progress bar's configuration with every value filled in: the shape of its library defaults. */
export interface ProgressBarDefaults {
  label: KawaiLabelOptions;
  /** How values are written. */
  format: ProgressBarFormat;
  /** The value text. `null` at a level turns it off. */
  display: ProgressBarDisplayOptions;
  statusLabels: ProgressBarStatusLabels;
  checkpointLabels: ProgressBarCheckpointLabels;
  checkpointStyle: ProgressBarCheckpointStyle;
  /** What is announced. `null` at a level silences the bar. */
  announce: ProgressBarAnnounceOptions;
  announceLabels: ProgressBarAnnounceLabels;
  /** A dot at the track's end, showing where "full" is. */
  endMark: boolean;
}

/**
 * The `progressBar` part of `provideKawaiDefaults()`. Same values as the inputs, minus content
 * (`label.text`). Anything left out comes from the level above.
 */
export interface ProgressBarDefaultsConfig {
  label?: KawaiLabelDefaultsConfig;
  format?: ProgressBarFormat;
  display?: ProgressBarDisplayPosition | KawaiDeepPartial<ProgressBarDisplayOptions> | null;
  statusLabels?: KawaiDeepPartial<ProgressBarStatusLabels>;
  checkpointLabels?: KawaiDeepPartial<ProgressBarCheckpointLabels>;
  checkpointStyle?: ProgressBarCheckpointShape | KawaiDeepPartial<ProgressBarCheckpointStyle>;
  announce?: number | KawaiDeepPartial<ProgressBarAnnounceOptions> | null;
  announceLabels?: KawaiDeepPartial<ProgressBarAnnounceLabels>;
  endMark?: boolean;
}
