import { Directive, input } from '@angular/core';

import { PopupTriggerController } from '../../../utils/popup/popup-trigger.controller';
import { PopupController, popupOf } from '../../../utils/popup/popup.controller';
import { KawaiMenuComponent } from './menu.component';
import { MenuStart, menuFocusOf } from './menu.util';

/**
 * Makes a button open and close a menu: `[kawaiMenuTrigger]="actions"`, with a reference to the
 * `<kawai-menu #actions>`. Goes on a native `<button>` or a `<kawai-button>`.
 *
 * A press opens the menu next to the button, and the next one closes it. With the button focused,
 * the arrow keys open it too: Down on its first item, Up on its last. Opened by the keyboard, its
 * first item is marked; by the mouse, none is until one is picked.
 *
 * The button gets `aria-haspopup`, `aria-expanded` and `aria-controls`, so leave those to it, and
 * the focus comes back to it when the menu closes. A native button with no `type` gets
 * `type="button"`, so it doesn't submit a form around it.
 *
 * Several triggers can share one menu (a button per row): it moves to the one pressed. Set which
 * row it is about in the button's own `(click)`. This needs the default `render`; with `inline` and
 * `contained`, give each trigger its own menu right after it.
 */
@Directive({
  selector: '[kawaiMenuTrigger]',
  host: {
    '(click)': 'pressed($event)',
    '(keydown)': 'keyed($event)',
    '(keyup)': 'released($event)',
  },
})
export class KawaiMenuTriggerDirective {
  // #region Inputs

  /** The menu it opens, of any items and in any look. */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the items' type doesn't matter here
  readonly menu = input.required<KawaiMenuComponent<any, any, any>>({ alias: 'kawaiMenuTrigger' });

  // #endregion Inputs

  // #region Internal state

  private readonly _trigger = new PopupTriggerController({
    name: 'kawaiMenuTrigger',
    popup: (): PopupController | null => popupOf(this.menu()),
    hasPopup: 'menu',
  });
  /** Space went down on this button: only then may its release press it. */
  private _spaceIsDown = false;

  // #endregion Internal state

  // #region Template methods

  protected pressed(event: MouseEvent): void {
    if (this._trigger.clicked(event)) {
      // The keyboard, and most screen readers, click with no button pressed.
      this._startAt(event.detail === 0 ? 'first' : 'menu');
    }
  }

  protected keyed(event: KeyboardEvent): void {
    this._spaceIsDown = event.key === ' ';
    if (event.repeat && event.key === 'Enter') {
      // Held down, also since it pressed an item: it would open and close the menu in turns.
      event.preventDefault();
      return;
    }

    const isArrow = event.key === 'ArrowDown' || event.key === 'ArrowUp';
    const isModified = event.ctrlKey || event.metaKey || event.altKey || event.shiftKey;
    const button = this._trigger.button();
    if (
      !isArrow ||
      isModified ||
      event.defaultPrevented ||
      !button ||
      button.matches(':disabled, [aria-disabled="true"]')
    ) {
      return;
    }
    event.preventDefault();
    if (!this._trigger.isExpanded()) {
      this._trigger.press();
    }
    this._startAt(event.key === 'ArrowDown' ? 'first' : 'last');
  }

  /** Space pressed an item and closed the menu: its release lands here, and must not open it again. */
  protected released(event: KeyboardEvent): void {
    if (event.key === ' ' && !this._spaceIsDown) {
      event.preventDefault();
    }
    this._spaceIsDown = false;
  }

  // #endregion Template methods

  // #region Private methods

  private _startAt(start: MenuStart): void {
    menuFocusOf(this.menu())?.startAt(start);
  }

  // #endregion Private methods
}
