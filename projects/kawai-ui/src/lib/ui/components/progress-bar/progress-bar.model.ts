import type { KawaiDeepPartial } from '../../../utils/options';
import type {
  KawaiLabelDefaultsConfig,
  KawaiLabelOptions,
} from '../../directives/label/label.model';
import type { KawaiVariantConfig } from '../../shared/styling/styling.model';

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

/**
 * The progress bar variants, for declaration merging: an app that adds its own in
 * `provideKawaiDefaults({ progressBar: { variants } })` registers the names here, so templates and the
 * registry type-check them (see `KawaiButtonVariants`). Built in: `primary` (the default), a primary fill on a neutral track, green when done and red on an error.
 */
export interface KawaiProgressBarVariants {
  primary: true;
}

/** A progress bar variant name: a built-in one or one an app registered in {@link KawaiProgressBarVariants}. */
export type ProgressBarVariant = Extract<keyof KawaiProgressBarVariants, string>;

/** The variants the library defines. */
export type ProgressBarBuiltInVariant = 'primary';

/**
 * Every color of a progress bar variant, by part and state. Values are CSS values, normally
 * `var(--kawai-sys-…)` references.
 *
 * The optional fields follow the fill when left out, the success and error fill included, so a
 * variant that only changes `fill` colors the whole bar. The built-ins leave them out.
 */
export interface ProgressBarVariantValues {
  track: {
    background: string;
    borderColor: string;
  };
  /** The filled part, and the text on it (a reached `number` checkpoint's digits). */
  fill: {
    background: string;
    /** Text drawn on the fill. */
    color: string;
    success: {
      background: string;
      color: string;
    };
    error: {
      background: string;
      color: string;
    };
  };
  /** Segmented bars. */
  segment?: {
    /**
     * A full segment while the bar has no status. Left out: the fill. With `success` or `error`,
     * full segments always take the fill's color.
     */
    complete?: {
      background?: string;
    };
  };
  value: {
    color: string;
    success: {
      color: string;
    };
    error: {
      color: string;
    };
  };
  label: {
    color: string;
  };
  /** The buffered part. Left out: the fill mixed into the track (35% fill). */
  buffer?: {
    background?: string;
  };
  endMark: {
    background: string;
  };
  checkpoint: {
    borderColor: string;
    background: string;
    color: string;
    focusRingColor: string;
    reached: {
      /** The ring that sets a reached checkpoint on the fill apart from it. */
      borderColor: string;
      /** Left out: the fill. */
      background?: string;
      /** Left out: `fill.color`. */
      color?: string;
    };
  };
}

/**
 * A progress bar variant as `provideKawaiDefaults({ progressBar: { variants } })` takes it: any values,
 * `extends` to start from another variant, `class` for a host class. See
 * {@link KawaiVariantConfig}.
 */
export type ProgressBarVariantConfig = KawaiVariantConfig<
  ProgressBarVariantValues,
  ProgressBarVariant
>;

/**
 * The progress bar sizes, for declaration merging (see {@link KawaiProgressBarVariants}). Built in: `sm`, `md` (the default, today's look) and `lg`. Checkpoints keep their 24px pointer targets at every size.
 */
export interface KawaiProgressBarSizes {
  sm: true;
  md: true;
  lg: true;
}

/** A progress bar size name: a built-in one or one an app registered in {@link KawaiProgressBarSizes}. */
export type ProgressBarSize = Extract<keyof KawaiProgressBarSizes, string>;

/** The sizes the library defines. */
export type ProgressBarBuiltInSize = 'sm' | 'md' | 'lg';

/**
 * What a progress bar size sets. Any CSS value, `var(...)` and `clamp()` included. They only become
 * fallbacks of the comp tokens, so an app's `--kawai-comp-progress-bar-*` still wins.
 */
export interface ProgressBarSizeOptions {
  /** The font size of the label and value. */
  fontSize: string;
  /** The track's thickness. */
  trackSize: string;
  /** The end mark's width. */
  endMarkSize: string;
  /** A `dot` checkpoint's diameter. */
  checkpointSize: string;
  /** A `bar` or `check` checkpoint's size. */
  checkpointMarkSize: string;
  /** A `number` checkpoint's diameter. */
  checkpointNumberSize: string;
}

/** The progress bar's configuration with every value filled in: the shape of its library defaults. */
export interface ProgressBarDefaults {
  variant: ProgressBarVariant;
  variants: Record<ProgressBarBuiltInVariant, ProgressBarVariantValues>;
  size: ProgressBarSize;
  sizes: Record<ProgressBarBuiltInSize, ProgressBarSizeOptions>;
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
  /** A name from `variants` at any level. An unknown name warns in dev mode and falls back to the default. */
  variant?: ProgressBarVariant;
  /** New variants, or changes to existing ones, merged value by value per level. See {@link ProgressBarVariantConfig}. */
  variants?: Partial<Record<ProgressBarVariant, ProgressBarVariantConfig>>;
  /**
   * A name from `sizes` at any level; beats the shared `size` key. An unknown name warns in dev
   * mode and falls back to `md`.
   */
  size?: ProgressBarSize;
  /** New sizes, or changes to existing ones, merged field by field per level; missing fields come from `md`. */
  sizes?: Partial<Record<ProgressBarSize, Partial<ProgressBarSizeOptions>>>;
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
