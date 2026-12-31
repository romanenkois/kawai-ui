import type { KawaiInfoPanelDefaults } from './info-panel.model';

/**
 * Library defaults for every info panel configuration input: the bottom of the chain
 * field value (for `linksOverflow`) → input → `provideKawaiDefaults()` levels (nearest first)
 * → these.
 */
export const KAWAI_INFO_PANEL_DEFAULTS: Readonly<KawaiInfoPanelDefaults> = {
  look: 'plain',
  variant: 'primary',
  looks: {
    plain: {
      primary: {
        title: {
          color: 'var(--kawai-sys-color-secondary)',
        },
        note: {
          color: 'var(--kawai-sys-color-text-muted)',
        },
        label: {
          color: 'var(--kawai-sys-color-text-muted)',
        },
        divider: {
          color: 'var(--kawai-sys-color-border)',
        },
      },
    },
  },
  size: 'md',
  sizes: {
    sm: {
      fontSize: 'var(--kawai-sys-font-size-sm)',
      fieldGap: 'var(--kawai-sys-space-md)',
      cellPaddingX: 'var(--kawai-sys-space-xs)',
    },
    md: {
      fontSize: 'var(--kawai-sys-font-size-md)',
      fieldGap: 'var(--kawai-sys-space-lg)',
      cellPaddingX: 'var(--kawai-sys-space-sm)',
    },
    lg: {
      fontSize: 'var(--kawai-sys-font-size-lg)',
      fieldGap: 'var(--kawai-sys-space-xl)',
      cellPaddingX: 'var(--kawai-sys-space-md)',
    },
  },
  motion: 'subtle',

  linksOverflow: 'wrap',
  headingLevel: 3,
  truncatedTabStops: true,
};
