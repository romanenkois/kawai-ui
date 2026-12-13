import { KawaiTextFieldCounter } from './text-field.model';

const LINE_BREAK = /\r\n|\r|\n/g;

/**
 * Types of `<input>` that keep a form without a submit button from submitting on Enter (the HTML
 * standard's "fields that block implicit submission").
 */
const BLOCKS_IMPLICIT_SUBMISSION: ReadonlySet<string> = new Set<string>([
  'text',
  'search',
  'tel',
  'url',
  'email',
  'password',
  'date',
  'month',
  'week',
  'time',
  'datetime-local',
  'number',
]);

/** The text, or an empty one for the `null` a form reset writes past the value's type. */
export function textOrEmpty(value: string | null): string {
  return value ?? '';
}

/** The text on one line: every line break becomes a space. */
export function withoutLineBreaks(text: string): string {
  return text.replace(LINE_BREAK, ' ');
}

/**
 * Pasted text on one line: breaks at its ends go (a copied cell or terminal line often ends in
 * one), and those between words become spaces.
 */
export function pastedOnOneLine(text: string): string {
  return withoutLineBreaks(text.replace(/^[\r\n]+|[\r\n]+$/g, ''));
}

/** How many characters must be there before the counter shows. */
export function counterThreshold(params: {
  counter: KawaiTextFieldCounter;
  maxLength: number;
}): number {
  const { counter, maxLength } = params;
  return typeof counter === 'number' ? counter : (parseFloat(counter) / 100) * maxLength;
}

/** Joins messages into one, with a full stop after each that doesn't end in punctuation. */
export function joinMessages(messages: readonly string[]): string {
  return messages
    .map((message, index) =>
      index < messages.length - 1 && !/\p{P}\s*$/u.test(message) ? `${message}.` : message,
    )
    .join(' ');
}

/**
 * What Enter does in an `<input>`, for a `<textarea>` that stands in for one: it clicks the
 * form's default button (its first submit button), does nothing when that is disabled, and
 * submits a form that has none, unless the form also has an `<input>` for text.
 */
export function submitImplicitly(field: HTMLInputElement | HTMLTextAreaElement): void {
  const { form } = field;
  if (!form) {
    return;
  }

  // Not `form.elements`, which leaves out `<input type="image">`; from the document or shadow
  // root, since a control can join a form from outside it (`form="…"`).
  const root = form.getRootNode() as Document | ShadowRoot;
  const controls = Array.from(
    root.querySelectorAll<HTMLButtonElement | HTMLInputElement>('button, input'),
  ).filter((control) => control.form === form);

  const defaultButton = controls.find(({ type }) => type === 'submit' || type === 'image');
  if (defaultButton) {
    if (!defaultButton.matches(':disabled')) {
      defaultButton.click();
    }
    return;
  }

  const blocked = controls.some(
    (control) => control.localName === 'input' && BLOCKS_IMPLICIT_SUBMISSION.has(control.type),
  );
  if (!blocked) {
    form.requestSubmit();
  }
}
