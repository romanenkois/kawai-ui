import type { KawaiDeepPartial } from '../../../utils/options/options';
import type {
  KawaiAppLookName,
  KawaiLook,
  KawaiLookAnyVariant,
  KawaiLookVariant,
} from '../../shared/look/look.model';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import type { KawaiVariantConfig } from '../../shared/styling/styling.model';

/**
 * What a path too long for its row does:
 * - `wrap`: goes on over more lines
 * - `scroll`: scrolls sideways on one line, starting at the current crumb
 * - `expand`: hides crumbs after the first behind a `…` button that shows them all
 */
export type KawaiBreadcrumbsOverflow = 'wrap' | 'scroll' | 'expand';

/** What link and button crumbs share. */
export interface KawaiBreadcrumbsItemBase {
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
 * `KawaiInfoPanelLink<T>`. Left out, it is `string | null`.
 */
export interface KawaiBreadcrumbsButtonItem<T = string | null> extends KawaiBreadcrumbsItemBase {
  /** Emitted with the item by `itemClicked`. */
  value: T;
  link?: undefined;
}

/** A crumb that goes to a page: a link. */
export interface KawaiBreadcrumbsLinkItem<T = string | null> extends KawaiBreadcrumbsItemBase {
  /** The URL (`href`). */
  link: string;
  value?: T;
}

/** One crumb of a path: a link when it has a `link`, otherwise a button. */
export type KawaiBreadcrumbsItem<T = string | null> =
  KawaiBreadcrumbsButtonItem<T> | KawaiBreadcrumbsLinkItem<T>;

/** What `linkClicked` emits. */
export interface KawaiBreadcrumbsLinkClick<T = string | null> {
  item: KawaiBreadcrumbsLinkItem<T>;
  /** The native click; `preventDefault()` stops the browser from following the link. */
  event: MouseEvent;
}

/**
 * The text the breadcrumbs write themselves, for screen readers. Translated through `strings`,
 * `breadcrumbs.strings` or the shared `strings` key of `provideKawaiDefaults()`.
 */
export interface KawaiBreadcrumbsStrings {
  /** Name of the whole path, unless it has its own `aria-label`. */
  path: string;
  /** Name of the `…` button; `{count}` is the number of hidden crumbs. */
  more: string;
}

/** Context of a `kawaiBreadcrumbsIcon` template. */
export interface KawaiBreadcrumbsIconTemplateContext {
  /** The crumb the icon is for, also available as `let-item="item"`. */
  $implicit: KawaiBreadcrumbsItem<unknown>;
  item: KawaiBreadcrumbsItem<unknown>;
}

/**
 * The breadcrumbs variants every built-in look has, for declaration merging. An app that adds one
 * to those looks registers its name here, so templates and `looks` in `provideKawaiDefaults()`
 * type-check it; a look of the app's own lists its variants itself (see {@link KawaiLookRegistry}).
 * Built in: `primary`, text only: muted links, the current item bold.
 */
export interface KawaiBreadcrumbsVariantRegistry {
  primary: true;
}

/** A breadcrumbs variant's name: one the look has, the app's own look unless given. */
export type KawaiBreadcrumbsVariant<Look = KawaiAppLookName> = KawaiLookVariant<
  'breadcrumbs',
  Look
>;

/** The variants the library defines, in each of its looks. */
export type KawaiBreadcrumbsBuiltInVariant = 'primary';

/**
 * Every color of a breadcrumbs variant, by part and state. Values are CSS values, normally
 * `var(--kawai-sys-…)` references.
 */
export interface KawaiBreadcrumbsVariantValues {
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
 * A breadcrumbs variant as a look takes it (`looks` in `provideKawaiDefaults()`): any values,
 * `extends` to start from another variant, `class` for a host class. See
 * {@link KawaiVariantConfig}.
 */
export type KawaiBreadcrumbsVariantConfig = KawaiVariantConfig<KawaiBreadcrumbsVariantValues>;

/**
 * The breadcrumbs sizes, for declaration merging (see {@link KawaiBreadcrumbsVariantRegistry}). Built in: `sm`, `md` (the default, today's look) and `lg`.
 */
export interface KawaiBreadcrumbsSizeRegistry {
  sm: true;
  md: true;
  lg: true;
}

/** A breadcrumbs size name: a built-in one or one an app registered in {@link KawaiBreadcrumbsSizeRegistry}. */
export type KawaiBreadcrumbsSize = Extract<keyof KawaiBreadcrumbsSizeRegistry, string>;

/** The sizes the library defines. */
export type KawaiBreadcrumbsBuiltInSize = 'sm' | 'md' | 'lg';

/**
 * What a breadcrumbs size sets. Any CSS value, `var(...)` and `clamp()` included. They only become
 * fallbacks of the comp tokens, so an app's `--kawai-comp-breadcrumbs-*` still wins.
 */
export interface KawaiBreadcrumbsSizeOptions {
  /** The font size of every crumb. */
  fontSize: string;
  /** The smallest width and height of a crumb that can be clicked. */
  minSize: string;
  /** The space on each side of a separator. */
  gap: string;
}

/** The breadcrumbs' configuration with every value filled in: the shape of their library defaults. */
export interface KawaiBreadcrumbsDefaults {
  look: KawaiLook;
  variant: KawaiBreadcrumbsBuiltInVariant;
  /** The built-in values by look, then by variant. */
  looks: { plain: Record<KawaiBreadcrumbsBuiltInVariant, KawaiBreadcrumbsVariantValues> };
  size: KawaiBreadcrumbsSize;
  sizes: Record<KawaiBreadcrumbsBuiltInSize, KawaiBreadcrumbsSizeOptions>;
  motion: KawaiMotion;
  overflow: KawaiBreadcrumbsOverflow;
  separator: string;
  strings: KawaiBreadcrumbsStrings;
}

/**
 * The `breadcrumbs` part of `provideKawaiDefaults()`. Same values as the inputs, minus content
 * (`items`). Anything left out comes from the level above.
 */
export interface KawaiBreadcrumbsDefaultsConfig {
  /**
   * The look: `plain`, `raised`, `glass` or one of the app's own; beats the shared `look` key. An
   * unknown name warns in dev mode and falls back.
   */
  look?: KawaiLook;
  /** A variant the look has. An unknown name warns in dev mode and falls back to the default. */
  variant?: KawaiLookAnyVariant<'breadcrumbs'>;
  /**
   * A name from `sizes` at any level; beats the shared `size` key. An unknown name warns in dev
   * mode and falls back to `md`.
   */
  size?: KawaiBreadcrumbsSize;
  /** New sizes, or changes to existing ones, merged field by field per level; missing fields come from `md`. */
  sizes?: Partial<Record<KawaiBreadcrumbsSize, Partial<KawaiBreadcrumbsSizeOptions>>>;
  /**
   * How much the breadcrumbs moves: `none`, `subtle` or `expressive`; beats the shared `motion`
   * key at any level. See {@link KawaiMotion}.
   */
  motion?: KawaiMotion;
  overflow?: KawaiBreadcrumbsOverflow;
  separator?: string;
  /** Beats the shared `strings.breadcrumbs`, whichever level either is set at. */
  strings?: KawaiDeepPartial<KawaiBreadcrumbsStrings>;
}
