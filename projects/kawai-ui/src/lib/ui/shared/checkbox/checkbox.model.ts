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
  /** The border takes the background's color. */
  checked: KawaiVariantLooks & {
    background: string;
    hover: KawaiVariantLooks & {
      background: string;
    };
  };
  /** Read-only, whatever the box shows. */
  readonly: KawaiVariantLooks & {
    background: string;
    borderColor: string;
  };
  /**
   * Read-only with `readonlyStyle: 'hollow'`. While on, the border and the mark take the `checked`
   * background's color.
   */
  hollow: KawaiVariantLooks & {
    background: string;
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
