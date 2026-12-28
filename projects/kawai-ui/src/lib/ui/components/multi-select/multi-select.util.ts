import type { KawaiSelectCompare } from '../../shared/select/select.model';
import { SelectRow, isSameValue } from '../../shared/select/select.util';

/**
 * Finds entries by a value of theirs, as `compare` tells values apart. Plain values are found at
 * once: with a thousand options chosen, trying each of them on each option would be felt. Objects,
 * and everything with an app's own `compare`, are tried one by one.
 */
export class ValueLookup<E> {
  private readonly _compare: KawaiSelectCompare;
  private readonly _plain = new Map<unknown, E[]>();
  private readonly _others: { entry: E; key: unknown }[] = [];

  constructor(params: {
    entries: readonly E[];
    keyOf: (entry: E) => unknown;
    compare: KawaiSelectCompare;
  }) {
    const { entries, keyOf, compare } = params;

    this._compare = compare;
    for (const entry of entries) {
      const key = keyOf(entry) ?? null;
      if (!this._isPlain(key)) {
        this._others.push({ entry: entry, key: key });
        continue;
      }
      const same = this._plain.get(key);
      if (same) {
        same.push(entry);
      } else {
        this._plain.set(key, [entry]);
      }
    }
  }

  /** The first entry with this value that `accepts` takes; `null` for none. */
  find(value: unknown, accepts: (entry: E) => boolean = (): boolean => true): E | null {
    const key = value ?? null;
    if (this._isPlain(key)) {
      return this._plain.get(key)?.find(accepts) ?? null;
    }
    const found = this._others.find(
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
