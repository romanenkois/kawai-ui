import { Directive, TemplateRef, inject, input } from '@angular/core';

import { KawaiBreadcrumbsIconTemplateContext } from './breadcrumbs.model';

/**
 * The icon of every crumb that names it: `<ng-template kawaiBreadcrumbsIcon="home">…</ng-template>`,
 * projected into `<kawai-breadcrumbs>`, used by an item `{ text: 'Home', icon: 'home', … }`. Hidden
 * from screen readers, since the crumb's `text` is its name.
 */
@Directive({ selector: 'ng-template[kawaiBreadcrumbsIcon]' })
export class KawaiBreadcrumbsIconDirective {
  readonly template = inject<TemplateRef<KawaiBreadcrumbsIconTemplateContext>>(TemplateRef);

  // #region Inputs

  /** The name items refer to with `icon`. */
  readonly name = input.required<string>({ alias: 'kawaiBreadcrumbsIcon' });

  // #endregion Inputs

  // #region Template type checking

  static ngTemplateContextGuard(
    _directive: KawaiBreadcrumbsIconDirective,
    _context: unknown,
  ): _context is KawaiBreadcrumbsIconTemplateContext {
    return true;
  }

  // #endregion Template type checking
}

/**
 * Replaces the separator text between crumbs, for an icon. Hidden from screen readers, and without
 * a context. Mirroring it in right-to-left layouts is up to the app.
 */
@Directive({ selector: 'ng-template[kawaiBreadcrumbsSeparator]' })
export class KawaiBreadcrumbsSeparatorDirective {
  readonly template = inject<TemplateRef<unknown>>(TemplateRef);
}
