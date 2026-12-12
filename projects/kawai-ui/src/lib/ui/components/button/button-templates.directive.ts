import { Directive, TemplateRef, inject } from '@angular/core';

import { ButtonStatusTemplateContext } from './button.model';

/**
 * Replaces the spinner shown while `status` is `loading`:
 * `<ng-template kawaiButtonLoading>Saving…</ng-template>`. Rendered only while loading, centered
 * over the button's own content (which turns transparent but keeps its space and its name), and
 * hidden from screen readers: the button announces the status itself.
 */
@Directive({ selector: 'ng-template[kawaiButtonLoading]' })
export class ButtonLoadingDirective {
  readonly template = inject<TemplateRef<ButtonStatusTemplateContext>>(TemplateRef);

  // #region Template type checking

  static ngTemplateContextGuard(
    _directive: ButtonLoadingDirective,
    _context: unknown,
  ): _context is ButtonStatusTemplateContext {
    return true;
  }

  // #endregion Template type checking
}

/**
 * Replaces the ✓ mark shown while `status` is `success`. Rendered only while it is on, over the
 * transparent content, and hidden from screen readers like the mark.
 */
@Directive({ selector: 'ng-template[kawaiButtonSuccess]' })
export class ButtonSuccessDirective {
  readonly template = inject<TemplateRef<ButtonStatusTemplateContext>>(TemplateRef);

  // #region Template type checking

  static ngTemplateContextGuard(
    _directive: ButtonSuccessDirective,
    _context: unknown,
  ): _context is ButtonStatusTemplateContext {
    return true;
  }

  // #endregion Template type checking
}

/**
 * Replaces the ! mark shown while `status` is `error`. Rendered only while it is on, over the
 * transparent content, and hidden from screen readers like the mark. Neither says what went
 * wrong: show the app's own error message in text next to the button too.
 */
@Directive({ selector: 'ng-template[kawaiButtonError]' })
export class ButtonErrorDirective {
  readonly template = inject<TemplateRef<ButtonStatusTemplateContext>>(TemplateRef);

  // #region Template type checking

  static ngTemplateContextGuard(
    _directive: ButtonErrorDirective,
    _context: unknown,
  ): _context is ButtonStatusTemplateContext {
    return true;
  }

  // #endregion Template type checking
}
