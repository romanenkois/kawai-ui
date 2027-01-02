import {
  Directive,
  ElementRef,
  afterRenderEffect,
  computed,
  inject,
  input,
  untracked,
} from '@angular/core';

import { KawaiDeepPartial } from '../../../utils/options/options';
import { TooltipController } from '../../directives/tooltip/tooltip.controller';
import { KawaiTooltipOptions } from '../../directives/tooltip/tooltip.model';

/**
 * Select list internal, not exported: a tooltip that says why something in the popup can't be
 * chosen now. It opens on hover, on keyboard focus, and at once on a press, so it answers a tap too.
 * Only for the eyes: screen readers get the same text as the description of what it is about.
 */
@Directive({
  selector: '[kawaiSelectLimitTooltip]',
  host: {
    '(mouseenter)': 'tooltip.scheduleShow()',
    '(mouseleave)': 'tooltip.scheduleHide()',
    '(click)': 'tooltip.show()',
  },
})
export class SelectLimitTooltipDirective {
  private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  // #region Inputs

  /** Why; `null` for no tooltip. */
  readonly text = input.required<string | null>({ alias: 'kawaiSelectLimitTooltip' });
  /** What takes the focus, when the host is only over it: an option. */
  readonly owner = input<HTMLElement | null>(null, { alias: 'kawaiSelectLimitTooltipOwner' });
  /** Counts the presses on the owner, also the one this was made for and the ones with a key. */
  readonly presses = input<number>(0, { alias: 'kawaiSelectLimitTooltipPresses' });

  // #endregion Inputs

  // #region Internal state

  protected readonly tooltip = new TooltipController({
    options: computed<KawaiDeepPartial<KawaiTooltipOptions> | null>(() => {
      const text = this.text();
      // Beside the list, so it never covers the options around this one.
      return text === null ? null : { text: text, position: 'right' };
    }),
    describes: false,
    owner: computed<HTMLElement>(() => this._owner()),
  });

  // #endregion Internal state

  // #region Derived state

  private readonly _owner = computed<HTMLElement>(
    () => this.owner() ?? this._elementRef.nativeElement,
  );

  // #endregion Derived state

  // #region Lifecycle

  constructor() {
    // Made under a mouse, or on an option, that is already there: they get no event of their own.
    afterRenderEffect(() => {
      const presses = this.presses();
      const owner = this._owner();
      untracked(() => {
        if (presses > 0) {
          this.tooltip.show();
        } else if (owner.matches(':focus')) {
          this.tooltip.showOnFocus();
        }
        if (owner.matches(':hover')) {
          this.tooltip.scheduleShow();
        }
      });
    });
  }

  // #endregion Lifecycle
}
