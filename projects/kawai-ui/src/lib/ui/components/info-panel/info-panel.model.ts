import type { KawaiHeadingLevel } from '../../shared/heading/heading.model';
import type { KawaiVariantConfig } from '../../shared/styling/styling.model';

/** How a list of links too wide for its field behaves: wrap onto more lines, or scroll on one. */
export type InfoPanelLinksOverflow = 'wrap' | 'scroll';

/**
 * A clickable value; `InfoPanelComponent` emits it through `linkClicked`. `T` is the app's own
 * value type, any value at all (an id, an object, `null` for "clear"): type the items as
 * `InfoItem<T>[]` and `linkClicked` emits `InfoLink<T>`. Left out, it is `string | null`.
 */
export interface InfoLink<T = string | null> {
  text: string;
  value: T;
}

export interface InfoTitleItem {
  type: 'title';
  text: string;
}

export interface InfoTextItem {
  type: 'simple-text';
  text: string;
  /** Secondary text such as notes and placeholders. */
  muted?: boolean;
}

export interface InfoField<T = string | null> {
  label: string;
  /**
   * Plain value, or clickable links. With links, `value` is shown when the list is empty. Numbers
   * show as they are; format them (decimals, units, locale) before.
   */
  value?: string | number;
  links?: InfoLink<T>[];
  /**
   * How this field's links list behaves when too wide. Left out, it follows the panel's
   * `linksOverflow` (and its defaults chain).
   */
  linksOverflow?: InfoPanelLinksOverflow;
}

/** Label/value pairs in two columns. */
export interface InfoFieldsItem<T = string | null> {
  type: 'fields';
  fields: InfoField<T>[];
}

/**
 * A table cell: shown as text (truncated, with the full text in a tooltip), or handed to its
 * column's template. Numbers show as they are; format them (decimals, units, locale) before.
 */
export type InfoTableCell = string | number;

/** Alignment of a table column's cells. */
export type InfoTableAlign = 'start' | 'center' | 'end';

/** A table column: its header text, alignment and optional cell template. */
export interface InfoTableColumn {
  /** Header text. */
  label: string;
  /**
   * Alignment of the column's header, body and footer cells. Default `start`; set `end` on
   * number columns so their digits line up.
   */
  align?: InfoTableAlign;
  /**
   * Name of a projected `<ng-template kawaiInfoPanelCell="…">` that renders this column's body
   * and footer cells instead of their text. A templated cell is clipped to its column but gets
   * no tooltip or tab stop: what the template shows is the app's. A name with no template warns
   * in dev mode and shows the text.
   */
  template?: string;
}

export interface InfoTableRow {
  /** First cell, rendered as a row header. */
  header: InfoTableCell;
  cells: InfoTableCell[];
}

export interface InfoTableItem {
  type: 'table';
  /** One per column, the row headers' column first: its header text, or {@link InfoTableColumn}. */
  columns: (string | InfoTableColumn)[];
  rows: InfoTableRow[];
  /** Summary row, e.g. totals. */
  footer?: InfoTableRow;
}

export interface InfoButtonItem<T = string | null> {
  type: 'button';
  link: InfoLink<T>;
}

/** One item of an info panel. `T` is the value type of its links (see {@link InfoLink}). */
export type InfoItem<T = string | null> =
  InfoTitleItem | InfoTextItem | InfoFieldsItem<T> | InfoTableItem | InfoButtonItem<T>;

/** Context of a `kawaiInfoPanelCell` template, for one table cell. */
export interface InfoPanelCellTemplateContext {
  /** The cell's value, also available as `let-value="value"`. */
  $implicit: InfoTableCell;
  value: InfoTableCell;
  /** The row the cell is in. */
  row: InfoTableRow;
  /** The cell's column; `0` is the row headers' column. */
  columnIndex: number;
  /** `body` for a row of `rows`, `footer` for the summary row. */
  section: 'body' | 'footer';
  /** Index of the row in `rows`; `0` for the footer. */
  rowIndex: number;
}

