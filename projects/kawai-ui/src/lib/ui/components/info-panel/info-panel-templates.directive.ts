import { Directive, TemplateRef, inject, input } from '@angular/core';

import { KawaiInfoPanelCellTemplateContext } from './info-panel.model';

/**
 * Renders the cells of every table column that names it:
 * `<ng-template kawaiInfoPanelCell="status" let-value let-row="row">…</ng-template>`, projected
 * into `<kawai-info-panel>`, used by a column `{ label: 'Status', template: 'status' }`. The
 * template gets the cell's value, its row and indexes ({@link KawaiInfoPanelCellTemplateContext}).
 */
@Directive({ selector: 'ng-template[kawaiInfoPanelCell]' })
export class KawaiInfoPanelCellDirective {
  readonly template = inject<TemplateRef<KawaiInfoPanelCellTemplateContext>>(TemplateRef);

  // #region Inputs

  /** The name columns refer to with `template`. */
  readonly name = input.required<string>({ alias: 'kawaiInfoPanelCell' });

  // #endregion Inputs

  // #region Template type checking

  static ngTemplateContextGuard(
    _directive: KawaiInfoPanelCellDirective,
    _context: unknown,
  ): _context is KawaiInfoPanelCellTemplateContext {
    return true;
  }

  // #endregion Template type checking
}
