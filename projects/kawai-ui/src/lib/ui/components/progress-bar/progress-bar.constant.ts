import { KAWAI_LABEL_DEFAULTS } from '../../directives/label/label.constant';
import type { ProgressBarDefaults } from './progress-bar.model';

/**
 * Library defaults for every progress bar configuration input: the bottom of the chain
 * input → `provideKawaiDefaults()` levels (nearest first) → these. `format` writes a rounded
 * percentage ("58 %").
 */
export const KAWAI_PROGRESS_BAR_DEFAULTS: Readonly<ProgressBarDefaults> = {
  variant: 'primary',
  variants: {
    primary: {
      track: {
        background: 'var(--kawai-sys-color-surface-active)',
        borderColor: 'var(--kawai-sys-color-border)',
      },
      fill: {
        background: 'var(--kawai-sys-color-primary)',
        success: {
          background: 'var(--kawai-sys-color-success)',
        },
        error: {
          background: 'var(--kawai-sys-color-danger)',
        },
      },
      segment: {
        complete: {
          background: 'var(--_kawai-progress-bar-fill-background)',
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
        color: 'var(--kawai-sys-color-text-muted)',
      },
      buffer: {
        background:
          'color-mix(in srgb, var(--_kawai-progress-bar-fill-background) 35%, var(--_kawai-progress-bar-track-background))',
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
          background: 'var(--_kawai-progress-bar-fill-background)',
          color: 'var(--_kawai-progress-bar-on-fill-color)',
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
  label: KAWAI_LABEL_DEFAULTS,
  format: (value, min, max) =>
    `${max > min ? Math.round(((value - min) / (max - min)) * 100) : 0} %`,
  display: { position: 'end', align: 'end' },
  statusLabels: { success: 'Done', error: 'Failed' },
  checkpointLabels: { pending: '{label}', reached: '{label}, reached' },
  checkpointStyle: { shape: 'circle', onSegments: 'gap' },
  announce: { start: true, every: 25, end: true, checkpoints: true },
  announceLabels: { progress: '{label}: {value}', end: '{label}: {status}' },
  endMark: false,
};
