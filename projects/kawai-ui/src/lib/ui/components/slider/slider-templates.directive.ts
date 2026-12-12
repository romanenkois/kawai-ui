import { Directive, TemplateRef, inject } from '@angular/core';

import { KawaiSliderHandleContext } from '../../shared/slider/slider.model';

/**
 * Replaces the drawn handle: `<ng-template kawaiSliderHandle let-text="text">…</ng-template>`.
 * Drawn inside the handle's box (`--kawai-comp-slider-handle-size`), centred on the value; it may
 * draw beyond it, and its `color` is the handle's color for the state. The `handle` shape doesn't
 * apply. Screen readers don't see it: they hear the value from the slider itself.
 */
@Directive({ selector: 'ng-template[kawaiSliderHandle]' })
export class KawaiSliderHandleDirective {
  readonly template = inject<TemplateRef<KawaiSliderHandleContext>>(TemplateRef);

  // #region Template type checking

  static ngTemplateContextGuard(
    _directive: KawaiSliderHandleDirective,
    _context: unknown,
  ): _context is KawaiSliderHandleContext {
    return true;
  }

  // #endregion Template type checking
}
