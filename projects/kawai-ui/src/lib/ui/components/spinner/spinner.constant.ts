import type { KawaiSpinnerDefaults } from './spinner.model';

/**
 * Library defaults for every spinner configuration input: the bottom of the chain
 * input → `provideKawaiDefaults()` levels (nearest first) → these.
 */
export const KAWAI_SPINNER_DEFAULTS: Readonly<KawaiSpinnerDefaults> = {
  look: 'plain',
  variant: 'current',
  looks: {
    plain: {
      current: {
        color: 'currentColor',
        ghost: {
          color: 'color-mix(in srgb, currentColor 20%, transparent)',
        },
      },
      primary: {
        color: 'var(--kawai-sys-color-primary)',
        ghost: {
          color: 'color-mix(in srgb, var(--kawai-sys-color-primary) 20%, transparent)',
        },
      },
    },
  },
  size: 'md',
  sizes: {
    sm: {
      size: '0.75em',
    },
    md: {
      size: '1em',
    },
    lg: {
      size: '1.5em',
    },
  },
  motion: 'subtle',

  shape: 'arc',
  ghost: false,
};
