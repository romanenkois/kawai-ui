import { KAWAI_LABEL_DEFAULTS } from '../../directives/label/label.constant';
import type { SliderTickOptions } from '../slider/slider.model';
import type { RangeSliderDefaults } from './range-slider.model';

/**
 * Library defaults for every range slider configuration input: the bottom of the chain
 * input → `provideKawaiDefaults()` levels (nearest first) → these.
 */
export const KAWAI_RANGE_SLIDER_DEFAULTS: Readonly<RangeSliderDefaults> = {
  label: KAWAI_LABEL_DEFAULTS,
  startHandleLabel: 'Minimum {label}',
  endHandleLabel: 'Maximum {label}',
  display: { kind: 'text', position: 'end', align: 'end' },
  tooltip: false,
  ticks: null,
  endLabels: null,
  handle: 'circle',
  readonlyStyle: 'outlined',
  orientation: 'horizontal',
  format: null,
  collision: 'block',
};

/**
 * What a `ticks` value merges over once some level turns ticks on (`ticks="steps"`,
 * `[ticks]="{ labels: true }"`): a mark at every step, at most 25, unlabelled.
 */
export const KAWAI_RANGE_SLIDER_TICK_DEFAULTS: Readonly<SliderTickOptions> = {
  at: 'steps',
  labels: false,
  max: 25,
};
