import { Directive, TemplateRef, inject } from '@angular/core';

import { KawaiAccordionTemplateContext } from './accordion.model';

/**
 * Marks the accordion's body: `<ng-template kawaiAccordionBody>…</ng-template>`. Required.
 * Rendered on first expand, then kept (hidden while collapsed).
 */
@Directive({ selector: 'ng-template[kawaiAccordionBody]' })
export class KawaiAccordionBodyDirective {
  readonly template = inject<TemplateRef<KawaiAccordionTemplateContext>>(TemplateRef);

  // #region Template type checking

  static ngTemplateContextGuard(
    _directive: KawaiAccordionBodyDirective,
    _context: unknown,
  ): _context is KawaiAccordionTemplateContext {
    return true;
  }

  // #endregion Template type checking
}

/**
 * Replaces the heading text: `<ng-template kawaiAccordionHeading let-expanded>…</ng-template>`.
 * The template lays itself out; pass `heading` text too when it has no text of its own, so the
 * header button keeps an accessible name.
 */
@Directive({ selector: 'ng-template[kawaiAccordionHeading]' })
export class KawaiAccordionHeadingDirective {
  readonly template = inject<TemplateRef<KawaiAccordionTemplateContext>>(TemplateRef);

  // #region Template type checking

  static ngTemplateContextGuard(
    _directive: KawaiAccordionHeadingDirective,
    _context: unknown,
  ): _context is KawaiAccordionTemplateContext {
    return true;
  }

  // #endregion Template type checking
}

/**
 * Replaces the chevron: `<ng-template kawaiAccordionIndicator let-expanded>…</ng-template>`.
 * Not rotated unless `indicator.rotate` is set. Hidden from screen readers, like the chevron.
 */
@Directive({ selector: 'ng-template[kawaiAccordionIndicator]' })
export class KawaiAccordionIndicatorDirective {
  readonly template = inject<TemplateRef<KawaiAccordionTemplateContext>>(TemplateRef);

  // #region Template type checking

  static ngTemplateContextGuard(
    _directive: KawaiAccordionIndicatorDirective,
    _context: unknown,
  ): _context is KawaiAccordionTemplateContext {
    return true;
  }

  // #endregion Template type checking
}
