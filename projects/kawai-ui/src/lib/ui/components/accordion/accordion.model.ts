import type { KawaiDeepPartial } from '../../../utils/options/options';
import type {
  KawaiLabelDefaultsConfig,
  KawaiLabelOptions,
} from '../../directives/label/label.model';
import type { KawaiHaptics } from '../../shared/haptics/haptics.model';
import type { KawaiHeadingLevel } from '../../shared/heading/heading.model';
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
 * What the body does with content wider than the accordion. A `scroll` body is a tab stop, so
 * the keyboard can scroll it.
 */
export type KawaiAccordionOverflow = 'hidden' | 'scroll';

/**
 * Options for `heading`: the shared {@link KawaiLabelOptions}. With a `kawaiAccordionHeading`
 * template, `text` isn't shown but becomes the header button's accessible label, `align` still
 * applies, and `truncate` and `tooltip` don't (the template lays itself out).
 */
export type KawaiAccordionHeadingOptions = KawaiLabelOptions;

export type KawaiAccordionIndicatorPosition = 'start' | 'end';

/**
 * Options for `indicator`. Pass the position alone as a shorthand, any subset of these, or
 * `null` for no indicator.
 */
export interface KawaiAccordionIndicatorOptions {
  /** Side of the header the indicator sits on. `end` is the right side in left-to-right text. */
  position: KawaiAccordionIndicatorPosition;
  /**
   * Turn the indicator 180° while expanded. Defaults to `true` for the built-in chevron and to
   * `false` for a `kawaiAccordionIndicator` template, which can use `expanded` itself.
   */
  rotate: boolean;
}

export type KawaiAccordionBodyLayout = 'attached' | 'separated';
export type KawaiAccordionInnerCorners = 'rounded' | 'square';

/** Options for `layout`. Pass the body layout alone as a shorthand, or any subset of these. */
export interface KawaiAccordionLayoutOptions {
  /**
   * `attached`: header and body share one box, split by a line. `separated`: header and body
   * are separate boxes with a gap between them (`--kawai-comp-accordion-body-gap`).
   */
  body: KawaiAccordionBodyLayout;
  /**
   * Separated layout only: the corners where header and body face each other while expanded.
   * `square` makes the pair read as one split panel.
   */
  innerCorners: KawaiAccordionInnerCorners;
  /**
   * Draw the outline, and in attached layout the line between header and body, where the variant
   * has one. Colors and width come from the variant's `borderColor` and `dividerColor`, and
   * `--kawai-comp-accordion-border-width`.
   */
  border: boolean;
}

/**
 * The accordion variants every built-in look has, for declaration merging. An app that adds one to
 * those looks registers its name here, so templates and `looks` in `provideKawaiDefaults()`
 * type-check it; a look of the app's own lists its variants itself (see {@link KawaiLookRegistry}).
 * Built in: `primary`, an item in one box, header and body.
 */
export interface KawaiAccordionVariantRegistry {
  primary: true;
}

/** An accordion variant's name: one the look has, the app's own look unless given. */
export type KawaiAccordionVariant<Look = KawaiAppLookName> = KawaiLookVariant<'accordion', Look>;

/** The variants the library defines, in each of its looks. */
export type KawaiAccordionBuiltInVariant = 'primary';

/**
 * Every color of an accordion variant, by part and state, and the item's optional looks (blur,
 * shadow, gradient border; in the separated layout, on the header and the body each). Values are
 * CSS values, normally `var(--kawai-sys-…)` references.
 */
export interface KawaiAccordionVariantValues extends KawaiVariantLooks {
  color: string;
  background: string;
  borderColor: string;
  /** Attached layout only: the line between header and body. Left out: none. */
  dividerColor?: string;
  focusRingColor: string;
  header: {
    disabled: {
      color: string;
    };
  };
  indicator: {
    color: string;
  };
}

/**
 * An accordion variant as a look takes it (`looks` in `provideKawaiDefaults()`): any values,
 * `extends` to start from another variant, `class` for a host class. See
 * {@link KawaiVariantConfig}.
 */
export type KawaiAccordionVariantConfig = KawaiVariantConfig<KawaiAccordionVariantValues>;

