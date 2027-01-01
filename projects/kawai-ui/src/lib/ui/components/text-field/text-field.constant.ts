import { KAWAI_LABEL_DEFAULTS } from '../../directives/label/label.constant';
import { TEXT_FIELD_STRINGS_EN } from '../../shared/strings/strings-en';
import type { KawaiTextFieldDefaults } from './text-field.model';

/**
 * Library defaults for every text field configuration input: the bottom of the chain
 * input → `provideKawaiDefaults()` levels (nearest first) → these.
 */
export const KAWAI_TEXT_FIELD_DEFAULTS: Readonly<KawaiTextFieldDefaults> = {
  look: 'plain',
  variant: 'primary',
  looks: {
    plain: {
      primary: {
        color: 'var(--kawai-sys-color-text)',
        background: 'transparent',
        borderColor: 'var(--kawai-sys-color-border)',
        focusRingColor: 'var(--kawai-sys-color-primary)',
        hover: {
          borderColor: 'var(--kawai-sys-color-text-muted)',
        },
        readonly: {
          background: 'var(--kawai-sys-color-fill)',
          borderColor: 'transparent',
        },
        error: {
          borderColor: 'var(--kawai-sys-color-danger)',
        },
        disabled: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-fill)',
          borderColor: 'transparent',
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        placeholder: {
          color: 'var(--kawai-sys-color-text-muted)',
        },
        prefix: {
          color: 'var(--kawai-sys-color-text-muted)',
        },
        suffix: {
          color: 'var(--kawai-sys-color-text-muted)',
        },
        button: {
          color: 'var(--kawai-sys-color-text-muted)',
          hover: {
            background: 'var(--kawai-sys-color-surface-hover)',
            color: 'var(--kawai-sys-color-text)',
          },
        },
        hint: {
          color: 'var(--kawai-sys-color-text-muted)',
        },
        errorText: {
          color: 'var(--kawai-sys-color-danger)',
        },
        counter: {
          color: 'var(--kawai-sys-color-text-muted)',
          error: {
            color: 'var(--kawai-sys-color-danger)',
          },
        },
      },
    },
    raised: {
      primary: {
        color: 'var(--kawai-sys-color-text)',
        background: 'var(--kawai-sys-color-tile)',
        borderColor: 'var(--kawai-sys-color-border-contrast)',
        shadow: 'var(--kawai-sys-shadow-tile)',
        focusRingColor: 'var(--kawai-sys-color-primary)',
        hover: {
          borderColor: 'var(--kawai-sys-color-border-contrast)',
        },
        readonly: {
          background: 'var(--kawai-sys-color-fill)',
          borderColor: 'transparent',
        },
        error: {
          borderColor: 'var(--kawai-sys-color-danger)',
          shadow: 'var(--kawai-sys-shadow-tile)',
        },
        disabled: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-fill)',
          borderColor: 'transparent',
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        placeholder: {
          color: 'var(--kawai-sys-color-text-muted)',
        },
        prefix: {
          color: 'var(--kawai-sys-color-text-muted)',
        },
        suffix: {
          color: 'var(--kawai-sys-color-text-muted)',
        },
        button: {
          color: 'var(--kawai-sys-color-text-muted)',
          hover: {
            background: 'var(--kawai-sys-color-tile-hover)',
            color: 'var(--kawai-sys-color-text)',
          },
        },
        hint: {
          color: 'var(--kawai-sys-color-text-muted)',
        },
        errorText: {
          color: 'var(--kawai-sys-color-danger)',
        },
        counter: {
          color: 'var(--kawai-sys-color-text-muted)',
          error: {
            color: 'var(--kawai-sys-color-danger)',
          },
        },
      },
    },
    glass: {
      primary: {
        color: 'var(--kawai-sys-color-text)',
        background: 'var(--kawai-sys-color-glass)',
        borderColor: 'var(--kawai-sys-color-glass-border)',
        backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
        shadow: 'var(--kawai-sys-shadow-glass)',
        focusRingColor: 'var(--kawai-sys-color-primary)',
        hover: {
          borderColor: 'var(--kawai-sys-color-text)',
        },
        readonly: {
          background: 'var(--kawai-sys-color-glass-fill)',
          borderColor: 'transparent',
          backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
        },
        error: {
          borderColor: 'var(--kawai-sys-color-danger)',
          backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
          shadow: 'var(--kawai-sys-shadow-glass)',
        },
        disabled: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-glass-fill)',
          borderColor: 'transparent',
          backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        placeholder: {
          color: 'var(--kawai-sys-color-text-muted)',
        },
        prefix: {
          color: 'var(--kawai-sys-color-text-muted)',
        },
        suffix: {
          color: 'var(--kawai-sys-color-text-muted)',
        },
        button: {
          color: 'var(--kawai-sys-color-text-muted)',
          hover: {
            background: 'var(--kawai-sys-color-surface-hover)',
            color: 'var(--kawai-sys-color-text)',
          },
        },
        hint: {
          color: 'var(--kawai-sys-color-text-muted)',
        },
        errorText: {
          color: 'var(--kawai-sys-color-danger)',
        },
        counter: {
          color: 'var(--kawai-sys-color-text-muted)',
          error: {
            color: 'var(--kawai-sys-color-danger)',
          },
        },
      },
    },
  },
  size: 'md',
  sizes: {
    sm: {
      minSize: 'var(--kawai-sys-size-control-sm)',
      paddingX: 'var(--kawai-sys-space-md)',
      paddingY: 'var(--kawai-sys-space-2xs)',
      fontSize: 'var(--kawai-sys-font-size-sm)',
      radius: 'var(--kawai-sys-radius-sm)',
      labelFontSize: 'var(--kawai-sys-font-size-sm)',
      hintFontSize: 'var(--kawai-sys-font-size-sm)',
      errorFontSize: 'var(--kawai-sys-font-size-sm)',
      counterFontSize: 'var(--kawai-sys-font-size-sm)',
    },
    md: {
      minSize: 'var(--kawai-sys-size-control-md)',
      paddingX: 'var(--kawai-sys-space-lg)',
      paddingY: 'var(--kawai-sys-space-xs)',
      fontSize: 'var(--kawai-sys-font-size-md)',
      radius: 'var(--kawai-sys-radius-sm)',
      labelFontSize: 'var(--kawai-sys-font-size-sm)',
      hintFontSize: 'var(--kawai-sys-font-size-sm)',
      errorFontSize: 'var(--kawai-sys-font-size-sm)',
      counterFontSize: 'var(--kawai-sys-font-size-sm)',
    },
    lg: {
      minSize: 'var(--kawai-sys-size-control-lg)',
      paddingX: 'var(--kawai-sys-space-xl)',
      paddingY: 'var(--kawai-sys-space-sm)',
      fontSize: 'var(--kawai-sys-font-size-lg)',
      radius: 'var(--kawai-sys-radius-sm)',
      labelFontSize: 'var(--kawai-sys-font-size-md)',
      hintFontSize: 'var(--kawai-sys-font-size-md)',
      errorFontSize: 'var(--kawai-sys-font-size-md)',
      counterFontSize: 'var(--kawai-sys-font-size-md)',
    },
  },
  motion: 'subtle',
  disabledStyle: 'control',

  label: KAWAI_LABEL_DEFAULTS,
  hintPosition: 'border',
  errorPosition: 'border',
  overflow: { mode: 'scroll', minLines: 1, maxLines: null },
  maxLengthBehavior: 'allow',
  counter: 0,
  clearButton: false,
  passwordButton: true,
  strings: TEXT_FIELD_STRINGS_EN,
};
