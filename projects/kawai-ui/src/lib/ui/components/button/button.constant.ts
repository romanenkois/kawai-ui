import { KAWAI_LABEL_DEFAULTS } from '../../directives/label/label.constant';
import type { ButtonDefaults } from './button.model';

/**
 * Library defaults for every button configuration input: the bottom of the chain
 * input → `provideKawaiDefaults()` levels (nearest first) → these. The sizes are sys token
 * references, so a theme still controls them.
 */
export const KAWAI_BUTTON_DEFAULTS: Readonly<ButtonDefaults> = {
  label: KAWAI_LABEL_DEFAULTS,
  variant: 'secondary',
  size: 'md',
  sizes: {
    sm: {
      minSize: 'var(--kawai-sys-size-target-min)',
      paddingX: 'var(--kawai-sys-space-md)',
      paddingY: '0',
      fontSize: 'var(--kawai-sys-font-size-sm)',
      radius: 'var(--kawai-sys-radius-sm)',
    },
    md: {
      minSize: '2rem',
      paddingX: 'var(--kawai-sys-space-lg)',
      paddingY: 'var(--kawai-sys-space-xs)',
      fontSize: 'var(--kawai-sys-font-size-md)',
      radius: 'var(--kawai-sys-radius-sm)',
    },
    lg: {
      minSize: '2.5rem',
      paddingX: 'var(--kawai-sys-space-xl)',
      paddingY: 'var(--kawai-sys-space-sm)',
      fontSize: 'var(--kawai-sys-font-size-lg)',
      radius: 'var(--kawai-sys-radius-sm)',
    },
  },
  width: 'content',
  overflow: 'wrap',
  statusLabels: { loading: 'Loading', success: 'Done', error: 'Failed' },
};
