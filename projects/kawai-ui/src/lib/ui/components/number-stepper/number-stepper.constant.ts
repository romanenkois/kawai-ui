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
        focusRingColor: 'var(--kawai-sys-color-primary)',
        label: {
          color: 'var(--kawai-sys-color-text-muted)',
          disabled: {
            color: 'var(--kawai-sys-color-text-muted)',
          },
        },
        input: {
          color: 'var(--kawai-sys-color-text)',
          disabled: {
            color: 'var(--kawai-sys-color-text-muted)',
          },
        },
        button: {
          color: 'var(--kawai-sys-color-primary-text)',
          hover: {
            background: 'var(--kawai-sys-color-surface-hover)',
            color: 'var(--kawai-sys-color-primary-text)',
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
        focusRingColor: 'var(--kawai-sys-color-primary)',
        label: {
          color: 'var(--kawai-sys-color-text-muted)',
          disabled: {
            color: 'var(--kawai-sys-color-text-muted)',
          },
        },
        input: {
          color: 'var(--kawai-sys-color-text)',
          disabled: {
            color: 'var(--kawai-sys-color-text-muted)',
          },
        },
        button: {
          color: 'var(--kawai-sys-color-text)',
          hover: {
            background: 'var(--kawai-sys-color-glass-hover-layer)',
            color: 'var(--kawai-sys-color-text)',
          },
          disabled: {
            color: 'var(--kawai-sys-color-text-muted)',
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

  label: KAWAI_LABEL_DEFAULTS,
  strings: NUMBER_STEPPER_STRINGS_EN,
};
