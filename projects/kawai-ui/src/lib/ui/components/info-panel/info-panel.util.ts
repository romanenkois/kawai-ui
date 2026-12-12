import type { TemplateRef } from '@angular/core';

import type {
  KawaiInfoPanelCellTemplateContext,
  KawaiInfoPanelItem,
  KawaiInfoPanelTableAlign,
  KawaiInfoPanelTableCell,
  KawaiInfoPanelTableColumn,
  KawaiInfoPanelTableItem,
  KawaiInfoPanelTableRow,
} from './info-panel.model';

/** A table column, resolved: what the template renders for its header. */
export interface InfoPanelColumnView {
  label: string;
  align: KawaiInfoPanelTableAlign;
}

/** A body or footer cell, resolved: its text or its template, alignment and template context. */
export interface InfoPanelCellView {
  value: KawaiInfoPanelTableCell;
  align: KawaiInfoPanelTableAlign;
  template: TemplateRef<KawaiInfoPanelCellTemplateContext> | null;
  context: KawaiInfoPanelCellTemplateContext;
}

/** A table item, resolved for the template. */
export interface InfoPanelTableView {
  columns: InfoPanelColumnView[];
  body: InfoPanelCellView[][];
  footer: InfoPanelCellView[] | null;
}

/** A column given as its header text alone. */
function column(value: string | KawaiInfoPanelTableColumn): KawaiInfoPanelTableColumn {
  return typeof value === 'string' ? { label: value } : value;
}

/**
 * Resolves a table for rendering: each column's alignment (left out: `start`) and each cell's
 * template from `templates` by name.
 */
export function tableView(params: {
  table: KawaiInfoPanelTableItem;
  templates: ReadonlyMap<string, TemplateRef<KawaiInfoPanelCellTemplateContext>>;
}): InfoPanelTableView {
  const { table, templates } = params;

  const columns = table.columns.map(column);
  const align = (index: number): KawaiInfoPanelTableAlign => columns[index]?.align ?? 'start';
  const cells = (params: {
    row: KawaiInfoPanelTableRow;
    section: KawaiInfoPanelCellTemplateContext['section'];
    rowIndex: number;
  }): InfoPanelCellView[] => {
    const { row, section, rowIndex } = params;

    return [row.header, ...row.cells].map((value, columnIndex) => {
      const name = columns[columnIndex]?.template;
      return {
        value: value,
        align: align(columnIndex),
        template: name ? (templates.get(name) ?? null) : null,
        context: {
          $implicit: value,
          value: value,
          row: row,
          columnIndex: columnIndex,
          section: section,
          rowIndex: rowIndex,
        },
      };
    });
  };
  return {
    columns: columns.map((each, index) => ({ label: each.label, align: align(index) })),
    body: table.rows.map((row, index) => cells({ row: row, section: 'body', rowIndex: index })),
    footer: table.footer ? cells({ row: table.footer, section: 'footer', rowIndex: 0 }) : null,
  };
}

/** Template names table columns use that no projected `kawaiInfoPanelCell` has. */
export function missingCellTemplates(params: {
  items: readonly KawaiInfoPanelItem<unknown>[];
  names: ReadonlySet<string>;
}): string[] {
  const { items, names } = params;

  // An empty name is no template, as in `tableView`.
  const used = items.flatMap((item) =>
    item.type === 'table'
      ? item.columns.flatMap((each) => {
          const name = column(each).template;
          return name ? [name] : [];
        })
      : [],
  );
  return [...new Set(used)].filter((name) => !names.has(name));
}
