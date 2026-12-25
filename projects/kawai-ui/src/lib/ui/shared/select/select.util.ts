import { isPlainObject } from '../../../utils/options';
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

/** After this long without a letter, typing starts a new word. */
const TYPING_PAUSE_MS = 700;

export function readKey<T>(params: { option: T; key: KawaiSelectOptionKey<T, unknown> }): unknown {
  const { option, key } = params;
  return typeof key === 'function' ? key(option) : Reflect.get(Object(option) as object, key);
}

export function rowOf<T>(params: { option: T; keys: SelectKeys<T> }): SelectRow<T> {
  const { option, keys } = params;

  return {
    option: option,
    label: labelOf({ option: option, key: keys.label }),
    value: keys.value === undefined ? option : readKey({ option: option, key: keys.value }),
    id: keys.id === undefined ? undefined : readKey({ option: option, key: keys.id }),
    disabled:
      keys.disabled !== undefined && Boolean(readKey({ option: option, key: keys.disabled })),
  };
}

/** Empty for an object with no `optionLabel`: which of its keys is the text is never guessed. */
function labelOf<T>(params: {
  option: T;
  key: KawaiSelectOptionKey<T, string> | undefined;
}): string {
  const { option, key } = params;
  return plainText(key === undefined ? option : readKey({ option: option, key: key }));
}

/** A plain value as text; empty for an object, `null` and `undefined`. */
export function plainText(value: unknown): string {
  switch (typeof value) {
    case 'string':
      return value;
    case 'number':
    case 'bigint':
    case 'boolean':
      return String(value);
    default:
      return '';
  }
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

/** Text as typing matches it: no case, no accents. */
export function foldText(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();
}

/**
 * The option that typing goes to: the next one starting with a single letter (also when it is
 * typed again and again), or the first one from `active` on starting with the word. `-1` for none.
 */
export function findByText(params: {
  rows: readonly SelectRow<unknown>[];
  text: string;
  active: number;
}): number {
  const { rows, active } = params;

  const typed = foldText(params.text);
  const isOneLetter = Array.from(typed).every((letter) => letter === typed[0]);
  const text = isOneLetter ? typed.slice(0, 1) : typed;
  const start = Math.max(isOneLetter ? active + 1 : active, 0);

  for (let step = 0; step < rows.length; step++) {
    const index = (start + step) % rows.length;
    if (foldText(rows[index].label).startsWith(text)) {
      return index;
    }
  }
  return -1;
}

/** Whether a key press types a letter, a digit or a sign. Space only counts within a word. */
export function isTyping(params: { event: KeyboardEvent; typeahead: SelectTypeahead }): boolean {
  const { event, typeahead } = params;

  if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) {
    return false;
  }
  return event.key === ' ' ? typeahead.isTyping() : Array.from(event.key).length === 1;
}

/** The word being typed, from the closed field into the list. */
export class SelectTypeahead {
  private _text = '';
  private _typedAt = 0;

  isTyping(): boolean {
    return this._text !== '' && Date.now() - this._typedAt < TYPING_PAUSE_MS;
  }

  /** Adds a letter. Returns the word so far. */
  add(letter: string): string {
    this._text = this.isTyping() ? this._text + letter : letter;
    this._typedAt = Date.now();
    return this._text;
  }

  clear(): void {
    this._text = '';
  }
}
