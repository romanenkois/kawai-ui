import { plainText, readKey } from '../../../utils/list/read-key';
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

/**
 * Where the active item is after the items changed: the same one, the nearest if it is there more
 * than once. Once it is gone, its place, or the last item; `null` when there is none.
 */
export function followRow(params: {
  rows: readonly MenuRow<unknown>[];
  before: readonly MenuRow<unknown>[];
  active: number | null;
}): number | null {
  const { rows, before, active } = params;
  if (active === null || !rows.length) {
    return null;
  }

  const identity = identityOf(before[active]);
  const [nearest = null] = rows
    .flatMap((row, index) => (Object.is(identityOf(row), identity) ? [index] : []))
    .sort((a, b) => Math.abs(a - active) - Math.abs(b - active));
  return nearest ?? Math.min(active, rows.length - 1);
}

/** What an item is known by when the items change: its id (the string itself), else the object. */
function identityOf(row: MenuRow<unknown>): unknown {
  return row.actionId ?? row.item;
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