/**
 * The accordion sizes, for declaration merging (see {@link KawaiAccordionVariantRegistry}). Built in: `sm`, `md` (the default, today's look) and `lg`.
 */
export interface KawaiAccordionSizeRegistry {
  sm: true;
  md: true;
  lg: true;
}

/** An accordion size name: a built-in one or one an app registered in {@link KawaiAccordionSizeRegistry}. */
export type KawaiAccordionSize = Extract<keyof KawaiAccordionSizeRegistry, string>;

/** The sizes the library defines. */
export type KawaiAccordionBuiltInSize = 'sm' | 'md' | 'lg';

/**
 * What an accordion size sets. Any CSS value, `var(...)` and `clamp()` included. They only become
 * fallbacks of the comp tokens, so an app's `--kawai-comp-accordion-*` still wins.
 */
export interface KawaiAccordionSizeOptions {
  /** The header's and body's font size. */
  fontSize: string;
  /** Padding above and below the header text. */
  headerPaddingY: string;
  /** Padding at the header's start and end. */
  headerPaddingX: string;
  /** Padding above and below the body. */
  bodyPaddingY: string;
  /** Padding at the body's start and end. */
  bodyPaddingX: string;
}

/** The accordion's configuration with every value filled in: the shape of its library defaults. */
export interface KawaiAccordionDefaults {
  look: KawaiLook;
  variant: KawaiAccordionBuiltInVariant;
  /** The built-in values by look, then by variant. */
  looks: Record<
    KawaiLookBuiltIn,
    Record<KawaiAccordionBuiltInVariant, KawaiAccordionVariantValues>
  >;
  size: KawaiAccordionSize;
  sizes: Record<KawaiAccordionBuiltInSize, KawaiAccordionSizeOptions>;
  motion: KawaiMotion;
  haptics: KawaiHaptics;
  heading: KawaiAccordionHeadingOptions;
  indicator: KawaiAccordionIndicatorOptions;
  headingLevel: KawaiHeadingLevel;
  layout: KawaiAccordionLayoutOptions;
  overflow: KawaiAccordionOverflow;
  region: boolean;
}

/**
 * The `accordion` part of `provideKawaiDefaults()`. Same values as the inputs, minus content
 * (`heading.text`). Anything left out comes from the level above.
 */
export interface KawaiAccordionDefaultsConfig {
  /**
   * The look: `plain`, `raised`, `glass` or one of the app's own; beats the shared `look` key. An
   * unknown name warns in dev mode and falls back.
   */
  look?: KawaiLook;
  /** A variant the look has. An unknown name warns in dev mode and falls back to the default. */
  variant?: KawaiLookAnyVariant<'accordion'>;
  /**
   * A name from `sizes` at any level; beats the shared `size` key. An unknown name warns in dev
   * mode and falls back to `md`.
   */
  size?: KawaiAccordionSize;
  /** New sizes, or changes to existing ones, merged field by field per level; missing fields come from `md`. */
  sizes?: Partial<Record<KawaiAccordionSize, Partial<KawaiAccordionSizeOptions>>>;
  /**
   * How much the accordion moves: `none`, `subtle` or `expressive`; beats the shared `motion`
   * key at any level. See {@link KawaiMotion}.
   */
  motion?: KawaiMotion;
  /**
   * What the user feels on a phone; combines with the shared `haptics` key, which it beats at any
   * level. See {@link KawaiHaptics}.
   */
  haptics?: KawaiHaptics;
  heading?: KawaiLabelDefaultsConfig;
  headingLevel?: KawaiHeadingLevel;
  indicator?:
    KawaiAccordionIndicatorPosition | KawaiDeepPartial<KawaiAccordionIndicatorOptions> | null;
  layout?: KawaiAccordionBodyLayout | KawaiDeepPartial<KawaiAccordionLayoutOptions>;
  overflow?: KawaiAccordionOverflow;
  /**
   * Whether an expanded body is a `region` landmark. Turn it off where many accordions sit
   * together (a sidebar of panels), so they don't crowd the landmark list.
   */
  region?: boolean;
}

/** Context of the accordion's heading, indicator and body templates. */
export interface KawaiAccordionTemplateContext {
  /** Whether the accordion is expanded, also available as `let-expanded`. */
  $implicit: boolean;
  expanded: boolean;
}
