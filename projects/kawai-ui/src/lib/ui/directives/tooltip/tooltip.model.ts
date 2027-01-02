import type { KawaiDeepPartial } from '../../../utils/options/options';
import type {
  KawaiAppLookName,
  KawaiLook,
  KawaiLookAnyVariant,
  KawaiLookBuiltIn,
  KawaiLookVariant,
} from '../../shared/look/look.model';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import type { KawaiVariantConfig, KawaiVariantLooks } from '../../shared/styling/styling.model';

export type KawaiTooltipPosition = 'top' | 'bottom' | 'left' | 'right';

/**
 * The tooltip variants every built-in look has, for declaration merging. An app that adds one to
 * those looks registers its name here, so templates and `looks` in `provideKawaiDefaults()`
 * type-check it; a look of the app's own lists its variants itself (see {@link KawaiLookRegistry}).
 * Built in: `primary` (the default), a small surface above the page, and `danger`, for an error
 * explanation on a field or button.
 */
export interface KawaiTooltipVariantRegistry {
  primary: true;
  danger: true;
}

/** A tooltip variant's name: one the look has, the app's own look unless given. */
export type KawaiTooltipVariant<Look = KawaiAppLookName> = KawaiLookVariant<'tooltip', Look>;

/** The variants the library defines, in each of its looks. */
export type KawaiTooltipBuiltInVariant = 'primary' | 'danger';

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
 * A tooltip variant as a look takes it (`looks` in `provideKawaiDefaults()`): any values,
 * `extends` to start from another variant, `class` for a class on the tooltip. See
 * {@link KawaiVariantConfig}.
 */
export type KawaiTooltipVariantConfig = KawaiVariantConfig<KawaiTooltipVariantValues>;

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
   * What the tooltip is made of: `plain`, `raised`, `glass` or a look of the app's own, defined
   * under `looks` in `provideKawaiDefaults()`. Default `plain`; beats the shared `look` key at any
   * level. See {@link KawaiLookRegistry}.
   */
  look: KawaiLook;
  /** A variant the look has. Default `primary`. See {@link KawaiTooltipVariantRegistry}. */
  variant: KawaiLookAnyVariant<'tooltip'>;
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

/**
 * What `kawaiTooltip` takes: any subset of {@link KawaiTooltipOptions}, its `variant` checked
 * against its `look`, or against the app's look without one.
 */
export type KawaiTooltipInput<Look extends KawaiLook = KawaiAppLookName> = KawaiDeepPartial<
  Omit<KawaiTooltipOptions, 'look' | 'variant'>
> & { look?: Look; variant?: KawaiTooltipVariant<Look> };

/** The looks, the size registry and the motion the tooltip's library defaults hold. */
export interface KawaiTooltipStyleDefaults {
  look: KawaiLook;
  variant: KawaiTooltipBuiltInVariant;
  /** The built-in values by look, then by variant. */
  looks: Record<KawaiLookBuiltIn, Record<KawaiTooltipBuiltInVariant, KawaiTooltipVariantValues>>;
  size: KawaiTooltipSize;
  sizes: Record<KawaiTooltipBuiltInSize, KawaiTooltipSizeOptions>;
  motion: KawaiMotion;
}

/**
 * The `tooltip` part of `provideKawaiDefaults()`: the options minus content (`text`), plus the
 * `sizes` registry. Anything left out comes from the level above.
 */
export type KawaiTooltipDefaultsConfig = KawaiDeepPartial<Omit<KawaiTooltipOptions, 'text'>> & {
  /** New sizes, or changes to existing ones, merged field by field per level; missing fields come from `md`. */
  sizes?: Partial<Record<KawaiTooltipSize, Partial<KawaiTooltipSizeOptions>>>;
};
