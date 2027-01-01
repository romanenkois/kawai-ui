import {
  Directive,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  input,
  untracked,
} from '@angular/core';

import { KawaiDeepPartial } from '../../../utils/options';
import { TooltipController } from '../../directives/tooltip/tooltip.controller';
import { KawaiTooltipOptions } from '../../directives/tooltip/tooltip.model';

/**
 * Library internal, not exported: the text of the active option of a select's list, or the active
 * item of a menu, shown in full in a tooltip while it is cut off. Only the active one has a tooltip,
 * as one for each of a thousand options would be slow to make: it is there from the moment the mouse
 * or the keyboard is on the option.
 */
@Directive({
  selector: '[kawaiSelectOptionText]',
  host: {
    '[textContent]': 'text()',
    '(mouseenter)': 'tooltip.scheduleShow()',
    '(mouseleave)': 'tooltip.scheduleHide()',
  },
})
export class SelectOptionTextDirective {
  private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  // #region Inputs

  /** The option's whole text. */
  readonly text = input.required<string>({ alias: 'kawaiSelectOptionText' });
  /** The option: focus on it opens the tooltip. */
  readonly owner = input.required<HTMLElement>({ alias: 'kawaiSelectOptionTextOwner' });

  // #endregion Inputs

  // #region Internal state

  protected readonly tooltip = new TooltipController({
    options: computed<KawaiDeepPartial<KawaiTooltipOptions>>(() => ({
      text: this.text(),
      onlyWhenTruncated: true,
      position: 'right',
    })),
    // The option's name has it already.
    describes: false,
    owner: this.owner,
  });

  // #endregion Internal state

  // #region Lifecycle

  constructor() {
    // Made under a mouse that is already there: it gets no event of its own.
    afterNextRender(() => {
      if (this._elementRef.nativeElement.matches(':hover')) {
        this.tooltip.scheduleShow();
      }
    });
    // The focus may have come before this was made, and the list reuses its elements.
    afterRenderEffect(() => {
      this.text();
      const owner = this.owner();
      untracked(() => {
        if (owner.matches(':focus')) {
          this.tooltip.showOnFocus();
        }
      });
    });
  }

  // #endregion Lifecycle
}
