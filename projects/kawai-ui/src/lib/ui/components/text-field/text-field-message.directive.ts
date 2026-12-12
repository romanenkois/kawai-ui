import { Directive, afterRenderEffect, computed, input, untracked } from '@angular/core';

import { KawaiDeepPartial } from '../../../utils/options';
import { TooltipController } from '../../directives/tooltip/tooltip.controller';
import { TooltipOptions } from '../../directives/tooltip/tooltip.model';

/**
 * Text field internal, not exported: the hint or error in the bottom border. Writes the text,
 * and shows it in full in a tooltip while it is cut off: on hover, and while focus is in the
 * field's box (`kawaiTextFieldMessageBox`), also for an error that appears there meanwhile. Never
 * a tab stop, and the tooltip doesn't cover the box.
 */
@Directive({
  selector: '[kawaiTextFieldMessage]',
  host: {
    '[textContent]': 'text()',
    '(mouseenter)': 'tooltip.scheduleShow()',
    '(mouseleave)': 'tooltip.scheduleHide()',
  },
})
export class TextFieldMessageDirective {
  // #region Inputs

  /** The whole message. */
  readonly text = input.required<string>({ alias: 'kawaiTextFieldMessage' });
  /** The field's box: focus inside it opens the tooltip. */
  readonly box = input.required<HTMLElement>({ alias: 'kawaiTextFieldMessageBox' });

  // #endregion Inputs

  // #region Internal state

  protected readonly tooltip = new TooltipController(
    computed<KawaiDeepPartial<TooltipOptions>>(() => ({
      text: this.text(),
      onlyWhenTruncated: true,
    })),
    undefined,
    undefined,
    this.box,
  );

  // #endregion Internal state

  // #region Lifecycle

  constructor() {
    // A text that is new while the user is in the field: no focus event will open its tooltip,
    // and one still open may belong to a longer text.
    afterRenderEffect(() => {
      this.text();
      const box = this.box();
      untracked(() => {
        this.tooltip.hide();
        if (box.matches(':focus-within')) {
          this.tooltip.showOnFocus();
        }
      });
    });
  }

  // #endregion Lifecycle
}
