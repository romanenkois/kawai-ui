import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  applicationConfig,
  componentWrapperDecorator,
  moduleMetadata,
  type Meta,
  type StoryObj,
} from '@storybook/angular';
import { fn } from 'storybook/test';

import {
  provideKawaiDefaults,
  SegmentedControlComponent,
  type SegmentedControlArrowKeys,
  type SegmentedControlSemantics,
  type SegmentedOption,
} from '../../src/public-api';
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
  /** Left out (`undefined`): from the defaults chain. */
  semantics: SegmentedControlSemantics | undefined;
  arrowKeys: SegmentedControlArrowKeys | undefined;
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
    semantics: undefined,
    arrowKeys: undefined,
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
    semantics: {
      description:
        '`semantics`: `radio` (radio buttons, one Tab stop, "1 of 3"; the default) or `toggle` (toggle buttons, every option a Tab stop; the default with `deselectable`).',
      control: 'inline-radio',
      options: ['toggle', 'radio'],
    },
    arrowKeys: {
      description:
        '`arrowKeys`: `select` (the default: arrows select the neighbouring option, skipping disabled ones) or `focus` (arrows only move focus; Enter or Space selects).',
      control: 'inline-radio',
      options: ['select', 'focus'],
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
        [semantics]="semantics"
        [arrowKeys]="arrowKeys"
        [disabled]="disabled"
        (valueChange)="value = $event; valueChange($event)"
      />
    `,
  }),
};
export default meta;
type Story = StoryObj<Args>;

/**
 * Radio buttons in a radio group, one Tab stop: screen readers say "List, radio button, selected,
 * 1 of 3". Left/Right (and Up/Down) and Home/End move to an option and select it.
 */
export const Default: Story = {};

/**
 * `semantics: 'toggle'`: one toggle button per option, each a Tab stop. Screen readers say
 * "Grid, toggle button, pressed"; Enter or Space selects. Meant for `deselectable` controls,
 * where it is the default: only a toggle button promises that pressing it again unpresses it.
 */
export const ToggleSemantics: Story = {
  args: { semantics: 'toggle', value: 'grid' },
};

/** `arrowKeys: 'focus'`: the arrows only move focus; Enter or Space selects. */
export const ArrowKeysMoveFocus: Story = {
  args: { arrowKeys: 'focus' },
};

/**
 * Arrow keys that only move focus, for every segmented control of an app, set once with
 * `provideKawaiDefaults()`.
 */
export const AppDefaults: Story = {
  decorators: [
    applicationConfig({
      providers: [provideKawaiDefaults({ segmentedControl: { arrowKeys: 'focus' } })],
    }),
  ],
};

/** `value: null`: no option is pressed until the user picks one. */
export const NothingSelected: Story = {
  args: { value: null },
};

/**
 * `deselectable`: pressing the selected option again clears the value (`null`). Toggle buttons
 * by default, since they promise that.
 */
export const Deselectable: Story = {
  args: { deselectable: true },
};

/**
 * `disabled` on one option (`Map` here): it stays focusable, but can't be pressed. Arrow keys
 * that select skip it.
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

/** Inside a `<fieldset disabled>` it looks like a `disabled` control (below it). */
export const InDisabledFieldset: Story = {
  render: (args) => ({
    props: args,
    template: `
      <div style="display: grid; gap: 1rem">
        <fieldset disabled style="margin: 0; padding: 0; border: 0">
          <legend style="padding: 0">Search</legend>
          <kawai-segmented-control id="fieldset-segmented" label="View" [options]="options" value="list" />
        </fieldset>
        <kawai-segmented-control id="disabled-segmented" label="View" [options]="options" value="list" disabled />
      </div>
    `,
  }),
};

/**
 * Option labels that don't fit are truncated, with the full text in a tooltip on hover and
 * while the option has keyboard focus.
 */
export const LongLabels: Story = {
  args: {
    options: [
      { value: 'a', label: 'The first and longer option' },
      { value: 'b', label: 'Second' },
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

/**
 * In a reactive form: the form sets `disabled`, `required`, `invalid` and `touched`, and marks
 * the control touched when focus leaves it. Screen readers say "required" on the radio group,
 * and "invalid entry" once it is touched. `aria-describedby` links the error text to the group
 * of options. Start with nothing selected and leave the control to see the error.
 */
export const InForm: Story = {
  decorators: [moduleMetadata({ imports: [ReactiveFormsModule] })],
  render: (args) => ({
    props: {
      ...args,
      label: labelOptions(args),
      // The form knows the control is required only from this exact function, unwrapped.
      // eslint-disable-next-line @typescript-eslint/unbound-method
      view: new FormControl<string | null>(null, Validators.required),
    },
    template: `
      <kawai-segmented-control
        [label]="label"
        [options]="options"
        [formControl]="view"
        [aria-describedby]="view.touched && view.invalid ? 'view-error' : undefined"
        (valueChange)="valueChange($event)"
      />
      @if (view.touched && view.invalid) {
        <p id="view-error">Choose a view.</p>
      }
    `,
  }),
};
