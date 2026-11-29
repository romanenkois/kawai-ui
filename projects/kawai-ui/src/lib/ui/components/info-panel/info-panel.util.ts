import type { TemplateRef } from '@angular/core';

import type {
  InfoItem,
  InfoPanelCellContext,
  InfoTableAlign,
  InfoTableCell,
  InfoTableColumn,
  InfoTableItem,
  InfoTableRow,
} from './info-panel.model';

/** A table column, resolved: what the template renders for its header. */
export interface InfoPanelColumnView {
  label: string;
  align: InfoTableAlign;
}

/** A body or footer cell, resolved: its text or its template, alignment and template context. */
export interface InfoPanelCellView {
  value: InfoTableCell;
  align: InfoTableAlign;
  template: TemplateRef<InfoPanelCellContext> | null;
  context: InfoPanelCellContext;
}

/** A table item, resolved for the template. */
export interface InfoPanelTableView {
  columns: InfoPanelColumnView[];
  body: InfoPanelCellView[][];
  footer: InfoPanelCellView[] | null;
}

/** A column given as its header text alone. */
function column(value: string | InfoTableColumn): InfoTableColumn {
  return typeof value === 'string' ? { label: value } : value;
}

/**
 * Resolves a table for rendering: each column's alignment (left out: `start`) and each cell's
 * template from `templates` by name.
 */
export function tableView(
  table: InfoTableItem,
  templates: ReadonlyMap<string, TemplateRef<InfoPanelCellContext>>,
): InfoPanelTableView {
  const columns = table.columns.map(column);
  const align = (index: number): InfoTableAlign => columns[index]?.align ?? 'start';
  const cells = (
    row: InfoTableRow,
    section: InfoPanelCellContext['section'],
    rowIndex: number,
  ): InfoPanelCellView[] =>
    [row.header, ...row.cells].map((value, columnIndex) => {
      const name = columns[columnIndex]?.template;
      return {
        value,
        align: align(columnIndex),
        template: name ? (templates.get(name) ?? null) : null,
        context: { $implicit: value, value, row, columnIndex, section, rowIndex },
      };
    });
  return {
    columns: columns.map((each, index) => ({ label: each.label, align: align(index) })),
    body: table.rows.map((row, index) => cells(row, 'body', index)),
    footer: table.footer ? cells(table.footer, 'footer', 0) : null,
  };
}

/** Template names table columns use that no projected `kawaiInfoPanelCell` has. */
export function missingCellTemplates(
  items: readonly InfoItem[],
  names: ReadonlySet<string>,
): string[] {
  const used = items.flatMap((item) =>
    item.type === 'table' ? item.columns.map((each) => column(each).template ?? []) : [],
  );
  return [...new Set(used.flat())].filter((name) => !names.has(name));
}
