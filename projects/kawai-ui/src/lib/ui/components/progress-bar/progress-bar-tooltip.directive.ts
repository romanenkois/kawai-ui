import { Directive, booleanAttribute, computed, input, signal } from '@angular/core';

import { KawaiDeepPartial } from '../../../utils/options/options';
import { TooltipController } from '../../directives/tooltip/tooltip.controller';
import { KawaiTooltipOptions } from '../../directives/tooltip/tooltip.model';

/**
 * Progress bar internal, not exported: a tooltip whose text screen readers already have (a
 * checkpoint's is its name, the value text is the bar's `aria-valuetext`). Like `kawaiTooltip`,
 * except that it never becomes the host's description, so nothing is read twice, and never makes
 * the host a tab stop (the value text is hidden from screen readers, so it can't take focus).
 */
@Directive({
  selector: '[kawaiProgressBarTooltip]',
  host: {
    '(mouseenter)': 'tooltip.scheduleShow()',
    '(mouseleave)': 'tooltip.scheduleHide()',
    '(focusin)': 'tooltip.showOnFocus()',
    '(focusout)': 'tooltip.hide()',
  },
})
export class ProgressBarTooltipDirective {
  // #region Inputs

  readonly text = input.required<string>({ alias: 'kawaiProgressBarTooltip' });
  /** Only open while the host clips its text. */
  readonly onlyWhenTruncated = input<boolean, unknown>(false, {
    alias: 'kawaiProgressBarTooltipOnlyWhenTruncated',
    transform: booleanAttribute,
  });

  // #endregion Inputs

  // #region Internal state

  protected readonly tooltip = new TooltipController({
    options: computed<KawaiDeepPartial<KawaiTooltipOptions>>(() => ({
      text: this.text(),
      onlyWhenTruncated: this.onlyWhenTruncated(),
    })),
    tabStop: signal<boolean>(false).asReadonly(),
    describes: false,
  });

  // #endregion Internal state
}
