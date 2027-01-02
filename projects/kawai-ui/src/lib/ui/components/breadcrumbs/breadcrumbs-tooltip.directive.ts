import { Directive, ElementRef, booleanAttribute, computed, inject, input } from '@angular/core';

import { KawaiDeepPartial } from '../../../utils/options/options';
import { TooltipController } from '../../directives/tooltip/tooltip.controller';
import { KawaiTooltipOptions } from '../../directives/tooltip/tooltip.model';

/**
 * Breadcrumbs internal, not exported: a crumb's text in a tooltip, while the host cuts it off or,
 * on an icon-only crumb, always. Like `kawaiTooltip`, except that it never becomes the crumb's
 * description: the text is already its name ("Home, Home").
 */
@Directive({
  selector: '[kawaiBreadcrumbsTooltip]',
  host: {
    '(mouseenter)': 'tooltip.scheduleShow()',
    '(mouseleave)': 'tooltip.scheduleHide()',
    '(focusin)': 'tooltip.showOnFocus()',
    '(focusout)': 'tooltip.hide()',
  },
})
export class BreadcrumbsTooltipDirective {
  readonly element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  // #region Inputs

  readonly text = input.required<string>({ alias: 'kawaiBreadcrumbsTooltip' });
  /** Opens whether or not the host cuts its text off. */
  readonly always = input<boolean, unknown>(false, {
    alias: 'kawaiBreadcrumbsTooltipAlways',
    transform: booleanAttribute,
  });

  // #endregion Inputs

  // #region Internal state

  readonly tooltip = new TooltipController({
    options: computed<KawaiDeepPartial<KawaiTooltipOptions>>(() => ({
      text: this.text(),
      onlyWhenTruncated: !this.always(),
    })),
    describes: false,
  });

  // #endregion Internal state
}
