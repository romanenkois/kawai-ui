import { Directive, TemplateRef, inject, input } from '@angular/core';

import type { KawaiSelectSlotOption } from '../../shared/select/select-templates.directive';
import { KawaiMultiSelectValueContext } from './multi-select.model';

/**
 * The choice in the closed field, drawn by you: tags, or "3 tracks". Hand it the options once more,
 * and the compiler checks the template:
 *
 * ```html
 * <ng-template [kawaiMultiSelectValue]="tracks" let-chosen let-values="values">
 *   {{ values.length }} tracks, {{ chosen[0].name }} first
 * </ng-template>
 * ```
 *
 * It gets only the options that are known: while saved ones aren't loaded, `values` is longer. With
 * none known the field shows its own text instead (see `unknownValue`).
 *
 * Screen readers skip it and hear the texts of all chosen options. Nothing in it can be pressed: it is
 * inside the field's button. The `kawaiSelectValue` of the select has no effect here.
 */
@Directive({ selector: 'ng-template[kawaiMultiSelectValue]' })
export class KawaiMultiSelectValueDirective<T> {
  readonly template =
    inject<TemplateRef<KawaiMultiSelectValueContext<KawaiSelectSlotOption<T>>>>(TemplateRef);

  // #region Inputs

  /** The multi-select's options once more, only for their type. Left out, the context is unchecked. */
  readonly options = input<readonly T[] | ''>('', { alias: 'kawaiMultiSelectValue' });

  // #endregion Inputs

  // #region Template type checking

  static ngTemplateContextGuard<T>(
    _directive: KawaiMultiSelectValueDirective<T>,
    _context: unknown,
  ): _context is KawaiMultiSelectValueContext<KawaiSelectSlotOption<T>> {
    return true;
  }

  // #endregion Template type checking
}
