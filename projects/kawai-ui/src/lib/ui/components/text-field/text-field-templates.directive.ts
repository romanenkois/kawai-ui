import { Directive, TemplateRef, inject } from '@angular/core';

import { KawaiTextFieldTemplateContext } from './text-field.model';

/**
 * What goes inside the box before the text: an icon, a fixed part, a button.
 * `<ng-template kawaiTextFieldPrefix>https://</ng-template>`. One per field; several things go in
 * one template. Screen readers read it where it stands, not with the field: put `aria-hidden` on
 * a decorative icon, and say a unit that matters in the label or hint too. A click on a part that
 * isn't interactive focuses the field.
 */
@Directive({ selector: 'ng-template[kawaiTextFieldPrefix]' })
export class KawaiTextFieldPrefixDirective {
  readonly template = inject<TemplateRef<KawaiTextFieldTemplateContext>>(TemplateRef);

  // #region Template type checking

  static ngTemplateContextGuard(
    _directive: KawaiTextFieldPrefixDirective,
    _context: unknown,
  ): _context is KawaiTextFieldTemplateContext {
    return true;
  }

  // #endregion Template type checking
}

/**
 * What goes inside the box after the text, before the clear and show/hide buttons:
 * `<ng-template kawaiTextFieldSuffix>.json</ng-template>`. Otherwise like
 * {@link KawaiTextFieldPrefixDirective}.
 */
@Directive({ selector: 'ng-template[kawaiTextFieldSuffix]' })
export class KawaiTextFieldSuffixDirective {
  readonly template = inject<TemplateRef<KawaiTextFieldTemplateContext>>(TemplateRef);

  // #region Template type checking

  static ngTemplateContextGuard(
    _directive: KawaiTextFieldSuffixDirective,
    _context: unknown,
  ): _context is KawaiTextFieldTemplateContext {
    return true;
  }

  // #endregion Template type checking
}
