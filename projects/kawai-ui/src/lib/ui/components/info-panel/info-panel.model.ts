import type { KawaiHeadingLevel } from '../../shared/heading/heading.model';
import type {
  KawaiAppLookName,
  KawaiLook,
  KawaiLookAnyVariant,
  KawaiLookVariant,
} from '../../shared/look/look.model';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import type { KawaiVariantConfig } from '../../shared/styling/styling.model';

/** How a list of links too wide for its field behaves: wrap onto more lines, or scroll on one. */
export type KawaiInfoPanelLinksOverflow = 'wrap' | 'scroll';

/**
 * A clickable value; `KawaiInfoPanelComponent` emits it through `linkClicked`. `T` is the app's own
 * value type, any value at all (an id, an object, `null` for "clear"): type the items as
 * `KawaiInfoPanelItem<T>[]` and `linkClicked` emits `KawaiInfoPanelLink<T>`. Left out, it is `string | null`.
 */
export interface KawaiInfoPanelLink<T = string | null> {
  text: string;
  value: T;
}

export interface KawaiInfoPanelTitleItem {
  type: 'title';
  text: string;
}

export interface KawaiInfoPanelTextItem {
  type: 'simple-text';
  text: string;
  /** Secondary text such as notes and placeholders. */
  muted?: boolean;
}

export interface KawaiInfoPanelField<T = string | null> {
  label: string;
  /**
   * Plain value, or clickable links. With links, `value` is shown when the list is empty. Numbers
   * show as they are; format them (decimals, units, locale) before.
   */
  value?: string | number;
  links?: KawaiInfoPanelLink<T>[];
  /**
   * How this field's links list behaves when too wide. Left out, it follows the panel's
   * `linksOverflow` (and its defaults chain).
   */
  linksOverflow?: KawaiInfoPanelLinksOverflow;
}

/** Label/value pairs in two columns. */
export interface KawaiInfoPanelFieldsItem<T = string | null> {
  type: 'fields';
  fields: KawaiInfoPanelField<T>[];
}

/**
 * A table cell: shown as text (truncated, with the full text in a tooltip), or handed to its
 * column's template. Numbers show as they are; format them (decimals, units, locale) before.
 */
export type KawaiInfoPanelTableCell = string | number;

/** Alignment of a table column's cells. */
export type KawaiInfoPanelTableAlign = 'start' | 'center' | 'end';

/** A table column: its header text, alignment and optional cell template. */
export interface KawaiInfoPanelTableColumn {
  /** Header text. */
  label: string;
  /**
   * Alignment of the column's header, body and footer cells. Default `start`; set `end` on
   * number columns so their digits line up.
   */
  align?: KawaiInfoPanelTableAlign;
  /**
   * Name of a projected `<ng-template kawaiInfoPanelCell="…">` that renders this column's body
   * and footer cells instead of their text. A templated cell is clipped to its column but gets
   * no tooltip or tab stop: what the template shows is the app's. A name with no template warns
   * in dev mode and shows the text.
   */
  template?: string;
}

export interface KawaiInfoPanelTableRow {
  /** First cell, rendered as a row header. */
  header: KawaiInfoPanelTableCell;
  cells: KawaiInfoPanelTableCell[];
}

export interface KawaiInfoPanelTableItem {
  type: 'table';
  /** One per column, the row headers' column first: its header text, or {@link KawaiInfoPanelTableColumn}. */
  columns: (string | KawaiInfoPanelTableColumn)[];
  rows: KawaiInfoPanelTableRow[];
  /** Summary row, e.g. totals. */
  footer?: KawaiInfoPanelTableRow;
}

export interface KawaiInfoPanelButtonItem<T = string | null> {
  type: 'button';
  link: KawaiInfoPanelLink<T>;
}

/** One item of an info panel. `T` is the value type of its links (see {@link KawaiInfoPanelLink}). */
export type KawaiInfoPanelItem<T = string | null> =
  | KawaiInfoPanelTitleItem
  | KawaiInfoPanelTextItem
  | KawaiInfoPanelFieldsItem<T>
  | KawaiInfoPanelTableItem
  | KawaiInfoPanelButtonItem<T>;

/** Context of a `kawaiInfoPanelCell` template, for one table cell. */
export interface KawaiInfoPanelCellTemplateContext {
  /** The cell's value, also available as `let-value="value"`. */
  $implicit: KawaiInfoPanelTableCell;
  value: KawaiInfoPanelTableCell;
  /** The row the cell is in. */
  row: KawaiInfoPanelTableRow;
  /** The cell's column; `0` is the row headers' column. */
  columnIndex: number;
  /** `body` for a row of `rows`, `footer` for the summary row. */
  section: 'body' | 'footer';
  /** Index of the row in `rows`; `0` for the footer. */
  rowIndex: number;
}

