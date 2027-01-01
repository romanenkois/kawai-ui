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
        background: 'var(--kawai-sys-color-fill)',
        borderColor: 'var(--kawai-sys-color-border-contrast)',
        disabled: {
          background: 'var(--kawai-sys-color-fill)',
          borderColor: 'transparent',
        },
        focusRingColor: 'var(--kawai-sys-color-primary)',
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        option: {
          color: 'var(--kawai-sys-color-text-muted)',
          hover: {
            background: 'var(--kawai-sys-color-surface-active)',
            color: 'var(--kawai-sys-color-text)',
          },
          checked: {
            background: 'var(--kawai-sys-color-fill-thumb)',
            borderColor: 'var(--kawai-sys-color-border-contrast)',
            shadow: 'var(--kawai-sys-shadow-thumb)',
            color: 'var(--kawai-sys-color-text)',
            disabled: {
              background: 'var(--kawai-sys-color-fill-strong)',
              color: 'var(--kawai-sys-color-text)',
            },
            fontWeight: 'var(--kawai-sys-font-weight-bold)',
          },
          disabled: {
            color: 'var(--kawai-sys-color-text-muted)',
          },
        },
      },
    },
    raised: {
      primary: {
        background: 'var(--kawai-sys-color-raised-tray)',
        borderColor: 'var(--kawai-sys-color-border-contrast)',
        shadow: 'var(--kawai-sys-shadow-well)',
        disabled: {
          background: 'var(--kawai-sys-color-fill)',
          borderColor: 'transparent',
        },
        focusRingColor: 'var(--kawai-sys-color-primary)',
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        option: {
          color: 'var(--kawai-sys-color-text-muted)',
          hover: {
            background: 'var(--kawai-sys-color-surface-active)',
            color: 'var(--kawai-sys-color-text)',
          },
          checked: {
            background: 'var(--kawai-sys-color-fill-thumb)',
            borderColor: 'var(--kawai-sys-color-border-contrast)',
            shadow: 'var(--kawai-sys-shadow-tile)',
            color: 'var(--kawai-sys-color-text)',
            disabled: {
              background: 'var(--kawai-sys-color-fill-strong)',
              color: 'var(--kawai-sys-color-text)',
            },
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
        background: 'var(--kawai-sys-color-glass-tray)',
        borderColor: 'var(--kawai-sys-color-glass-border)',
        backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
        shadow: 'var(--kawai-sys-shadow-glass)',
        disabled: {
          background: 'var(--kawai-sys-color-glass-fill)',
          borderColor: 'transparent',
          backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
        },
        focusRingColor: 'var(--kawai-sys-color-primary)',
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        option: {
          color: 'var(--kawai-sys-color-text)',
          hover: {
            background: 'var(--kawai-sys-color-glass-hover-layer)',
            color: 'var(--kawai-sys-color-text)',
          },
          checked: {
            background: 'var(--kawai-sys-color-glass-thumb)',
            borderColor: 'var(--kawai-sys-color-border-contrast)',
            shadow: 'var(--kawai-sys-shadow-glass-thumb)',
            color: 'var(--kawai-sys-color-text)',
            disabled: {
              background: 'var(--kawai-sys-color-glass-fill-strong)',
              color: 'var(--kawai-sys-color-text)',
            },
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
      optionPaddingY: 'calc(1.5 * var(--kawai-sys-space-2xs))',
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
  disabledStyle: 'control',
  haptics: false,

  label: KAWAI_LABEL_DEFAULTS,
  /** `toggle` instead on a `deselectable` control, unless a level sets it. */
  semantics: 'radio',
  arrowKeys: 'select',
  orientation: 'horizontal',
  /** `start` instead in a `vertical` control, unless a level sets it. */
  optionAlign: 'center',
};
