import type { KawaiDeepPartial } from '../../../utils/options/options';
import type { KawaiTooltipOptions } from '../../directives/tooltip/tooltip.model';

export type KawaiLabelAlign = 'start' | 'center' | 'end';

/**
 * Where a component puts its label:
 * - `top`: above the control, across its full width.
 * - `start`: beside it in the same line, on the left in left-to-right text.
 * - `end`: after it in the same line, as the checkbox has it. Every other control treats it as
 *   `top`.
 * - `border`: in the top border of the text field's and the select's box. Every other control has
 *   no such box and treats it as `top`, so it can be set for the whole app.
 * - `hidden`: not shown and no space kept for it; screen readers still get it.
 */
export type KawaiLabelPosition = 'top' | 'start' | 'end' | 'border' | 'hidden';

/**
 * When the label of a required control shows its mark:
 * - `always`: while the control is `required`.
 * - `editable`: not while it is also `disabled` or `readonly`. A `<fieldset disabled>` around it
 *   doesn't count.
 */
export type KawaiLabelRequiredMarkWhen = 'always' | 'editable';

/**
 * Options for `kawaiLabel` and for a component's label or heading (`label`, `heading`). Pass
 * the text alone as a shorthand, or any subset of these.
 */
export interface KawaiLabelOptions {
  /** The text. Also the accessible name of what it labels, so it shouldn't be empty. */
  text: string;
  /** Keep the text on one line with an ellipsis. */
  truncate: boolean;
  /**
   * Tooltip with the full text, shown only while it is truncated. `null` for none. Fields left
   * out (such as `position`) come from the tooltip defaults.
   */
  tooltip: KawaiDeepPartial<Pick<KawaiTooltipOptions, 'position'>> | null;
  /**
   * Alignment of the text within the label's area: the full width of the component with
   * `position: 'top'`, the label column with `position: 'start'` or `'end'`, the top border with
   * `position: 'border'`.
   */
  align: KawaiLabelAlign;
  /**
   * Where a component that pairs the label with a control (number stepper, text field)
   * puts it. It has no effect on a bare `kawaiLabel`, which sits where the app puts it, or on a
   * heading.
   */
  position: KawaiLabelPosition;
  /**
   * Shown after the text while the control is `required`: `*`, or any text of your own. `null` for
   * none. Only for the eyes: screen readers skip it, as the control itself says "required". It
   * stays visible while the text is cut off. Controls take it from their own `required`; a bare
   * `kawaiLabel` from its `required` input. Labels of anything else, and headings, never show it.
   */
  requiredMark: string | null;
  /**
   * Whether a required control that is disabled or read-only keeps the mark. It has no effect on a
   * bare `kawaiLabel`, which doesn't know its control's state.
   */
  requiredMarkWhen: KawaiLabelRequiredMarkWhen;
}

/**
 * Label options as a `provideKawaiDefaults()` value: every field optional, minus `text`. It is
 * the shared `label` key, which applies to every label and heading, and the type of each
 * component's own key (`numberStepper.label`, `accordion.heading`), which beats the shared one.
 */
export type KawaiLabelDefaultsConfig = KawaiDeepPartial<Omit<KawaiLabelOptions, 'text'>>;
