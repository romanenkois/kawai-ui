import { componentWrapperDecorator, type Meta, type StoryObj } from '@storybook/angular';
import { fn } from 'storybook/test';

import { SegmentedControlComponent, type SegmentedOption } from '../../src/public-api';
import {
  LABEL_ARGS,
  LABEL_ARG_TYPES,
  labelOptions,
  type LabelArgs,
} from '../shared/label-controls';

interface Args extends LabelArgs {
  options: SegmentedOption<string>[];
  value: string | null;
  deselectable: boolean;
  disabled: boolean;
  /** Story only: `--kawai-comp-segmented-control-label-width`. */
  labelWidth: string;
  valueChange: (value: string | null) => void;
}

const meta: Meta<Args> = {
  title: 'Components/Segmented control',
  component: SegmentedControlComponent,
  decorators: [
    componentWrapperDecorator((story) => `<div style="max-inline-size: 20rem">${story}</div>`),
  ],
  args: {
    ...LABEL_ARGS,
    labelText: 'View',
    options: [
      { value: 'list', label: 'List' },
      { value: 'grid', label: 'Grid' },
      { value: 'map', label: 'Map' },
    ],
    value: 'list',
    deselectable: false,
    disabled: false,
    labelWidth: '',
    valueChange: fn(),
  },
  argTypes: {
    ...LABEL_ARG_TYPES,
    deselectable: {
      description:
        'Pressing the selected option clears the value: `valueChange` emits `null`. Off: pressing it does nothing.',
    },
    disabled: {
      description:
        '`disabled`: every option stays focusable (`aria-disabled`) but none can be pressed. One option: its own `disabled`.',
    },
    labelWidth: {
      description:
        'Story only: `--kawai-comp-segmented-control-label-width`, e.g. `6rem`, for `label.position: start`. Empty keeps the default (fits the text).',
    },
  },
  // The parent owns `value`; this story stores each emitted value, like an app would.
  render: (args) => ({
    props: { ...args, label: labelOptions(args) },
    template: `
      <kawai-segmented-control
        [style.--kawai-comp-segmented-control-label-width]="labelWidth || null"
        [label]="label"
        [options]="options"
        [value]="value"
        [deselectable]="deselectable"
        [disabled]="disabled"
        (valueChange)="value = $event; valueChange($event)"
      />
    `,
  }),
};
export default meta;
type Story = StoryObj<Args>;

/**
 * One button per option, each a Tab stop: Enter or Space selects it, Left/Right and Home/End
 * move focus without selecting.
 */
export const Default: Story = {};

/** `value: null`: no option is pressed until the user picks one. */
export const NothingSelected: Story = {
  args: { value: null },
};

/** `deselectable`: pressing the selected option again clears the value (`null`). */
export const Deselectable: Story = {
  args: { deselectable: true },
};

/**
 * `disabled` on one option (`Map` here): it stays focusable and in the arrow-key order, but
 * can't be pressed.
 */
export const DisabledOption: Story = {
  args: {
    options: [
      { value: 'list', label: 'List' },
      { value: 'grid', label: 'Grid' },
      { value: 'map', label: 'Map', disabled: true },
    ],
  },
};

/** `disabled` on the control: every option stays focusable, the pressed one stays pressed. */
export const Disabled: Story = {
  args: { disabled: true },
};

/**
 * Option labels that don't fit are truncated, with the full text in a tooltip on hover and
 * while the option has keyboard focus.
 */
export const LongLabels: Story = {
  args: {
    options: [
      { value: 'a', label: 'First long option' },
      { value: 'b', label: 'Second long option' },
    ],
    value: 'a',
  },
};

/**
 * A label wider than the component is truncated; the full text shows in a tooltip. The label
 * then becomes a Tab stop of its own, before the options, so keyboard users can open it.
 */
export const LongLabel: Story = {
  args: { labelText: 'Layout of the search results on this page' },
};

/** On top, the label spans the component, so `label.align` moves it across the full width. */
export const AlignedLabel: Story = {
  args: { labelAlign: 'center' },
};

/** `label.position: 'start'` puts the label beside the control, in the same line. */
export const LabelAtStart: Story = {
  args: { labelPosition: 'start' },
};

/**
 * At the start, the label gets its own column. A fixed width (the label width token) lines up
 * several controls, and `label.align` aligns the text within it.
 */
export const LabelAtStartAligned: Story = {
  args: { labelPosition: 'start', labelWidth: '7rem', labelAlign: 'center' },
};
