import type { KawaiDeepPartial } from '../../../utils/options';
import type { KawaiHeadingLevel } from '../../shared/heading/heading.model';
import type {
  KawaiLabelDefaultsConfig,
  KawaiLabelOptions,
} from '../../directives/label/label.model';
import type { KawaiVariantConfig } from '../../shared/styling/styling.model';

/**
 * What the body does with content wider than the accordion. A `scroll` body is a tab stop, so
 * the keyboard can scroll it.
 */
export type AccordionOverflow = 'hidden' | 'scroll';

/**
 * Options for `heading`: the shared {@link KawaiLabelOptions}. With a `kawaiAccordionHeading`
 * template, `text` isn't shown but becomes the header button's accessible label, `align` still
 * applies, and `truncate` and `tooltip` don't (the template lays itself out).
 */
export type AccordionHeadingOptions = KawaiLabelOptions;

export type AccordionIndicatorPosition = 'start' | 'end';

/**
 * Options for `indicator`. Pass the position alone as a shorthand, any subset of these, or
 * `null` for no indicator.
 */
export interface AccordionIndicatorOptions {
  /** Side of the header the indicator sits on. `end` is the right side in left-to-right text. */
  position: AccordionIndicatorPosition;
  /**
   * Turn the indicator 180° while expanded. Defaults to `true` for the built-in chevron and to
   * `false` for a `kawaiAccordionIndicator` template, which can use `expanded` itself.
   */
  rotate: boolean;
}

export type AccordionBodyLayout = 'attached' | 'separated';
export type AccordionInnerCorners = 'rounded' | 'square';

/** Options for `layout`. Pass the body layout alone as a shorthand, or any subset of these. */
export interface AccordionLayoutOptions {
  /**
   * `attached`: header and body share one box, split by a line. `separated`: header and body
   * are separate boxes with a gap between them (`--kawai-comp-accordion-body-gap`).
   */
  body: AccordionBodyLayout;
  /**
   * Separated layout only: the corners where header and body face each other while expanded.
   * `square` makes the pair read as one split panel.
   */
  innerCorners: AccordionInnerCorners;
  /**
   * Draw the outline, and in attached layout the line between header and body. Color and width
   * come from the variant's `borderColor` and `--kawai-comp-accordion-border-width`.
   */
  border: boolean;
}

/**
 * The accordion variants, for declaration merging: an app that adds its own in
 * `provideKawaiDefaults({ accordion: { variants } })` registers the names here, so templates and the
 * registry type-check them (see `KawaiButtonVariants`). Built in: `tertiary` (the default), filled with the surface color and bordered.
 */
export interface KawaiAccordionVariants {
  tertiary: true;
}

/** An accordion variant name: a built-in one or one an app registered in {@link KawaiAccordionVariants}. */
export type AccordionVariant = Extract<keyof KawaiAccordionVariants, string>;

/** The variants the library defines. */
export type AccordionBuiltInVariant = 'tertiary';

/**
 * Every color of an accordion variant, by part and state. Values are CSS values, normally
 * `var(--kawai-sys-…)` references.
 */
export interface AccordionVariantValues {
  color: string;
  background: string;
  borderColor: string;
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
 * An accordion variant as `provideKawaiDefaults({ accordion: { variants } })` takes it: any values,
 * `extends` to start from another variant, `class` for a host class. See
 * {@link KawaiVariantConfig}.
 */
export type AccordionVariantConfig = KawaiVariantConfig<AccordionVariantValues, AccordionVariant>;

/**
 * The accordion sizes, for declaration merging (see {@link KawaiAccordionVariants}). Built in: `sm`, `md` (the default, today's look) and `lg`.
 */
export interface KawaiAccordionSizes {
  sm: true;
  md: true;
  lg: true;
}

/** An accordion size name: a built-in one or one an app registered in {@link KawaiAccordionSizes}. */
export type AccordionSize = Extract<keyof KawaiAccordionSizes, string>;

/** The sizes the library defines. */
export type AccordionBuiltInSize = 'sm' | 'md' | 'lg';

/**
 * What an accordion size sets. Any CSS value, `var(...)` and `clamp()` included. They only become
 * fallbacks of the comp tokens, so an app's `--kawai-comp-accordion-*` still wins.
 */
export interface AccordionSizeOptions {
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
export interface AccordionDefaults {
  variant: AccordionVariant;
  variants: Record<AccordionBuiltInVariant, AccordionVariantValues>;
  size: AccordionSize;
  sizes: Record<AccordionBuiltInSize, AccordionSizeOptions>;
  heading: AccordionHeadingOptions;
  indicator: AccordionIndicatorOptions;
  headingLevel: KawaiHeadingLevel;
  layout: AccordionLayoutOptions;
  overflow: AccordionOverflow;
  region: boolean;
}

/**
 * The `accordion` part of `provideKawaiDefaults()`. Same values as the inputs, minus content
 * (`heading.text`). Anything left out comes from the level above.
 */
export interface AccordionDefaultsConfig {
  /** A name from `variants` at any level. An unknown name warns in dev mode and falls back to the default. */
  variant?: AccordionVariant;
  /** New variants, or changes to existing ones, merged value by value per level. See {@link AccordionVariantConfig}. */
  variants?: Partial<Record<AccordionVariant, AccordionVariantConfig>>;
  /**
   * A name from `sizes` at any level; beats the shared `size` key. An unknown name warns in dev
   * mode and falls back to `md`.
   */
  size?: AccordionSize;
  /** New sizes, or changes to existing ones, merged field by field per level; missing fields come from `md`. */
  sizes?: Partial<Record<AccordionSize, Partial<AccordionSizeOptions>>>;
  heading?: KawaiLabelDefaultsConfig;
  headingLevel?: KawaiHeadingLevel;
  indicator?: AccordionIndicatorPosition | KawaiDeepPartial<AccordionIndicatorOptions> | null;
  layout?: AccordionBodyLayout | KawaiDeepPartial<AccordionLayoutOptions>;
  overflow?: AccordionOverflow;
  /**
   * Whether an expanded body is a `region` landmark. Turn it off where many accordions sit
   * together (a sidebar of panels), so they don't crowd the landmark list.
   */
  region?: boolean;
}

/** Context of the accordion's heading, indicator and body templates. */
export interface AccordionTemplateContext {
  /** Whether the accordion is expanded, also available as `let-expanded`. */
  $implicit: boolean;
  expanded: boolean;
}
