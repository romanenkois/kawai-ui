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
  /** While on, the border and the mark take the `checked` background's color. */
  readonly: KawaiVariantLooks & {
    background: string;
  };
  error: KawaiVariantLooks & {
    borderColor: string;
  };
  disabled: KawaiVariantLooks & {
    background: string;
    borderColor: string;
  };
};

/** The empty box of `readonlyStyle: 'filled'`, when it can be used. */
export interface KawaiCheckboxFilledBoxValues {
  background: string;
  hover: {
    background: string;
  };
}

/** The check or the dash in a checkbox's box. */
export interface KawaiCheckboxMarkValues {
  color: string;
  disabled: {
    color: string;
  };
}
