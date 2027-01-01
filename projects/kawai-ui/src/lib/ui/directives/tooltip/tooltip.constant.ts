import type { KawaiTooltipOptions, KawaiTooltipStyleDefaults } from './tooltip.model';

// Shared by both constants below as plain values: a property read
// (`KAWAI_TOOLTIP_STYLE_DEFAULTS.variant`) would keep both in every app's bundle.
const DEFAULT_LOOK = 'plain';
const DEFAULT_VARIANT = 'primary';
const DEFAULT_SIZE = 'md';
const DEFAULT_MOTION = 'subtle';

/**
 * Library defaults for the tooltip's looks: the built-in variants and sizes, the bottom of the
 * `looks` and `tooltip.sizes` registries.
 */
export const KAWAI_TOOLTIP_STYLE_DEFAULTS: Readonly<KawaiTooltipStyleDefaults> = {
  look: DEFAULT_LOOK,
  variant: DEFAULT_VARIANT,
  looks: {
    plain: {
      primary: {
        background: 'var(--kawai-sys-color-surface-raised)',
        color: 'var(--kawai-sys-color-text)',
        shadow: 'var(--kawai-sys-shadow-raised)',
        focusRingColor: 'var(--kawai-sys-color-primary)',
      },
      danger: {
        background: 'var(--kawai-sys-color-danger)',
        color: 'var(--kawai-sys-color-on-danger)',
        shadow: 'var(--kawai-sys-shadow-raised)',
        focusRingColor: 'var(--kawai-sys-color-primary)',
      },
    },
    raised: {
      primary: {
        background: 'var(--kawai-sys-color-surface-raised)',
        color: 'var(--kawai-sys-color-text)',
        shadow: 'var(--kawai-sys-shadow-tile-popup)',
        focusRingColor: 'var(--kawai-sys-color-primary)',
      },
      danger: {
        background: 'var(--kawai-sys-color-danger)',
        color: 'var(--kawai-sys-color-on-danger)',
        shadow: 'var(--kawai-sys-shadow-tile-popup)',
        focusRingColor: 'var(--kawai-sys-color-primary)',
      },
    },
    glass: {
      primary: {
        background: 'var(--kawai-sys-color-glass)',
        color: 'var(--kawai-sys-color-text)',
        backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
        shadow: 'var(--kawai-sys-shadow-glass)',
        focusRingColor: 'var(--kawai-sys-color-primary)',
      },
      danger: {
        background: 'var(--kawai-sys-color-danger)',
        color: 'var(--kawai-sys-color-on-danger)',
        shadow: 'var(--kawai-sys-shadow-glass)',
        focusRingColor: 'var(--kawai-sys-color-primary)',
      },
    },
  },
  size: DEFAULT_SIZE,
  sizes: {
    sm: {
      paddingX: 'var(--kawai-sys-space-sm)',
      paddingY: 'var(--kawai-sys-space-2xs)',
      fontSize: 'var(--kawai-sys-font-size-sm)',
      radius: 'var(--kawai-sys-radius-sm)',
    },
    md: {
      paddingX: 'var(--kawai-sys-space-md)',
      paddingY: 'var(--kawai-sys-space-xs)',
      fontSize: 'var(--kawai-sys-font-size-sm)',
      radius: 'var(--kawai-sys-radius-sm)',
    },
    lg: {
      paddingX: 'var(--kawai-sys-space-lg)',
      paddingY: 'var(--kawai-sys-space-sm)',
      fontSize: 'var(--kawai-sys-font-size-md)',
      radius: 'var(--kawai-sys-radius-sm)',
    },
  },
  motion: DEFAULT_MOTION,
};

/**
 * Library defaults for `kawaiTooltip`: the bottom of the chain
 * input → `provideKawaiDefaults()` levels (nearest first) → these.
 */
export const KAWAI_TOOLTIP_DEFAULTS: Readonly<KawaiTooltipOptions> = {
  text: '',
  position: 'bottom',
  onlyWhenTruncated: false,
  showDelay: 300,
  hideDelay: 100,
  look: DEFAULT_LOOK,
  variant: DEFAULT_VARIANT,
  size: DEFAULT_SIZE,
  motion: DEFAULT_MOTION,
};
