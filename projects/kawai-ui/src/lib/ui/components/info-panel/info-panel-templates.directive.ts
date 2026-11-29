import { Directive, TemplateRef, inject, input } from '@angular/core';

import { InfoPanelCellContext } from './info-panel.model';

/**
 * Renders the cells of every table column that names it:
 * `<ng-template kawaiInfoPanelCell="status" let-value let-row="row">…</ng-template>`, projected
 * into `<kawai-info-panel>`, used by a column `{ label: 'Status', template: 'status' }`. The
 * template gets the cell's value, its row and indexes ({@link InfoPanelCellContext}).
 */
@Directive({ selector: 'ng-template[kawaiInfoPanelCell]' })
export class InfoPanelCellDirective {
  /** The name columns refer to with `template`. */
  readonly name = input.required<string>({ alias: 'kawaiInfoPanelCell' });
  readonly template = inject<TemplateRef<InfoPanelCellContext>>(TemplateRef);

  static ngTemplateContextGuard(
    _directive: InfoPanelCellDirective,
    _context: unknown,
  ): _context is InfoPanelCellContext {
    return true;
  }
}
