import { Directive, TemplateRef, inject } from '@angular/core';

import type { KawaiCheckboxMarkContext } from './checkbox.model';

/**
 * Replaces the check and the dash in the box: `<ng-template kawaiCheckboxMark let-state>…</ng-template>`,
 * where `state` is `'checked'` or `'indeterminate'`. Drawn only in those two states, in the mark's
 * color and sized with `em`. Hidden from screen readers, which hear the state from the checkbox.
 */
@Directive({ selector: 'ng-template[kawaiCheckboxMark]' })
export class KawaiCheckboxMarkDirective {
  readonly template = inject<TemplateRef<KawaiCheckboxMarkContext>>(TemplateRef);

  // #region Template type checking

  static ngTemplateContextGuard(
    _directive: KawaiCheckboxMarkDirective,
    _context: unknown,
  ): _context is KawaiCheckboxMarkContext {
    return true;
  }

  // #endregion Template type checking
}
