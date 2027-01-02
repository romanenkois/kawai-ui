import { Directive, computed, input } from '@angular/core';

import { KawaiDeepPartial } from '../../../utils/options/options';
import { TooltipController } from '../../directives/tooltip/tooltip.controller';
import { KawaiTooltipOptions } from '../../directives/tooltip/tooltip.model';

/**
 * Info panel internal, not exported: text that truncates to one line, with its full value in a
 * tooltip while cut off. The same as `[kawaiTooltip]="{ text: text, onlyWhenTruncated: true }"`, except
 * that whether a clipped host becomes a tab stop follows the panel's `truncatedTabStops`
 * (`kawaiInfoPanelTextTabStop`).
 */
@Directive({
  selector: '[kawaiInfoPanelText]',
  host: {
    '(mouseenter)': 'tooltip.scheduleShow()',
    '(mouseleave)': 'tooltip.scheduleHide()',
    '(focusin)': 'tooltip.showOnFocus()',
    '(focusout)': 'tooltip.hide()',
  },
})
export class InfoPanelTextDirective {
  // #region Inputs

  /** The full text, shown in the tooltip while the host clips it. */
  readonly text = input.required<string | number>({ alias: 'kawaiInfoPanelText' });
  /** Whether the host becomes a tab stop while clipped. */
  readonly tabStop = input<boolean>(true, { alias: 'kawaiInfoPanelTextTabStop' });

  // #endregion Inputs

  // #region Internal state

  protected readonly tooltip = new TooltipController({
    options: computed<KawaiDeepPartial<KawaiTooltipOptions>>(() => ({
      text: String(this.text()),
      onlyWhenTruncated: true,
    })),
    tabStop: this.tabStop,
  });

  // #endregion Internal state
}
