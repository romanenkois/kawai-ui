import type { KawaiDeepPartial } from '../../../utils/options/options';
import type {
  KawaiLabelDefaultsConfig,
  KawaiLabelOptions,
} from '../../directives/label/label.model';
import type { KawaiDisabledStyle } from '../../shared/disabled/disabled.model';
import type { KawaiHaptics } from '../../shared/haptics/haptics.model';
import type {
  KawaiAppLookName,
  KawaiLook,
  KawaiLookAnyVariant,
  KawaiLookBuiltIn,
  KawaiLookVariant,
} from '../../shared/look/look.model';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import type {
  KawaiSliderDisplayKind,
  KawaiSliderDisplayOptions,
  KawaiSliderEndLabels,
  KawaiSliderFormat,
  KawaiSliderHandleShape,
  KawaiSliderOrientation,
  KawaiSliderReadonlyStyle,
  KawaiSliderTickOptions,
} from '../../shared/slider/slider.model';
import type { KawaiVariantConfig, KawaiVariantLooks } from '../../shared/styling/styling.model';

/**
 * The slider variants every built-in look has, for declaration merging. An app that adds one to
 * those looks registers its name here, so templates and `looks` in `provideKawaiDefaults()`
 * type-check it; a look of the app's own lists its variants itself (see {@link KawaiLookRegistry}).
 * Built in: `primary`, a primary fill and handle on a neutral track.
 */
export interface KawaiSliderVariantRegistry {
  primary: true;
}

/** A slider variant's name: one the look has, the app's own look unless given. */
export type KawaiSliderVariant<Look = KawaiAppLookName> = KawaiLookVariant<'slider', Look>;

/** The variants the library defines, in each of its looks. */
export type KawaiSliderBuiltInVariant = 'primary';

/**
 * Every color of a slider variant, by part and state, and the optional looks (blur, shadow,
 * gradient border) of the track, fill, handle and tooltip. Values are CSS values, normally
 * `var(--kawai-sys-…)` references. A drawn handle (`triangle`, `pin`) or an app's own one takes
 * no looks.
 */
