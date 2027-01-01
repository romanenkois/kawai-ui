import { Directive, TemplateRef, inject, input } from '@angular/core';

import type { KawaiMenuItemContext } from './menu.model';

/**
 * The item type the template's context has: the one of the items handed to it, or unchecked without
 * them, since a template can't see the type of the menu around it.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- unchecked on purpose, see above
export type KawaiMenuSlotItem<I> = unknown extends I ? any : I;

/**
 * The inside of every item, drawn by you: an icon, a shortcut, a second line. Hand it the items once
 * more, and the compiler checks the template:
 *
 * ```html
 * <ng-template [kawaiMenuItem]="tileActions" let-item>
 *   <app-icon [name]="item.icon" /> {{ item.label }}
 * </ng-template>
 * ```
 *
 * The bare `kawaiMenuItem` works too, unchecked. What is in it sits in a row
 * (`--kawai-comp-menu-item-gap` apart); `margin-inline-start: auto` moves a part to the end. Screen
 * readers hear the text in it, with the item's `label` first if that isn't part of it (an icon
 * alone). Nothing in it can be pressed: a button in an item is not announced, and a click presses
 * the item.
 */
@Directive({ selector: 'ng-template[kawaiMenuItem]' })
export class KawaiMenuItemDirective<I> {
  readonly template = inject<TemplateRef<KawaiMenuItemContext<KawaiMenuSlotItem<I>>>>(TemplateRef);

  // #region Inputs

  /** The menu's items once more, only for their type. Left out, the context is unchecked. */
  readonly items = input<readonly I[] | ''>('', { alias: 'kawaiMenuItem' });

  // #endregion Inputs

  // #region Template type checking

  static ngTemplateContextGuard<I>(
    _directive: KawaiMenuItemDirective<I>,
    _context: unknown,
  ): _context is KawaiMenuItemContext<KawaiMenuSlotItem<I>> {
    return true;
  }

  // #endregion Template type checking
}