/**
 * The info panel variants, for declaration merging: an app that adds its own in
 * `provideKawaiDefaults({ infoPanel: { variants } })` registers the names here, so templates and the
 * registry type-check them (see `KawaiButtonVariants`). Built in: `tertiary` (the default), text only: the title in the secondary color, labels and notes muted.
 */
export interface KawaiInfoPanelVariants {
  tertiary: true;
}

/** An info panel variant name: a built-in one or one an app registered in {@link KawaiInfoPanelVariants}. */
export type InfoPanelVariant = Extract<keyof KawaiInfoPanelVariants, string>;

/** The variants the library defines. */
export type InfoPanelBuiltInVariant = 'tertiary';

/**
 * Every color of an info panel variant, by part and state. Values are CSS values, normally
 * `var(--kawai-sys-…)` references.
 */
export interface InfoPanelVariantValues {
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
 * An info panel variant as `provideKawaiDefaults({ infoPanel: { variants } })` takes it: any values,
 * `extends` to start from another variant, `class` for a host class. See
 * {@link KawaiVariantConfig}.
 */
export type InfoPanelVariantConfig = KawaiVariantConfig<InfoPanelVariantValues, InfoPanelVariant>;

/**
 * The info panel sizes, for declaration merging (see {@link KawaiInfoPanelVariants}). Built in: `sm`, `md` (the default) and `lg`.
 */
export interface KawaiInfoPanelSizes {
  sm: true;
  md: true;
  lg: true;
}

/** An info panel size name: a built-in one or one an app registered in {@link KawaiInfoPanelSizes}. */
export type InfoPanelSize = Extract<keyof KawaiInfoPanelSizes, string>;

/** The sizes the library defines. */
export type InfoPanelBuiltInSize = 'sm' | 'md' | 'lg';

/**
 * What an info panel size sets. Any CSS value, `var(...)` and `clamp()` included. They only become
 * fallbacks of the comp tokens, so an app's `--kawai-comp-info-panel-*` still wins.
 */
export interface InfoPanelSizeOptions {
  /** The panel's font size. */
  fontSize: string;
  /** The space between a field's label and its value. */
  fieldGap: string;
  /** The padding at a table cell's start and end. */
  cellPaddingX: string;
}

/** The info panel's configuration with every value filled in: the shape of its library defaults. */
export interface InfoPanelDefaults {
  variant: InfoPanelVariant;
  variants: Record<InfoPanelBuiltInVariant, InfoPanelVariantValues>;
  size: InfoPanelSize;
  sizes: Record<InfoPanelBuiltInSize, InfoPanelSizeOptions>;
  linksOverflow: InfoPanelLinksOverflow;
  titleLevel: KawaiHeadingLevel;
  truncatedTabStops: boolean;
}

/**
 * The `infoPanel` part of `provideKawaiDefaults()`. Anything left out comes from the level
 * above.
 */
export interface InfoPanelDefaultsConfig {
  /** A name from `variants` at any level. An unknown name warns in dev mode and falls back to the default. */
  variant?: InfoPanelVariant;
  /** New variants, or changes to existing ones, merged value by value per level. See {@link InfoPanelVariantConfig}. */
  variants?: Partial<Record<InfoPanelVariant, InfoPanelVariantConfig>>;
  /**
   * A name from `sizes` at any level; beats the shared `size` key. An unknown name warns in dev
   * mode and falls back to `md`.
   */
  size?: InfoPanelSize;
  /** New sizes, or changes to existing ones, merged field by field per level; missing fields come from `md`. */
  sizes?: Partial<Record<InfoPanelSize, Partial<InfoPanelSizeOptions>>>;
  linksOverflow?: InfoPanelLinksOverflow;
  titleLevel?: KawaiHeadingLevel;
  /**
   * `false`: cut-off text never becomes a tab stop, so a dense table doesn't cost a Tab press
   * per cell. Keyboard users who can see then can't open those tooltips (WCAG 2.1.1); screen
   * readers still read the full text.
   */
  truncatedTabStops?: boolean;
}
