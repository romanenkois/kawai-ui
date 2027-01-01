import { KAWAI_LABEL_DEFAULTS } from '../../directives/label/label.constant';
import type { KawaiAccordionDefaults } from './accordion.model';

/**
 * Library defaults for every accordion configuration input: the bottom of the chain
 * input → `provideKawaiDefaults()` levels (nearest first) → these.
 */
export const KAWAI_ACCORDION_DEFAULTS: Readonly<KawaiAccordionDefaults> = {
  look: 'plain',
  variant: 'primary',
  looks: {
    plain: {
      primary: {
        color: 'var(--kawai-sys-color-text)',
        background: 'var(--kawai-sys-color-fill)',
        borderColor: 'var(--kawai-sys-color-border-contrast)',
        focusRingColor: 'var(--kawai-sys-color-primary)',
        header: {
          disabled: {
            color: 'var(--kawai-sys-color-text-muted)',
          },
        },
        indicator: {
          color: 'currentColor',
        },
      },
    },
    raised: {
      primary: {
        color: 'var(--kawai-sys-color-text)',
        background: 'var(--kawai-sys-color-tile)',
        borderColor: 'var(--kawai-sys-color-border-contrast)',
        shadow: 'var(--kawai-sys-shadow-tile)',
        focusRingColor: 'var(--kawai-sys-color-primary)',
        header: {
          disabled: {
            color: 'var(--kawai-sys-color-text-muted)',
          },
        },
        indicator: {
          color: 'currentColor',
        },
      },
    },
    glass: {
      primary: {
        color: 'var(--kawai-sys-color-text)',
        background: 'var(--kawai-sys-color-glass)',
        borderColor: 'var(--kawai-sys-color-glass-border)',
        backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
        shadow: 'var(--kawai-sys-shadow-glass)',
        focusRingColor: 'var(--kawai-sys-color-primary)',
        header: {
          disabled: {
            color: 'var(--kawai-sys-color-text-muted)',
          },
        },
        indicator: {
          color: 'currentColor',
        },
      },
    },
  },
  size: 'md',
  sizes: {
    sm: {
      fontSize: 'var(--kawai-sys-font-size-sm)',
      headerPaddingY: 'var(--kawai-sys-space-xs)',
      headerPaddingX: 'var(--kawai-sys-space-md)',
      bodyPaddingY: 'var(--kawai-sys-space-sm)',
      bodyPaddingX: 'var(--kawai-sys-space-md)',
    },
    md: {
      fontSize: 'var(--kawai-sys-font-size-md)',
      headerPaddingY: 'var(--kawai-sys-space-md)',
      headerPaddingX: 'var(--kawai-sys-space-lg)',
      bodyPaddingY: 'var(--kawai-sys-space-md)',
      bodyPaddingX: 'var(--kawai-sys-space-lg)',
    },
    lg: {
      fontSize: 'var(--kawai-sys-font-size-lg)',
      headerPaddingY: 'var(--kawai-sys-space-lg)',
      headerPaddingX: 'var(--kawai-sys-space-xl)',
      bodyPaddingY: 'var(--kawai-sys-space-lg)',
      bodyPaddingX: 'var(--kawai-sys-space-xl)',
    },
  },
  motion: 'subtle',
  haptics: false,

  heading: KAWAI_LABEL_DEFAULTS,
  headingLevel: 2,
  indicator: {
    position: 'end',
    // The component turns this off for a `kawaiAccordionIndicator` template unless a level sets it.
    rotate: true,
  },
  layout: {
    body: 'attached',
    innerCorners: 'rounded',
    border: true,
  },
  overflow: 'hidden',
  region: true,
};
