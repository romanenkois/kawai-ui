import type { KawaiBreadcrumbsStrings } from '../../components/breadcrumbs/breadcrumbs.model';
import type { KawaiButtonStrings } from '../../components/button/button.model';
import type { KawaiMultiSelectStrings } from '../../components/multi-select/multi-select.model';
import type { KawaiNumberStepperStrings } from '../../components/number-stepper/number-stepper.model';
import type { KawaiProgressBarStrings } from '../../components/progress-bar/progress-bar.model';
import type { KawaiRangeSliderStrings } from '../../components/range-slider/range-slider.model';
import type { KawaiSelectStrings } from '../../components/select/select.model';
import type { KawaiSwitchStrings } from '../../components/switch/switch.model';
import type { KawaiTextFieldStrings } from '../../components/text-field/text-field.model';
import type { KawaiStrings } from './strings.model';

// The library's own English, every text in one place, one constant per component. Internal: each
// component's defaults import their own part, and `KAWAI_STRINGS_EN` (the public pack, at the end,
// re-exported by `strings.constant.ts`) is made of them all. Plain constants, never read as
// `KAWAI_STRINGS_EN.button`: bundlers keep any top-level value built from a property read, so
// every app would carry every component's defaults.

export const BREADCRUMBS_STRINGS_EN: Readonly<KawaiBreadcrumbsStrings> = {
  path: 'Breadcrumbs',
  more: 'Show {count} more',
};

export const BUTTON_STRINGS_EN: Readonly<KawaiButtonStrings> = {
  status: { loading: 'Loading', success: 'Done', error: 'Failed' },
};

export const MULTI_SELECT_STRINGS_EN: Readonly<KawaiMultiSelectStrings> = {
  placeholder: 'Choose…',
  clear: 'Clear {label}',
  loading: 'Loading',
  empty: 'Nothing to choose from',
  selected: '{count} selected',
  separator: ', ',
  counter: '{count} of {max} selected',
  limit: 'You have already selected {count} of {max}',
  selectAll: 'Select all',
  selectAllLimit: 'No more than {max}',
  readonly: 'Read only',
};

export const NUMBER_STEPPER_STRINGS_EN: Readonly<KawaiNumberStepperStrings> = {
  decrease: 'Decrease {label}',
  increase: 'Increase {label}',
};

export const PROGRESS_BAR_STRINGS_EN: Readonly<KawaiProgressBarStrings> = {
  status: { success: 'Done', error: 'Failed' },
  checkpoint: { pending: '{label}', reached: '{label}, reached' },
  announce: { progress: '{label}: {value}', end: '{label}: {status}' },
};

export const RANGE_SLIDER_STRINGS_EN: Readonly<KawaiRangeSliderStrings> = {
  startHandle: 'Minimum {label}',
  endHandle: 'Maximum {label}',
};

export const SELECT_STRINGS_EN: Readonly<KawaiSelectStrings> = {
  placeholder: 'Choose…',
  clear: 'Clear {label}',
  loading: 'Loading',
  empty: 'Nothing to choose from',
  readonly: 'Read only',
};

export const SWITCH_STRINGS_EN: Readonly<KawaiSwitchStrings> = {
  on: 'On',
  off: 'Off',
  status: { loading: 'Applying {label}' },
};

export const TEXT_FIELD_STRINGS_EN: Readonly<KawaiTextFieldStrings> = {
  clear: 'Clear {label}',
  counter: { left: 'Characters left: {count}', over: 'Characters over the limit: {count}' },
  password: {
    show: 'Show {label}',
    hide: 'Hide {label}',
    shown: '{label} is visible',
    hidden: '{label} is hidden',
  },
};

/**
 * The library's own English: the library defaults of each component's `strings`. Start a
 * translation from it (see {@link KawaiStrings}).
 */
export const KAWAI_STRINGS_EN: Readonly<KawaiStrings> = {
  breadcrumbs: BREADCRUMBS_STRINGS_EN,
  button: BUTTON_STRINGS_EN,
  multiSelect: MULTI_SELECT_STRINGS_EN,
  numberStepper: NUMBER_STEPPER_STRINGS_EN,
  progressBar: PROGRESS_BAR_STRINGS_EN,
  rangeSlider: RANGE_SLIDER_STRINGS_EN,
  select: SELECT_STRINGS_EN,
  switch: SWITCH_STRINGS_EN,
  textField: TEXT_FIELD_STRINGS_EN,
};
