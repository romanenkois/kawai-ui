import { KAWAI_LABEL_DEFAULTS } from '../../directives/label/label.constant';
import type { TextFieldDefaults } from './text-field.model';

/**
 * Library defaults for every text field configuration input: the bottom of the chain
 * input → `provideKawaiDefaults()` levels (nearest first) → these.
 */
export const KAWAI_TEXT_FIELD_DEFAULTS: Readonly<TextFieldDefaults> = {
  label: KAWAI_LABEL_DEFAULTS,
  hintPosition: 'border',
  errorPosition: 'border',
  overflow: { mode: 'scroll', minLines: 1, maxLines: null },
  atMaxLength: 'allow',
  counter: 0,
  counterLabels: { left: 'Characters left: {count}', over: 'Characters over the limit: {count}' },
  clearButton: false,
  passwordButton: true,
  clearLabel: 'Clear {label}',
  passwordLabels: {
    show: 'Show {label}',
    hide: 'Hide {label}',
    shown: '{label} is visible',
    hidden: '{label} is hidden',
  },
};
