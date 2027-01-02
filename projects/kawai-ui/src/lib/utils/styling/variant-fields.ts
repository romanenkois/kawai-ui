/**
 * The state names a variant entry groups values under (component guide §7). Any other object
 * key in an entry is a part (`track`, `label`); any string is a value.
 */
export const STATES: ReadonlySet<string> = new Set<string>([
  'hover',
  'checked',
  'complete',
  'reached',
  'readonly',
  'hollow',
  'disabled',
  'loading',
  'success',
  'error',
]);

/**
 * States a variant's idle look must not stand in for: a disabled, read-only or failed control has
 * to look different from an idle one. Left out, they take the default variant's value instead.
 */
export const DISTINCT_STATES: ReadonlySet<string> = new Set<string>([
  'readonly',
  'hollow',
  'disabled',
  'error',
]);

/** Fields of a variant entry that aren't values. */
export const ENTRY_KEYS: ReadonlySet<string> = new Set<string>(['extends', 'class']);

/**
 * The optional looks of a surface part (`KawaiVariantLooks`). Set anywhere on a part, they reach
 * every state its colors have; a missing distinct state is `none` (see `fillVariant`).
 */
export const LOOK_FIELDS: ReadonlySet<string> = new Set<string>([
  'backdropFilter',
  'shadow',
  'borderGradient',
]);
