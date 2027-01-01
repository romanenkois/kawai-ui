/** After this long without a letter, typing starts a new word. */
const TYPING_PAUSE_MS = 700;

/** Text as typing matches it: no case, no accents. */
export function foldText(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLocaleLowerCase();
}

/**
 * The row that typing goes to: the next one starting with a single letter (also when it is
 * typed again and again), or the first one from `active` on starting with the word. `-1` for none.
 */
export function findByText(params: {
  rows: readonly { readonly label: string }[];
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
export function isTyping(params: { event: KeyboardEvent; typeahead: Typeahead }): boolean {
  const { event, typeahead } = params;

  if (event.ctrlKey || event.metaKey || event.altKey || event.isComposing) {
    return false;
  }
  return event.key === ' ' ? typeahead.isTyping() : Array.from(event.key).length === 1;
}

/** The word being typed in a list: also the one started before it opened, in a closed select. */
export class Typeahead {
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
