import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  type Meta,
  type StoryObj,
  applicationConfig,
  componentWrapperDecorator,
  moduleMetadata,
} from '@storybook/angular';
import { fn } from 'storybook/test';

import {
  type KawaiSegmentedControlArrowKeys,
  KawaiSegmentedControlComponent,
  type KawaiSegmentedControlOption,
  type KawaiSegmentedControlOptionAlign,
  type KawaiSegmentedControlOrientation,
  type KawaiSegmentedControlSemantics,
  provideKawaiDefaults,
} from '../../src/public-api';
import { glassBackdrop, raisedStory, strongGlassStory } from '../shared/glass-backdrop';
import { hapticsStory } from '../shared/haptics-story';
import {
  LABEL_ARGS,
  LABEL_ARG_TYPES,
  type LabelArgs,
  labelOptions,
} from '../shared/label-controls';

interface Args extends LabelArgs {
  options: KawaiSegmentedControlOption<string>[];
  value: string | null;
  deselectable: boolean;
  /** Left out (`undefined`): from the defaults chain. */
  semantics: KawaiSegmentedControlSemantics | undefined;
  arrowKeys: KawaiSegmentedControlArrowKeys | undefined;
  orientation: KawaiSegmentedControlOrientation;
  optionAlign: KawaiSegmentedControlOptionAlign | undefined;
  required: boolean;
  disabled: boolean;
  /** Story only: `--kawai-comp-segmented-control-label-width`. */
  labelWidth: string;
  /** Story only: `--kawai-comp-segmented-control-option-padding-y`. */
  optionPaddingY: string;
  /** Story only: `--kawai-comp-segmented-control-option-min-size`. */
  optionMinSize: string;
  valueChange: (value: string | null) => void;
}

