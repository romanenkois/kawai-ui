import type { KawaiDeepPartial } from '../../../utils/options';
import type {
  KawaiLabelDefaultsConfig,
  KawaiLabelOptions,
} from '../../directives/label/label.model';
import type { KawaiHaptics } from '../../shared/haptics/haptics.model';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import type {
  KawaiSliderDisplayKind,
  KawaiSliderDisplayOptions,
  KawaiSliderEndLabels,
  KawaiSliderFormat,
  KawaiSliderHandleContext,
  KawaiSliderHandleShape,
  KawaiSliderOrientation,
  KawaiSliderReadonlyStyle,
  KawaiSliderTickOptions,
} from '../../shared/slider/slider.model';
import type { KawaiVariantConfig, KawaiVariantLooks } from '../../shared/styling/styling.model';

/**
 * The text the range slider writes itself: the accessible names of its handles and their fields.
 * `{label}` is replaced with the label text, so a translation can put it anywhere: `'{label} von'`.
 * Translated through `strings`, `rangeSlider.strings` or the shared `strings` key of
 * `provideKawaiDefaults()`.
 */
export interface KawaiRangeSliderStrings {
  /** Accessible name of the start handle and its field. */
  startHandle: string;
  /** Accessible name of the end handle and its field. */
  endHandle: string;
}

/** The range slider's value: its start (lower) and end (upper) handle. `start <= end` always. */
export interface KawaiRangeSliderValue {
  start: number;
  end: number;
}

/**
 * What a handle dragged (or keyed) into the other does: `block` stops it there (`minGap` away);
 * `push` moves the other handle along, keeping `minGap` between them, until it reaches its end.
 * A number typed into a field always pushes, so a new range can be typed in any order.
 */
export type KawaiRangeSliderCollision = 'block' | 'push';

/** What a `kawaiRangeSliderHandle` template gets: the slider's context, plus which handle. */
export interface KawaiRangeSliderHandleContext extends KawaiSliderHandleContext {
  /** Which handle this is: `start` (the lower value) or `end`. */
  handle: 'start' | 'end';
}

/**
 * The range slider variants, for declaration merging: an app that adds its own in
 * `provideKawaiDefaults({ rangeSlider: { variants } })` registers the names here, so templates and the
 * registry type-check them (see `KawaiButtonVariantRegistry`). Built in: `primary` (the default),
 * a primary fill and handle on a neutral track, and `glass`, the same fill and handle on a
 * frosted, see-through track, for a range slider over an image or a busy background.
 */
export interface KawaiRangeSliderVariantRegistry {
  primary: true;
  glass: true;
}

/** A range slider variant name: a built-in one or one an app registered in {@link KawaiRangeSliderVariantRegistry}. */
export type KawaiRangeSliderVariant = Extract<keyof KawaiRangeSliderVariantRegistry, string>;

/** The variants the library defines. */
export type KawaiRangeSliderBuiltInVariant = 'primary' | 'glass';

/**
 * Every color of a range slider variant, by part and state, and the optional looks (blur, shadow,
 * gradient border) of the track, fill, handle and tooltip. Values are CSS values, normally
 * `var(--kawai-sys-…)` references. A drawn handle (`triangle`, `pin`) or an app's own one takes
 * no looks.
 */
export interface KawaiRangeSliderVariantValues {
  focusRingColor: string;
  fill: KawaiVariantLooks & {
    background: string;
    readonly: KawaiVariantLooks & {
      background: string;
    };
    disabled: KawaiVariantLooks & {
      background: string;
    };
  };
  handle: KawaiVariantLooks & {
    background: string;
    borderColor: string;
    hover: KawaiVariantLooks & {
      background: string;
    };
    readonly: KawaiVariantLooks & {
      background: string;
    };
    disabled: KawaiVariantLooks & {
      background: string;
    };
  };
  tick: {
    color: string;
    checked: {
      color: string;
    };
  };
  label: {
    color: string;
    disabled: {
      color: string;
    };
  };
  scaleLabel: {
    color: string;
  };
  track: KawaiVariantLooks & {
    background: string;
    /** A ring inside the track's edge, under the fill. Left out: none. */
    borderColor?: string;
  };
  tooltip: KawaiVariantLooks & {
    background: string;
    color: string;
    shadow: string;
  };
  value: {
    color: string;
  };
  field: {
    borderColor: string;
    color: string;
    disabled: {
      color: string;
    };
  };
}

/**
 * A range slider variant as `provideKawaiDefaults({ rangeSlider: { variants } })` takes it: any values,
 * `extends` to start from another variant, `class` for a host class. See
 * {@link KawaiVariantConfig}.
 */
export type KawaiRangeSliderVariantConfig = KawaiVariantConfig<
  KawaiRangeSliderVariantValues,
  KawaiRangeSliderVariant
>;

/**
 * The range slider sizes, for declaration merging (see {@link KawaiRangeSliderVariantRegistry}). Built in: `sm`, `md` (the default, today's look) and `lg`. The pointer target is the 24px-tall track row at every size.
 */
