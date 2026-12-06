import type {
  KawaiLabelDefaultsConfig,
  KawaiLabelOptions,
} from '../../directives/label/label.model';

/** One option of a segmented control. */
export interface SegmentedOption<T extends string> {
  value: T;
  /** Shown on one line; truncated with a tooltip when it doesn't fit. */
  label: string;
  /**
   * The option can't be pressed. It stays focusable (`aria-disabled`); when it is the selected
   * one, it stays selected. Arrow keys that select skip it; arrow keys that only move focus
   * don't.
   */
  disabled?: boolean;
}

/**
 * What the options are to assistive technology:
 * - `radio` (default): radio buttons in a radio group. Screen readers say "Small, radio button,
 *   selected, 1 of 3"; the group is one Tab stop (the selected option, else the first), and Up
 *   and Down work like Left and Right. Suits a single choice.
 * - `toggle` (default with `deselectable`): toggle buttons in a group. Screen readers say
 *   "Small, toggle button, pressed"; every option is a Tab stop. Suits filters that can be
 *   switched off: a toggle button promises that pressing it again unpresses it.
 */
export type SegmentedControlSemantics = 'toggle' | 'radio';

/**
 * What the arrow keys do, in either `semantics`:
 * - `select` (default): move to the neighbouring option and select it, skipping disabled
 *   options, as in a native radio group. They never clear the value.
 * - `focus`: only move focus; Enter or Space selects.
 *
 * While the whole control is disabled, they only move focus.
 */
export type SegmentedControlArrowKeys = 'select' | 'focus';

/**
 * How the options are laid out:
 * - `horizontal` (default): in a row.
 * - `vertical`: in a column, one option under the other. Up and Down move between options in
 *   either `semantics`; Left and Right only with `radio`, as in a row Up and Down only do.
 */
export type SegmentedControlOrientation = 'horizontal' | 'vertical';

/**
 * Where each option's text sits within the option: `start`, `center` or `end` (`start` is the
 * left in left-to-right layouts and the right in right-to-left ones).
 */
export type SegmentedControlOptionAlign = 'start' | 'center' | 'end';

/**
 * The segmented control's configuration with every value filled in: the shape of its library
 * defaults.
 */
export interface SegmentedControlDefaults {
  label: KawaiLabelOptions;
  semantics: SegmentedControlSemantics;
  arrowKeys: SegmentedControlArrowKeys;
  optionAlign: SegmentedControlOptionAlign;
}

/**
 * The `segmentedControl` part of `provideKawaiDefaults()`. Same values as the inputs, minus
 * content (`label.text`) and the instance-only `deselectable` and `orientation`. Anything left
 * out comes from the level above.
 */
export interface SegmentedControlDefaultsConfig {
  label?: KawaiLabelDefaultsConfig;
  semantics?: SegmentedControlSemantics;
  arrowKeys?: SegmentedControlArrowKeys;
  optionAlign?: SegmentedControlOptionAlign;
}