const meta: Meta<Args> = {
  title: 'Components/Segmented control',
  component: KawaiSegmentedControlComponent,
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
    orientation: 'horizontal',
    optionAlign: undefined,
    required: false,
    disabled: false,
    labelWidth: '',
    optionPaddingY: '',
    optionMinSize: '',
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
    orientation: {
      description:
        '`orientation`: `horizontal` (the default: a row) or `vertical` (a column; Up/Down move between options). Also `segmentedControl.orientation` in `provideKawaiDefaults()`.',
      control: 'inline-radio',
      options: ['horizontal', 'vertical'],
    },
    optionAlign: {
      description:
        "`optionAlign`: where each option's text sits, `start`, `center` or `end`. Left out: `center` in a row, `start` in a column.",
      control: 'inline-radio',
      options: ['start', 'center', 'end'],
    },
    required: {
      description:
        '`required`: `*` after the label, and screen readers say "required"; only as a radio group.',
    },
    disabled: {
      description:
        '`disabled`: every option stays focusable (`aria-disabled`) but none can be pressed. One option: its own `disabled`.',
    },
    labelWidth: {
      description:
        'Story only: `--kawai-comp-segmented-control-label-width`, e.g. `6rem`, for `label.position: start`. Empty keeps the default (fits the text).',
    },
    optionPaddingY: {
      description:
        'Story only: `--kawai-comp-segmented-control-option-padding-y`, e.g. `0.5rem`. Empty keeps the default (none).',
    },
    optionMinSize: {
      description:
        'Story only: `--kawai-comp-segmented-control-option-min-size`, e.g. `2.75rem`. Empty keeps the default (none in a row, 24px in a column).',
    },
  },
  // The parent owns `value`; this story stores each emitted value, like an app would.
  render: (args) => ({
    props: { ...args, label: labelOptions(args) },
    template: `
      <kawai-segmented-control
        [style.--kawai-comp-segmented-control-label-width]="labelWidth || null"
        [style.--kawai-comp-segmented-control-option-padding-y]="optionPaddingY || null"
        [style.--kawai-comp-segmented-control-option-min-size]="optionMinSize || null"
        [label]="label"
        [options]="options"
        [value]="value"
        [deselectable]="deselectable"
        [semantics]="semantics"
        [arrowKeys]="arrowKeys"
        [orientation]="orientation"
        [optionAlign]="optionAlign"
        [required]="required"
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
export const Default: Story = { tags: ['modes', 'screenshot'] };

/**
 * `look="glass"`: a frosted, see-through track with options in the text color, for a control over
 * an image or a busy background; the checked option keeps its solid fill. A visible label would sit
 * on the backdrop itself, so it is hidden here.
 */
export const Glass: Story = {
  // See-through glass may lose text contrast: `test:a11y` skips that one rule here.
  tags: ['screenshot', 'clear-glass'],
  decorators: [glassBackdrop],
  render: (args) => ({
    props: args,
    template: `
      <kawai-segmented-control
        id="glass-segmented"
        look="glass"
        style="justify-self: stretch"
        [label]="{ text: 'View', position: 'hidden' }"
        [options]="options"
        [value]="value"
        (valueChange)="value = $event; valueChange($event)"
      />
    `,
  }),
};

/**
 * The same inside `kawai-contrast="strong"` (on `<html>` or any element): nearly opaque glass, whose
 * text keeps 4.5:1 and whose control borders 3:1 over any backdrop.
 */
export const GlassStrong: Story = strongGlassStory(Glass);

/** `look="raised"`: a pressed-in tray, and a chosen option that stands up from it. */
export const Raised: Story = { ...raisedStory(Glass), tags: ['screenshot'] };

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

/**
 * `orientation: 'vertical'`: one option under the other, each as wide as the control, with the
 * text at the start. Up/Down (and, as a radio group, Left/Right) move between options.
 */
export const Vertical: Story = {
  args: {
    orientation: 'vertical',
    labelText: 'Map mode',
    options: [
      { value: 'terrain', label: 'Terrain' },
      { value: 'latitude', label: 'Latitude' },
      { value: 'biome', label: 'Biome' },
      { value: 'temperature', label: 'Temperature' },
    ],
    value: 'latitude',
  },
};

/** A vertical group of toggle buttons: only Up/Down move between options, as Left/Right in a row. */
export const VerticalToggle: Story = {
  args: { ...Vertical.args, semantics: 'toggle' },
};

/** Beside a column of options, the label sits level with the first one. */
export const VerticalLabelAtStart: Story = {
  args: { ...Vertical.args, labelPosition: 'start' },
};

/**
 * The label stays level with the first option when the options are taller: here with
 * `--kawai-comp-segmented-control-option-padding-y: 0.5rem`.
 */
export const VerticalLabelAtStartPadded: Story = {
  args: { ...VerticalLabelAtStart.args, optionPaddingY: '0.5rem' },
};

/** The same while `required`: the `*` after the label is level with the first option too. */
export const VerticalLabelAtStartRequired: Story = {
  args: { ...VerticalLabelAtStartPadded.args, required: true },
};

/** Option labels that don't fit a column are truncated too, each option as wide as the control. */
export const VerticalLongLabels: Story = {
  args: {
    ...Vertical.args,
    options: [
      { value: 'terrain', label: 'Terrain' },
      { value: 'temperature', label: 'Temperature at the surface, averaged over a whole year' },
    ],
    value: 'temperature',
  },
};

/**
 * `--kawai-comp-segmented-control-option-min-size` sets the options' minimum height in a row and
 * in a column alike: 2.75rem (44px) touch targets here.
 */
export const OptionMinSize: Story = {
  render: (args) => ({
    props: args,
    template: `
      <div style="display: grid; gap: 1rem; --kawai-comp-segmented-control-option-min-size: 2.75rem">
        <kawai-segmented-control id="min-size-row" label="Row" [options]="options" value="list" />
        <kawai-segmented-control
          id="min-size-column"
          label="Column"
          orientation="vertical"
          [options]="options"
          value="list"
        />
      </div>
    `,
  }),
};

/** `optionAlign` places each option's text; `end` here, in a row. */
export const OptionAlign: Story = {
  args: {
    optionAlign: 'end',
    options: [
      { value: 'list', label: 'List' },
      { value: 'grid', label: 'Grid view' },
    ],
  },
};

/**
 * Option text at the start in every segmented control of an app, set once with
 * `provideKawaiDefaults()`.
 */
export const AppOptionAlign: Story = {
  args: { optionAlign: undefined },
  decorators: [
    applicationConfig({
      providers: [provideKawaiDefaults({ segmentedControl: { optionAlign: 'start' } })],
    }),
  ],
};

/**
 * Every segmented control of an app in a column, set once with `provideKawaiDefaults()`, like the
 * sliders' `orientation`. A control's own `orientation` still wins.
 */
export const AppOrientation: Story = {
  args: { orientation: undefined },
  decorators: [
    applicationConfig({
      providers: [provideKawaiDefaults({ segmentedControl: { orientation: 'vertical' } })],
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
  tags: ['modes'],
  args: { labelPosition: 'start' },
};

/** `label.position: 'hidden'`: only screen readers get the label, and no space is kept for it. */
export const HiddenLabel: Story = {
  args: { labelPosition: 'hidden' },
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

/**
 * The built-in sizes, `sm`, `md` (the default) and `lg`: set one with `size`, for every
 * component of a section with the shared `provideKawaiDefaults({ size })` key, or add your own
 * in `segmentedControl.sizes`. `sm` may be smaller than the 24px pointer target WCAG 2.5.8 asks for.
 */
export const Sizes: Story = {
  render: (args) => ({
    props: {
      ...args,
      values: { sm: 'terrain', md: 'terrain', lg: 'terrain' },
      options: [
        { value: 'terrain', label: 'Terrain' },
        { value: 'rank', label: 'Rank' },
        { value: 'latitude', label: 'Latitude' },
      ],
    },
    template: `
      <div id="sizes" style="display: grid; gap: 1rem">
        <kawai-segmented-control id="size-sm" size="sm" label="Small" [options]="options" [value]="values.sm" (valueChange)="values.sm = $event; valueChange($event)" />
        <kawai-segmented-control id="size-md" size="md" label="Medium" [options]="options" [value]="values.md" (valueChange)="values.md = $event; valueChange($event)" />
        <kawai-segmented-control id="size-lg" size="lg" label="Large" [options]="options" [value]="values.lg" (valueChange)="values.lg = $event; valueChange($event)" />
      </div>
    `,
  }),
};

/**
 * `motion: 'expressive'`: the checked look slides to the option chosen, in a row or a column,
 * and an option shrinks a little while pressed. Browsers without CSS anchor positioning show the
 * checked look jump, as with `subtle`. `none` and `subtle` look the same here: the control had no
 * motion before.
 */
export const Motion: Story = {
  render: (args) => ({
    props: { ...args, values: { subtle: 'list', row: 'list', column: 'list' } },
    template: `
      <div style="display: grid; gap: 1rem">
        <kawai-segmented-control id="motion-subtle" motion="subtle" label="Subtle" [options]="options" [value]="values.subtle" (valueChange)="values.subtle = $event; valueChange($event)" />
        <kawai-segmented-control id="motion-expressive" motion="expressive" label="Expressive" [options]="options" [value]="values.row" (valueChange)="values.row = $event; valueChange($event)" />
        <kawai-segmented-control id="motion-column" motion="expressive" orientation="vertical" label="Expressive column" [options]="options" [value]="values.column" (valueChange)="values.column = $event; valueChange($event)" />
      </div>
    `,
  }),
};

/**
 * `haptics`: what the user feels on a phone. Here a function that says what it was given:
 * `select`, and `deselect` when `deselectable`. With `true` Chrome on Android vibrates for 24 ms.
 * Off by default: switch it on for every control with the shared
 * `provideKawaiDefaults({ haptics })` key.
 */
export const Haptics: Story = hapticsStory({
  props: {
    options: [
      { value: 'list', label: 'List' },
      { value: 'grid', label: 'Grid' },
      { value: 'map', label: 'Map' },
    ],
  },
  template:
    '<kawai-segmented-control label="View" deselectable [options]="options" [haptics]="play" />',
});
