import type { KawaiDeepPartial } from '../../../utils/options';
import type {
  KawaiLabelDefaultsConfig,
  KawaiLabelOptions,
} from '../../directives/label/label.model';
import type { KawaiHaptics } from '../../shared/haptics/haptics.model';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import type { KawaiVariantConfig, KawaiVariantLooks } from '../../shared/styling/styling.model';

/**
 * What shows the switch's state besides colour and the thumb's position: `icons` (a check when
 * on, a dash when off, on the thumb), `text` (`strings.on` / `strings.off` after the track) or `both`. `null`
 * in the input and the defaults shows nothing.
 */
export type KawaiSwitchIndicator = 'icons' | 'text' | 'both';

/**
 * How a read-only switch stands apart from one that can be used:
 * - `hollow`: its thumb is a ring with no fill (grey off, the checked color on); every other
 *   switch looks as usual.
 * - `filled`: every other switch's off track gets a faint fill, so the read-only one is the only
 *   outlined track; its thumb stays solid.
 */
export type KawaiSwitchReadonlyStyle = 'hollow' | 'filled';

/** What screen readers hear about the app's work on the switch. */
export interface KawaiSwitchStatusStrings {
  /**
   * Heard once while `loading`, after `statusAnnounceDelay`. `{label}` is replaced with the label
   * text, so a translation can put it anywhere: `'{label} wird angewendet'`.
   */
  loading: string;
}

/**
 * The text the switch writes itself. Translated through `strings`, `switch.strings` or the shared
 * `strings` key of `provideKawaiDefaults()`.
 */
export interface KawaiSwitchStrings {
  /**
   * The indicator text while the switch is on; shown only with `indicator` `text` or `both`. The
   * space of the longer of `on` and `off` is kept, so nothing moves on a toggle.
   */
  on: string;
  /** The indicator text while the switch is off. */
  off: string;
  /** What screen readers hear about the app's work on the switch. */
  status: KawaiSwitchStatusStrings;
}

/**
 * The switch variants, for declaration merging: an app that adds its own in
 * `provideKawaiDefaults({ switch: { variants } })` registers the names here, so templates and the
 * registry type-check them (see `KawaiButtonVariantRegistry`). Built in: `primary` (the default),
 * an outlined track that fills with the primary color when on, and `glass`, a frosted,
 * see-through track that still fills with the primary color when on, for a switch over an image
 * or a busy background. `filledTrack` is the off track of `readonlyStyle: 'filled'`.
 */
export interface KawaiSwitchVariantRegistry {
  primary: true;
  glass: true;
}

/** A switch variant name: a built-in one or one an app registered in {@link KawaiSwitchVariantRegistry}. */
export type KawaiSwitchVariant = Extract<keyof KawaiSwitchVariantRegistry, string>;

/** The variants the library defines. */
export type KawaiSwitchBuiltInVariant = 'primary' | 'glass';

/**
 * Every color of a switch variant, by part and state, and the optional looks (blur, shadow,
 * gradient border) of the track and the thumb. Values are CSS values, normally
 * `var(--kawai-sys-…)` references.
 */
