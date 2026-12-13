import { Directive, TemplateRef, inject } from '@angular/core';

import { KawaiButtonStatusTemplateContext } from './button.model';

/**
 * Replaces the spinner shown while `status` is `loading`:
 * `<ng-template kawaiButtonLoading>Saving…</ng-template>`. Rendered only while loading, centered
 * over the button's own content (which turns transparent but keeps its space and its name), and
 * hidden from screen readers: the button announces the status itself.
 */
@Directive({ selector: 'ng-template[kawaiButtonLoading]' })
export class KawaiButtonLoadingDirective {
  readonly template = inject<TemplateRef<KawaiButtonStatusTemplateContext>>(TemplateRef);

  // #region Template type checking

  static ngTemplateContextGuard(
    _directive: KawaiButtonLoadingDirective,
    _context: unknown,
  ): _context is KawaiButtonStatusTemplateContext {
    return true;
  }

  // #endregion Template type checking
}

/**
 * Replaces the ✓ mark shown while `status` is `success`. Rendered only while it is on, over the
 * transparent content, and hidden from screen readers like the mark.
 */
@Directive({ selector: 'ng-template[kawaiButtonSuccess]' })
export class KawaiButtonSuccessDirective {
  readonly template = inject<TemplateRef<KawaiButtonStatusTemplateContext>>(TemplateRef);

  // #region Template type checking

  static ngTemplateContextGuard(
    _directive: KawaiButtonSuccessDirective,
    _context: unknown,
  ): _context is KawaiButtonStatusTemplateContext {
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
export class KawaiButtonErrorDirective {
  readonly template = inject<TemplateRef<KawaiButtonStatusTemplateContext>>(TemplateRef);

  // #region Template type checking

  static ngTemplateContextGuard(
    _directive: KawaiButtonErrorDirective,
    _context: unknown,
  ): _context is KawaiButtonStatusTemplateContext {
    return true;
  }

  // #endregion Template type checking
}
