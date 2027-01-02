import type { KawaiDeepPartial } from '../../../utils/options/options';

/**
 * What every variant entry may hold besides its colors: `extends`, the name of another variant
 * of the same component, which gives every value this one leaves out (states included); and
 * `class`, a class added to the host for what no field covers (an underline, say).
 *
 * App CSS under that class that reaches inside the component depends on the component's
 * internal markup, which a later version may change.
 */
export interface KawaiVariantBase {
  /** Another variant of the component, in the same look, giving every value this one leaves out. */
  extends?: string;
  /** A class added to the host while this variant is used. */
  class?: string;
}

/**
 * Looks beyond colors that a surface part of a variant may have (a button's face, a switch's
 * track), each optional: left out, the part looks as it did without them. Set in one state, they
 * reach every state the part's colors have: a missing state takes the value with one state fewer,
 * and a missing `disabled`, `readonly` or `error` is `none`. A variant takes them from its own
 * entry and the variants it `extends`, not from the component's default variant, unless that
 * one has the look itself (the tooltip's `shadow`): then it is filled like a color.
 *
 * On a surface part, hover paints the hover `background` and `borderColor` over the idle ones
 * instead of replacing them, and fades them in, so any two backgrounds (gradients too) fade into
 * each other. An opaque hover color looks as it would replacing the idle one. A see-through one
 * stacks on it: the built-in `glass` hovers with `--kawai-sys-color-glass-hover-layer`, 25% over a
 * 60% tint, which shows 70%. A see-through hover over an opaque idle color shows only the mix of
 * the two, not the backdrop.
 *
 * Under forced colors none of them is drawn: no blur, no shadow, and a plain border in the system
 * color instead of the gradient. axe can't check text contrast over a blur or a gradient, so an
 * app's own values here are its own to check; the built-in `glass` is checked over black and
 * white.
 */
export interface KawaiVariantLooks {
  /**
   * `backdrop-filter` behind the part, e.g. `blur(12px) saturate(1.4)`. The glass sys tokens
   * turn off under `prefers-reduced-transparency: reduce`; a raw value here doesn't.
   */
  backdropFilter?: string;
  /** `box-shadow` of the part, outer and inset, e.g. `var(--kawai-sys-shadow-glass)`. */
  shadow?: string;
  /**
   * A gradient (any CSS `<image>`) drawn as the part's border, also around a see-through
   * background. The border keeps the size's width; the part's `borderColor` is then not drawn.
   */
  borderGradient?: string;
}

/**
 * A variant entry as `provideKawaiDefaults()` takes it: every value optional, at any depth
 * (states included), plus `extends` and `class`. Values are CSS values, normally
 * `var(--kawai-sys-…)` references, so a variant follows light and dark mode; a literal color stays
 * the same in both.
 *
 * A value left out comes from the same variant in the look this one's look extends, then from the
 * variant named in `extends` (and on up its chain). A state left
 * out after that takes the same value with one state fewer, innermost first (a missing
 * `checked.hover.background` is the `checked.background`, then the `background`), except
 * `disabled`, `readonly` and `error`: those must not look idle, so they come from the look's
 * default variant of the component instead. Anything still missing comes from that one too.
 */
export type KawaiVariantConfig<Values> = KawaiDeepPartial<Values> & KawaiVariantBase;
