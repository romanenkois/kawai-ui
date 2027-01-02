import { plainText, readKey } from '../../../utils/list/read-key';
import { isPlainObject } from '../../../utils/options/options';
import type { KawaiSelectCompare, KawaiSelectOptionKey } from './select.model';

/** How a select reads its options: its `option…` inputs. */
export interface SelectKeys<T> {
  value: KawaiSelectOptionKey<T, unknown> | undefined;
  label: KawaiSelectOptionKey<T, string> | undefined;
  id: KawaiSelectOptionKey<T, unknown> | undefined;
  disabled: KawaiSelectOptionKey<T, boolean> | undefined;
}

/** An option with everything the list and the closed field need, read once. */
export interface SelectRow<T> {
  option: T;
  label: string;
  value: unknown;
  /** `undefined` without `optionId`. */
  id: unknown;
  disabled: boolean;
}

export function rowOf<T>(params: { option: T; keys: SelectKeys<T> }): SelectRow<T> {
  const { option, keys } = params;

  return {
    option: option,
    label: labelOf({ option: option, key: keys.label }),
    value: keys.value === undefined ? option : readKey({ item: option, key: keys.value }),
    id: keys.id === undefined ? undefined : readKey({ item: option, key: keys.id }),
    disabled: keys.disabled !== undefined && Boolean(readKey({ item: option, key: keys.disabled })),
  };
}

/** Empty for an object with no `optionLabel`: which of its keys is the text is never guessed. */
function labelOf<T>(params: {
  option: T;
  key: KawaiSelectOptionKey<T, string> | undefined;
}): string {
  const { option, key } = params;
  return plainText(key === undefined ? option : readKey({ item: option, key: key }));
}

/** Whether two values are the same one. `null` and `undefined` are only the same as each other. */
export function isSameValue(params: {
  first: unknown;
  second: unknown;
  compare: KawaiSelectCompare;
}): boolean {
  const { first, second, compare } = params;

  if (first === null || first === undefined || second === null || second === undefined) {
    return (first ?? null) === (second ?? null);
  }
  if (typeof compare === 'function') {
    return compare(first, second);
  }
  return compare === 'reference'
    ? Object.is(first, second)
    : hasSameContent({ first: first, second: second, seen: new Map<object, object>() });
}

/** Plain objects and arrays field by field, dates by their time, anything else by reference. */
function hasSameContent(params: {
  first: unknown;
  second: unknown;
  seen: Map<object, object>;
}): boolean {
  const { first, second, seen } = params;

  if (Object.is(first, second)) {
    return true;
  }
  if (first instanceof Date && second instanceof Date) {
    return first.getTime() === second.getTime();
  }

  const areArrays = Array.isArray(first) && Array.isArray(second);
  const areObjects = isPlainObject(first) && isPlainObject(second);
  if (!areArrays && !areObjects) {
    return false;
  }
  if (seen.get(first) === second) {
    // Already being compared, further up: a loop in the data.
    return true;
  }
  seen.set(first, second);

  const keys = Object.keys(first);
  return (
    keys.length === Object.keys(second).length &&
    keys.every(
      (key) =>
        Object.hasOwn(second, key) &&
        hasSameContent({
          first: Reflect.get(first, key),
          second: Reflect.get(second, key),
          seen: seen,
        }),
    )
  );
}
