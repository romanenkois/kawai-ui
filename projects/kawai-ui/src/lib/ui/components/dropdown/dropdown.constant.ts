import type { KawaiDropdownDefaults } from './dropdown.model';

/**
 * Library defaults for every dropdown configuration input: the bottom of the chain
 * input → `provideKawaiDefaults()` levels (nearest first) → these.
 */
export const KAWAI_DROPDOWN_DEFAULTS: Readonly<KawaiDropdownDefaults> = {
  look: 'plain',
  variant: 'primary',
  looks: {
    plain: {
      primary: {
        color: 'var(--kawai-sys-color-text)',
        background: 'var(--kawai-sys-color-surface-raised)',
        borderColor: 'var(--kawai-sys-color-divider)',
        shadow: 'var(--kawai-sys-shadow-raised)',
        focusRingColor: 'var(--kawai-sys-color-primary)',
      },
    },
    raised: {
      primary: {
        color: 'var(--kawai-sys-color-text)',
        background: 'var(--kawai-sys-color-surface-raised)',
        borderColor: 'var(--kawai-sys-color-border-contrast)',
        shadow: 'var(--kawai-sys-shadow-tile-popup)',
        focusRingColor: 'var(--kawai-sys-color-primary)',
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
      },
    },
  },
  size: 'md',
  sizes: {
    sm: {
      paddingY: 'var(--kawai-sys-space-xs)',
      paddingX: 'var(--kawai-sys-space-xs)',
      radius: 'var(--kawai-sys-radius-md)',
    },
    md: {
      paddingY: 'var(--kawai-sys-space-md)',
      paddingX: 'var(--kawai-sys-space-md)',
      radius: 'var(--kawai-sys-radius-md)',
    },
    lg: {
      paddingY: 'var(--kawai-sys-space-lg)',
      paddingX: 'var(--kawai-sys-space-lg)',
      radius: 'var(--kawai-sys-radius-md)',
    },
  },
  motion: 'subtle',
  haptics: false,

  position: {
    side: 'bottom',
    align: 'start',
  },
  dismiss: {
    outsideClick: true,
    escape: true,
    // The component turns these two off for a dropdown that stays open on an outside click, and
    // `scroll` for a contained one, unless a level sets them.
    focusOut: true,
    scroll: true,
  },
  render: 'top-layer',
  stopClicks: false,
};
