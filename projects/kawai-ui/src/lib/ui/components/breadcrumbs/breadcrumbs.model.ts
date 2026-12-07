import type { KawaiDeepPartial } from '../../../utils/options';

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

/** The breadcrumbs' configuration with every value filled in: the shape of their library defaults. */
export interface BreadcrumbsDefaults {
  overflow: BreadcrumbsOverflow;
  separator: string;
  labels: BreadcrumbsLabels;
}

/**
 * The `breadcrumbs` part of `provideKawaiDefaults()`. Same values as the inputs, minus content
 * (`items`). Anything left out comes from the level above.
 */
export interface BreadcrumbsDefaultsConfig {
  overflow?: BreadcrumbsOverflow;
  separator?: string;
  labels?: KawaiDeepPartial<BreadcrumbsLabels>;
}
