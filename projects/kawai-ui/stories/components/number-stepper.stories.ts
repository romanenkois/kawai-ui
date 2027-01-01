import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  type Meta,
  type StoryObj,
  applicationConfig,
  componentWrapperDecorator,
  moduleMetadata,
} from '@storybook/angular';
import { fn } from 'storybook/test';

import { KawaiNumberStepperComponent, provideKawaiDefaults } from '../../src/public-api';
import { glassBackdrop, raisedStory, strongGlassStory } from '../shared/glass-backdrop';
import { hapticsStory } from '../shared/haptics-story';
import {
  LABEL_ARGS,
  LABEL_ARG_TYPES,
  type LabelArgs,
  labelOptions,
} from '../shared/label-controls';

interface Args extends LabelArgs {
  value: number | null;
  min: number | undefined;
  max: number | undefined;
  readonly: boolean;
  disabled: boolean;
  /** `strings.decrease`. */
  stringsDecrease: string;
  /** `strings.increase`. */
  stringsIncrease: string;
  /** Story only: `--kawai-comp-number-stepper-label-width`. */
  labelWidth: string;
  valueChange: (value: number | null) => void;
}

const meta: Meta<Args> = {
  title: 'Components/Number stepper',
  component: KawaiNumberStepperComponent,
  decorators: [
    componentWrapperDecorator((story) => `<div style="max-inline-size: 16rem">${story}</div>`),
  ],
  args: {
    ...LABEL_ARGS,
    labelText: 'Quantity',
    value: 3,
    min: 0,
    max: 10,
    readonly: false,
    disabled: false,
    stringsDecrease: '',
    stringsIncrease: '',
    labelWidth: '',
    valueChange: fn(),
  },
  argTypes: {
    ...LABEL_ARG_TYPES,
    value: {
      description:
        '`value`: the current whole number, or `null` (empty field). Owned by the parent.',
    },
    min: { description: '`min`: the smallest value. Left out: no lower limit.' },
    max: { description: '`max`: the largest value. Left out: no upper limit.' },
    readonly: {
      description:
        '`readonly`: nothing changes the value, but it doesn\'t look disabled. Screen readers say "read only".',
    },
    disabled: {
      description:
        '`disabled`: the field is read-only and the buttons do nothing; all stay focusable (`aria-disabled`).',
    },
    stringsDecrease: {
      description:
        '`strings.decrease`: accessible name of the − button; `{label}` becomes the label text. Empty keeps the default (`Decrease {label}`).',
    },
    stringsIncrease: {
      description:
        '`strings.increase`: accessible name of the + button; `{label}` becomes the label text. Empty keeps the default (`Increase {label}`).',
    },
    labelWidth: {
      description:
        'Story only: `--kawai-comp-number-stepper-label-width`, e.g. `6rem`, for `label.position: start`. Empty keeps the default (fits the text).',
    },
  },
  // The parent owns `value`; this story stores each emitted value, like an app would.
  render: (args) => ({
    props: {
      ...args,
      label: labelOptions(args),
      strings: {
        decrease: args.stringsDecrease || undefined,
        increase: args.stringsIncrease || undefined,
      },
    },
    template: `
      <kawai-number-stepper
        [style.--kawai-comp-number-stepper-label-width]="labelWidth || null"
        [label]="label"
        [value]="value"
        [min]="min"
        [max]="max"
        [readonly]="readonly"
        [disabled]="disabled"
        [strings]="strings"
        (valueChange)="value = $event; valueChange($event)"
      />
    `,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Default: Story = { tags: ['modes', 'screenshot'] };

/** `disabled`: read-only, and the buttons do nothing; the field and buttons stay focusable. */
export const Disabled: Story = { args: { disabled: true } };

/** Inside a `<fieldset disabled>` it looks like a `disabled` stepper (beside it). */
export const InDisabledFieldset: Story = {
  render: () => ({
    template: `
      <div style="display: flex; gap: 1.5rem; align-items: end">
        <fieldset disabled style="margin: 0; padding: 0; border: 0">
          <legend style="padding: 0">Booking</legend>
          <kawai-number-stepper id="fieldset-stepper" label="Guests" [value]="2" />
        </fieldset>
        <kawai-number-stepper id="disabled-stepper" label="Guests" [value]="2" disabled />
      </div>
    `,
  }),
};

/** `readonly`: nothing changes the value, but it keeps its normal look. */
export const ReadOnly: Story = { args: { readonly: true } };

/** An empty field (`value: null`): − and + start at 0, or the nearest limit when 0 is outside. */
export const Empty: Story = { args: { value: null, min: 1 } };

/** Without `min` and `max` there is no limit, and negative numbers work too. */
export const Unbounded: Story = { args: { value: -2, min: undefined, max: undefined } };

/** At a limit, that button is `aria-disabled`: still focusable, but it does nothing. */
export const AtMinimum: Story = { args: { value: 0 } };

export const AtMaximum: Story = { args: { value: 10 } };

/** A label wider than the component is truncated; the full text shows in a tooltip. */
export const LongLabel: Story = {
  args: { labelText: 'Number of guests staying overnight' },
};

/** On top, the label spans the component, so `label.align` moves it across the full width. */
export const AlignedLabel: Story = {
  args: { labelAlign: 'end' },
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
 * `look="glass"`: a frosted, see-through box in the text color, for a stepper over an image or a
 * busy background, its border a faint hairline (3:1 in `solid`, below). A visible label would sit
 * on the backdrop itself, so these are hidden.
 */
export const Glass: Story = {
  // See-through glass may lose text contrast: `test:a11y` skips that one rule here.
  tags: ['screenshot', 'clear-glass'],
  decorators: [glassBackdrop],
  render: (args) => ({
    props: args,
    template: `
      <kawai-number-stepper
        id="glass-stepper"
        look="glass"
        [label]="{ text: 'Guests', position: 'hidden' }"
        [value]="value"
        [min]="0"
        [max]="10"
        (valueChange)="value = $event; valueChange($event)"
      />
      <kawai-number-stepper look="glass" [label]="{ text: 'Rooms', position: 'hidden' }" [value]="1" disabled />
    `,
  }),
};

/**
 * The same inside `kawai-contrast="strong"` (on `<html>` or any element): nearly opaque glass, whose
 * text keeps 4.5:1 and whose control borders 3:1 over any backdrop.
 */
export const GlassStrong: Story = strongGlassStory(Glass);

/** `look="raised"`: one box with a soft shadow, and no lines between its parts. A disabled one lies flat. */
export const Raised: Story = { ...raisedStory(Glass), tags: ['screenshot'] };

/**
 * At the start, the label gets its own column. A fixed width (the label width token) lines up
 * several controls, and `label.align` aligns the text within it.
 */
export const LabelAtStartAligned: Story = {
  args: { labelPosition: 'start', labelWidth: '7rem', labelAlign: 'end' },
};

/**
 * The button names are templates, so an app can translate them once with
 * `provideKawaiDefaults()`. `{label}` is replaced with the label text.
 */
export const TranslatedButtonNames: Story = {
  args: { labelText: 'Anzahl' },
  decorators: [
    applicationConfig({
      providers: [
        provideKawaiDefaults({
          numberStepper: {
            strings: { decrease: '{label} verringern', increase: '{label} erhöhen' },
          },
        }),
      ],
    }),
  ],
};

/**
 * In a reactive form. The form sets `disabled`, `required`, `invalid` and `touched` itself (screen
 * readers say "required", and "invalid entry" once the field is touched), and `aria-describedby`
 * links the error text to the field. Empty the field and leave it to see it. Signal Forms
 * (`[formField]`) also sets `min`, `max` and `readonly` from the schema.
 */
export const InForm: Story = {
  decorators: [moduleMetadata({ imports: [ReactiveFormsModule] })],
  render: (args) => ({
    props: {
      ...args,
      label: labelOptions(args),
      // The form knows the control is required only from this exact function, unwrapped.
      // eslint-disable-next-line @typescript-eslint/unbound-method
      guests: new FormControl<number | null>(2, Validators.required),
    },
    template: `
      <kawai-number-stepper
        [label]="label"
        [min]="0"
        [max]="8"
        [formControl]="guests"
        [aria-describedby]="guests.touched && guests.invalid ? 'guests-error' : undefined"
        (valueChange)="valueChange($event)"
      />
      @if (guests.touched && guests.invalid) {
        <p id="guests-error">Enter the number of guests.</p>
      }
    `,
  }),
  args: { labelText: 'Guests' },
};

/**
 * The built-in sizes, `sm`, `md` (the default) and `lg`: set one with `size`, for every
 * component of a section with the shared `provideKawaiDefaults({ size })` key, or add your own
 * in `numberStepper.sizes`. `sm` may be smaller than the 24px pointer target WCAG 2.5.8 asks for.
 */
export const Sizes: Story = {
  // `sm` is below the 24px target on purpose: `test:a11y` skips that one rule here.
  tags: ['small-targets'],
  render: (args) => ({
    props: { ...args, values: { sm: 4, md: 4, lg: 4 } },
    template: `
      <div id="sizes" style="display: grid; gap: 1rem">
        <kawai-number-stepper id="size-sm" size="sm" label="Small" [value]="values.sm" (valueChange)="values.sm = $event; valueChange($event)" />
        <kawai-number-stepper id="size-md" size="md" label="Medium" [value]="values.md" (valueChange)="values.md = $event; valueChange($event)" />
        <kawai-number-stepper id="size-lg" size="lg" label="Large" [value]="values.lg" (valueChange)="values.lg = $event; valueChange($event)" />
      </div>
    `,
  }),
};

/**
 * `motion: 'expressive'`: after − or + (or an arrow key) the old value rolls out and the new one
 * rolls in, up when it grows; typing never rolls. The signs shrink a little while pressed.
 */
export const Motion: Story = {
  render: (args) => ({
    props: { ...args, values: { subtle: 4, expressive: 4 } },
    template: `
      <div style="display: grid; gap: 1rem">
        <kawai-number-stepper id="motion-subtle" motion="subtle" label="Subtle" [value]="values.subtle" (valueChange)="values.subtle = $event; valueChange($event)" />
        <kawai-number-stepper id="motion-expressive" motion="expressive" label="Expressive" [value]="values.expressive" (valueChange)="values.expressive = $event; valueChange($event)" />
      </div>
    `,
  }),
};

/**
 * `haptics`: what the user feels on a phone. Here a function that says what it was given: `step`,
 * and `limit` at `min` and `max`. Never while typing. With `true` Chrome on Android vibrates for
 * 24 ms. Off by default: switch it on for every control with the shared
 * `provideKawaiDefaults({ haptics })` key.
 */
export const Haptics: Story = hapticsStory({
  template: '<kawai-number-stepper label="Rooms" [min]="0" [max]="5" [haptics]="play" />',
});
