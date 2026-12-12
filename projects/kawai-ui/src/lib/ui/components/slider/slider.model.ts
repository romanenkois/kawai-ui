import type { KawaiDeepPartial } from '../../../utils/options';
import type {
  KawaiLabelDefaultsConfig,
  KawaiLabelOptions,
} from '../../directives/label/label.model';
import type { KawaiVariantConfig } from '../../shared/styling/styling.model';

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
 * How a read-only slider looks: `outlined` (the handle and fill are outlined, not filled),
 * `normal` (as usual) or `track` (the fill without a handle).
 */
export type KawaiSliderReadonlyStyle = 'outlined' | 'normal' | 'track';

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

/** What a `kawaiSliderHandle` template gets: `let-value`, `let-text="text"`, … */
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

/**
 * The slider variants, for declaration merging: an app that adds its own in
 * `provideKawaiDefaults({ slider: { variants } })` registers the names here, so templates and the
 * registry type-check them (see `KawaiButtonVariantRegistry`). Built in: `primary` (the default), a primary fill and handle on a neutral track.
 */
export interface KawaiSliderVariantRegistry {
  primary: true;
}

/** A slider variant name: a built-in one or one an app registered in {@link KawaiSliderVariantRegistry}. */
export type KawaiSliderVariant = Extract<keyof KawaiSliderVariantRegistry, string>;

/** The variants the library defines. */
export type KawaiSliderBuiltInVariant = 'primary';

/**
 * Every color of a slider variant, by part and state. Values are CSS values, normally
 * `var(--kawai-sys-…)` references.
 */
export interface KawaiSliderVariantValues {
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
 * A slider variant as `provideKawaiDefaults({ slider: { variants } })` takes it: any values,
 * `extends` to start from another variant, `class` for a host class. See
 * {@link KawaiVariantConfig}.
 */
export type KawaiSliderVariantConfig = KawaiVariantConfig<
  KawaiSliderVariantValues,
  KawaiSliderVariant
>;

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
  variant: KawaiSliderVariant;
  variants: Record<KawaiSliderBuiltInVariant, KawaiSliderVariantValues>;
  size: KawaiSliderSize;
  sizes: Record<KawaiSliderBuiltInSize, KawaiSliderSizeOptions>;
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
  /** A name from `variants` at any level. An unknown name warns in dev mode and falls back to the default. */
  variant?: KawaiSliderVariant;
  /** New variants, or changes to existing ones, merged value by value per level. See {@link KawaiSliderVariantConfig}. */
  variants?: Partial<Record<KawaiSliderVariant, KawaiSliderVariantConfig>>;
  /**
   * A name from `sizes` at any level; beats the shared `size` key. An unknown name warns in dev
   * mode and falls back to `md`.
   */
  size?: KawaiSliderSize;
  /** New sizes, or changes to existing ones, merged field by field per level; missing fields come from `md`. */
  sizes?: Partial<Record<KawaiSliderSize, Partial<KawaiSliderSizeOptions>>>;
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
