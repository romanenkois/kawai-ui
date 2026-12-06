import { KAWAI_LABEL_DEFAULTS } from '../../directives/label/label.constant';
import type { SliderDefaults, SliderTickOptions } from './slider.model';

/**
 * Library defaults for every slider configuration input: the bottom of the chain
 * input → `provideKawaiDefaults()` levels (nearest first) → these.
 */
export const KAWAI_SLIDER_DEFAULTS: Readonly<SliderDefaults> = {
  label: KAWAI_LABEL_DEFAULTS,
  display: { kind: 'text', position: 'end', align: 'end' },
  tooltip: false,
  ticks: null,
  endLabels: null,
  handle: 'circle',
  readonlyStyle: 'outlined',
  orientation: 'horizontal',
  format: null,
};

/**
 * What a `ticks` value merges over once some level turns ticks on (`ticks="steps"`,
 * `[ticks]="{ labels: true }"`): a mark at every step, at most 25, unlabelled.
 */
export const KAWAI_SLIDER_TICK_DEFAULTS: Readonly<SliderTickOptions> = {
  at: 'steps',
  labels: false,
  max: 25,
};
