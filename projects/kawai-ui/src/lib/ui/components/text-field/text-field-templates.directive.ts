import { Directive, TemplateRef, inject } from '@angular/core';

import { TextFieldTemplateContext } from './text-field.model';

/**
 * What goes inside the box before the text: an icon, a fixed part, a button.
 * `<ng-template kawaiTextFieldPrefix>https://</ng-template>`. One per field; several things go in
 * one template. Screen readers read it where it stands, not with the field: put `aria-hidden` on
 * a decorative icon, and say a unit that matters in the label or hint too. A click on a part that
 * isn't interactive focuses the field.
 */
@Directive({ selector: 'ng-template[kawaiTextFieldPrefix]' })
export class TextFieldPrefixDirective {
  readonly template = inject<TemplateRef<TextFieldTemplateContext>>(TemplateRef);

  // #region Template type checking

  static ngTemplateContextGuard(
    _directive: TextFieldPrefixDirective,
    _context: unknown,
  ): _context is TextFieldTemplateContext {
    return true;
  }

  // #endregion Template type checking
}

/**
 * What goes inside the box after the text, before the clear and show/hide buttons:
 * `<ng-template kawaiTextFieldSuffix>.json</ng-template>`. Otherwise like
 * {@link TextFieldPrefixDirective}.
 */
@Directive({ selector: 'ng-template[kawaiTextFieldSuffix]' })
export class TextFieldSuffixDirective {
  readonly template = inject<TemplateRef<TextFieldTemplateContext>>(TemplateRef);

  // #region Template type checking

  static ngTemplateContextGuard(
    _directive: TextFieldSuffixDirective,
    _context: unknown,
  ): _context is TextFieldTemplateContext {
    return true;
  }

  // #endregion Template type checking
}
