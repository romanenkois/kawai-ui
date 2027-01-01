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
            background: 'var(--kawai-sys-color-fill-strong)',
            borderColor: 'transparent',
          },
          hollow: {
            background: 'var(--kawai-sys-color-surface)',
            borderColor: 'var(--kawai-sys-color-switch-off)',
          },
          disabled: {
            background: 'var(--kawai-sys-color-fill-strong)',
            borderColor: 'transparent',
          },
        },
        thumb: {
          background: 'var(--kawai-sys-color-on-primary)',
          checked: {
            background: 'var(--kawai-sys-color-on-primary)',
          },
          readonly: {
            background: 'var(--kawai-sys-color-surface)',
          },
          disabled: {
            background: 'var(--kawai-sys-color-surface)',
          },
        },
        icon: {
          color: 'var(--kawai-sys-color-switch-off)',
          checked: {
            color: 'var(--kawai-sys-color-primary)',
          },
          readonly: {
            color: 'var(--kawai-sys-color-text-muted)',
          },
          disabled: {
            color: 'var(--kawai-sys-color-text-muted)',
          },
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        state: {
          color: 'var(--kawai-sys-color-text-muted)',
          disabled: {
            color: 'var(--kawai-sys-color-text-muted)',
          },
        },
      },
    },
    raised: {
      primary: {
        focusRingColor: 'var(--kawai-sys-color-primary)',
        track: {
          background: 'var(--kawai-sys-color-raised-switch-off)',
          borderColor: 'var(--kawai-sys-color-border-contrast)',
          hover: {
            background: 'var(--kawai-sys-color-raised-switch-off)',
          },
          checked: {
            background: 'var(--kawai-sys-color-primary)',
            hover: {
              background: 'var(--kawai-sys-color-primary-hover)',
            },
          },
          readonly: {
            background: 'var(--kawai-sys-color-fill-strong)',
            borderColor: 'transparent',
          },
          hollow: {
            background: 'var(--kawai-sys-color-surface)',
            borderColor: 'var(--kawai-sys-color-switch-off)',
          },
          disabled: {
            background: 'var(--kawai-sys-color-fill-strong)',
            borderColor: 'transparent',
          },
        },
        thumb: {
          background: 'var(--kawai-sys-color-on-primary)',
          shadow: 'var(--kawai-sys-shadow-handle)',
          checked: {
            background: 'var(--kawai-sys-color-on-primary)',
          },
          readonly: {
            background: 'var(--kawai-sys-color-surface)',
          },
          disabled: {
            background: 'var(--kawai-sys-color-surface)',
          },
        },
        icon: {
          color: 'var(--kawai-sys-color-switch-off)',
          checked: {
            color: 'var(--kawai-sys-color-primary)',
          },
          readonly: {
            color: 'var(--kawai-sys-color-text-muted)',
          },
          disabled: {
            color: 'var(--kawai-sys-color-text-muted)',
          },
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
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
            background: 'var(--kawai-sys-color-glass-fill-strong)',
            borderColor: 'transparent',
            backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
          },
          hollow: {
            background: 'var(--kawai-sys-color-glass)',
            borderColor: 'var(--kawai-sys-color-text-muted)',
            backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
            shadow: 'var(--kawai-sys-shadow-glass)',
          },
          disabled: {
            background: 'var(--kawai-sys-color-glass-fill-strong)',
            borderColor: 'transparent',
            backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
          },
        },
        thumb: {
          background: 'var(--kawai-sys-color-on-primary)',
          checked: {
            background: 'var(--kawai-sys-color-on-primary)',
          },
          readonly: {
            background: 'var(--kawai-sys-color-surface)',
          },
          disabled: {
            background: 'var(--kawai-sys-color-surface)',
          },
        },
        icon: {
          color: 'var(--kawai-sys-color-switch-off)',
          checked: {
            color: 'var(--kawai-sys-color-primary)',
          },
          readonly: {
            color: 'var(--kawai-sys-color-text-muted)',
          },
          disabled: {
            color: 'var(--kawai-sys-color-text-muted)',
          },
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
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
  disabledStyle: 'control',
  haptics: false,

  label: KAWAI_LABEL_DEFAULTS,
  indicator: 'icons',
  readonlyStyle: 'locked',
  strings: SWITCH_STRINGS_EN,
  statusAnnounceDelay: 2000,
};
