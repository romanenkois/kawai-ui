import { plainText } from '../../../utils/list/read-key';
import { isPlainObject } from '../../../utils/options/options';
import type { KawaiSelectCompare } from './select.model';
import { SelectRow, isSameValue } from './select.util';

/** An entry that isn't found by its value alone. */
interface Keyed<E> {
  entry: E;
  key: unknown;
}

/** The one bucket of everything an app's own `compare` tells apart. */
const ALL = Symbol('all');

/**
 * Finds entries by a value of theirs, as `compare` tells values apart. Plain values are found at
 * once, and objects among the few that look alike: with a thousand options, comparing each with each
 * would be felt. Only an app's own `compare` tries them one by one.
 */
export class ValueLookup<E> {
  private readonly _compare: KawaiSelectCompare;
  private readonly _plain = new Map<unknown, E[]>();
  private readonly _others = new Map<unknown, Keyed<E>[]>();

  constructor(params: {
    entries: readonly E[];
    keyOf: (entry: E) => unknown;
    compare: KawaiSelectCompare;
  }) {
    const { entries, keyOf, compare } = params;

    this._compare = compare;
    for (const entry of entries) {
      const key = keyOf(entry) ?? null;
      if (this._isPlain(key)) {
        add({ map: this._plain, key: key, item: entry });
        continue;
      }
      add({ map: this._others, key: this._bucketOf(key), item: { entry: entry, key: key } });
    }
  }

  /** The first entry with this value that `accepts` takes; `null` for none. */
  find(value: unknown, accepts: (entry: E) => boolean = (): boolean => true): E | null {
    const key = value ?? null;
    if (this._isPlain(key)) {
      return this._plain.get(key)?.find(accepts) ?? null;
    }
    const found = this._others
      .get(this._bucketOf(key))
      ?.find(
        (other) =>
          accepts(other.entry) &&
          isSameValue({ first: other.key, second: key, compare: this._compare }),
      );
    return found?.entry ?? null;
  }

  /** `null` is only ever the same as itself, so an app's `compare` never gets it. */
  private _isPlain(key: unknown): boolean {
    return (
      key === null ||
      (typeof this._compare !== 'function' && typeof key !== 'object' && typeof key !== 'function')
    );
  }

  /** What values that may be the same one share. */
  private _bucketOf(key: unknown): unknown {
    if (typeof this._compare === 'function') {
      return ALL;
    }
    return this._compare === 'content' ? outlineOf(key) : key;
  }
}

/** Finds the row of a value: by its id where there is one, else by the value. */
export class RowLookup<T> {
  private readonly _byId: ValueLookup<SelectRow<T>>;
  private readonly _byValue: ValueLookup<SelectRow<T>>;

  constructor(params: { rows: readonly SelectRow<T>[]; compare: KawaiSelectCompare }) {
    const { rows, compare } = params;

    this._byId = new ValueLookup<SelectRow<T>>({
      entries: rows.filter(({ id }) => id !== undefined && id !== null),
      keyOf: ({ id }): unknown => id,
      compare: 'content',
    });
    this._byValue = new ValueLookup<SelectRow<T>>({
      entries: rows,
      keyOf: ({ value }): unknown => value,
      compare: compare,
    });
  }

  /** `taken` are the ids of rows another chosen value already has. */
  find(params: { value: unknown; id: unknown; taken?: ReadonlySet<unknown> }): SelectRow<T> | null {
    const { value, id, taken } = params;

    if (id !== undefined && id !== null) {
      return this._byId.find(id);
    }
    return this._byValue.find(value, (row) => row.id === undefined || !taken?.has(row.id));
  }
}

function add<V>(params: { map: Map<unknown, V[]>; key: unknown; item: V }): void {
  const { map, key, item } = params;

  const items = map.get(key);
  if (items) {
    items.push(item);
  } else {
    map.set(key, [item]);
  }
}

/**
 * An object's plain fields as one text: the same for any two with the same content, and seldom for
 * others. What `isSameValue()` compares by reference is its own outline.
 */
function outlineOf(value: unknown): unknown {
  if (value instanceof Date) {
    return value.getTime();
  }
  if (Array.isArray(value)) {
    return value.length;
  }
  if (!isPlainObject(value)) {
    return value;
  }
  return Object.keys(value)
    .sort()
    .map((name) => `${name}:${plainText(value[name])}`)
    .join('\n');
}
