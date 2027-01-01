import { plainText, readKey } from '../../../utils/read-key';
import type { KawaiMenuItemKeys } from './menu.model';

/** Where the focus goes as a menu opens: on the menu itself, with no item marked, or on an item. */
export type MenuStart = 'menu' | 'first' | 'last';

/** What a menu's trigger directives ask of it besides its popup. */
export interface MenuFocus {
  /** Where the focus goes in the opening just asked for, or now if the menu is open already. */
  startAt(start: MenuStart): void;
}

/** An item with everything the menu needs, read once. */
export interface MenuRow<I> {
  item: I;
  /** `undefined` or `null` for an object that has none. */
  actionId: unknown;
  label: string;
  disabled: boolean;
  danger: boolean;
}

const menus = new WeakMap<object, MenuFocus>();

/** Makes a menu's focus known to its triggers: a member of the component would be public API. */
export function registerMenu(params: { component: object; focus: MenuFocus }): void {
  menus.set(params.component, params.focus);
}

export function menuFocusOf(component: object): MenuFocus | null {
  return menus.get(component) ?? null;
}

export function menuRowOf<I>(params: {
  item: I;
  keys: KawaiMenuItemKeys<I> | undefined;
}): MenuRow<I> {
  const { item, keys = {} } = params;

  const text = typeof item === 'string' ? item : undefined;
  /** A name means nothing on a string; `undefined` there. */
  const read = (field: keyof KawaiMenuItemKeys<I>): unknown => {
    const key = keys[field];
    if (typeof key !== 'function' && text !== undefined) {
      return undefined;
    }
    return readKey({ item: item, key: key ?? (field as keyof I) });
  };

  return {
    item: item,
    actionId: read('actionId') ?? text,
    label: plainText(read('label') ?? text),
    disabled: Boolean(read('disabled')),
    danger: Boolean(read('danger')),
  };
}
