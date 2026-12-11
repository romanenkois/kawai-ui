import type {
  KawaiLabelDefaultsConfig,
  KawaiLabelOptions,
} from '../../directives/label/label.model';
import type { KawaiVariantConfig } from '../../shared/styling/styling.model';

/**
 * What shows the switch's state besides colour and the thumb's position: `icons` (a check when
 * on, a dash when off, on the thumb), `text` (`stateLabels` after the track) or `both`. `null`
 * in the input and the defaults shows nothing.
 */
export type SwitchIndicator = 'icons' | 'text' | 'both';

/**
 * How a read-only switch stands apart from one that can be used:
 * - `hollow`: its thumb is a ring with no fill (grey off, the checked color on); every other
 *   switch looks as usual.
 * - `filled`: every other switch's off track gets a faint fill, so the read-only one is the only
 *   outlined track; its thumb stays solid.
 */
export type SwitchReadonlyStyle = 'hollow' | 'filled';

/** What screen readers hear for each status, for translation. */
export interface SwitchStatusLabels {
  /**
   * Heard once while `loading`, after `statusAnnounceDelay`. `{label}` is replaced with the label
   * text, so a translation can put it anywhere: `'{label} wird angewendet'`.
   */
  loading: string;
}

/** The indicator text for each state, for translation. */
export interface SwitchStateLabels {
  /** Shown while the switch is on. */
  on: string;
  /** Shown while the switch is off. */
  off: string;
}

/**
 * The switch variants, for declaration merging: an app that adds its own in
 * `provideKawaiDefaults({ switch: { variants } })` registers the names here, so templates and the
 * registry type-check them (see `KawaiButtonVariants`). Built in: `primary` (the default), an outlined track that fills with the primary color when on. `filledTrack` is the off track of `readonlyStyle: 'filled'`.
 */
export interface KawaiSwitchVariants {
  primary: true;
}

/** A switch variant name: a built-in one or one an app registered in {@link KawaiSwitchVariants}. */
export type SwitchVariant = Extract<keyof KawaiSwitchVariants, string>;

/** The variants the library defines. */
export type SwitchBuiltInVariant = 'primary';

/**
 * Every color of a switch variant, by part and state. Values are CSS values, normally
 * `var(--kawai-sys-…)` references.
 */
export interface SwitchVariantValues {
  focusRingColor: string;
  track: {
    background: string;
    borderColor: string;
    hover: {
      background: string;
    };
    checked: {
      background: string;
      hover: {
        background: string;
      };
    };
    readonly: {
      background: string;
    };
    disabled: {
      background: string;
      borderColor: string;
    };
  };
  filledTrack: {
    background: string;
    hover: {
      background: string;
    };
  };
  thumb: {
    background: string;
    checked: {
      background: string;
    };
    disabled: {
      background: string;
    };
  };
  icon: {
    color: string;
    checked: {
      color: string;
    };
    disabled: {
      color: string;
    };
  };
  label: {
    color: string;
    disabled: {
      color: string;
    };
  };
  state: {
    color: string;
    disabled: {
      color: string;
    };
  };
}

/**
 * A switch variant as `provideKawaiDefaults({ switch: { variants } })` takes it: any values,
 * `extends` to start from another variant, `class` for a host class. See
 * {@link KawaiVariantConfig}.
 */
export type SwitchVariantConfig = KawaiVariantConfig<SwitchVariantValues, SwitchVariant>;

/**
 * The switch sizes, for declaration merging (see {@link KawaiSwitchVariants}). Built in: `sm`, `md` (the default, today's look) and `lg`, with tracks 18, 24 and 32px tall. `sm` is smaller than the 24px pointer target WCAG 2.5.8 asks for: using it is the app's choice.
 */
export interface KawaiSwitchSizes {
  sm: true;
  md: true;
  lg: true;
}

/** A switch size name: a built-in one or one an app registered in {@link KawaiSwitchSizes}. */
export type SwitchSize = Extract<keyof KawaiSwitchSizes, string>;

/** The sizes the library defines. */
export type SwitchBuiltInSize = 'sm' | 'md' | 'lg';

/**
 * What a switch size sets. Any CSS value, `var(...)` and `clamp()` included. They only become
 * fallbacks of the comp tokens, so an app's `--kawai-comp-switch-*` still wins.
 */
export interface SwitchSizeOptions {
  /** The track's height; its width is 1.75 times that, and the thumb follows. */
  trackSize: string;
  /** The font size of the state text (`indicator: 'text'`). */
  stateFontSize: string;
}

/** The switch's configuration with every value filled in: the shape of its library defaults. */
export interface SwitchDefaults {
  variant: SwitchVariant;
  variants: Record<SwitchBuiltInVariant, SwitchVariantValues>;
  size: SwitchSize;
  sizes: Record<SwitchBuiltInSize, SwitchSizeOptions>;
  label: KawaiLabelOptions;
  /**
   * What shows the state besides colour and the thumb's position, or `null` for nothing. Hidden
   * from screen readers, which hear the state from the switch itself.
   */
  indicator: SwitchIndicator | null;
  /**
   * The indicator text; shown only with `indicator` `text` or `both`. The space of the longer
   * one is kept, so nothing moves on a toggle.
   */
  stateLabels: SwitchStateLabels;
  /** How a read-only switch stands apart from one that can be used. */
  readonlyStyle: SwitchReadonlyStyle;
  /** What screen readers hear for each status. */
  statusLabels: SwitchStatusLabels;
  /**
   * How long `loading` must last, in milliseconds, before `statusLabels.loading` is announced, so
   * a quick change says nothing. `0` announces it once the switch has rendered.
   */
  statusAnnounceDelay: number;
}

/**
 * The `switch` part of `provideKawaiDefaults()`. Same values as the inputs, minus content
 * (`label.text`). Anything left out comes from the level above.
 */
export interface SwitchDefaultsConfig {
  /** A name from `variants` at any level. An unknown name warns in dev mode and falls back to the default. */
  variant?: SwitchVariant;
  /** New variants, or changes to existing ones, merged value by value per level. See {@link SwitchVariantConfig}. */
  variants?: Partial<Record<SwitchVariant, SwitchVariantConfig>>;
  /**
   * A name from `sizes` at any level; beats the shared `size` key. An unknown name warns in dev
   * mode and falls back to `md`.
   */
  size?: SwitchSize;
  /** New sizes, or changes to existing ones, merged field by field per level; missing fields come from `md`. */
  sizes?: Partial<Record<SwitchSize, Partial<SwitchSizeOptions>>>;
  label?: KawaiLabelDefaultsConfig;
  indicator?: SwitchIndicator | null;
  stateLabels?: Partial<SwitchStateLabels>;
  readonlyStyle?: SwitchReadonlyStyle;
  statusLabels?: Partial<SwitchStatusLabels>;
  statusAnnounceDelay?: number;
}