export interface KawaiSliderVariantValues {
  focusRingColor: string;
  fill: KawaiVariantLooks & {
    background: string;
    /** Read-only with `readonlyStyle: 'locked'`. */
    readonly: KawaiVariantLooks & {
      background: string;
    };
    /** Read-only with `readonlyStyle: 'hollow'`. Its outline is `background`. */
    hollow: KawaiVariantLooks & {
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
    /** Read-only with `readonlyStyle: 'locked'`. */
    readonly: KawaiVariantLooks & {
      background: string;
      borderColor: string;
    };
    /** Read-only with `readonlyStyle: 'hollow'`. Its outline is the fill's `background`. */
    hollow: KawaiVariantLooks & {
      background: string;
    };
    disabled: KawaiVariantLooks & {
      background: string;
      borderColor: string;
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
  };
  scaleLabel: {
    color: string;
  };
  track: KawaiVariantLooks & {
    background: string;
    /** A ring inside the track's edge, under the fill. Left out: none. */
    borderColor?: string;
    /** Read-only with `readonlyStyle: 'locked'`. */
    readonly: KawaiVariantLooks & {
      background: string;
      borderColor?: string;
    };
    /** The whole slider also fades (`--kawai-sys-opacity-disabled`). */
    disabled: KawaiVariantLooks & {
      background: string;
      borderColor?: string;
    };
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
    /** Left out: none. */
    background?: string;
    borderColor: string;
    /** Left out: none. Gone while read-only or disabled. */
    shadow?: string;
    color: string;
    readonly: {
      background: string;
      borderColor: string;
    };
    disabled: {
      color: string;
      background: string;
      borderColor: string;
    };
  };
}

/**
 * A slider variant as a look takes it (`looks` in `provideKawaiDefaults()`): any values,
 * `extends` to start from another variant, `class` for a host class. See
 * {@link KawaiVariantConfig}.
 */
export type KawaiSliderVariantConfig = KawaiVariantConfig<KawaiSliderVariantValues>;

/**
 * The slider sizes, for declaration merging (see {@link KawaiSliderVariantRegistry}). Built in: `sm`, `md` (the default, today's look) and `lg`. The pointer target is the 24px-tall track row at every size.
 */
export interface KawaiSliderSizeRegistry {
  sm: true;
  md: true;
  lg: true;
}

/** A slider size name: a built-in one or one an app registered in {@link KawaiSliderSizeRegistry}. */
export type KawaiSliderSize = Extract<keyof KawaiSliderSizeRegistry, string>;

/** The sizes the library defines. */
export type KawaiSliderBuiltInSize = 'sm' | 'md' | 'lg';

/**
 * What a slider size sets. Any CSS value, `var(...)` and `clamp()` included. They only become
 * fallbacks of the comp tokens, so an app's `--kawai-comp-slider-*` still wins.
 */
export interface KawaiSliderSizeOptions {
  /** The handle's size. */
  handleSize: string;
  /** The track's thickness. */
  trackSize: string;
  /** The font size of the scale's labels. */
  scaleLabelFontSize: string;
  /** The font size of the value tooltip. */
  tooltipFontSize: string;
}

/** The slider's configuration with every value filled in: the shape of its library defaults. */
export interface KawaiSliderDefaults {
  look: KawaiLook;
  variant: KawaiSliderBuiltInVariant;
  /** The built-in values by look, then by variant. */
  looks: Record<KawaiLookBuiltIn, Record<KawaiSliderBuiltInVariant, KawaiSliderVariantValues>>;
  size: KawaiSliderSize;
  sizes: Record<KawaiSliderBuiltInSize, KawaiSliderSizeOptions>;
  motion: KawaiMotion;
  disabledStyle: KawaiDisabledStyle;
  haptics: KawaiHaptics;
  label: KawaiLabelOptions;
  /** The value display. `null` at a level turns it off. */
  display: KawaiSliderDisplayOptions;
  /** The value above the handle (beside it when vertical) while dragging or keyboard-focused. */
  tooltip: boolean;
  /**
   * Tick marks, or `null` for none. When a level turns them on, it merges over
   * `KAWAI_SLIDER_TICK_DEFAULTS`.
   */
  ticks: KawaiSliderTickOptions | null;
  /** The formatted `min` and `max` at the track's ends, or `null` for none. */
  endLabels: KawaiSliderEndLabels | null;
  /** The handle's shape. A `kawaiSliderHandle` template replaces it. */
  handle: KawaiSliderHandleShape;
  /** How a read-only slider looks. */
  readonlyStyle: KawaiSliderReadonlyStyle;
  orientation: KawaiSliderOrientation;
  /** How values are written, or `null` for the number with as many decimals as `step`. */
  format: KawaiSliderFormat | null;
}

/**
 * The `slider` part of `provideKawaiDefaults()`. Same values as the inputs, minus content
 * (`label.text`). Anything left out comes from the level above.
 */
export interface KawaiSliderDefaultsConfig {
  /**
   * The look: `plain`, `raised`, `glass` or one of the app's own; beats the shared `look` key. An
   * unknown name warns in dev mode and falls back.
   */
  look?: KawaiLook;
  /** A variant the look has. An unknown name warns in dev mode and falls back to the default. */
  variant?: KawaiLookAnyVariant<'slider'>;
  /**
   * A name from `sizes` at any level; beats the shared `size` key. An unknown name warns in dev
   * mode and falls back to `md`.
   */
  size?: KawaiSliderSize;
  /** New sizes, or changes to existing ones, merged field by field per level; missing fields come from `md`. */
  sizes?: Partial<Record<KawaiSliderSize, Partial<KawaiSliderSizeOptions>>>;
  /**
   * How much the slider moves: `none`, `subtle` or `expressive`; beats the shared `motion`
   * key at any level. See {@link KawaiMotion}.
   */
  motion?: KawaiMotion;
  /**
   * What fades while it is disabled: `control`, or `all`, the label too; beats the shared
   * `disabledStyle` key at any level. See {@link KawaiDisabledStyle}.
   */
  disabledStyle?: KawaiDisabledStyle;
  /**
   * What the user feels on a phone; combines with the shared `haptics` key, which it beats at any
   * level. See {@link KawaiHaptics}.
   */
  haptics?: KawaiHaptics;
  label?: KawaiLabelDefaultsConfig;
  display?: KawaiSliderDisplayKind | KawaiDeepPartial<KawaiSliderDisplayOptions> | null;
  tooltip?: boolean;
  ticks?: 'steps' | number[] | KawaiDeepPartial<KawaiSliderTickOptions> | null;
  endLabels?: KawaiSliderEndLabels | null;
  handle?: KawaiSliderHandleShape;
  readonlyStyle?: KawaiSliderReadonlyStyle;
  orientation?: KawaiSliderOrientation;
  format?: KawaiSliderFormat | null;
}
