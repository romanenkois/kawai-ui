import { KAWAI_LABEL_DEFAULTS } from '../../directives/label/label.constant';
import type { KawaiSliderTickOptions } from '../../shared/slider/slider.model';
import { RANGE_SLIDER_STRINGS_EN } from '../../shared/strings/strings-en';
import type { KawaiRangeSliderDefaults } from './range-slider.model';

/**
 * Library defaults for every range slider configuration input: the bottom of the chain
 * input → `provideKawaiDefaults()` levels (nearest first) → these.
 */
export const KAWAI_RANGE_SLIDER_DEFAULTS: Readonly<KawaiRangeSliderDefaults> = {
  look: 'plain',
  variant: 'primary',
  looks: {
    plain: {
      primary: {
        focusRingColor: 'var(--kawai-sys-color-primary)',
        fill: {
          background: 'var(--kawai-sys-color-primary)',
          readonly: {
            background: 'var(--kawai-sys-color-fill-value)',
          },
          hollow: {
            background: 'var(--kawai-sys-color-surface)',
          },
          disabled: {
            background: 'var(--kawai-sys-color-fill-value)',
          },
        },
        handle: {
          background: 'var(--kawai-sys-color-on-primary)',
          borderColor: 'var(--kawai-sys-color-primary)',
          hover: {
            background: 'var(--kawai-sys-color-on-primary)',
          },
          readonly: {
            background: 'var(--kawai-sys-color-fill-value)',
            borderColor: 'var(--kawai-sys-color-fill-value)',
          },
          hollow: {
            background: 'var(--kawai-sys-color-surface)',
          },
          disabled: {
            background: 'var(--kawai-sys-color-fill-value)',
            borderColor: 'var(--kawai-sys-color-fill-value)',
          },
        },
        tick: {
          color: 'var(--kawai-sys-color-text-muted)',
          checked: {
            color: 'var(--kawai-sys-color-on-primary)',
          },
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        scaleLabel: {
          color: 'var(--kawai-sys-color-text-muted)',
        },
        track: {
          background: 'var(--kawai-sys-color-track)',
          borderColor: 'var(--kawai-sys-color-border-contrast)',
          readonly: {
            background: 'var(--kawai-sys-color-fill-strong)',
          },
          disabled: {
            background: 'var(--kawai-sys-color-fill-strong)',
          },
        },
        tooltip: {
          background: 'var(--kawai-sys-color-surface-raised)',
          color: 'var(--kawai-sys-color-text)',
          shadow: 'var(--kawai-sys-shadow-raised)',
        },
        value: {
          color: 'var(--kawai-sys-color-text)',
        },
        field: {
          borderColor: 'var(--kawai-sys-color-border)',
          color: 'var(--kawai-sys-color-text)',
          readonly: {
            background: 'var(--kawai-sys-color-fill)',
            borderColor: 'transparent',
          },
          disabled: {
            color: 'var(--kawai-sys-color-text)',
            background: 'var(--kawai-sys-color-fill)',
            borderColor: 'transparent',
          },
        },
      },
    },
    raised: {
      primary: {
        focusRingColor: 'var(--kawai-sys-color-primary)',
        fill: {
          background: 'var(--kawai-sys-color-primary)',
          readonly: {
            background: 'var(--kawai-sys-color-fill-value)',
          },
          hollow: {
            background: 'var(--kawai-sys-color-surface)',
          },
          disabled: {
            background: 'var(--kawai-sys-color-fill-value)',
          },
        },
        handle: {
          background: 'var(--kawai-sys-color-on-primary)',
          borderColor: 'var(--kawai-sys-color-primary)',
          shadow: 'var(--kawai-sys-shadow-handle)',
          hover: {
            background: 'var(--kawai-sys-color-on-primary)',
          },
          readonly: {
            background: 'var(--kawai-sys-color-fill-value)',
            borderColor: 'var(--kawai-sys-color-fill-value)',
          },
          hollow: {
            background: 'var(--kawai-sys-color-surface)',
          },
          disabled: {
            background: 'var(--kawai-sys-color-fill-value)',
            borderColor: 'var(--kawai-sys-color-fill-value)',
          },
        },
        tick: {
          color: 'var(--kawai-sys-color-text-muted)',
          checked: {
            color: 'var(--kawai-sys-color-on-primary)',
          },
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        scaleLabel: {
          color: 'var(--kawai-sys-color-text-muted)',
        },
        track: {
          background: 'var(--kawai-sys-color-track)',
          borderColor: 'var(--kawai-sys-color-border-contrast)',
          readonly: {
            background: 'var(--kawai-sys-color-fill-strong)',
          },
          disabled: {
            background: 'var(--kawai-sys-color-fill-strong)',
          },
        },
        tooltip: {
          background: 'var(--kawai-sys-color-surface-raised)',
          color: 'var(--kawai-sys-color-text)',
          shadow: 'var(--kawai-sys-shadow-tile-popup)',
        },
        value: {
          color: 'var(--kawai-sys-color-text)',
        },
        field: {
          background: 'var(--kawai-sys-color-tile)',
          borderColor: 'var(--kawai-sys-color-border-contrast)',
          shadow: 'var(--kawai-sys-shadow-tile)',
          color: 'var(--kawai-sys-color-text)',
          readonly: {
            background: 'var(--kawai-sys-color-fill)',
            borderColor: 'transparent',
          },
          disabled: {
            color: 'var(--kawai-sys-color-text)',
            background: 'var(--kawai-sys-color-fill)',
            borderColor: 'transparent',
          },
        },
      },
    },
    glass: {
      primary: {
        focusRingColor: 'var(--kawai-sys-color-primary)',
        fill: {
          background: 'var(--kawai-sys-color-primary)',
          readonly: {
            background: 'var(--kawai-sys-color-glass-fill-value)',
          },
          hollow: {
            background: 'var(--kawai-sys-color-glass)',
          },
          disabled: {
            background: 'var(--kawai-sys-color-glass-fill-value)',
          },
        },
        handle: {
          background: 'var(--kawai-sys-color-on-primary)',
          borderColor: 'var(--kawai-sys-color-primary)',
          hover: {
            background: 'var(--kawai-sys-color-on-primary)',
          },
          readonly: {
            background: 'var(--kawai-sys-color-glass-fill-value)',
            borderColor: 'var(--kawai-sys-color-glass-fill-value)',
          },
          hollow: {
            background: 'var(--kawai-sys-color-surface)',
          },
          disabled: {
            background: 'var(--kawai-sys-color-glass-fill-value)',
            borderColor: 'var(--kawai-sys-color-glass-fill-value)',
          },
        },
        tick: {
          color: 'var(--kawai-sys-color-text-muted)',
          checked: {
            color: 'var(--kawai-sys-color-on-primary)',
          },
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        scaleLabel: {
          color: 'var(--kawai-sys-color-text-muted)',
        },
        track: {
          background: 'var(--kawai-sys-color-glass-track)',
          borderColor: 'var(--kawai-sys-color-border-contrast)',
          backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
          shadow: 'var(--kawai-sys-shadow-glass)',
          readonly: {
            background: 'var(--kawai-sys-color-glass-fill-strong)',
            backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
          },
          disabled: {
            background: 'var(--kawai-sys-color-glass-fill-strong)',
            backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
          },
        },
        tooltip: {
          background: 'var(--kawai-sys-color-glass)',
          color: 'var(--kawai-sys-color-text)',
          backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
          shadow: 'var(--kawai-sys-shadow-glass)',
        },
        value: {
          color: 'var(--kawai-sys-color-text)',
        },
        field: {
          borderColor: 'var(--kawai-sys-color-border)',
          color: 'var(--kawai-sys-color-text)',
          readonly: {
            background: 'var(--kawai-sys-color-glass-fill)',
            borderColor: 'transparent',
          },
          disabled: {
            color: 'var(--kawai-sys-color-text)',
            background: 'var(--kawai-sys-color-glass-fill)',
            borderColor: 'transparent',
          },
        },
      },
    },
  },
  size: 'md',
  sizes: {
    sm: {
      handleSize: 'var(--kawai-sys-space-lg)',
      trackSize: 'var(--kawai-sys-space-xs)',
      scaleLabelFontSize: 'var(--kawai-sys-font-size-sm)',
      tooltipFontSize: 'var(--kawai-sys-font-size-sm)',
    },
    md: {
      handleSize: 'calc(4 * var(--kawai-sys-space-xs))',
      trackSize: 'var(--kawai-sys-space-sm)',
      scaleLabelFontSize: 'var(--kawai-sys-font-size-sm)',
      tooltipFontSize: 'var(--kawai-sys-font-size-sm)',
    },
    lg: {
      handleSize: 'calc(5 * var(--kawai-sys-space-xs))',
      trackSize: 'var(--kawai-sys-space-md)',
      scaleLabelFontSize: 'var(--kawai-sys-font-size-md)',
      tooltipFontSize: 'var(--kawai-sys-font-size-md)',
    },
  },
  motion: 'subtle',
  disabledStyle: 'control',
  haptics: false,

  label: KAWAI_LABEL_DEFAULTS,
  strings: RANGE_SLIDER_STRINGS_EN,
  display: { kind: 'text', position: 'end', align: 'end' },
  tooltip: false,
  ticks: null,
  endLabels: null,
  handle: 'circle',
  readonlyStyle: 'locked',
  orientation: 'horizontal',
  format: null,
  collision: 'block',
};

/**
 * What a `ticks` value merges over once some level turns ticks on (`ticks="steps"`,
 * `[ticks]="{ labels: true }"`): a mark at every step, at most 25, unlabelled.
 */
export const KAWAI_RANGE_SLIDER_TICK_DEFAULTS: Readonly<KawaiSliderTickOptions> = {
  at: 'steps',
  labels: false,
  max: 25,
};
