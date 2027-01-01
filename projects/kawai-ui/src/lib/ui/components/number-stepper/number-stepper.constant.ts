import { KAWAI_LABEL_DEFAULTS } from '../../directives/label/label.constant';
import { NUMBER_STEPPER_STRINGS_EN } from '../../shared/strings/strings-en';
import type { KawaiNumberStepperDefaults } from './number-stepper.model';

/**
 * Library defaults for every number stepper configuration input: the bottom of the chain
 * input → `provideKawaiDefaults()` levels (nearest first) → these.
 */
export const KAWAI_NUMBER_STEPPER_DEFAULTS: Readonly<KawaiNumberStepperDefaults> = {
  look: 'plain',
  variant: 'primary',
  looks: {
    plain: {
      primary: {
        borderColor: 'var(--kawai-sys-color-border)',
        readonly: {
          background: 'var(--kawai-sys-color-fill)',
          borderColor: 'transparent',
        },
        disabled: {
          background: 'var(--kawai-sys-color-fill)',
          borderColor: 'transparent',
        },
        focusRingColor: 'var(--kawai-sys-color-primary)',
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        input: {
          color: 'var(--kawai-sys-color-text)',
          disabled: {
            color: 'var(--kawai-sys-color-text)',
          },
        },
        button: {
          color: 'var(--kawai-sys-color-text-muted)',
          hover: {
            background: 'var(--kawai-sys-color-surface-hover)',
            color: 'var(--kawai-sys-color-text)',
          },
          disabled: {
            color: 'var(--kawai-sys-color-text-muted)',
          },
        },
      },
    },
    raised: {
      primary: {
        background: 'var(--kawai-sys-color-tile)',
        borderColor: 'var(--kawai-sys-color-border-contrast)',
        shadow: 'var(--kawai-sys-shadow-tile)',
        readonly: {
          background: 'var(--kawai-sys-color-fill)',
          borderColor: 'transparent',
        },
        disabled: {
          background: 'var(--kawai-sys-color-fill)',
          borderColor: 'transparent',
        },
        focusRingColor: 'var(--kawai-sys-color-primary)',
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        input: {
          color: 'var(--kawai-sys-color-text)',
          disabled: {
            color: 'var(--kawai-sys-color-text)',
          },
        },
        button: {
          color: 'var(--kawai-sys-color-text-muted)',
          hover: {
            background: 'var(--kawai-sys-color-tile-hover)',
            color: 'var(--kawai-sys-color-text)',
          },
          disabled: {
            color: 'var(--kawai-sys-color-text-muted)',
          },
        },
      },
    },
    glass: {
      primary: {
        background: 'var(--kawai-sys-color-glass)',
        borderColor: 'var(--kawai-sys-color-glass-border)',
        backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
        shadow: 'var(--kawai-sys-shadow-glass)',
        readonly: {
          background: 'var(--kawai-sys-color-glass-fill)',
          borderColor: 'transparent',
          backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
        },
        disabled: {
          background: 'var(--kawai-sys-color-glass-fill)',
          borderColor: 'transparent',
          backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
        },
        focusRingColor: 'var(--kawai-sys-color-primary)',
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        input: {
          color: 'var(--kawai-sys-color-text)',
          disabled: {
            color: 'var(--kawai-sys-color-text)',
          },
        },
        button: {
          color: 'var(--kawai-sys-color-text)',
          hover: {
            background: 'var(--kawai-sys-color-glass-hover-layer)',
            color: 'var(--kawai-sys-color-text)',
          },
          disabled: {
            color: 'var(--kawai-sys-color-text)',
          },
        },
      },
    },
  },
  size: 'md',
  sizes: {
    sm: {
      minSize: 'var(--kawai-sys-size-control-sm)',
      fontSize: 'var(--kawai-sys-font-size-sm)',
      radius: 'var(--kawai-sys-radius-sm)',
      inputPaddingX: 'var(--kawai-sys-space-xs)',
      buttonPaddingX: 'var(--kawai-sys-space-sm)',
    },
    md: {
      minSize: 'var(--kawai-sys-size-control-md)',
      fontSize: 'var(--kawai-sys-font-size-md)',
      radius: 'var(--kawai-sys-radius-sm)',
      inputPaddingX: 'var(--kawai-sys-space-sm)',
      buttonPaddingX: 'var(--kawai-sys-space-md)',
    },
    lg: {
      minSize: 'var(--kawai-sys-size-control-lg)',
      fontSize: 'var(--kawai-sys-font-size-lg)',
      radius: 'var(--kawai-sys-radius-sm)',
      inputPaddingX: 'var(--kawai-sys-space-md)',
      buttonPaddingX: 'var(--kawai-sys-space-lg)',
    },
  },
  motion: 'subtle',
  disabledStyle: 'control',
  haptics: false,

  label: KAWAI_LABEL_DEFAULTS,
  strings: NUMBER_STEPPER_STRINGS_EN,
};
