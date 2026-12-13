import { Directive, TemplateRef, inject } from '@angular/core';

import { KawaiRangeSliderHandleContext } from './range-slider.model';

/**
 * Replaces both drawn handles:
 * `<ng-template kawaiRangeSliderHandle let-handle="handle" let-text="text">…</ng-template>`,
 * rendered once per handle; `handle` (`start` or `end`) tells them apart. Drawn inside each
 * handle's box (`--kawai-comp-range-slider-handle-size`), centred on its value; it may draw beyond
 * it, and its `color` is the handle's color for the state. The `handle` shape doesn't apply.
 * Screen readers don't see it: they hear each value from its handle.
 */
@Directive({ selector: 'ng-template[kawaiRangeSliderHandle]' })
export class KawaiRangeSliderHandleDirective {
  readonly template = inject<TemplateRef<KawaiRangeSliderHandleContext>>(TemplateRef);

  // #region Template type checking

  static ngTemplateContextGuard(
    _directive: KawaiRangeSliderHandleDirective,
    _context: unknown,
  ): _context is KawaiRangeSliderHandleContext {
    return true;
  }

  // #endregion Template type checking
}
