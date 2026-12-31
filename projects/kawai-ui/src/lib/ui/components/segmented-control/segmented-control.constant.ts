import { KAWAI_LABEL_DEFAULTS } from '../../directives/label/label.constant';
import type { KawaiSegmentedControlDefaults } from './segmented-control.model';

/**
 * Library defaults for every segmented control configuration input: the bottom of the chain
 * input → `provideKawaiDefaults()` levels (nearest first) → these.
 */
export const KAWAI_SEGMENTED_CONTROL_DEFAULTS: Readonly<KawaiSegmentedControlDefaults> = {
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
        option: {
          color: 'var(--kawai-sys-color-primary-text)',
          hover: {
            background: 'var(--kawai-sys-color-surface-hover)',
            color: 'var(--kawai-sys-color-primary-text)',
          },
          checked: {
            background: 'var(--kawai-sys-color-surface-hover)',
            color: 'var(--kawai-sys-color-text)',
            fontWeight: 'var(--kawai-sys-font-weight-bold)',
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
        borderColor: 'var(--kawai-sys-color-glass-edge)',
        backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
        shadow: 'var(--kawai-sys-shadow-glass)',
        focusRingColor: 'var(--kawai-sys-color-primary)',
        label: {
          color: 'var(--kawai-sys-color-text-muted)',
          disabled: {
            color: 'var(--kawai-sys-color-text-muted)',
          },
        },
        option: {
          color: 'var(--kawai-sys-color-text)',
          hover: {
            background: 'var(--kawai-sys-color-glass-hover-layer)',
            color: 'var(--kawai-sys-color-text)',
          },
          checked: {
            background: 'var(--kawai-sys-color-surface-hover)',
            color: 'var(--kawai-sys-color-text)',
            fontWeight: 'var(--kawai-sys-font-weight-bold)',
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
      fontSize: 'var(--kawai-sys-font-size-sm)',
      optionPaddingX: 'var(--kawai-sys-space-sm)',
      optionPaddingY: '0',
      optionMinSize: 'calc(5 * var(--kawai-sys-space-xs))',
    },
    md: {
      fontSize: 'var(--kawai-sys-font-size-md)',
      optionPaddingX: 'var(--kawai-sys-space-md)',
      optionPaddingY: '0',
      optionMinSize: 'var(--kawai-sys-size-target-min)',
    },
    lg: {
      fontSize: 'var(--kawai-sys-font-size-lg)',
      optionPaddingX: 'var(--kawai-sys-space-lg)',
      optionPaddingY: 'var(--kawai-sys-space-xs)',
      optionMinSize: 'var(--kawai-sys-size-control-md)',
    },
  },
  motion: 'subtle',

  label: KAWAI_LABEL_DEFAULTS,
  /** `toggle` instead on a `deselectable` control, unless a level sets it. */
  semantics: 'radio',
  arrowKeys: 'select',
  orientation: 'horizontal',
  /** `start` instead in a `vertical` control, unless a level sets it. */
  optionAlign: 'center',
};
