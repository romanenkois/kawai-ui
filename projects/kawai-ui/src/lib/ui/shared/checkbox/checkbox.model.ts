import type { KawaiVariantLooks } from '../styling/styling.model';

/**
 * The colors and optional looks (blur, shadow, gradient border) of a checkbox's box, by state.
 * `checked` also draws "some chosen". Values are CSS values, normally `var(--kawai-sys-…)`
 * references.
 */
export type KawaiCheckboxBoxValues = KawaiVariantLooks & {
  background: string;
  borderColor: string;
  hover: KawaiVariantLooks & {
    background: string;
  };
  checked: KawaiVariantLooks & {
    background: string;
    /** Left out: the background, which then has to be a plain color, not a gradient. */
    borderColor?: string;
    hover: KawaiVariantLooks & {
      background: string;
      /** Left out: the `checked` one, or this background. */
      borderColor?: string;
    };
  };
  /** Read-only, whatever the box shows. */
  readonly: KawaiVariantLooks & {
    background: string;
    borderColor: string;
  };
  /** Read-only with `readonlyStyle: 'hollow'`. */
  hollow: KawaiVariantLooks & {
    background: string;
    /** The dashes of an empty one. Left out: the box's `borderColor`. */
    borderColor?: string;
    /**
     * The border and the mark while on. Left out: the `checked` background, which then has to be a
     * plain color, not a gradient.
     */
    color?: string;
  };
  error: KawaiVariantLooks & {
    borderColor: string;
  };
  /** The whole box also fades (`--kawai-sys-opacity-disabled`). */
  disabled: KawaiVariantLooks & {
    background: string;
    borderColor: string;
  };
};

/** The check or the dash in a checkbox's box. */
export interface KawaiCheckboxMarkValues {
  color: string;
  /** Read-only, except with `readonlyStyle: 'hollow'`. */
  readonly: {
    color: string;
  };
  disabled: {
    color: string;
  };
}
