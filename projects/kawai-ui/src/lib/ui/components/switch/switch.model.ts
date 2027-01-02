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
import type { KawaiVariantConfig, KawaiVariantLooks } from '../../shared/styling/styling.model';

/**
 * What shows the switch's state besides colour and the thumb's position: `icons` (a check when
 * on, a dash when off, on the thumb), `text` (`strings.on` / `strings.off` after the track) or `both`. `null`
 * in the input and the defaults shows nothing.
 */
export type KawaiSwitchIndicator = 'icons' | 'text' | 'both';

/**
 * How a read-only switch stands apart from one that can be used:
 * - `locked` (the default): a flat gray track with no outline, on or off.
 * - `hollow`: no fill, an outlined track and a ring for a thumb, in the checked color while on.
 */
export type KawaiSwitchReadonlyStyle = 'locked' | 'hollow';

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
 * The switch variants every built-in look has, for declaration merging. An app that adds one to
 * those looks registers its name here, so templates and `looks` in `provideKawaiDefaults()`
 * type-check it; a look of the app's own lists its variants itself (see {@link KawaiLookRegistry}).
 * Built in: `primary`, a track that fills with the primary color when on.
 */
export interface KawaiSwitchVariantRegistry {
  primary: true;
}

/** A switch variant's name: one the look has, the app's own look unless given. */
export type KawaiSwitchVariant<Look = KawaiAppLookName> = KawaiLookVariant<'switch', Look>;

/** The variants the library defines, in each of its looks. */
export type KawaiSwitchBuiltInVariant = 'primary';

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
    /** Read-only, on or off. */
    readonly: KawaiVariantLooks & {
      background: string;
      borderColor: string;
    };
    /**
     * Read-only with `readonlyStyle: 'hollow'`. The thumb's ring and icon take `borderColor`; while
     * on, all three take `checked.background`.
     */
    hollow: KawaiVariantLooks & {
      background: string;
      borderColor: string;
    };
    /** The whole track also fades (`--kawai-sys-opacity-disabled`). */
    disabled: KawaiVariantLooks & {
      background: string;
      borderColor: string;
    };
  };
  thumb: KawaiVariantLooks & {
    background: string;
    checked: KawaiVariantLooks & {
      background: string;
    };
    /** Read-only, except with `readonlyStyle: 'hollow'`. */
    readonly: KawaiVariantLooks & {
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
    /** Read-only, except with `readonlyStyle: 'hollow'`. */
    readonly: {
      color: string;
    };
    disabled: {
      color: string;
    };
  };
  label: {
    color: string;
    /** The `*` of a required control. Left out: the default variant's, else the label's color. */
    requiredMarkColor?: string;
  };
  state: {
    color: string;
    disabled: {
      color: string;
    };
  };
}

/**
 * A switch variant as a look takes it (`looks` in `provideKawaiDefaults()`): any values,
 * `extends` to start from another variant, `class` for a host class. See
 * {@link KawaiVariantConfig}.
 */
export type KawaiSwitchVariantConfig = KawaiVariantConfig<KawaiSwitchVariantValues>;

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
  look: KawaiLook;
  variant: KawaiSwitchBuiltInVariant;
  /** The built-in values by look, then by variant. */
  looks: Record<KawaiLookBuiltIn, Record<KawaiSwitchBuiltInVariant, KawaiSwitchVariantValues>>;
  size: KawaiSwitchSize;
  sizes: Record<KawaiSwitchBuiltInSize, KawaiSwitchSizeOptions>;
  motion: KawaiMotion;
  disabledStyle: KawaiDisabledStyle;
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
  /**
   * The look: `plain`, `raised`, `glass` or one of the app's own; beats the shared `look` key. An
   * unknown name warns in dev mode and falls back.
   */
  look?: KawaiLook;
  /** A variant the look has. An unknown name warns in dev mode and falls back to the default. */
  variant?: KawaiLookAnyVariant<'switch'>;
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
  indicator?: KawaiSwitchIndicator | null;
  readonlyStyle?: KawaiSwitchReadonlyStyle;
  /** Beats the shared `strings.switch`, whichever level either is set at. */
  strings?: KawaiDeepPartial<KawaiSwitchStrings>;
  statusAnnounceDelay?: number;
}