export interface KawaiRangeSliderSizeRegistry {
  sm: true;
  md: true;
  lg: true;
}

/** A range slider size name: a built-in one or one an app registered in {@link KawaiRangeSliderSizeRegistry}. */
export type KawaiRangeSliderSize = Extract<keyof KawaiRangeSliderSizeRegistry, string>;

/** The sizes the library defines. */
export type KawaiRangeSliderBuiltInSize = 'sm' | 'md' | 'lg';

/**
 * What a range slider size sets. Any CSS value, `var(...)` and `clamp()` included. They only become
 * fallbacks of the comp tokens, so an app's `--kawai-comp-range-slider-*` still wins.
 */
export interface KawaiRangeSliderSizeOptions {
  /** The handle's size. */
  handleSize: string;
  /** The track's thickness. */
  trackSize: string;
  /** The font size of the scale's labels. */
  scaleLabelFontSize: string;
  /** The font size of the value tooltip. */
  tooltipFontSize: string;
}

/** The range slider's configuration with every value filled in: the shape of its library defaults. */
export interface KawaiRangeSliderDefaults {
  variant: KawaiRangeSliderVariant;
  variants: Record<KawaiRangeSliderBuiltInVariant, KawaiRangeSliderVariantValues>;
  size: KawaiRangeSliderSize;
  sizes: Record<KawaiRangeSliderBuiltInSize, KawaiRangeSliderSizeOptions>;
  motion: KawaiMotion;
  haptics: KawaiHaptics;
  label: KawaiLabelOptions;
  strings: KawaiRangeSliderStrings;
  /** The value display. `null` at a level turns it off. */
  display: KawaiSliderDisplayOptions;
  /** Each value above its handle (beside it when vertical) while dragging or keyboard-focused. */
  tooltip: boolean;
  /**
   * Tick marks, or `null` for none. When a level turns them on, it merges over
   * `KAWAI_RANGE_SLIDER_TICK_DEFAULTS`.
   */
  ticks: KawaiSliderTickOptions | null;
  /** The formatted `floor` and `ceiling` at the track's ends, or `null` for none. */
  endLabels: KawaiSliderEndLabels | null;
  /** Both handles' shape. A `kawaiRangeSliderHandle` template replaces it. */
  handle: KawaiSliderHandleShape;
  /** How a read-only range slider looks. */
  readonlyStyle: KawaiSliderReadonlyStyle;
  orientation: KawaiSliderOrientation;
  /** How values are written, or `null` for the number with as many decimals as `step`. */
  format: KawaiSliderFormat | null;
  /** What a handle dragged into the other does. */
  collision: KawaiRangeSliderCollision;
}

/**
 * The `rangeSlider` part of `provideKawaiDefaults()`. Same values as the inputs, minus content
 * (`label.text`). Anything left out comes from the level above.
 */
export interface KawaiRangeSliderDefaultsConfig {
  /** A name from `variants` at any level. An unknown name warns in dev mode and falls back to the default. */
  variant?: KawaiRangeSliderVariant;
  /** New variants, or changes to existing ones, merged value by value per level. See {@link KawaiRangeSliderVariantConfig}. */
  variants?: Partial<Record<KawaiRangeSliderVariant, KawaiRangeSliderVariantConfig>>;
  /**
   * A name from `sizes` at any level; beats the shared `size` key. An unknown name warns in dev
   * mode and falls back to `md`.
   */
  size?: KawaiRangeSliderSize;
  /** New sizes, or changes to existing ones, merged field by field per level; missing fields come from `md`. */
  sizes?: Partial<Record<KawaiRangeSliderSize, Partial<KawaiRangeSliderSizeOptions>>>;
  /**
   * How much the range slider moves: `none`, `subtle` or `expressive`; beats the shared `motion`
   * key at any level. See {@link KawaiMotion}.
   */
  motion?: KawaiMotion;
  /**
   * What the user feels on a phone; combines with the shared `haptics` key, which it beats at any
   * level. See {@link KawaiHaptics}.
   */
  haptics?: KawaiHaptics;
  label?: KawaiLabelDefaultsConfig;
  /** Beats the shared `strings.rangeSlider`, whichever level either is set at. */
  strings?: KawaiDeepPartial<KawaiRangeSliderStrings>;
  display?: KawaiSliderDisplayKind | KawaiDeepPartial<KawaiSliderDisplayOptions> | null;
  tooltip?: boolean;
  ticks?: 'steps' | number[] | KawaiDeepPartial<KawaiSliderTickOptions> | null;
  endLabels?: KawaiSliderEndLabels | null;
  handle?: KawaiSliderHandleShape;
  readonlyStyle?: KawaiSliderReadonlyStyle;
  orientation?: KawaiSliderOrientation;
  format?: KawaiSliderFormat | null;
  collision?: KawaiRangeSliderCollision;
}