export interface KawaiSwitchVariantValues {
  focusRingColor: string;
  track: KawaiVariantLooks & {
    background: string;
    borderColor: string;
    hover: KawaiVariantLooks & {
      background: string;
    };
    checked: KawaiVariantLooks & {
      background: string;
      hover: KawaiVariantLooks & {
        background: string;
      };
    };
    readonly: KawaiVariantLooks & {
      background: string;
    };
    disabled: KawaiVariantLooks & {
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
  thumb: KawaiVariantLooks & {
    background: string;
    checked: KawaiVariantLooks & {
      background: string;
    };
    disabled: KawaiVariantLooks & {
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
export type KawaiSwitchVariantConfig = KawaiVariantConfig<
  KawaiSwitchVariantValues,
  KawaiSwitchVariant
>;

/**
 * The switch sizes, for declaration merging (see {@link KawaiSwitchVariantRegistry}). Built in: `sm`, `md` (the default, today's look) and `lg`, with tracks 18, 24 and 32px tall. `sm` is smaller than the 24px pointer target WCAG 2.5.8 asks for: using it is the app's choice.
 */
export interface KawaiSwitchSizeRegistry {
  sm: true;
  md: true;
  lg: true;
}

/** A switch size name: a built-in one or one an app registered in {@link KawaiSwitchSizeRegistry}. */
export type KawaiSwitchSize = Extract<keyof KawaiSwitchSizeRegistry, string>;

/** The sizes the library defines. */
export type KawaiSwitchBuiltInSize = 'sm' | 'md' | 'lg';

/**
 * What a switch size sets. Any CSS value, `var(...)` and `clamp()` included. They only become
 * fallbacks of the comp tokens, so an app's `--kawai-comp-switch-*` still wins.
 */
export interface KawaiSwitchSizeOptions {
  /** The track's height; its width is 1.75 times that, and the thumb follows. */
  trackSize: string;
  /** The font size of the state text (`indicator: 'text'`). */
  stateFontSize: string;
}

/** The switch's configuration with every value filled in: the shape of its library defaults. */
export interface KawaiSwitchDefaults {
  variant: KawaiSwitchVariant;
  variants: Record<KawaiSwitchBuiltInVariant, KawaiSwitchVariantValues>;
  size: KawaiSwitchSize;
  sizes: Record<KawaiSwitchBuiltInSize, KawaiSwitchSizeOptions>;
  motion: KawaiMotion;
  haptics: KawaiHaptics;
  label: KawaiLabelOptions;
  /**
   * What shows the state besides colour and the thumb's position, or `null` for nothing. Hidden
   * from screen readers, which hear the state from the switch itself.
   */
  indicator: KawaiSwitchIndicator | null;
  /** How a read-only switch stands apart from one that can be used. */
  readonlyStyle: KawaiSwitchReadonlyStyle;
  strings: KawaiSwitchStrings;
  /**
   * How long `loading` must last, in milliseconds, before `strings.status.loading` is announced, so
   * a quick change says nothing. `0` announces it once the switch has rendered.
   */
  statusAnnounceDelay: number;
}

/**
 * The `switch` part of `provideKawaiDefaults()`. Same values as the inputs, minus content
 * (`label.text`). Anything left out comes from the level above.
 */
export interface KawaiSwitchDefaultsConfig {
  /** A name from `variants` at any level. An unknown name warns in dev mode and falls back to the default. */
  variant?: KawaiSwitchVariant;
  /** New variants, or changes to existing ones, merged value by value per level. See {@link KawaiSwitchVariantConfig}. */
  variants?: Partial<Record<KawaiSwitchVariant, KawaiSwitchVariantConfig>>;
  /**
   * A name from `sizes` at any level; beats the shared `size` key. An unknown name warns in dev
   * mode and falls back to `md`.
   */
  size?: KawaiSwitchSize;
  /** New sizes, or changes to existing ones, merged field by field per level; missing fields come from `md`. */
  sizes?: Partial<Record<KawaiSwitchSize, Partial<KawaiSwitchSizeOptions>>>;
  /**
   * How much the switch moves: `none`, `subtle` or `expressive`; beats the shared `motion`
   * key at any level. See {@link KawaiMotion}.
   */
  motion?: KawaiMotion;
  /**
   * What the user feels on a phone; combines with the shared `haptics` key, which it beats at any
   * level. See {@link KawaiHaptics}.
   */
  haptics?: KawaiHaptics;
  label?: KawaiLabelDefaultsConfig;
  indicator?: KawaiSwitchIndicator | null;
  readonlyStyle?: KawaiSwitchReadonlyStyle;
  /** Beats the shared `strings.switch`, whichever level either is set at. */
  strings?: KawaiDeepPartial<KawaiSwitchStrings>;
  statusAnnounceDelay?: number;
}
