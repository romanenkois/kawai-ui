import { KAWAI_LABEL_DEFAULTS } from '../../directives/label/label.constant';
import type { ProgressBarDefaults } from './progress-bar.model';

/**
 * Library defaults for every progress bar configuration input: the bottom of the chain
 * input → `provideKawaiDefaults()` levels (nearest first) → these. `format` writes a rounded
 * percentage ("58 %").
 */
export const KAWAI_PROGRESS_BAR_DEFAULTS: Readonly<ProgressBarDefaults> = {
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
