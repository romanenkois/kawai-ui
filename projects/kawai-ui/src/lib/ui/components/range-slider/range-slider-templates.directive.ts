import { Directive, TemplateRef, inject } from '@angular/core';

import { RangeSliderHandleContext } from './range-slider.model';

/**
 * Replaces both drawn handles:
 * `<ng-template kawaiRangeSliderHandle let-handle="handle" let-text="text">…</ng-template>`,
 * rendered once per handle; `handle` (`start` or `end`) tells them apart. Drawn inside each
 * handle's box (`--kawai-comp-range-slider-handle-size`), centred on its value; it may draw beyond
 * it, and its `color` is the handle's color for the state. The `handle` shape doesn't apply.
 * Screen readers don't see it: they hear each value from its handle.
 */
@Directive({ selector: 'ng-template[kawaiRangeSliderHandle]' })
export class RangeSliderHandleDirective {
  readonly template = inject<TemplateRef<RangeSliderHandleContext>>(TemplateRef);

  // #region Template type checking

  static ngTemplateContextGuard(
    _directive: RangeSliderHandleDirective,
    _context: unknown,
  ): _context is RangeSliderHandleContext {
    return true;
  }

  // #endregion Template type checking
}
