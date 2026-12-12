import type { TemplateRef } from '@angular/core';

import type {
  InfoItem,
  InfoPanelCellTemplateContext,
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
  template: TemplateRef<InfoPanelCellTemplateContext> | null;
  context: InfoPanelCellTemplateContext;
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
  templates: ReadonlyMap<string, TemplateRef<InfoPanelCellTemplateContext>>,
): InfoPanelTableView {
  const columns = table.columns.map(column);
  const align = (index: number): InfoTableAlign => columns[index]?.align ?? 'start';
  const cells = (
    row: InfoTableRow,
    section: InfoPanelCellTemplateContext['section'],
    rowIndex: number,
  ): InfoPanelCellView[] =>
    [row.header, ...row.cells].map((value, columnIndex) => {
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
  return {
    columns: columns.map((each, index) => ({ label: each.label, align: align(index) })),
    body: table.rows.map((row, index) => cells(row, 'body', index)),
    footer: table.footer ? cells(table.footer, 'footer', 0) : null,
  };
}

/** Template names table columns use that no projected `kawaiInfoPanelCell` has. */
export function missingCellTemplates(
  items: readonly InfoItem<unknown>[],
  names: ReadonlySet<string>,
): string[] {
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
