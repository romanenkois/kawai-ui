import type { KawaiMenuDefaults } from './menu.model';

/**
 * Library defaults for every menu configuration input: the bottom of the chain
 * input → `provideKawaiDefaults()` levels (nearest first) → these.
 */
export const KAWAI_MENU_DEFAULTS: Readonly<KawaiMenuDefaults> = {
  look: 'plain',
  variant: 'primary',
  looks: {
    plain: {
      primary: {
        background: 'var(--kawai-sys-color-surface-raised)',
        borderColor: 'var(--kawai-sys-color-divider)',
        shadow: 'var(--kawai-sys-shadow-raised)',
        focusRingColor: 'var(--kawai-sys-color-primary)',
        item: {
          color: 'var(--kawai-sys-color-text)',
          background: 'transparent',
          hover: {
            color: 'var(--kawai-sys-color-text)',
            background: 'var(--kawai-sys-color-surface-hover)',
          },
          disabled: {
            color: 'var(--kawai-sys-color-text)',
            background: 'transparent',
          },
        },
        danger: {
          color: 'var(--kawai-sys-color-danger)',
          background: 'transparent',
          hover: {
            color: 'var(--kawai-sys-color-danger)',
            background: 'var(--kawai-sys-color-surface-hover)',
          },
        },
      },
    },
    raised: {
      primary: {
        background: 'var(--kawai-sys-color-surface-raised)',
        borderColor: 'var(--kawai-sys-color-border-contrast)',
        shadow: 'var(--kawai-sys-shadow-tile-popup)',
        focusRingColor: 'var(--kawai-sys-color-primary)',
        item: {
          color: 'var(--kawai-sys-color-text)',
          background: 'transparent',
          hover: {
            color: 'var(--kawai-sys-color-text)',
            background: 'var(--kawai-sys-color-surface-hover)',
          },
          disabled: {
            color: 'var(--kawai-sys-color-text)',
            background: 'transparent',
          },
        },
        danger: {
          color: 'var(--kawai-sys-color-danger)',
          background: 'transparent',
          hover: {
            color: 'var(--kawai-sys-color-danger)',
            background: 'var(--kawai-sys-color-surface-hover)',
          },
        },
      },
    },
    glass: {
      primary: {
        background: 'var(--kawai-sys-color-glass)',
        borderColor: 'var(--kawai-sys-color-glass-border)',
        backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
        shadow: 'var(--kawai-sys-shadow-glass)',
        focusRingColor: 'var(--kawai-sys-color-primary)',
        item: {
          color: 'var(--kawai-sys-color-text)',
          background: 'transparent',
          hover: {
            color: 'var(--kawai-sys-color-text)',
            background: 'var(--kawai-sys-color-glass-hover-layer)',
          },
          disabled: {
            color: 'var(--kawai-sys-color-text)',
            background: 'transparent',
          },
        },
        danger: {
          color: 'var(--kawai-sys-color-danger)',
          background: 'transparent',
          hover: {
            color: 'var(--kawai-sys-color-danger)',
            background: 'var(--kawai-sys-color-glass-hover-layer)',
          },
        },
      },
    },
  },
  size: 'md',
  sizes: {
    sm: {
      fontSize: 'var(--kawai-sys-font-size-sm)',
      itemMinSize: 'var(--kawai-sys-size-control-sm)',
      itemPaddingX: 'var(--kawai-sys-space-xs)',
      itemPaddingY: 'var(--kawai-sys-space-2xs)',
    },
    md: {
      fontSize: 'var(--kawai-sys-font-size-md)',
      itemMinSize: 'var(--kawai-sys-size-control-md)',
      itemPaddingX: 'var(--kawai-sys-space-md)',
      itemPaddingY: 'var(--kawai-sys-space-xs)',
    },
    lg: {
      fontSize: 'var(--kawai-sys-font-size-lg)',
      itemMinSize: 'var(--kawai-sys-size-control-lg)',
      itemPaddingX: 'var(--kawai-sys-space-lg)',
      itemPaddingY: 'var(--kawai-sys-space-sm)',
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
    // The component turns these two off for a menu that stays open on an outside click, and
    // `scroll` for a contained one, unless a level sets them.
    focusOut: true,
    scroll: true,
  },
  render: 'top-layer',
  stopClicks: false,
};
