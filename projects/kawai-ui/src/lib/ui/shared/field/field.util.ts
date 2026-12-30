/** The looks a variant can give the box itself, as their private properties end. */
export type FieldLook = 'backdrop-filter' | 'shadow' | 'border-gradient';

/**
 * Whether a resolved variant (`styling.style()`) gives the box this look in any state. The box
 * only: a component's other parts (a select's list) have their own. Library internal.
 */
export function setsLook(params: {
  style: Readonly<Record<string, string>>;
  component: string;
  look: FieldLook;
}): boolean {
  const { style, component, look } = params;

  const property = `--_kawai-${component}-variant-${look}`;
  return Object.entries(style).some(
    ([name, value]) => name.startsWith(property) && value !== 'none',
  );
}

/** When a counter appears: from this count on, or from this share of the limit. */
type CounterStart = number | `${number}%`;

/** The counter in a field's border: `3/20`. */
export interface FieldCounter {
  count: number;
  max: number;
  /** The id of its text for screen readers, for the control's `aria-describedby`. */
  id: string;
  /** What screen readers hear instead of the numbers. */
  text: string;
}

/** Whether the counter shows: from `start` on (`null`: never), and always over the limit. */
export function isCounterShown(params: {
  count: number;
  /** `undefined` without a limit. */
  max: number | undefined;
  start: CounterStart | null;
}): boolean {
  const { count, max, start } = params;
  if (max === undefined || start === null) {
    return false;
  }
  const from = typeof start === 'number' ? start : (parseFloat(start) / 100) * max;
  return count > max || count >= from;
}

/** Joins messages into one, with a full stop after each that doesn't end in punctuation. */
export function joinMessages(messages: readonly string[]): string {
  return messages
    .map((message, index) =>
      index < messages.length - 1 && !/\p{P}\s*$/u.test(message) ? `${message}.` : message,
    )
    .join(' ');
}
