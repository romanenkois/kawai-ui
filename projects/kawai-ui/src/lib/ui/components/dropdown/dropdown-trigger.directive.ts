import { Directive, input } from '@angular/core';

import { PopupTriggerController } from '../../../utils/popup/popup-trigger.controller';
import { PopupController, popupOf } from '../../../utils/popup/popup.controller';
import { KawaiDropdownComponent } from './dropdown.component';

/**
 * Makes a button open and close a dropdown: `[kawaiDropdownTrigger]="actions"`, with a reference
 * to the `<kawai-dropdown #actions>`. Goes on a native `<button>` or a `<kawai-button>`.
 *
 * A click opens the dropdown next to the button, and the next one closes it. The button gets
 * `aria-expanded` and `aria-controls`, so leave those to it, and focus comes back to it when the
 * dropdown closes with focus inside. A native button with no `type` gets `type="button"`, so it
 * doesn't submit a form around it.
 *
 * Several triggers can share one dropdown (a button per row): it moves to the one pressed, and only
 * that one is expanded. Set which row it is about in the button's own `(click)`. This needs the
 * default `render`; with `inline` and `contained`, give each trigger its own dropdown right after
 * it.
 */
@Directive({
  selector: '[kawaiDropdownTrigger]',
  host: {
    '(click)': 'pressed($event)',
  },
})
export class KawaiDropdownTriggerDirective {
  // #region Inputs

  /** The dropdown it opens, in any look. */
  readonly dropdown = input.required<Omit<KawaiDropdownComponent, 'look' | 'variant'>>({
    alias: 'kawaiDropdownTrigger',
  });

  // #endregion Inputs

  // #region Internal state

  private readonly _trigger = new PopupTriggerController({
    name: 'kawaiDropdownTrigger',
    popup: (): PopupController | null => popupOf(this.dropdown()),
  });

  // #endregion Internal state

  // #region Template methods

  /** Returns nothing: Angular cancels an event whose listener returns `false`. */
  protected pressed(event: Event): void {
    this._trigger.clicked(event);
  }

  // #endregion Template methods
}
