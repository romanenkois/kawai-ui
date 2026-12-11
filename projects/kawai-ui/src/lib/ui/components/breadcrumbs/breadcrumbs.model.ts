import type { KawaiDeepPartial } from '../../../utils/options';
import type { KawaiVariantConfig } from '../../shared/styling/styling.model';

/**
 * What a path too long for its row does:
 * - `wrap`: goes on over more lines
 * - `scroll`: scrolls sideways on one line, starting at the current crumb
 * - `expand`: hides crumbs after the first behind a `…` button that shows them all
 */
export type BreadcrumbsOverflow = 'wrap' | 'scroll' | 'expand';

/** What link and button crumbs share. */
export interface BreadcrumbBase {
  /** Shown text, and the accessible name. */
  text: string;
  /**
   * Name of a projected `<ng-template kawaiBreadcrumbsIcon="…">`, shown before the text. A name
   * with no template warns in dev mode and shows the text alone.
   */
  icon?: string;
  /**
   * Shows only the icon; `text` stays the accessible name and becomes a tooltip. The current crumb
   * always shows its text too.
   */
  iconOnly?: boolean;
}

/**
 * A crumb that acts in place: a button. `T` is the app's own value type, any value at all, as in
 * `InfoLink<T>`. Left out, it is `string | null`.
 */
export interface BreadcrumbButtonItem<T = string | null> extends BreadcrumbBase {
  /** Emitted with the item by `itemClicked`. */
  value: T;
  link?: undefined;
}

/** A crumb that goes to a page: a link. */
export interface BreadcrumbLinkItem<T = string | null> extends BreadcrumbBase {
  /** The URL (`href`). */
  link: string;
  value?: T;
}

/** One crumb of a path: a link when it has a `link`, otherwise a button. */
export type BreadcrumbItem<T = string | null> = BreadcrumbButtonItem<T> | BreadcrumbLinkItem<T>;

/** What `linkClicked` emits. */
export interface BreadcrumbLinkClick<T = string | null> {
  item: BreadcrumbLinkItem<T>;
  /** The native click; `preventDefault()` stops the browser from following the link. */
  event: MouseEvent;
}

/** Text the library writes for screen readers. */
export interface BreadcrumbsLabels {
  /** Name of the whole path, unless it has its own `aria-label`. */
  path: string;
  /** Name of the `…` button; `{count}` is the number of hidden crumbs. */
  more: string;
}

/** Context of a `kawaiBreadcrumbsIcon` template. */
export interface BreadcrumbsIconTemplateContext {
  /** The crumb the icon is for, also available as `let-item="item"`. */
  $implicit: BreadcrumbItem<unknown>;
  item: BreadcrumbItem<unknown>;
}

/**
 * The breadcrumbs variants, for declaration merging: an app that adds its own in
 * `provideKawaiDefaults({ breadcrumbs: { variants } })` registers the names here, so templates and the
 * registry type-check them (see `KawaiButtonVariants`). Built in: `tertiary` (the default), text only: muted links, the current item in the text color and bold.
 */
export interface KawaiBreadcrumbsVariants {
  tertiary: true;
}

/** A breadcrumbs variant name: a built-in one or one an app registered in {@link KawaiBreadcrumbsVariants}. */
export type BreadcrumbsVariant = Extract<keyof KawaiBreadcrumbsVariants, string>;

/** The variants the library defines. */
export type BreadcrumbsBuiltInVariant = 'tertiary';

/**
 * Every color of a breadcrumbs variant, by part and state. Values are CSS values, normally
 * `var(--kawai-sys-…)` references.
 */
export interface BreadcrumbsVariantValues {
  color: string;
  focusRingColor: string;
  hover: {
    color: string;
  };
  icon: {
    hover: {
      color: string;
    };
  };
  current: {
    color: string;
    fontWeight: string;
  };
  separator: {
    color: string;
  };
}

/**
 * A breadcrumbs variant as `provideKawaiDefaults({ breadcrumbs: { variants } })` takes it: any values,
 * `extends` to start from another variant, `class` for a host class. See
 * {@link KawaiVariantConfig}.
 */
export type BreadcrumbsVariantConfig = KawaiVariantConfig<
  BreadcrumbsVariantValues,
  BreadcrumbsVariant
>;

/**
 * The breadcrumbs sizes, for declaration merging (see {@link KawaiBreadcrumbsVariants}). Built in: `sm`, `md` (the default, today's look) and `lg`.
 */
export interface KawaiBreadcrumbsSizes {
  sm: true;
  md: true;
  lg: true;
}

/** A breadcrumbs size name: a built-in one or one an app registered in {@link KawaiBreadcrumbsSizes}. */
export type BreadcrumbsSize = Extract<keyof KawaiBreadcrumbsSizes, string>;

/** The sizes the library defines. */
export type BreadcrumbsBuiltInSize = 'sm' | 'md' | 'lg';

/**
 * What a breadcrumbs size sets. Any CSS value, `var(...)` and `clamp()` included. They only become
 * fallbacks of the comp tokens, so an app's `--kawai-comp-breadcrumbs-*` still wins.
 */
export interface BreadcrumbsSizeOptions {
  /** The font size of every crumb. */
  fontSize: string;
  /** The smallest width and height of a crumb that can be clicked. */
  minSize: string;
  /** The space on each side of a separator. */
  gap: string;
}

/** The breadcrumbs' configuration with every value filled in: the shape of their library defaults. */
export interface BreadcrumbsDefaults {
  variant: BreadcrumbsVariant;
  variants: Record<BreadcrumbsBuiltInVariant, BreadcrumbsVariantValues>;
  size: BreadcrumbsSize;
  sizes: Record<BreadcrumbsBuiltInSize, BreadcrumbsSizeOptions>;
  overflow: BreadcrumbsOverflow;
  separator: string;
  labels: BreadcrumbsLabels;
}

/**
 * The `breadcrumbs` part of `provideKawaiDefaults()`. Same values as the inputs, minus content
 * (`items`). Anything left out comes from the level above.
 */
export interface BreadcrumbsDefaultsConfig {
  /** A name from `variants` at any level. An unknown name warns in dev mode and falls back to the default. */
  variant?: BreadcrumbsVariant;
  /** New variants, or changes to existing ones, merged value by value per level. See {@link BreadcrumbsVariantConfig}. */
  variants?: Partial<Record<BreadcrumbsVariant, BreadcrumbsVariantConfig>>;
  /**
   * A name from `sizes` at any level; beats the shared `size` key. An unknown name warns in dev
   * mode and falls back to `md`.
   */
  size?: BreadcrumbsSize;
  /** New sizes, or changes to existing ones, merged field by field per level; missing fields come from `md`. */
  sizes?: Partial<Record<BreadcrumbsSize, Partial<BreadcrumbsSizeOptions>>>;
  overflow?: BreadcrumbsOverflow;
  separator?: string;
  labels?: KawaiDeepPartial<BreadcrumbsLabels>;
}
