import { KAWAI_LABEL_DEFAULTS } from '../../directives/label/label.constant';
import { BUTTON_STRINGS_EN } from '../../shared/strings/strings-en';
import type { KawaiButtonDefaults } from './button.model';

/**
 * Library defaults for every button configuration input: the bottom of the chain
 * input → `provideKawaiDefaults()` levels (nearest first) → these. The sizes are sys token
 * references, so a theme still controls them, and so are the variants' colors, which follow light
 * and dark mode.
 */
export const KAWAI_BUTTON_DEFAULTS: Readonly<KawaiButtonDefaults> = {
  label: KAWAI_LABEL_DEFAULTS,
  look: 'plain',
  variant: 'primary',
  looks: {
    plain: {
      primary: {
        color: 'var(--kawai-sys-color-on-primary)',
        background: 'var(--kawai-sys-color-primary)',
        borderColor: 'var(--kawai-sys-color-primary)',
        hover: {
          color: 'var(--kawai-sys-color-on-primary)',
          background: 'var(--kawai-sys-color-primary-hover)',
          borderColor: 'var(--kawai-sys-color-primary-hover)',
        },
        loading: {
          color: 'var(--kawai-sys-color-on-primary)',
          background: 'var(--kawai-sys-color-primary)',
          borderColor: 'var(--kawai-sys-color-primary)',
        },
        success: {
          color: 'var(--kawai-sys-color-on-primary)',
          background: 'var(--kawai-sys-color-primary)',
          borderColor: 'var(--kawai-sys-color-primary)',
        },
        error: {
          color: 'var(--kawai-sys-color-on-danger)',
          background: 'var(--kawai-sys-color-danger)',
          borderColor: 'var(--kawai-sys-color-danger)',
        },
        disabled: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-fill)',
          borderColor: 'transparent',
        },
        label: { color: 'var(--kawai-sys-color-text)' },
        focusRingColor: 'var(--kawai-sys-color-primary)',
      },
      'primary-hollow': {
        color: 'var(--kawai-sys-color-primary-text)',
        background: 'transparent',
        borderColor: 'var(--kawai-sys-color-border)',
        hover: {
          color: 'var(--kawai-sys-color-primary-text)',
          background: 'var(--kawai-sys-color-surface-hover)',
          borderColor: 'var(--kawai-sys-color-border)',
        },
        loading: {
          color: 'var(--kawai-sys-color-primary-text)',
          background: 'transparent',
          borderColor: 'var(--kawai-sys-color-border)',
        },
        success: {
          color: 'var(--kawai-sys-color-primary-text)',
          background: 'transparent',
          borderColor: 'var(--kawai-sys-color-border)',
        },
        error: {
          color: 'var(--kawai-sys-color-danger)',
          background: 'transparent',
          borderColor: 'var(--kawai-sys-color-danger)',
        },
        disabled: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-fill)',
          borderColor: 'transparent',
        },
        label: { color: 'var(--kawai-sys-color-text)' },
        focusRingColor: 'var(--kawai-sys-color-primary)',
      },
      secondary: {
        color: 'var(--kawai-sys-color-on-secondary)',
        background: 'var(--kawai-sys-color-secondary)',
        borderColor: 'var(--kawai-sys-color-secondary)',
        hover: {
          color: 'var(--kawai-sys-color-on-secondary)',
          background: 'var(--kawai-sys-color-secondary-hover)',
          borderColor: 'var(--kawai-sys-color-secondary-hover)',
        },
        loading: {
          color: 'var(--kawai-sys-color-on-secondary)',
          background: 'var(--kawai-sys-color-secondary)',
          borderColor: 'var(--kawai-sys-color-secondary)',
        },
        success: {
          color: 'var(--kawai-sys-color-on-secondary)',
          background: 'var(--kawai-sys-color-secondary)',
          borderColor: 'var(--kawai-sys-color-secondary)',
        },
        error: {
          color: 'var(--kawai-sys-color-on-danger)',
          background: 'var(--kawai-sys-color-danger)',
          borderColor: 'var(--kawai-sys-color-danger)',
        },
        disabled: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-fill)',
          borderColor: 'transparent',
        },
        label: { color: 'var(--kawai-sys-color-text)' },
        focusRingColor: 'var(--kawai-sys-color-primary)',
      },
      'secondary-hollow': {
        color: 'var(--kawai-sys-color-text)',
        background: 'transparent',
        borderColor: 'var(--kawai-sys-color-border)',
        hover: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-surface-hover)',
          borderColor: 'var(--kawai-sys-color-border)',
        },
        loading: {
          color: 'var(--kawai-sys-color-text)',
          background: 'transparent',
          borderColor: 'var(--kawai-sys-color-border)',
        },
        success: {
          color: 'var(--kawai-sys-color-text)',
          background: 'transparent',
          borderColor: 'var(--kawai-sys-color-border)',
        },
        error: {
          color: 'var(--kawai-sys-color-danger)',
          background: 'transparent',
          borderColor: 'var(--kawai-sys-color-danger)',
        },
        disabled: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-fill)',
          borderColor: 'transparent',
        },
        label: { color: 'var(--kawai-sys-color-text)' },
        focusRingColor: 'var(--kawai-sys-color-primary)',
      },
      danger: {
        color: 'var(--kawai-sys-color-on-danger)',
        background: 'var(--kawai-sys-color-danger)',
        borderColor: 'var(--kawai-sys-color-danger)',
        hover: {
          color: 'var(--kawai-sys-color-on-danger)',
          background: 'var(--kawai-sys-color-danger-hover)',
          borderColor: 'var(--kawai-sys-color-danger-hover)',
        },
        loading: {
          color: 'var(--kawai-sys-color-on-danger)',
          background: 'var(--kawai-sys-color-danger)',
          borderColor: 'var(--kawai-sys-color-danger)',
        },
        success: {
          color: 'var(--kawai-sys-color-on-danger)',
          background: 'var(--kawai-sys-color-danger)',
          borderColor: 'var(--kawai-sys-color-danger)',
        },
        error: {
          color: 'var(--kawai-sys-color-on-danger)',
          background: 'var(--kawai-sys-color-danger)',
          borderColor: 'var(--kawai-sys-color-danger)',
        },
        disabled: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-fill)',
          borderColor: 'transparent',
        },
        label: { color: 'var(--kawai-sys-color-text)' },
        focusRingColor: 'var(--kawai-sys-color-primary)',
      },
      'danger-hollow': {
        color: 'var(--kawai-sys-color-danger)',
        background: 'transparent',
        borderColor: 'var(--kawai-sys-color-danger)',
        hover: {
          color: 'var(--kawai-sys-color-danger-hover)',
          background: 'var(--kawai-sys-color-surface-hover)',
          borderColor: 'var(--kawai-sys-color-danger)',
        },
        loading: {
          color: 'var(--kawai-sys-color-danger)',
          background: 'transparent',
          borderColor: 'var(--kawai-sys-color-danger)',
        },
        success: {
          color: 'var(--kawai-sys-color-danger)',
          background: 'transparent',
          borderColor: 'var(--kawai-sys-color-danger)',
        },
        error: {
          color: 'var(--kawai-sys-color-danger)',
          background: 'transparent',
          borderColor: 'var(--kawai-sys-color-danger)',
        },
        disabled: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-fill)',
          borderColor: 'transparent',
        },
        label: { color: 'var(--kawai-sys-color-text)' },
        focusRingColor: 'var(--kawai-sys-color-primary)',
      },
      tertiary: {
        color: 'var(--kawai-sys-color-text-muted)',
        background: 'transparent',
        borderColor: 'transparent',
        hover: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-surface-hover)',
          borderColor: 'transparent',
        },
        loading: {
          color: 'var(--kawai-sys-color-text-muted)',
          background: 'transparent',
          borderColor: 'transparent',
        },
        success: {
          color: 'var(--kawai-sys-color-text-muted)',
          background: 'transparent',
          borderColor: 'transparent',
        },
        error: {
          color: 'var(--kawai-sys-color-danger)',
          background: 'transparent',
          borderColor: 'transparent',
        },
        disabled: {
          color: 'var(--kawai-sys-color-text)',
          background: 'transparent',
          borderColor: 'transparent',
        },
        label: { color: 'var(--kawai-sys-color-text)' },
        focusRingColor: 'var(--kawai-sys-color-primary)',
      },
      bare: {
        color: 'currentColor',
        background: 'transparent',
        borderColor: 'transparent',
        hover: { color: 'currentColor', background: 'transparent', borderColor: 'transparent' },
        loading: { color: 'currentColor', background: 'transparent', borderColor: 'transparent' },
        success: { color: 'currentColor', background: 'transparent', borderColor: 'transparent' },
        error: {
          color: 'var(--kawai-sys-color-danger)',
          background: 'transparent',
          borderColor: 'transparent',
        },
        disabled: {
          color: 'currentColor',
          background: 'transparent',
          borderColor: 'transparent',
        },
        label: { color: 'var(--kawai-sys-color-text)' },
        focusRingColor: 'var(--kawai-sys-color-primary)',
      },
    },
    raised: {
      primary: {
        color: 'var(--kawai-sys-color-on-primary)',
        background: 'var(--kawai-sys-shade-filled), var(--kawai-sys-color-primary)',
        borderColor: 'transparent',
        shadow: 'var(--kawai-sys-shadow-filled-primary)',
        hover: {
          color: 'var(--kawai-sys-color-on-primary)',
          background: 'var(--kawai-sys-shade-filled), var(--kawai-sys-color-primary-hover)',
          borderColor: 'transparent',
        },
        loading: {
          color: 'var(--kawai-sys-color-on-primary)',
          background: 'var(--kawai-sys-shade-filled), var(--kawai-sys-color-primary)',
          borderColor: 'transparent',
        },
        success: {
          color: 'var(--kawai-sys-color-on-primary)',
          background: 'var(--kawai-sys-shade-filled), var(--kawai-sys-color-primary)',
          borderColor: 'transparent',
        },
        error: {
          color: 'var(--kawai-sys-color-on-danger)',
          background: 'var(--kawai-sys-shade-filled), var(--kawai-sys-color-danger)',
          borderColor: 'transparent',
          shadow: 'var(--kawai-sys-shadow-filled-danger)',
        },
        disabled: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-fill)',
          borderColor: 'transparent',
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        focusRingColor: 'var(--kawai-sys-color-primary)',
      },
      'primary-hollow': {
        color: 'var(--kawai-sys-color-primary-text)',
        background: 'var(--kawai-sys-color-tile)',
        borderColor: 'var(--kawai-sys-color-border-contrast)',
        shadow: 'var(--kawai-sys-shadow-tile)',
        hover: {
          color: 'var(--kawai-sys-color-primary-text)',
          background: 'var(--kawai-sys-color-tile-hover)',
          borderColor: 'var(--kawai-sys-color-border-contrast)',
        },
        loading: {
          color: 'var(--kawai-sys-color-primary-text)',
          background: 'var(--kawai-sys-color-tile)',
          borderColor: 'var(--kawai-sys-color-border-contrast)',
        },
        success: {
          color: 'var(--kawai-sys-color-primary-text)',
          background: 'var(--kawai-sys-color-tile)',
          borderColor: 'var(--kawai-sys-color-border-contrast)',
        },
        error: {
          color: 'var(--kawai-sys-color-danger)',
          background: 'var(--kawai-sys-color-tile)',
          borderColor: 'var(--kawai-sys-color-border-contrast)',
          shadow: 'var(--kawai-sys-shadow-tile)',
        },
        disabled: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-fill)',
          borderColor: 'transparent',
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        focusRingColor: 'var(--kawai-sys-color-primary)',
      },
      secondary: {
        color: 'var(--kawai-sys-color-on-secondary)',
        background: 'var(--kawai-sys-shade-filled), var(--kawai-sys-color-secondary)',
        borderColor: 'transparent',
        shadow: 'var(--kawai-sys-shadow-filled)',
        hover: {
          color: 'var(--kawai-sys-color-on-secondary)',
          background: 'var(--kawai-sys-shade-filled), var(--kawai-sys-color-secondary-hover)',
          borderColor: 'transparent',
        },
        loading: {
          color: 'var(--kawai-sys-color-on-secondary)',
          background: 'var(--kawai-sys-shade-filled), var(--kawai-sys-color-secondary)',
          borderColor: 'transparent',
        },
        success: {
          color: 'var(--kawai-sys-color-on-secondary)',
          background: 'var(--kawai-sys-shade-filled), var(--kawai-sys-color-secondary)',
          borderColor: 'transparent',
        },
        error: {
          color: 'var(--kawai-sys-color-on-danger)',
          background: 'var(--kawai-sys-shade-filled), var(--kawai-sys-color-danger)',
          borderColor: 'transparent',
          shadow: 'var(--kawai-sys-shadow-filled-danger)',
        },
        disabled: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-fill)',
          borderColor: 'transparent',
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        focusRingColor: 'var(--kawai-sys-color-primary)',
      },
      'secondary-hollow': {
        color: 'var(--kawai-sys-color-text)',
        background: 'var(--kawai-sys-color-tile)',
        borderColor: 'var(--kawai-sys-color-border-contrast)',
        shadow: 'var(--kawai-sys-shadow-tile)',
        hover: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-tile-hover)',
          borderColor: 'var(--kawai-sys-color-border-contrast)',
        },
        loading: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-tile)',
          borderColor: 'var(--kawai-sys-color-border-contrast)',
        },
        success: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-tile)',
          borderColor: 'var(--kawai-sys-color-border-contrast)',
        },
        error: {
          color: 'var(--kawai-sys-color-danger)',
          background: 'var(--kawai-sys-color-tile)',
          borderColor: 'var(--kawai-sys-color-border-contrast)',
          shadow: 'var(--kawai-sys-shadow-tile)',
        },
        disabled: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-fill)',
          borderColor: 'transparent',
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        focusRingColor: 'var(--kawai-sys-color-primary)',
      },
      danger: {
        color: 'var(--kawai-sys-color-on-danger)',
        background: 'var(--kawai-sys-shade-filled), var(--kawai-sys-color-danger)',
        borderColor: 'transparent',
        shadow: 'var(--kawai-sys-shadow-filled-danger)',
        hover: {
          color: 'var(--kawai-sys-color-on-danger)',
          background: 'var(--kawai-sys-shade-filled), var(--kawai-sys-color-danger-hover)',
          borderColor: 'transparent',
        },
        loading: {
          color: 'var(--kawai-sys-color-on-danger)',
          background: 'var(--kawai-sys-shade-filled), var(--kawai-sys-color-danger)',
          borderColor: 'transparent',
        },
        success: {
          color: 'var(--kawai-sys-color-on-danger)',
          background: 'var(--kawai-sys-shade-filled), var(--kawai-sys-color-danger)',
          borderColor: 'transparent',
        },
        error: {
          color: 'var(--kawai-sys-color-on-danger)',
          background: 'var(--kawai-sys-shade-filled), var(--kawai-sys-color-danger)',
          borderColor: 'transparent',
          shadow: 'var(--kawai-sys-shadow-filled-danger)',
        },
        disabled: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-fill)',
          borderColor: 'transparent',
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        focusRingColor: 'var(--kawai-sys-color-primary)',
      },
      'danger-hollow': {
        color: 'var(--kawai-sys-color-danger)',
        background: 'var(--kawai-sys-color-tile)',
        borderColor: 'var(--kawai-sys-color-border-contrast)',
        shadow: 'var(--kawai-sys-shadow-tile)',
        hover: {
          color: 'var(--kawai-sys-color-danger-hover)',
          background: 'var(--kawai-sys-color-tile-hover)',
          borderColor: 'var(--kawai-sys-color-border-contrast)',
        },
        loading: {
          color: 'var(--kawai-sys-color-danger)',
          background: 'var(--kawai-sys-color-tile)',
          borderColor: 'var(--kawai-sys-color-border-contrast)',
        },
        success: {
          color: 'var(--kawai-sys-color-danger)',
          background: 'var(--kawai-sys-color-tile)',
          borderColor: 'var(--kawai-sys-color-border-contrast)',
        },
        error: {
          color: 'var(--kawai-sys-color-danger)',
          background: 'var(--kawai-sys-color-tile)',
          borderColor: 'var(--kawai-sys-color-border-contrast)',
          shadow: 'var(--kawai-sys-shadow-tile)',
        },
        disabled: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-fill)',
          borderColor: 'transparent',
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        focusRingColor: 'var(--kawai-sys-color-primary)',
      },
      tertiary: {
        color: 'var(--kawai-sys-color-text-muted)',
        background: 'transparent',
        borderColor: 'transparent',
        shadow: 'none',
        hover: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-surface-hover)',
          borderColor: 'transparent',
        },
        loading: {
          color: 'var(--kawai-sys-color-text-muted)',
          background: 'transparent',
          borderColor: 'transparent',
        },
        success: {
          color: 'var(--kawai-sys-color-text-muted)',
          background: 'transparent',
          borderColor: 'transparent',
        },
        error: {
          color: 'var(--kawai-sys-color-danger)',
          background: 'transparent',
          borderColor: 'transparent',
        },
        disabled: {
          color: 'var(--kawai-sys-color-text)',
          background: 'transparent',
          borderColor: 'transparent',
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        focusRingColor: 'var(--kawai-sys-color-primary)',
      },
      bare: {
        color: 'currentColor',
        background: 'transparent',
        borderColor: 'transparent',
        shadow: 'none',
        hover: {
          color: 'currentColor',
          background: 'transparent',
          borderColor: 'transparent',
        },
        loading: {
          color: 'currentColor',
          background: 'transparent',
          borderColor: 'transparent',
        },
        success: {
          color: 'currentColor',
          background: 'transparent',
          borderColor: 'transparent',
        },
        error: {
          color: 'var(--kawai-sys-color-danger)',
          background: 'transparent',
          borderColor: 'transparent',
        },
        disabled: {
          color: 'currentColor',
          background: 'transparent',
          borderColor: 'transparent',
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        focusRingColor: 'var(--kawai-sys-color-primary)',
      },
    },
    glass: {
      primary: {
        color: 'var(--kawai-sys-color-on-primary)',
        background: 'var(--kawai-sys-color-glass-primary)',
        borderColor: 'var(--kawai-sys-color-glass-edge)',
        backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
        shadow: 'var(--kawai-sys-shadow-glass)',
        hover: {
          color: 'var(--kawai-sys-color-on-primary)',
          background: 'var(--kawai-sys-color-glass-primary-hover)',
          borderColor: 'var(--kawai-sys-color-glass-edge)',
        },
        loading: {
          color: 'var(--kawai-sys-color-on-primary)',
          background: 'var(--kawai-sys-color-glass-primary)',
          borderColor: 'var(--kawai-sys-color-glass-edge)',
        },
        success: {
          color: 'var(--kawai-sys-color-on-primary)',
          background: 'var(--kawai-sys-color-glass-primary)',
          borderColor: 'var(--kawai-sys-color-glass-edge)',
        },
        error: {
          color: 'var(--kawai-sys-color-on-danger)',
          background: 'var(--kawai-sys-color-glass-danger)',
          borderColor: 'var(--kawai-sys-color-glass-edge)',
          backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
          shadow: 'var(--kawai-sys-shadow-glass)',
        },
        disabled: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-glass-fill)',
          borderColor: 'transparent',
          backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        focusRingColor: 'var(--kawai-sys-color-primary)',
      },
      'primary-hollow': {
        color: 'var(--kawai-sys-color-text)',
        background: 'var(--kawai-sys-color-glass)',
        borderColor: 'var(--kawai-sys-color-primary)',
        backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
        shadow: 'var(--kawai-sys-shadow-glass)',
        hover: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-glass-hover-layer)',
          borderColor: 'var(--kawai-sys-color-primary)',
        },
        loading: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-glass)',
          borderColor: 'var(--kawai-sys-color-primary)',
        },
        success: {
          color: 'var(--kawai-sys-color-on-success)',
          background: 'var(--kawai-sys-color-glass-success)',
          borderColor: 'var(--kawai-sys-color-glass-edge)',
        },
        error: {
          color: 'var(--kawai-sys-color-on-danger)',
          background: 'var(--kawai-sys-color-glass-danger)',
          borderColor: 'var(--kawai-sys-color-glass-edge)',
          backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
          shadow: 'var(--kawai-sys-shadow-glass)',
        },
        disabled: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-glass-fill)',
          borderColor: 'transparent',
          backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        focusRingColor: 'var(--kawai-sys-color-primary)',
      },
      secondary: {
        color: 'var(--kawai-sys-color-on-secondary)',
        background: 'var(--kawai-sys-color-glass-secondary)',
        borderColor: 'var(--kawai-sys-color-glass-edge)',
        backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
        shadow: 'var(--kawai-sys-shadow-glass)',
        hover: {
          color: 'var(--kawai-sys-color-on-secondary)',
          background: 'var(--kawai-sys-color-glass-secondary-hover)',
          borderColor: 'var(--kawai-sys-color-glass-edge)',
        },
        loading: {
          color: 'var(--kawai-sys-color-on-secondary)',
          background: 'var(--kawai-sys-color-glass-secondary)',
          borderColor: 'var(--kawai-sys-color-glass-edge)',
        },
        success: {
          color: 'var(--kawai-sys-color-on-secondary)',
          background: 'var(--kawai-sys-color-glass-secondary)',
          borderColor: 'var(--kawai-sys-color-glass-edge)',
        },
        error: {
          color: 'var(--kawai-sys-color-on-danger)',
          background: 'var(--kawai-sys-color-glass-danger)',
          borderColor: 'var(--kawai-sys-color-glass-edge)',
          backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
          shadow: 'var(--kawai-sys-shadow-glass)',
        },
        disabled: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-glass-fill)',
          borderColor: 'transparent',
          backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        focusRingColor: 'var(--kawai-sys-color-primary)',
      },
      'secondary-hollow': {
        color: 'var(--kawai-sys-color-text)',
        background: 'var(--kawai-sys-color-glass)',
        borderColor: 'var(--kawai-sys-color-glass-border)',
        backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
        shadow: 'var(--kawai-sys-shadow-glass)',
        hover: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-glass-hover-layer)',
          borderColor: 'var(--kawai-sys-color-glass-border)',
        },
        loading: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-glass)',
          borderColor: 'var(--kawai-sys-color-glass-border)',
        },
        success: {
          color: 'var(--kawai-sys-color-on-success)',
          background: 'var(--kawai-sys-color-glass-success)',
          borderColor: 'var(--kawai-sys-color-glass-edge)',
        },
        error: {
          color: 'var(--kawai-sys-color-on-danger)',
          background: 'var(--kawai-sys-color-glass-danger)',
          borderColor: 'var(--kawai-sys-color-glass-edge)',
          backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
          shadow: 'var(--kawai-sys-shadow-glass)',
        },
        disabled: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-glass-fill)',
          borderColor: 'transparent',
          backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        focusRingColor: 'var(--kawai-sys-color-primary)',
      },
      danger: {
        color: 'var(--kawai-sys-color-on-danger)',
        background: 'var(--kawai-sys-color-glass-danger)',
        borderColor: 'var(--kawai-sys-color-glass-edge)',
        backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
        shadow: 'var(--kawai-sys-shadow-glass)',
        hover: {
          color: 'var(--kawai-sys-color-on-danger)',
          background: 'var(--kawai-sys-color-glass-danger-hover)',
          borderColor: 'var(--kawai-sys-color-glass-edge)',
        },
        loading: {
          color: 'var(--kawai-sys-color-on-danger)',
          background: 'var(--kawai-sys-color-glass-danger)',
          borderColor: 'var(--kawai-sys-color-glass-edge)',
        },
        success: {
          color: 'var(--kawai-sys-color-on-danger)',
          background: 'var(--kawai-sys-color-glass-danger)',
          borderColor: 'var(--kawai-sys-color-glass-edge)',
        },
        error: {
          color: 'var(--kawai-sys-color-on-danger)',
          background: 'var(--kawai-sys-color-glass-danger)',
          borderColor: 'var(--kawai-sys-color-glass-edge)',
          backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
          shadow: 'var(--kawai-sys-shadow-glass)',
        },
        disabled: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-glass-fill)',
          borderColor: 'transparent',
          backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        focusRingColor: 'var(--kawai-sys-color-primary)',
      },
      'danger-hollow': {
        color: 'var(--kawai-sys-color-text)',
        background: 'var(--kawai-sys-color-glass)',
        borderColor: 'var(--kawai-sys-color-danger)',
        backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
        shadow: 'var(--kawai-sys-shadow-glass)',
        hover: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-glass-hover-layer)',
          borderColor: 'var(--kawai-sys-color-danger)',
        },
        loading: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-glass)',
          borderColor: 'var(--kawai-sys-color-danger)',
        },
        success: {
          color: 'var(--kawai-sys-color-on-success)',
          background: 'var(--kawai-sys-color-glass-success)',
          borderColor: 'var(--kawai-sys-color-glass-edge)',
        },
        error: {
          color: 'var(--kawai-sys-color-on-danger)',
          background: 'var(--kawai-sys-color-glass-danger)',
          borderColor: 'var(--kawai-sys-color-glass-edge)',
          backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
          shadow: 'var(--kawai-sys-shadow-glass)',
        },
        disabled: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-glass-fill)',
          borderColor: 'transparent',
          backdropFilter: 'var(--kawai-sys-glass-backdrop-filter)',
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        focusRingColor: 'var(--kawai-sys-color-primary)',
      },
      tertiary: {
        color: 'var(--kawai-sys-color-text)',
        background: 'transparent',
        borderColor: 'transparent',
        backdropFilter: 'none',
        shadow: 'none',
        hover: {
          color: 'var(--kawai-sys-color-text)',
          background: 'var(--kawai-sys-color-glass-hover-layer)',
          borderColor: 'transparent',
        },
        loading: {
          color: 'var(--kawai-sys-color-text)',
          background: 'transparent',
          borderColor: 'transparent',
        },
        success: {
          color: 'var(--kawai-sys-color-text)',
          background: 'transparent',
          borderColor: 'transparent',
        },
        error: {
          color: 'var(--kawai-sys-color-danger)',
          background: 'transparent',
          borderColor: 'transparent',
        },
        disabled: {
          color: 'var(--kawai-sys-color-text)',
          background: 'transparent',
          borderColor: 'transparent',
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        focusRingColor: 'var(--kawai-sys-color-primary)',
      },
      bare: {
        color: 'currentColor',
        background: 'transparent',
        borderColor: 'transparent',
        backdropFilter: 'none',
        shadow: 'none',
        hover: {
          color: 'currentColor',
          background: 'transparent',
          borderColor: 'transparent',
        },
        loading: {
          color: 'currentColor',
          background: 'transparent',
          borderColor: 'transparent',
        },
        success: {
          color: 'currentColor',
          background: 'transparent',
          borderColor: 'transparent',
        },
        error: {
          color: 'var(--kawai-sys-color-danger)',
          background: 'transparent',
          borderColor: 'transparent',
        },
        disabled: {
          color: 'currentColor',
          background: 'transparent',
          borderColor: 'transparent',
        },
        label: {
          color: 'var(--kawai-sys-color-text)',
        },
        focusRingColor: 'var(--kawai-sys-color-primary)',
      },
    },
  },
  size: 'md',
  sizes: {
    sm: {
      minSize: 'var(--kawai-sys-size-control-sm)',
      paddingX: 'var(--kawai-sys-space-md)',
      paddingY: '0',
      fontSize: 'var(--kawai-sys-font-size-sm)',
      radius: 'var(--kawai-sys-radius-sm)',
    },
    md: {
      minSize: 'var(--kawai-sys-size-control-md)',
      paddingX: 'var(--kawai-sys-space-lg)',
      paddingY: 'var(--kawai-sys-space-xs)',
      fontSize: 'var(--kawai-sys-font-size-md)',
      radius: 'var(--kawai-sys-radius-sm)',
    },
    lg: {
      minSize: 'var(--kawai-sys-size-control-lg)',
      paddingX: 'var(--kawai-sys-space-xl)',
      paddingY: 'var(--kawai-sys-space-sm)',
      fontSize: 'var(--kawai-sys-font-size-lg)',
      radius: 'var(--kawai-sys-radius-sm)',
    },
    none: {
      minSize: '0',
      paddingX: '0',
      paddingY: '0',
      fontSize: '1em',
      radius: 'var(--kawai-sys-radius-sm)',
    },
  },
  motion: 'subtle',
  disabledStyle: 'control',
  haptics: false,

  width: 'content',
  overflow: 'wrap',
  strings: BUTTON_STRINGS_EN,
};
