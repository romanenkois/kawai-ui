import type { KawaiCheckboxDefaults } from './checkbox.model';

/**
 * Library defaults for every checkbox configuration input: the bottom of the chain
 * input → `provideKawaiDefaults()` levels (nearest first) → these.
 */
export const KAWAI_CHECKBOX_DEFAULTS: Readonly<KawaiCheckboxDefaults> = {
  look: 'plain',
  variant: 'primary',
  looks: {
    plain: {
      primary: {
        focusRingColor: 'var(--kawai-sys-color-primary)',
        box: {
          background: 'var(--kawai-sys-color-surface)',
          borderColor: 'var(--kawai-sys-color-border)',
          hover: {
            background: 'var(--kawai-sys-color-surface-hover)',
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
          },
          error: {
            borderColor: 'var(--kawai-sys-color-danger)',
          },
          disabled: {
            background: 'var(--kawai-sys-color-fill-strong)',
            borderColor: 'transparent',
          },
        },
        mark: {
          color: 'var(--kawai-sys-color-on-primary)',
          readonly: {
            color: 'var(--kawai-sys-color-text)',
          },
          disabled: {
            color: 'var(--kawai-sys-color-text)',
          },
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        hint: {
          color: 'var(--kawai-sys-color-text-muted)',
        },
        errorText: {
          color: 'var(--kawai-sys-color-danger)',
        },
      },
    },
    raised: {
      primary: {
        focusRingColor: 'var(--kawai-sys-color-primary)',
        box: {
          background: 'var(--kawai-sys-color-tile)',
          borderColor: 'var(--kawai-sys-color-border-contrast)',
          shadow: 'var(--kawai-sys-shadow-tile)',
          hover: {
            background: 'var(--kawai-sys-color-tile-hover)',
          },
          checked: {
            background: 'var(--kawai-sys-shade-filled), var(--kawai-sys-color-primary)',
            borderColor: 'transparent',
            shadow: 'var(--kawai-sys-shadow-filled)',
            hover: {
              background: 'var(--kawai-sys-shade-filled), var(--kawai-sys-color-primary-hover)',
            },
          },
          readonly: {
            background: 'var(--kawai-sys-color-fill-strong)',
            borderColor: 'transparent',
          },
          hollow: {
            background: 'var(--kawai-sys-color-surface)',
            borderColor: 'var(--kawai-sys-color-border)',
            color: 'var(--kawai-sys-color-primary)',
          },
          error: {
            borderColor: 'var(--kawai-sys-color-danger)',
            shadow: 'var(--kawai-sys-shadow-tile)',
          },
          disabled: {
            background: 'var(--kawai-sys-color-fill-strong)',
            borderColor: 'transparent',
          },
        },
        mark: {
          color: 'var(--kawai-sys-color-on-primary)',
          readonly: {
            color: 'var(--kawai-sys-color-text)',
          },
          disabled: {
            color: 'var(--kawai-sys-color-text)',
          },
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        hint: {
          color: 'var(--kawai-sys-color-text-muted)',
        },
        errorText: {
          color: 'var(--kawai-sys-color-danger)',
        },
      },
    },
    glass: {
      primary: {
        focusRingColor: 'var(--kawai-sys-color-primary)',
        box: {
          background: 'var(--kawai-sys-color-glass)',
          borderColor: 'var(--kawai-sys-color-glass-border)',
          backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
          shadow: 'var(--kawai-sys-shadow-glass)',
          hover: {
            background: 'var(--kawai-sys-color-glass-hover-layer)',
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
            backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
            shadow: 'var(--kawai-sys-shadow-glass)',
          },
          error: {
            borderColor: 'var(--kawai-sys-color-danger)',
            backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
            shadow: 'var(--kawai-sys-shadow-glass)',
          },
          disabled: {
            background: 'var(--kawai-sys-color-glass-fill-strong)',
            borderColor: 'transparent',
            backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
          },
        },
        mark: {
          color: 'var(--kawai-sys-color-on-primary)',
          readonly: {
            color: 'var(--kawai-sys-color-text)',
          },
          disabled: {
            color: 'var(--kawai-sys-color-text)',
          },
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        hint: {
          color: 'var(--kawai-sys-color-text-muted)',
        },
        errorText: {
          color: 'var(--kawai-sys-color-danger)',
        },
      },
    },
  },
  size: 'md',
  sizes: {
    sm: {
      boxSize: 'var(--kawai-sys-space-xl)',
      minSize: 'var(--kawai-sys-space-xl)',
      labelFontSize: 'var(--kawai-sys-font-size-sm)',
      hintFontSize: 'var(--kawai-sys-font-size-sm)',
      errorFontSize: 'var(--kawai-sys-font-size-sm)',
    },
    md: {
      boxSize: 'calc(5 * var(--kawai-sys-space-xs))',
      minSize: 'var(--kawai-sys-size-target-min)',
      labelFontSize: '100%',
      hintFontSize: 'var(--kawai-sys-font-size-sm)',
      errorFontSize: 'var(--kawai-sys-font-size-sm)',
    },
    lg: {
      boxSize: 'var(--kawai-sys-size-target-min)',
      minSize: 'var(--kawai-sys-size-target-min)',
      labelFontSize: 'var(--kawai-sys-font-size-lg)',
      hintFontSize: 'var(--kawai-sys-font-size-md)',
      errorFontSize: 'var(--kawai-sys-font-size-md)',
    },
  },
  motion: 'subtle',
  disabledStyle: 'control',
  haptics: false,

  // As `KAWAI_LABEL_DEFAULTS`, but after the box; written out, as a spread can't be tree-shaken.
  label: {
    text: '',
    truncate: true,
    tooltip: {},
    align: 'start',
    position: 'end',
    requiredMark: '*',
    requiredMarkWhen: 'always',
  },
  readonlyStyle: 'locked',
};
