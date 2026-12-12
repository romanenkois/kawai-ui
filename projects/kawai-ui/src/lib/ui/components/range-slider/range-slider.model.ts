import type { KawaiDeepPartial } from '../../../utils/options';
import type {
  KawaiLabelDefaultsConfig,
  KawaiLabelOptions,
} from '../../directives/label/label.model';
import type { KawaiVariantConfig } from '../../shared/styling/styling.model';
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

/**
 * The range slider variants, for declaration merging: an app that adds its own in
 * `provideKawaiDefaults({ rangeSlider: { variants } })` registers the names here, so templates and the
 * registry type-check them (see `KawaiButtonVariants`). Built in: `primary` (the default), a primary fill and handle on a neutral track.
 */
export interface KawaiRangeSliderVariants {
  primary: true;
}

/** A range slider variant name: a built-in one or one an app registered in {@link KawaiRangeSliderVariants}. */
export type RangeSliderVariant = Extract<keyof KawaiRangeSliderVariants, string>;

/** The variants the library defines. */
export type RangeSliderBuiltInVariant = 'primary';

/**
 * Every color of a range slider variant, by part and state. Values are CSS values, normally
 * `var(--kawai-sys-…)` references.
 */
export interface RangeSliderVariantValues {
  focusRingColor: string;
  fill: {
    background: string;
    readonly: {
      background: string;
    };
    disabled: {
      background: string;
    };
  };
  handle: {
    background: string;
    borderColor: string;
    hover: {
      background: string;
    };
    readonly: {
      background: string;
    };
    disabled: {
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
  track: {
    background: string;
  };
  tooltip: {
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
export type RangeSliderVariantConfig = KawaiVariantConfig<
  RangeSliderVariantValues,
  RangeSliderVariant
>;

/**
 * The range slider sizes, for declaration merging (see {@link KawaiRangeSliderVariants}). Built in: `sm`, `md` (the default, today's look) and `lg`. The pointer target is the 24px-tall track row at every size.
 */
export interface KawaiRangeSliderSizes {
  sm: true;
  md: true;
  lg: true;
}

/** A range slider size name: a built-in one or one an app registered in {@link KawaiRangeSliderSizes}. */
export type RangeSliderSize = Extract<keyof KawaiRangeSliderSizes, string>;

/** The sizes the library defines. */
export type RangeSliderBuiltInSize = 'sm' | 'md' | 'lg';

/**
 * What a range slider size sets. Any CSS value, `var(...)` and `clamp()` included. They only become
 * fallbacks of the comp tokens, so an app's `--kawai-comp-range-slider-*` still wins.
 */
export interface RangeSliderSizeOptions {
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
export interface RangeSliderDefaults {
  variant: RangeSliderVariant;
  variants: Record<RangeSliderBuiltInVariant, RangeSliderVariantValues>;
  size: RangeSliderSize;
  sizes: Record<RangeSliderBuiltInSize, RangeSliderSizeOptions>;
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
  /** A name from `variants` at any level. An unknown name warns in dev mode and falls back to the default. */
  variant?: RangeSliderVariant;
  /** New variants, or changes to existing ones, merged value by value per level. See {@link RangeSliderVariantConfig}. */
  variants?: Partial<Record<RangeSliderVariant, RangeSliderVariantConfig>>;
  /**
   * A name from `sizes` at any level; beats the shared `size` key. An unknown name warns in dev
   * mode and falls back to `md`.
   */
  size?: RangeSliderSize;
  /** New sizes, or changes to existing ones, merged field by field per level; missing fields come from `md`. */
  sizes?: Partial<Record<RangeSliderSize, Partial<RangeSliderSizeOptions>>>;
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
