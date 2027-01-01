import { BREADCRUMBS_STRINGS_EN } from '../../shared/strings/strings-en';
import type { KawaiBreadcrumbsDefaults } from './breadcrumbs.model';

/**
 * Library defaults for every breadcrumbs configuration input: the bottom of the chain
 * input → `provideKawaiDefaults()` levels (nearest first) → these.
 */
export const KAWAI_BREADCRUMBS_DEFAULTS: Readonly<KawaiBreadcrumbsDefaults> = {
  look: 'plain',
  variant: 'primary',
  looks: {
    plain: {
      primary: {
        color: 'var(--kawai-sys-color-text-muted)',
        focusRingColor: 'var(--kawai-sys-color-primary)',
        hover: {
          color: 'var(--kawai-sys-color-text-muted)',
        },
        icon: {
          hover: {
            color: 'var(--kawai-sys-color-text)',
          },
        },
        current: {
          color: 'var(--kawai-sys-color-text)',
          fontWeight: 'var(--kawai-sys-font-weight-bold)',
        },
        separator: {
          color: 'var(--kawai-sys-color-text-muted)',
        },
      },
    },
  },
  size: 'md',
  sizes: {
    sm: {
      fontSize: 'var(--kawai-sys-font-size-sm)',
      minSize: 'var(--kawai-sys-size-target-min)',
      gap: 'var(--kawai-sys-space-2xs)',
    },
    md: {
      fontSize: 'var(--kawai-sys-font-size-md)',
      minSize: 'var(--kawai-sys-size-target-min)',
      gap: 'var(--kawai-sys-space-xs)',
    },
    lg: {
      fontSize: 'var(--kawai-sys-font-size-lg)',
      minSize: 'var(--kawai-sys-size-control-md)',
      gap: 'var(--kawai-sys-space-sm)',
    },
  },
  motion: 'subtle',

  overflow: 'scroll',
  separator: '›',
  strings: BREADCRUMBS_STRINGS_EN,
};
