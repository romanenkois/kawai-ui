import type { KawaiDeepPartial } from '../../../utils/options/options';
import type {
  KawaiLabelDefaultsConfig,
  KawaiLabelOptions,
} from '../../directives/label/label.model';
import type {
  KawaiAppLookName,
  KawaiLook,
  KawaiLookAnyVariant,
  KawaiLookBuiltIn,
  KawaiLookVariant,
} from '../../shared/look/look.model';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import type { KawaiVariantConfig, KawaiVariantLooks } from '../../shared/styling/styling.model';

/**
 * `active`: the task is running. `success`: the bar is full, with a check mark and the `success`
 * label. `error`: the fill stays where it stopped (empty while `indeterminate`), with an exclamation
 * mark and the `error` label.
 */
export type KawaiProgressBarStatus = 'active' | 'success' | 'error';

/** A point on the bar. */
export interface KawaiProgressBarCheckpoint {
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
export type KawaiProgressBarCheckpointShape =
  'circle' | 'square' | 'diamond' | 'bar' | 'check' | 'number';

/**
 * How a checkpoint sits at the end of a segment: `gap` opens the track around it, so the segments
 * stand out; `overlay` puts it on top of the track.
 */
export type KawaiProgressBarCheckpointOnSegments = 'gap' | 'overlay';

/** How checkpoints look. Shorthand: `shape`. */
export interface KawaiProgressBarCheckpointStyle {
  /** The built-in look. A `kawaiProgressBarCheckpoint` template replaces it. */
  shape: KawaiProgressBarCheckpointShape;
  /**
   * Only for a checkpoint where a segment starts or ends; one inside a segment, or on a bar
   * without `segments`, is always on top of the track. The gap on each side is the
   * `--kawai-comp-progress-bar-checkpoint-gap` token.
   */
  onSegments: KawaiProgressBarCheckpointOnSegments;
}

/** Context of the `kawaiProgressBarCheckpoint` template. */
export interface KawaiProgressBarCheckpointTemplateContext {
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
  status: KawaiProgressBarStatus;
}

/** Where the value text sits: `end` beside the bar, after it; `top` / `bottom` above or below it. */
export type KawaiProgressBarDisplayPosition = 'end' | 'top' | 'bottom';

/** Where the value text sits within its area. */
export type KawaiProgressBarDisplayAlign = 'start' | 'center' | 'end';

/** The value text. Shorthand: `position`. `null` turns it off. */
export interface KawaiProgressBarDisplayOptions {
  /** `end`: beside the bar, after it; `top` / `bottom`: above or below it. */
  position: KawaiProgressBarDisplayPosition;
  /**
   * Where it sits in its area: above or below the bar, across the bar's width; beside it, within
   * the width it reserves (the widest of the formatted `min` and `max` and the status labels).
   */
  align: KawaiProgressBarDisplayAlign;
}

/** The text shown and announced when the task ends. */
export interface KawaiProgressBarStatusStrings {
  success: string;
  error: string;
}

/** Accessible name of a checkpoint by state; `{label}` is replaced with its text. */
export interface KawaiProgressBarCheckpointStrings {
  /** Before the progress gets there. */
  pending: string;
  /** Once it got there; also what is announced then. */
  reached: string;
}

/** What screen readers hear without going to the bar. Shorthand: `every`. `null`: nothing. */
export interface KawaiProgressBarAnnounceOptions {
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
  /** The `strings.status` text, when `status` becomes `success` or `error`. */
  end: boolean;
  /** `strings.checkpoint.reached`, once, when `value` first gets to a checkpoint. */
  checkpoints: boolean;
}

/**
 * How announcements are worded; `{label}` is the bar's label. Without it, the announcements of
 * several bars on a page can't be told apart.
 */
export interface KawaiProgressBarAnnounceStrings {
  /** A milestone, reached checkpoints, or both: `{value}` is their text. */
  progress: string;
  /** The end of the task: `{status}` is the `strings.status` text. */
  end: string;
}

/**
 * The text the progress bar writes itself, for translation through `strings`,
 * `progressBar.strings` or the shared `strings` key of `provideKawaiDefaults()`.
 */
export interface KawaiProgressBarStrings {
  /** Shown and announced when the task ends. */
  status: KawaiProgressBarStatusStrings;
  /** The accessible name of a checkpoint. */
  checkpoint: KawaiProgressBarCheckpointStrings;
  /** How announcements are worded. */
  announce: KawaiProgressBarAnnounceStrings;
}

/**
 * Turns a value into the text shown and heard for it: the value text, the announced milestones
 * and what screen readers say (`aria-valuetext`). E.g.
 * `(value, _min, max) => \`rank ${value} of ${max}\``.
 */
export type KawaiProgressBarFormat = (value: number, min: number, max: number) => string;

/**
 * The progress bar variants every built-in look has, for declaration merging. An app that adds one
 * to those looks registers its name here, so templates and `looks` in `provideKawaiDefaults()`
 * type-check it; a look of the app's own lists its variants itself (see {@link KawaiLookRegistry}).
 * Built in: `primary`, a primary fill on a neutral track, green when done and red on an error.
 */
export interface KawaiProgressBarVariantRegistry {
  primary: true;
}

/** A progress bar variant's name: one the look has, the app's own look unless given. */
export type KawaiProgressBarVariant<Look = KawaiAppLookName> = KawaiLookVariant<
  'progressBar',
  Look
>;

/** The variants the library defines, in each of its looks. */
export type KawaiProgressBarBuiltInVariant = 'primary';

/**
 * Every color of a progress bar variant, by part and state, and the optional looks (blur, shadow,
 * gradient border) of the track and the fill. Values are CSS values, normally
 * `var(--kawai-sys-…)` references.
 *
 * The optional fields follow the fill when left out, the success and error fill included, so a
 * variant that only changes `fill` colors the whole bar. The built-ins leave them out.
 */
export interface KawaiProgressBarVariantValues {
  /** The track, each segment of a segmented bar on its own. */
  track: KawaiVariantLooks & {
    background: string;
    borderColor: string;
  };
  /**
   * The filled part (also the moving stripe of an unknown value), and the text on it (a reached
   * `number` checkpoint's digits).
   */
  fill: KawaiVariantLooks & {
    background: string;
    /** Text drawn on the fill. */
    color: string;
    success: KawaiVariantLooks & {
      background: string;
      color: string;
    };
    error: KawaiVariantLooks & {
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
 * A progress bar variant as a look takes it (`looks` in `provideKawaiDefaults()`): any values,
 * `extends` to start from another variant, `class` for a host class. See
 * {@link KawaiVariantConfig}.
 */
export type KawaiProgressBarVariantConfig = KawaiVariantConfig<KawaiProgressBarVariantValues>;

/**
 * The progress bar sizes, for declaration merging (see {@link KawaiProgressBarVariantRegistry}). Built in: `sm`, `md` (the default, today's look) and `lg`. Checkpoints keep their 24px pointer targets at every size.
 */
export interface KawaiProgressBarSizeRegistry {
  sm: true;
  md: true;
  lg: true;
}

/** A progress bar size name: a built-in one or one an app registered in {@link KawaiProgressBarSizeRegistry}. */
export type KawaiProgressBarSize = Extract<keyof KawaiProgressBarSizeRegistry, string>;

/** The sizes the library defines. */
export type KawaiProgressBarBuiltInSize = 'sm' | 'md' | 'lg';

/**
 * What a progress bar size sets. Any CSS value, `var(...)` and `clamp()` included. They only become
 * fallbacks of the comp tokens, so an app's `--kawai-comp-progress-bar-*` still wins.
 */
export interface KawaiProgressBarSizeOptions {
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
export interface KawaiProgressBarDefaults {
  look: KawaiLook;
  variant: KawaiProgressBarBuiltInVariant;
  /** The built-in values by look, then by variant. */
  looks: Record<
    KawaiLookBuiltIn,
    Record<KawaiProgressBarBuiltInVariant, KawaiProgressBarVariantValues>
  >;
  size: KawaiProgressBarSize;
  sizes: Record<KawaiProgressBarBuiltInSize, KawaiProgressBarSizeOptions>;
  motion: KawaiMotion;
  label: KawaiLabelOptions;
  /** How values are written. */
  format: KawaiProgressBarFormat;
  /** The value text. `null` at a level turns it off. */
  display: KawaiProgressBarDisplayOptions;
  strings: KawaiProgressBarStrings;
  checkpointStyle: KawaiProgressBarCheckpointStyle;
  /** What is announced. `null` at a level silences the bar. */
  announce: KawaiProgressBarAnnounceOptions;
  /** A dot at the track's end, showing where "full" is. */
  endMark: boolean;
}

/**
 * The `progressBar` part of `provideKawaiDefaults()`. Same values as the inputs, minus content
 * (`label.text`). Anything left out comes from the level above.
 */
export interface KawaiProgressBarDefaultsConfig {
  /**
   * The look: `plain`, `raised`, `glass` or one of the app's own; beats the shared `look` key. An
   * unknown name warns in dev mode and falls back.
   */
  look?: KawaiLook;
  /** A variant the look has. An unknown name warns in dev mode and falls back to the default. */
  variant?: KawaiLookAnyVariant<'progressBar'>;
  /**
   * A name from `sizes` at any level; beats the shared `size` key. An unknown name warns in dev
   * mode and falls back to `md`.
   */
  size?: KawaiProgressBarSize;
  /** New sizes, or changes to existing ones, merged field by field per level; missing fields come from `md`. */
  sizes?: Partial<Record<KawaiProgressBarSize, Partial<KawaiProgressBarSizeOptions>>>;
  /**
   * How much the progress bar moves: `none`, `subtle` or `expressive`; beats the shared `motion`
   * key at any level. See {@link KawaiMotion}.
   */
  motion?: KawaiMotion;
  label?: KawaiLabelDefaultsConfig;
  format?: KawaiProgressBarFormat;
  display?:
    KawaiProgressBarDisplayPosition | KawaiDeepPartial<KawaiProgressBarDisplayOptions> | null;
  /** Beats the shared `strings.progressBar`, whichever level either is set at. */
  strings?: KawaiDeepPartial<KawaiProgressBarStrings>;
  checkpointStyle?:
    KawaiProgressBarCheckpointShape | KawaiDeepPartial<KawaiProgressBarCheckpointStyle>;
  announce?: number | KawaiDeepPartial<KawaiProgressBarAnnounceOptions> | null;
  endMark?: boolean;
}
