import { KAWAI_LABEL_DEFAULTS } from '../../directives/label/label.constant';
import { SWITCH_STRINGS_EN } from '../../shared/strings/strings-en';
import type { KawaiSwitchDefaults } from './switch.model';

/**
 * Library defaults for every switch configuration input: the bottom of the chain
 * input → `provideKawaiDefaults()` levels (nearest first) → these.
 */
export const KAWAI_SWITCH_DEFAULTS: Readonly<KawaiSwitchDefaults> = {
  look: 'plain',
  variant: 'primary',
  looks: {
    plain: {
      primary: {
        focusRingColor: 'var(--kawai-sys-color-primary)',
        track: {
          background: 'var(--kawai-sys-color-switch-off)',
          borderColor: 'var(--kawai-sys-color-border-contrast)',
          hover: {
            background: 'var(--kawai-sys-color-switch-off)',
          },
          checked: {
            background: 'var(--kawai-sys-color-primary)',
            hover: {
              background: 'var(--kawai-sys-color-primary-hover)',
            },
          },
          readonly: {
            background: 'var(--kawai-sys-color-surface)',
            borderColor: 'var(--kawai-sys-color-switch-off)',
          },
          disabled: {
            background: 'var(--kawai-sys-color-surface-hover)',
            borderColor: 'var(--kawai-sys-color-surface-hover)',
          },
        },
        filledTrack: {
          background: 'var(--kawai-sys-color-surface-hover)',
          hover: {
            background: 'var(--kawai-sys-color-surface-active)',
          },
        },
        thumb: {
          background: 'var(--kawai-sys-color-on-primary)',
          checked: {
            background: 'var(--kawai-sys-color-on-primary)',
          },
          disabled: {
            background: 'var(--kawai-sys-color-text-muted)',
          },
        },
        icon: {
          color: 'var(--kawai-sys-color-switch-off)',
          checked: {
            color: 'var(--kawai-sys-color-primary)',
          },
          disabled: {
            color: 'var(--kawai-sys-color-surface-hover)',
          },
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
          disabled: {
            color: 'var(--kawai-sys-color-text-muted)',
          },
        },
        state: {
          color: 'var(--kawai-sys-color-text-muted)',
          disabled: {
            color: 'var(--kawai-sys-color-text-muted)',
          },
        },
      },
    },
    glass: {
      primary: {
        focusRingColor: 'var(--kawai-sys-color-primary)',
        track: {
          background: 'var(--kawai-sys-color-glass-switch-off)',
          borderColor: 'var(--kawai-sys-color-border-contrast)',
          backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
          shadow: 'var(--kawai-sys-shadow-glass)',
          hover: {
            background: 'transparent',
          },
          checked: {
            background: 'var(--kawai-sys-color-primary)',
            hover: {
              background: 'var(--kawai-sys-color-primary-hover)',
            },
          },
          readonly: {
            background: 'var(--kawai-sys-color-glass)',
            borderColor: 'var(--kawai-sys-color-text-muted)',
            backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
            shadow: 'var(--kawai-sys-shadow-glass)',
          },
          disabled: {
            background: 'var(--kawai-sys-color-glass)',
            borderColor: 'var(--kawai-sys-color-text-muted)',
            backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
          },
        },
        filledTrack: {
          background: 'var(--kawai-sys-color-glass-hover)',
          hover: {
            background: 'var(--kawai-sys-color-surface-hover)',
          },
        },
        thumb: {
          background: 'var(--kawai-sys-color-on-primary)',
          checked: {
            background: 'var(--kawai-sys-color-on-primary)',
          },
          disabled: {
            background: 'var(--kawai-sys-color-text-muted)',
          },
        },
        icon: {
          color: 'var(--kawai-sys-color-switch-off)',
          checked: {
            color: 'var(--kawai-sys-color-primary)',
          },
          disabled: {
            color: 'var(--kawai-sys-color-surface-hover)',
          },
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
          disabled: {
            color: 'var(--kawai-sys-color-text-muted)',
          },
        },
        state: {
          color: 'var(--kawai-sys-color-text-muted)',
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
      trackSize: 'calc(4.5 * var(--kawai-sys-space-xs))',
      stateFontSize: 'var(--kawai-sys-font-size-sm)',
    },
    md: {
      trackSize: 'var(--kawai-sys-size-target-min)',
      stateFontSize: '100%',
    },
    lg: {
      trackSize: 'var(--kawai-sys-size-control-md)',
      stateFontSize: 'var(--kawai-sys-font-size-lg)',
    },
  },
  motion: 'subtle',

  label: KAWAI_LABEL_DEFAULTS,
  indicator: 'icons',
  readonlyStyle: 'hollow',
  strings: SWITCH_STRINGS_EN,
  statusAnnounceDelay: 2000,
};
