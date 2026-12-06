import type { SpinnerDefaults } from './spinner.model';

/**
 * Library defaults for every spinner configuration input: the bottom of the chain
 * input → `provideKawaiDefaults()` levels (nearest first) → these.
 */
export const KAWAI_SPINNER_DEFAULTS: Readonly<SpinnerDefaults> = {
  variant: 'arc',
  track: false,
};
