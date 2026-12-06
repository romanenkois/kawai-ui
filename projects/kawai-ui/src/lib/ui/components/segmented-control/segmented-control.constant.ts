import { KAWAI_LABEL_DEFAULTS } from '../../directives/label/label.constant';
import type { SegmentedControlDefaults } from './segmented-control.model';

/**
 * Library defaults for every segmented control configuration input: the bottom of the chain
 * input → `provideKawaiDefaults()` levels (nearest first) → these.
 */
export const KAWAI_SEGMENTED_CONTROL_DEFAULTS: Readonly<SegmentedControlDefaults> = {
  label: KAWAI_LABEL_DEFAULTS,
  /** `toggle` instead on a `deselectable` control, unless a level sets it. */
  semantics: 'radio',
  arrowKeys: 'select',
  /** `start` instead in a `vertical` control, unless a level sets it. */
  optionAlign: 'center',
};