/**
 * The info panel variants every built-in look has, for declaration merging. An app that adds one to
 * those looks registers its name here, so templates and `looks` in `provideKawaiDefaults()`
 * type-check it; a look of the app's own lists its variants itself (see {@link KawaiLookRegistry}).
 * Built in: `primary`, text only.
 */
export interface KawaiInfoPanelVariantRegistry {
  primary: true;
}

/** An info panel variant's name: one the look has, the app's own look unless given. */
export type KawaiInfoPanelVariant<Look = KawaiAppLookName> = KawaiLookVariant<'infoPanel', Look>;

/** The variants the library defines, in each of its looks. */
export type KawaiInfoPanelBuiltInVariant = 'primary';

/**
 * Every color of an info panel variant, by part and state. Values are CSS values, normally
 * `var(--kawai-sys-…)` references.
 */
export interface KawaiInfoPanelVariantValues {
  title: {
    color: string;
  };
  note: {
    color: string;
  };
  label: {
    color: string;
  };
  divider: {
    color: string;
  };
}

/**
 * An info panel variant as a look takes it (`looks` in `provideKawaiDefaults()`): any values,
 * `extends` to start from another variant, `class` for a host class. See
 * {@link KawaiVariantConfig}.
 */
export type KawaiInfoPanelVariantConfig = KawaiVariantConfig<KawaiInfoPanelVariantValues>;

/**
 * The info panel sizes, for declaration merging (see {@link KawaiInfoPanelVariantRegistry}). Built in: `sm`, `md` (the default) and `lg`.
 */
export interface KawaiInfoPanelSizeRegistry {
  sm: true;
  md: true;
  lg: true;
}

/** An info panel size name: a built-in one or one an app registered in {@link KawaiInfoPanelSizeRegistry}. */
export type KawaiInfoPanelSize = Extract<keyof KawaiInfoPanelSizeRegistry, string>;

/** The sizes the library defines. */
export type KawaiInfoPanelBuiltInSize = 'sm' | 'md' | 'lg';

/**
 * What an info panel size sets. Any CSS value, `var(...)` and `clamp()` included. They only become
 * fallbacks of the comp tokens, so an app's `--kawai-comp-info-panel-*` still wins.
 */
export interface KawaiInfoPanelSizeOptions {
  /** The panel's font size. */
  fontSize: string;
  /** The space between a field's label and its value. */
  fieldGap: string;
  /** The padding at a table cell's start and end. */
  cellPaddingX: string;
}

/** The info panel's configuration with every value filled in: the shape of its library defaults. */
export interface KawaiInfoPanelDefaults {
  look: KawaiLook;
  variant: KawaiInfoPanelBuiltInVariant;
  /** The built-in values by look, then by variant. */
  looks: { plain: Record<KawaiInfoPanelBuiltInVariant, KawaiInfoPanelVariantValues> };
  size: KawaiInfoPanelSize;
  sizes: Record<KawaiInfoPanelBuiltInSize, KawaiInfoPanelSizeOptions>;
  motion: KawaiMotion;
  linksOverflow: KawaiInfoPanelLinksOverflow;
  headingLevel: KawaiHeadingLevel;
  truncatedTabStops: boolean;
}

/**
 * The `infoPanel` part of `provideKawaiDefaults()`. Anything left out comes from the level
 * above.
 */
export interface KawaiInfoPanelDefaultsConfig {
  /**
   * The look: `plain`, `raised`, `glass` or one of the app's own; beats the shared `look` key. An
   * unknown name warns in dev mode and falls back.
   */
  look?: KawaiLook;
  /** A variant the look has. An unknown name warns in dev mode and falls back to the default. */
  variant?: KawaiLookAnyVariant<'infoPanel'>;
  /**
   * A name from `sizes` at any level; beats the shared `size` key. An unknown name warns in dev
   * mode and falls back to `md`.
   */
  size?: KawaiInfoPanelSize;
  /** New sizes, or changes to existing ones, merged field by field per level; missing fields come from `md`. */
  sizes?: Partial<Record<KawaiInfoPanelSize, Partial<KawaiInfoPanelSizeOptions>>>;
  /**
   * How much the info panel moves: `none`, `subtle` or `expressive`; beats the shared `motion`
   * key at any level. See {@link KawaiMotion}.
   */
  motion?: KawaiMotion;
  linksOverflow?: KawaiInfoPanelLinksOverflow;
  headingLevel?: KawaiHeadingLevel;
  /**
   * `false`: cut-off text never becomes a tab stop, so a dense table doesn't cost a Tab press
   * per cell. Keyboard users who can see then can't open those tooltips (WCAG 2.1.1); screen
   * readers still read the full text.
   */
  truncatedTabStops?: boolean;
}
