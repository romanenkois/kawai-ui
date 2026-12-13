import type { KawaiDeepPartial } from '../../../utils/options';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import type { KawaiVariantConfig, KawaiVariantLooks } from '../../shared/styling/styling.model';

export type KawaiTooltipPosition = 'top' | 'bottom' | 'left' | 'right';

/**
 * The tooltip variants, for declaration merging: an app that adds its own in
 * `provideKawaiDefaults({ tooltip: { variants } })` registers the names here, so templates and the
 * registry type-check them (see `KawaiButtonVariantRegistry`). Built in: `tertiary` (the default), filled
 * with the raised surface color; `danger`, for an error explanation on a field or button; and
 * `glass`, frosted and see-through, for a tooltip over an image or a busy background.
 */
export interface KawaiTooltipVariantRegistry {
  tertiary: true;
  danger: true;
  glass: true;
}

/** A tooltip variant name: a built-in one or one an app registered in {@link KawaiTooltipVariantRegistry}. */
export type KawaiTooltipVariant = Extract<keyof KawaiTooltipVariantRegistry, string>;

/** The variants the library defines. */
export type KawaiTooltipBuiltInVariant = 'tertiary' | 'danger' | 'glass';

/**
 * Every color of a tooltip variant, and its optional looks (blur, gradient border; `shadow` it
 * always has). Values are CSS values, normally `var(--kawai-sys-…)` references.
 */
export interface KawaiTooltipVariantValues extends KawaiVariantLooks {
  background: string;
  color: string;
  shadow: string;
  /** The focus ring of clipped text the tooltip made a tab stop. */
  focusRingColor: string;
}

/**
 * A tooltip variant as `provideKawaiDefaults({ tooltip: { variants } })` takes it: any values,
 * `extends` to start from another variant, `class` for a class on the tooltip. See
 * {@link KawaiVariantConfig}.
 */
export type KawaiTooltipVariantConfig = KawaiVariantConfig<
  KawaiTooltipVariantValues,
  KawaiTooltipVariant
>;

/**
 * The tooltip sizes, for declaration merging (see {@link KawaiTooltipVariantRegistry}). Built in: `sm`,
 * `md` (the default, today's look) and `lg`.
 */
export interface KawaiTooltipSizeRegistry {
  sm: true;
  md: true;
  lg: true;
}

/** A tooltip size name: a built-in one or one an app registered in {@link KawaiTooltipSizeRegistry}. */
export type KawaiTooltipSize = Extract<keyof KawaiTooltipSizeRegistry, string>;

/** The sizes the library defines. */
export type KawaiTooltipBuiltInSize = 'sm' | 'md' | 'lg';

/**
 * What a tooltip size sets. Any CSS value, `var(...)` and `clamp()` included. They only become
 * fallbacks of the comp tokens, so an app's `--kawai-comp-tooltip-*` still wins.
 */
export interface KawaiTooltipSizeOptions {
  /** The padding at the tooltip's start and end. */
  paddingX: string;
  /** The padding above and below the text. */
  paddingY: string;
  fontSize: string;
  /** The corner radius. */
  radius: string;
}

/** Options for `kawaiTooltip`. Pass the text alone as a shorthand, or any subset of these. */
export interface KawaiTooltipOptions {
  /** Plain text shown in the tooltip. Empty shows nothing. */
  text: string;
  /**
   * Preferred side. Flips to the opposite side when it would leave the viewport or cover the
   * control the host labels (a field label's tooltip never hides its button or input).
   */
  position: KawaiTooltipPosition;
  /**
   * Only open when the host's own content is clipped, checked when it would open: cut off at the
   * end of the line (`scrollWidth > clientWidth`) or, for text that wraps, at the bottom
   * (`scrollHeight > clientHeight`, e.g. a `-webkit-line-clamp`). The host must be the element
   * that clips, e.g. `overflow: hidden; text-overflow: ellipsis`. Such a tooltip repeats text already in the DOM, so it is not
   * linked through `aria-describedby`.
   */
  onlyWhenTruncated: boolean;
  /**
   * Milliseconds the pointer must rest on the host before the tooltip opens. Keyboard focus
   * always opens it at once. `0` opens on hover at once too.
   */
  showDelay: number;
  /**
   * Milliseconds the tooltip stays after the pointer leaves the host, so the pointer can move
   * onto the tooltip, which keeps it open (WCAG 1.4.13). Blur, Escape and scroll close it at
   * once.
   */
  hideDelay: number;
  /**
   * The look: a name from `tooltip.variants` in `provideKawaiDefaults()`. Default `tertiary`. See
   * {@link KawaiTooltipVariantRegistry}.
   */
  variant: KawaiTooltipVariant;
  /**
   * A name from `tooltip.sizes` in `provideKawaiDefaults()`: `sm`, `md` (default) or `lg` built
   * in. See {@link KawaiTooltipSizeRegistry}.
   */
  size: KawaiTooltipSize;
  /**
   * How much the tooltip moves: `none`, `subtle` (default: it appears and goes at once) or
   * `expressive` (it fades and grows in, and fades out). Beats the shared `motion` key at any
   * level. See {@link KawaiMotion}.
   */
  motion: KawaiMotion;
}

/** The variant and size registries and the motion the tooltip's library defaults hold. */
export interface KawaiTooltipStyleDefaults {
  variant: KawaiTooltipVariant;
  variants: Record<KawaiTooltipBuiltInVariant, KawaiTooltipVariantValues>;
  size: KawaiTooltipSize;
  sizes: Record<KawaiTooltipBuiltInSize, KawaiTooltipSizeOptions>;
  motion: KawaiMotion;
}

/**
 * The `tooltip` part of `provideKawaiDefaults()`: the options minus content (`text`), plus the
 * `variants` and `sizes` registries. Anything left out comes from the level above.
 */
export type KawaiTooltipDefaultsConfig = KawaiDeepPartial<Omit<KawaiTooltipOptions, 'text'>> & {
  /** New variants, or changes to existing ones, merged value by value per level. */
  variants?: Partial<Record<KawaiTooltipVariant, KawaiTooltipVariantConfig>>;
  /** New sizes, or changes to existing ones, merged field by field per level; missing fields come from `md`. */
  sizes?: Partial<Record<KawaiTooltipSize, Partial<KawaiTooltipSizeOptions>>>;
};
