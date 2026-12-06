import { KAWAI_LABEL_DEFAULTS } from '../../directives/label/label.constant';
import type { SwitchDefaults } from './switch.model';

/**
 * Library defaults for every switch configuration input: the bottom of the chain
 * input → `provideKawaiDefaults()` levels (nearest first) → these.
 */
export const KAWAI_SWITCH_DEFAULTS: Readonly<SwitchDefaults> = {
  label: KAWAI_LABEL_DEFAULTS,
  indicator: 'icons',
  stateLabels: { on: 'On', off: 'Off' },
  readonlyStyle: 'hollow',
  statusLabels: { loading: 'Applying {label}' },
  statusAnnounceDelay: 2000,
};
