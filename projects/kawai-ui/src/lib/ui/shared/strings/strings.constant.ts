import type { KawaiStrings } from './strings.model';

/**
 * The library's own English, every text in one place: the library defaults of each component's
 * `strings`. Start a translation from it (see {@link KawaiStrings}).
 */
export const KAWAI_STRINGS_EN: Readonly<KawaiStrings> = {
  breadcrumbs: {
    path: 'Breadcrumbs',
    more: 'Show {count} more',
  },
  button: {
    loading: 'Loading',
    success: 'Done',
    error: 'Failed',
  },
  numberStepper: {
    decrease: 'Decrease {label}',
    increase: 'Increase {label}',
  },
  progressBar: {
    status: { success: 'Done', error: 'Failed' },
    checkpoint: { pending: '{label}', reached: '{label}, reached' },
    announce: { progress: '{label}: {value}', end: '{label}: {status}' },
  },
  rangeSlider: {
    startHandle: 'Minimum {label}',
    endHandle: 'Maximum {label}',
  },
  switch: {
    on: 'On',
    off: 'Off',
    loading: 'Applying {label}',
  },
  textField: {
    clear: 'Clear {label}',
    counter: { left: 'Characters left: {count}', over: 'Characters over the limit: {count}' },
    password: {
      show: 'Show {label}',
      hide: 'Hide {label}',
      shown: '{label} is visible',
      hidden: '{label} is hidden',
    },
  },
};
