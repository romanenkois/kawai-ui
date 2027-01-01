import { Directive, ElementRef, inject, input, output } from '@angular/core';

import { focusedElement } from '../../../utils/popup/popup-dom';
import { PARENT_POPUP, popupOf } from '../../../utils/popup/popup.controller';
import { KawaiMenuComponent } from './menu.component';
import type { KawaiMenuRequest } from './menu.model';
import { menuFocusOf } from './menu.util';

/**
 * Opens a menu where the user right-clicks in an element, in place of the browser's own:
 * `[kawaiMenuContextTrigger]="tileMenu"`, with a reference to the `<kawai-menu #tileMenu>`. Another
 * right-click in there moves it.
 *
 * ```html
 * <div [kawaiMenuContextTrigger]="tileMenu" (menuRequested)="tile = tileAt($event)">…</div>
 * <kawai-menu #tileMenu aria-label="Tile actions" [items]="tileActions" (action)="run($event)" />
 * ```
 *
 * The keyboard opens it too (Shift+F10, the Menu key), at what has the focus in the element.
 * `menuRequested` says where it was asked for, by the mouse or the keyboard, before it opens:
 * remember there what the menu is about. Don't read that from the browser's own `(contextmenu)`: for
 * the keyboard, each browser gives it another place.
 *
 * `null` in place of the menu switches the area off, and the browser's own menu opens again. A part
 * that should keep the browser's menu (a text field, for Paste) stops the event:
 * `(contextmenu)="$event.stopPropagation()"`. With one such element inside another, the inner one's
 * menu opens.
 *
 * Never make it the only way to an action: iPhones don't report a long press, and not every
 * keyboard can ask for it. Put a "⋯" button with `kawaiMenuTrigger` beside it; both can share one
 * menu. Opened this way the menu has no button to be named by, so give it an `aria-label`.
 */
@Directive({
  selector: '[kawaiMenuContextTrigger]',
  host: {
    '(contextmenu)': 'asked($event)',
    '(keydown)': 'keyed($event)',
    '(pointerdown)': 'pointerPressed()',
  },
})
export class KawaiMenuContextTriggerDirective {
  private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  private readonly _parentPopup = inject(PARENT_POPUP, { optional: true });

  // #region Inputs

  /**
   * The menu it opens, of any items and in any look. `null`: none, so the browser's own opens, or
   * that of an area around this one.
   */
  // eslint-disable-next-line @typescript-eslint/no-explicit-any -- the items' type doesn't matter here
  readonly menu = input.required<KawaiMenuComponent<any, any, any> | null>({
    alias: 'kawaiMenuContextTrigger',
  });

  /**
   * The user asked for the menu: where, as {@link KawaiMenuRequest}. Comes right before the menu
   * opens there, or moves there; not for a right-click on the open menu itself.
   */
  readonly menuRequested = output<KawaiMenuRequest>();

  // #endregion Inputs

  // #region Internal state

  /** A key that asks for the menu was the last thing pressed. */
  private _keyAsked = false;

  // #endregion Internal state

  // #region Template methods

  protected asked(event: MouseEvent): void {
    const isPointer = !this._keyAsked && isFromPointer(event);
    this._keyAsked = false;

    const menu = this.menu();
    // Handled already, by a part of the area with a menu of its own.
    if (!menu || event.defaultPrevented) {
      return;
    }
    event.preventDefault();

    const focused = focusedElement(this._host);
    const focusedInside = focused && this._host.contains(focused) ? focused : this._host;
    const target = event.target instanceof Element ? event.target : this._host;
    // Where the keyboard puts the event differs per browser, so its place isn't used then.
    const point = isPointer ? { x: event.clientX, y: event.clientY } : null;

    this.menuRequested.emit({ point: point, element: point ? target : focusedInside });
    popupOf(menu)?.summon({
      anchor: point ? { ...point, element: this._host } : focusedInside,
      parent: this._parentPopup,
    });
    menuFocusOf(menu)?.startAt(point ? 'menu' : 'first');
  }

  protected keyed(event: KeyboardEvent): void {
    this._keyAsked = event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey);
  }

  protected pointerPressed(): void {
    this._keyAsked = false;
  }

  // #endregion Template methods
}

/** Ctrl+click on a Mac looks like the keyboard's event, but for the key held. */
function isFromPointer(event: MouseEvent): boolean {
  return (
    event.button === 2 ||
    event.ctrlKey ||
    (event instanceof PointerEvent && event.pointerType !== '')
  );
}
