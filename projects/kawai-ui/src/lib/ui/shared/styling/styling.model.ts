import type { KawaiDeepPartial } from '../../../utils/options';

/**
 * What every variant entry may hold besides its colors: `extends`, the name of another variant
 * of the same component, which gives every value this one leaves out (states included); and
 * `class`, a class added to the host for what no field covers (a blur, an underline).
 *
 * App CSS under that class that reaches inside the component depends on the component's
 * internal markup, which a later version may change.
 */
export interface KawaiVariantBase<Name extends string> {
  /** Another variant of the same component, giving every value this one leaves out. */
  extends?: Name;
  /** A class added to the host while this variant is used. */
  class?: string;
}

/**
 * A variant entry as `provideKawaiDefaults()` takes it: every value optional, at any depth
 * (states included), plus `extends` and `class`. Values are CSS values, normally
 * `var(--kawai-sys-…)` references, so a variant follows light and dark mode; a literal color stays
 * the same in both.
 *
 * A value left out comes from the variant named in `extends` (and on up its chain). A state left
 * out after that takes the same value with one state fewer, innermost first (a missing
 * `checked.hover.background` is the `checked.background`, then the `background`), except
 * `disabled`, `readonly` and `error`: those must not look idle, so they come from the component's
 * default variant instead. Anything still missing comes from the default variant too.
 */
export type KawaiVariantConfig<Values, Name extends string> = KawaiDeepPartial<Values> &
  KawaiVariantBase<Name>;
