/**
 * What reads one thing off an option of a select: the name of one of its keys (`"name"`), or a
 * function (`(track) => track.album.id`). Keep a function in a field, since one made anew on every
 * render reads every option again.
 */
export type KawaiSelectOptionKey<T, R> = keyof T | ((option: T) => R);

/**
 * The type of a select's value: what its `optionValue` reads off an option, or the whole option when
 * it is left out.
 */
export type KawaiSelectOptionValue<T, K> = [K] extends [never]
  ? T
  : unknown extends K
    ? T
    : K extends (option: T) => infer R
      ? R
      : K extends keyof T
        ? T[K]
        : T;

/**
 * When two values are the same one, for options with no `optionId`:
 * - `content` (default): plain values as they are, objects field by field, so a saved value
 *   matches the same data loaded again.
 * - `reference`: `Object.is`; faster on long lists of big objects.
 * - a function: the app's own rule. It never gets `null` or `undefined`.
 */
export type KawaiSelectCompare =
  'content' | 'reference' | ((first: unknown, second: unknown) => boolean);

/**
 * What the closed field shows for a chosen value with no option anywhere: the `value` itself, or
 * the `placeholder`, as if nothing were chosen. In a multi-select it is then left out of the texts.
 */
export type KawaiSelectUnknownValue = 'value' | 'placeholder';

/**
 * How a chosen option is marked in the list: a `check` mark at the end, a `checkbox` at the start of
 * every option, or `none`. Screen readers hear it either way.
 */
export type KawaiSelectOptionMark = 'check' | 'checkbox' | 'none';

/** Option texts wider than the list: on one line with a tooltip, or on more lines. */
export type KawaiSelectOptionOverflow = 'truncate' | 'wrap';

/**
 * Whether a read-only select opens its list, for looking only: `never`, with the `chosen` options,
 * or with `all`.
 */
export type KawaiSelectReadonlyOpen = 'never' | 'chosen' | 'all';

/** Where the hint or the error goes: in the bottom border, on one line, or below the box, wrapping. */
export type KawaiSelectMessagePosition = 'border' | 'below';

/**
 * One entry of `errors`, as Angular's forms hand it over. Signal Forms errors may carry a
 * `message`; reactive forms and `ngModel` give only the `kind`.
 */
export interface KawaiSelectError {
  readonly kind: string;
  readonly message?: string;
}

/** What `kawaiSelectOption` gets for each option. */
export interface KawaiSelectOptionContext<T> {
  $implicit: T;
  option: T;
  /** Whether it is chosen. The list marks it by itself (`optionMark`). */
  selected: boolean;
  /** Whether the keyboard or the mouse is on it. */
  active: boolean;
  disabled: boolean;
}

/** What `kawaiSelectValue` gets. */
export interface KawaiSelectValueContext<T> {
  /** The chosen option; `null` for a value no option is known for. */
  $implicit: T | null;
  option: T | null;
  value: unknown;
}

/** What `kawaiSelectIndicator` gets. */
export interface KawaiSelectIndicatorContext {
  $implicit: boolean;
  /** Whether the list is open. */
  open: boolean;
}

/** What `kawaiSelectPrefix` and `kawaiSelectSuffix` get. */
export interface KawaiSelectAffixContext {
  /** The current value. */
  $implicit: unknown;
  value: unknown;
  disabled: boolean;
  readonly: boolean;
}

/** What `kawaiSelectHeader` and `kawaiSelectFooter` get. */
export interface KawaiSelectSectionContext<T> {
  /** The options in the list now. */
  $implicit: readonly T[];
  options: readonly T[];
}

/** What `kawaiSelectContent` gets. */
export interface KawaiSelectContentContext<T> {
  $implicit: readonly T[];
  options: readonly T[];
  /** Whether an option is chosen. */
  isSelected: (option: T) => boolean;
  /**
   * Chooses an option, as a click in the list does: a select closes its popup, a multi-select stays
   * open and takes back an option that was chosen.
   */
  toggle: (option: T) => void;
  close: () => void;
}
