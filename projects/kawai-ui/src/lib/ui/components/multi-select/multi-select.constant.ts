import { KAWAI_LABEL_DEFAULTS } from '../../directives/label/label.constant';
import { MULTI_SELECT_STRINGS_EN } from '../../shared/strings/strings-en';
import type { KawaiMultiSelectDefaults } from './multi-select.model';

/**
 * Library defaults for every multi-select configuration input: the bottom of the chain
 * input → `provideKawaiDefaults()` levels (nearest first) → these.
 */
export const KAWAI_MULTI_SELECT_DEFAULTS: Readonly<KawaiMultiSelectDefaults> = {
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
        placeholder: { color: 'var(--kawai-sys-color-text-muted)' },
        prefix: { color: 'var(--kawai-sys-color-text-muted)' },
        suffix: { color: 'var(--kawai-sys-color-text-muted)' },
        indicator: {
          color: 'var(--kawai-sys-color-text-muted)',
          disabled: { color: 'var(--kawai-sys-color-text-muted)' },
        },
        button: {
          color: 'var(--kawai-sys-color-text-muted)',
          hover: {
            background: 'var(--kawai-sys-color-surface-hover)',
            color: 'var(--kawai-sys-color-text)',
          },
        },
        hint: { color: 'var(--kawai-sys-color-text-muted)' },
        errorText: { color: 'var(--kawai-sys-color-danger)' },
        counter: {
          color: 'var(--kawai-sys-color-text-muted)',
          error: { color: 'var(--kawai-sys-color-danger)' },
        },
        list: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-surface-raised)',
          borderColor: 'var(--kawai-sys-color-divider)',
          shadow: 'var(--kawai-sys-shadow-raised)',
        },
        option: {
          color: 'var(--kawai-sys-color-text)',
          background: 'transparent',
          hover: { background: 'var(--kawai-sys-color-surface-hover)' },
          checked: {
            color: 'var(--kawai-sys-color-text)',
            background: 'transparent',
            hover: { background: 'var(--kawai-sys-color-surface-hover)' },
          },
          disabled: {
            color: 'var(--kawai-sys-color-text)',
          },
        },
        status: { color: 'var(--kawai-sys-color-text-muted)' },
        check: {
          color: 'var(--kawai-sys-color-primary-text)',
          disabled: {
            color: 'var(--kawai-sys-color-primary-text)',
          },
        },
        box: {
          background: 'var(--kawai-sys-color-surface)',
          borderColor: 'var(--kawai-sys-color-border)',
          hover: { background: 'var(--kawai-sys-color-surface)' },
          checked: {
            background: 'var(--kawai-sys-color-primary)',
            hover: { background: 'var(--kawai-sys-color-primary-hover)' },
          },
          // Not `fill`, which is an active row's background: the box would vanish there.
          disabled: {
            background: 'var(--kawai-sys-color-fill-strong)',
            borderColor: 'transparent',
          },
        },
        mark: {
          color: 'var(--kawai-sys-color-on-primary)',
          disabled: {
            color: 'var(--kawai-sys-color-text)',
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
        indicator: {
          color: 'var(--kawai-sys-color-text-muted)',
          disabled: {
            color: 'var(--kawai-sys-color-text-muted)',
          },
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
        list: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-surface-raised)',
          borderColor: 'var(--kawai-sys-color-border-contrast)',
          shadow: 'var(--kawai-sys-shadow-tile-popup)',
        },
        option: {
          color: 'var(--kawai-sys-color-text)',
          background: 'transparent',
          hover: {
            background: 'var(--kawai-sys-color-surface-hover)',
          },
          checked: {
            color: 'var(--kawai-sys-color-text)',
            background: 'transparent',
            hover: {
              background: 'var(--kawai-sys-color-surface-hover)',
            },
          },
          disabled: {
            color: 'var(--kawai-sys-color-text)',
          },
        },
        status: {
          color: 'var(--kawai-sys-color-text-muted)',
        },
        check: {
          color: 'var(--kawai-sys-color-primary-text)',
          disabled: {
            color: 'var(--kawai-sys-color-primary-text)',
          },
        },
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
          disabled: {
            background: 'var(--kawai-sys-color-fill-strong)',
            borderColor: 'transparent',
          },
        },
        mark: {
          color: 'var(--kawai-sys-color-on-primary)',
          disabled: {
            color: 'var(--kawai-sys-color-text)',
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
        placeholder: { color: 'var(--kawai-sys-color-text-muted)' },
        prefix: { color: 'var(--kawai-sys-color-text-muted)' },
        suffix: { color: 'var(--kawai-sys-color-text-muted)' },
        indicator: {
          color: 'var(--kawai-sys-color-text-muted)',
          disabled: { color: 'var(--kawai-sys-color-text-muted)' },
        },
        button: {
          color: 'var(--kawai-sys-color-text-muted)',
          hover: {
            background: 'var(--kawai-sys-color-surface-hover)',
            color: 'var(--kawai-sys-color-text)',
          },
        },
        hint: { color: 'var(--kawai-sys-color-text-muted)' },
        errorText: { color: 'var(--kawai-sys-color-danger)' },
        counter: {
          color: 'var(--kawai-sys-color-text-muted)',
          error: { color: 'var(--kawai-sys-color-danger)' },
        },
        list: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-glass)',
          borderColor: 'var(--kawai-sys-color-glass-border)',
          backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
          shadow: 'var(--kawai-sys-shadow-glass)',
        },
        option: {
          color: 'var(--kawai-sys-color-text)',
          background: 'transparent',
          hover: { background: 'var(--kawai-sys-color-glass-hover-layer)' },
          checked: {
            color: 'var(--kawai-sys-color-text)',
            background: 'transparent',
            hover: { background: 'var(--kawai-sys-color-glass-hover-layer)' },
          },
          disabled: {
            color: 'var(--kawai-sys-color-text)',
          },
        },
        status: { color: 'var(--kawai-sys-color-text-muted)' },
        check: {
          color: 'var(--kawai-sys-color-primary-text)',
          disabled: {
            color: 'var(--kawai-sys-color-primary-text)',
          },
        },
        box: {
          background: 'transparent',
          borderColor: 'var(--kawai-sys-color-glass-border)',
          hover: { background: 'transparent' },
          checked: {
            background: 'var(--kawai-sys-color-primary)',
            hover: { background: 'var(--kawai-sys-color-primary-hover)' },
          },
          disabled: {
            background: 'var(--kawai-sys-color-glass-fill-strong)',
            borderColor: 'transparent',
          },
        },
        mark: {
          color: 'var(--kawai-sys-color-on-primary)',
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
      paddingX: 'var(--kawai-sys-space-md)',
      paddingY: 'var(--kawai-sys-space-2xs)',
      fontSize: 'var(--kawai-sys-font-size-sm)',
      radius: 'var(--kawai-sys-radius-sm)',
      labelFontSize: 'var(--kawai-sys-font-size-sm)',
      hintFontSize: 'var(--kawai-sys-font-size-sm)',
      errorFontSize: 'var(--kawai-sys-font-size-sm)',
      counterFontSize: 'var(--kawai-sys-font-size-sm)',
      optionMinSize: 'var(--kawai-sys-size-control-sm)',
      optionPaddingX: 'var(--kawai-sys-space-xs)',
      optionPaddingY: 'var(--kawai-sys-space-2xs)',
      boxSize: 'var(--kawai-sys-space-xl)',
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
      optionMinSize: 'var(--kawai-sys-size-control-md)',
      optionPaddingX: 'var(--kawai-sys-space-md)',
      optionPaddingY: 'var(--kawai-sys-space-xs)',
      boxSize: 'calc(5 * var(--kawai-sys-space-xs))',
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
      optionMinSize: 'var(--kawai-sys-size-control-lg)',
      optionPaddingX: 'var(--kawai-sys-space-lg)',
      optionPaddingY: 'var(--kawai-sys-space-sm)',
      boxSize: 'var(--kawai-sys-size-target-min)',
    },
  },
  motion: 'subtle',
  disabledStyle: 'control',
  haptics: false,

  label: KAWAI_LABEL_DEFAULTS,
  hintPosition: 'border',
  errorPosition: 'border',
  compare: 'content',
  unknownValue: 'value',
  optionMark: 'checkbox',
  optionOverflow: 'truncate',
  readonlyOpen: 'never',
  clearButton: false,
  clearScope: 'enabled',
  valueOrder: 'chosen',
  maxLengthBehavior: 'stop',
  counter: 0,
  limitTooltip: true,
  selectAll: false,
  selectAllOverflow: 'fill',
  position: {
    side: 'bottom',
    align: 'start',
  },
  render: 'top-layer',
  stopClicks: false,
  strings: MULTI_SELECT_STRINGS_EN,
};
