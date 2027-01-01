import { KAWAI_LABEL_DEFAULTS } from '../../directives/label/label.constant';
import { PROGRESS_BAR_STRINGS_EN } from '../../shared/strings/strings-en';
import type { KawaiProgressBarDefaults } from './progress-bar.model';

/**
 * Library defaults for every progress bar configuration input: the bottom of the chain
 * input → `provideKawaiDefaults()` levels (nearest first) → these. `format` writes a rounded
 * percentage ("58 %").
 */
export const KAWAI_PROGRESS_BAR_DEFAULTS: Readonly<KawaiProgressBarDefaults> = {
  look: 'plain',
  variant: 'primary',
  looks: {
    plain: {
      primary: {
        track: {
          background: 'var(--kawai-sys-color-track)',
          borderColor: 'var(--kawai-sys-color-border-contrast)',
        },
        fill: {
          background: 'var(--kawai-sys-color-primary)',
          color: 'var(--kawai-sys-color-on-primary)',
          success: {
            background: 'var(--kawai-sys-color-success)',
            color: 'var(--kawai-sys-color-on-success)',
          },
          error: {
            background: 'var(--kawai-sys-color-danger)',
            color: 'var(--kawai-sys-color-on-danger)',
          },
        },
        value: {
          color: 'var(--kawai-sys-color-text)',
          success: {
            color: 'var(--kawai-sys-color-success)',
          },
          error: {
            color: 'var(--kawai-sys-color-danger)',
          },
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        endMark: {
          background: 'var(--kawai-sys-color-primary)',
        },
        checkpoint: {
          borderColor: 'var(--kawai-sys-color-border)',
          background: 'var(--kawai-sys-color-surface)',
          color: 'var(--kawai-sys-color-text-muted)',
          focusRingColor: 'var(--kawai-sys-color-primary)',
          reached: {
            borderColor: 'var(--kawai-sys-color-surface)',
          },
        },
      },
    },
    raised: {
      primary: {
        track: {
          background: 'var(--kawai-sys-color-track)',
          borderColor: 'var(--kawai-sys-color-border-contrast)',
        },
        fill: {
          background: 'var(--kawai-sys-color-primary)',
          color: 'var(--kawai-sys-color-on-primary)',
          success: {
            background: 'var(--kawai-sys-color-success)',
            color: 'var(--kawai-sys-color-on-success)',
          },
          error: {
            background: 'var(--kawai-sys-color-danger)',
            color: 'var(--kawai-sys-color-on-danger)',
          },
        },
        value: {
          color: 'var(--kawai-sys-color-text)',
          success: {
            color: 'var(--kawai-sys-color-success)',
          },
          error: {
            color: 'var(--kawai-sys-color-danger)',
          },
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        endMark: {
          background: 'var(--kawai-sys-color-primary)',
        },
        checkpoint: {
          borderColor: 'var(--kawai-sys-color-border-contrast)',
          background: 'var(--kawai-sys-color-tile)',
          color: 'var(--kawai-sys-color-text-muted)',
          focusRingColor: 'var(--kawai-sys-color-primary)',
          reached: {
            borderColor: 'var(--kawai-sys-color-surface)',
          },
        },
      },
    },
    glass: {
      primary: {
        track: {
          background: 'var(--kawai-sys-color-glass-track)',
          borderColor: 'var(--kawai-sys-color-border-contrast)',
          backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
          shadow: 'var(--kawai-sys-shadow-glass)',
        },
        fill: {
          background: 'var(--kawai-sys-color-primary)',
          color: 'var(--kawai-sys-color-on-primary)',
          success: {
            background: 'var(--kawai-sys-color-success)',
            color: 'var(--kawai-sys-color-on-success)',
          },
          error: {
            background: 'var(--kawai-sys-color-danger)',
            color: 'var(--kawai-sys-color-on-danger)',
          },
        },
        value: {
          color: 'var(--kawai-sys-color-text)',
          success: {
            color: 'var(--kawai-sys-color-text)',
          },
          error: {
            color: 'var(--kawai-sys-color-text)',
          },
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        endMark: {
          background: 'var(--kawai-sys-color-primary)',
        },
        checkpoint: {
          borderColor: 'var(--kawai-sys-color-glass-border)',
          background: 'var(--kawai-sys-color-surface)',
          color: 'var(--kawai-sys-color-text-muted)',
          focusRingColor: 'var(--kawai-sys-color-primary)',
          reached: {
            borderColor: 'var(--kawai-sys-color-surface)',
          },
        },
      },
    },
  },
  size: 'md',
  sizes: {
    sm: {
      fontSize: 'var(--kawai-sys-font-size-sm)',
      trackSize: 'var(--kawai-sys-space-xs)',
      endMarkSize: 'var(--kawai-sys-space-2xs)',
      checkpointSize: 'var(--kawai-sys-space-md)',
      checkpointMarkSize: 'var(--kawai-sys-space-lg)',
      checkpointNumberSize: 'var(--kawai-sys-space-xl)',
    },
    md: {
      fontSize: 'var(--kawai-sys-font-size-md)',
      trackSize: 'var(--kawai-sys-space-md)',
      endMarkSize: 'var(--kawai-sys-space-xs)',
      checkpointSize: 'var(--kawai-sys-space-lg)',
      checkpointMarkSize: 'var(--kawai-sys-space-xl)',
      checkpointNumberSize: 'calc(5 * var(--kawai-sys-space-xs))',
    },
    lg: {
      fontSize: 'var(--kawai-sys-font-size-lg)',
      trackSize: 'var(--kawai-sys-space-lg)',
      endMarkSize: 'var(--kawai-sys-space-sm)',
      checkpointSize: 'var(--kawai-sys-space-xl)',
      checkpointMarkSize: 'calc(5 * var(--kawai-sys-space-xs))',
      checkpointNumberSize: 'calc(6 * var(--kawai-sys-space-xs))',
    },
  },
  motion: 'subtle',

  label: KAWAI_LABEL_DEFAULTS,
  format: (value, min, max) =>
    `${max > min ? Math.round(((value - min) / (max - min)) * 100) : 0} %`,
  display: { position: 'end', align: 'end' },
  strings: PROGRESS_BAR_STRINGS_EN,
  checkpointStyle: { shape: 'circle', onSegments: 'gap' },
  announce: { start: true, every: 25, end: true, checkpoints: true },
  endMark: false,
};
