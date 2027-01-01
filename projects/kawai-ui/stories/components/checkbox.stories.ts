import {
  type Meta,
  type StoryObj,
  applicationConfig,
  componentWrapperDecorator,
  moduleMetadata,
} from '@storybook/angular';
import { fn } from 'storybook/test';

import {
  KawaiCheckboxComponent,
  KawaiCheckboxMarkDirective,
  type KawaiCheckboxReadonlyStyle,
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
  value: boolean;
  indeterminate: boolean;
  hint: string;
  error: string;
  required: boolean;
  invalid: boolean;
  disabled: boolean;
  readonly: boolean;
  readonlyStyle: KawaiCheckboxReadonlyStyle;
  /** Story only: `--kawai-comp-checkbox-label-width`. */
  labelWidth: string;
  valueChange: (value: boolean) => void;
  indeterminateChange: (indeterminate: boolean) => void;
}

/** A row of the list stories. */
interface Row {
  name: string;
  chosen: boolean;
  disabled?: boolean;
}

/** The list stories' own state and handlers, as an app would write them with signals. */
interface ListProps {
  rows: Row[];
  all: () => boolean;
  some: () => boolean;
  chooseAll: (chosen: boolean) => void;
}

function listProps(rows: Row[]): ListProps {
  const choosable = rows.filter((row) => !row.disabled);
  return {
    rows: rows,
    // `every()` is `true` for an empty list, so ask for at least one row.
    all: () => choosable.length > 0 && choosable.every((row) => row.chosen),
    some: () => rows.some((row) => row.chosen) && !rows.every((row) => row.chosen),
    chooseAll: (chosen): void => {
      for (const row of rows) {
        row.chosen = row.disabled ? row.chosen : chosen;
      }
    },
  };
}

const LONG_LABEL = 'I accept the terms of use and the privacy policy of this service';

const meta: Meta<Args> = {
  title: 'Components/Checkbox',
  component: KawaiCheckboxComponent,
  decorators: [
    componentWrapperDecorator((story) => `<div style="max-inline-size: 16rem">${story}</div>`),
  ],
  args: {
    ...LABEL_ARGS,
    labelText: 'Show clouds',
    labelPosition: 'end',
    value: false,
    indeterminate: false,
    hint: '',
    error: '',
    required: false,
    invalid: false,
    disabled: false,
    readonly: false,
    readonlyStyle: 'locked',
    labelWidth: '',
    valueChange: fn(),
    indeterminateChange: fn(),
  },
  argTypes: {
    ...LABEL_ARG_TYPES,
    value: { description: '`value`: on or off. Two-way.' },
    indeterminate: {
      description:
        '`indeterminate`: a dash for "some chosen", over `value`. A click clears it and toggles `value`.',
    },
    hint: { description: '`hint`: short help under the label.' },
    error: { description: "`error`: the app's error text. Makes the checkbox invalid." },
    required: {
      description: '`required`: `*` after the label, and screen readers say "required".',
    },
    invalid: { description: '`invalid`: the box gets the error border, once `touched`.' },
    disabled: {
      description:
        '`disabled`: faded; nothing toggles it, but it stays focusable (`aria-disabled`).',
    },
    readonly: {
      description:
        '`readonly`: looks as `readonlyStyle` says; nothing toggles it, but it stays focusable.',
    },
    readonlyStyle: {
      description:
        '`readonlyStyle`: how read-only stands apart. `locked`: flat gray, with no outline. `hollow`: no fill, dashed while empty.',
      control: 'inline-radio',
      options: ['locked', 'hollow'],
    },
    labelWidth: {
      description:
        'Story only: `--kawai-comp-checkbox-label-width`, e.g. `6rem`, for `label.position: start`. Empty keeps the default (fits the text).',
    },
  },
  // The parent owns the state; this story stores each emitted value, like an app would.
  render: (args) => ({
    props: { ...args, label: labelOptions(args) },
    template: `
      <kawai-checkbox
        [style.--kawai-comp-checkbox-label-width]="labelWidth || null"
        [label]="label"
        [value]="value"
        [indeterminate]="indeterminate"
        [hint]="hint || undefined"
        [error]="error || undefined"
        [required]="required"
        [invalid]="invalid"
        [disabled]="disabled"
        [readonly]="readonly"
        [readonlyStyle]="readonlyStyle"
        (valueChange)="value = $event; valueChange($event)"
        (indeterminateChange)="indeterminate = $event; indeterminateChange($event)"
      />
    `,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Default: Story = { tags: ['modes'] };

/** Empty, on and "some chosen", usable and invalid. */
export const States: Story = {
  tags: ['modes', 'screenshot'],
  render: () => ({
    template: `
      <div style="display: grid; gap: 0.5rem">
        <kawai-checkbox id="state-off" label="Off" />
        <kawai-checkbox id="state-on" label="On" [value]="true" />
        <kawai-checkbox id="state-some" label="Some chosen" [indeterminate]="true" />
        <kawai-checkbox id="state-invalid" label="Invalid" invalid />
      </div>
    `,
  }),
};

/** States together: an invalid box keeps its border when on, unless it is disabled too. */
export const CombinedStates: Story = {
  render: () => ({
    template: `
      <div style="display: grid; gap: 0.5rem">
        <kawai-checkbox id="combined-invalid" label="Invalid" invalid />
        <kawai-checkbox id="combined-invalid-on" label="Invalid, on" invalid [value]="true" />
        <kawai-checkbox
          id="combined-invalid-readonly"
          label="Invalid, read-only, on"
          invalid
          readonly
          [value]="true"
        />
        <kawai-checkbox
          id="combined-all"
          label="Invalid, read-only, disabled, on"
          invalid
          readonly
          disabled
          [value]="true"
        />
        <kawai-checkbox id="combined-disabled-on" label="Disabled, on" disabled [value]="true" />
      </div>
    `,
  }),
};

/** A variant's own look for an invalid box: here a shadow, drawn while the box is empty. */
export const ErrorLooks: Story = {
  decorators: [
    applicationConfig({
      providers: [
        provideKawaiDefaults({
          looks: {
            plain: {
              checkbox: {
                primary: {
                  box: {
                    shadow: 'var(--kawai-sys-shadow-raised)',
                    error: { shadow: '0 0 0 3px var(--kawai-sys-color-danger)' },
                  },
                },
              },
            },
          },
        }),
      ],
    }),
  ],
  render: () => ({
    template: `
      <div style="display: grid; gap: 0.5rem; padding: 0.25rem">
        <kawai-checkbox id="looks-off" label="Off" />
        <kawai-checkbox id="looks-invalid" label="Invalid" invalid />
        <kawai-checkbox id="looks-invalid-on" label="Invalid, on" invalid [value]="true" />
      </div>
    `,
  }),
};

/** `indeterminate`: a dash for "some chosen". A click clears it and toggles the `value` under it. */
export const Indeterminate: Story = {
  args: { labelText: 'All layers', indeterminate: true },
};

/**
 * A box over a list: `[value]` is "every row that can be chosen is", `[indeterminate]` "some rows
 * are chosen, not every one". Forest can't be chosen, so after choosing all the dash comes back; the
 * next click clears the rest.
 */
export const SelectAll: Story = {
  render: () => ({
    props: listProps([
      { name: 'Ocean', chosen: true },
      { name: 'Desert', chosen: false },
      { name: 'Forest', chosen: false, disabled: true },
    ]),
    template: `
      <div style="display: grid; gap: 0.5rem">
        <kawai-checkbox
          id="all"
          label="All biomes"
          [value]="all()"
          [indeterminate]="some()"
          (valueChange)="chooseAll($event)"
        />
        <div role="group" aria-label="Biomes" style="display: grid; gap: 0.5rem; padding-inline-start: 1.75rem">
          @for (row of rows; track row.name) {
            <kawai-checkbox [label]="row.name" [(value)]="row.chosen" [disabled]="!!row.disabled" />
          }
        </div>
      </div>
    `,
  }),
};

/**
 * A label wider than the component is cut off, with the full text in a tooltip. `truncate: false`
 * wraps it, the box on its first line: for a sentence the user agrees to.
 */
export const LongLabel: Story = {
  tags: ['modes'],
  render: () => ({
    props: { text: LONG_LABEL, wrapping: { text: LONG_LABEL, truncate: false } },
    template: `
      <div style="display: grid; gap: 1rem">
        <kawai-checkbox id="long-cut" [label]="text" />
        <kawai-checkbox id="long-wrapped" [label]="wrapping" />
      </div>
    `,
  }),
};

/**
 * A link goes beside the checkbox, in your own text: screen readers don't say that a label holds
 * one, and a click on the label would toggle.
 */
export const LinkBeside: Story = {
  render: () => ({
    template: `
      <div style="display: grid; gap: 0.25rem">
        <kawai-checkbox label="I accept the terms of use" />
        <a
          href="#terms"
          style="padding-inline-start: 1.75rem; color: var(--kawai-sys-color-primary-text);
            font-size: var(--kawai-sys-font-size-md)"
        >Read the terms of use</a>
      </div>
    `,
  }),
};

/** `label.position: 'hidden'`: only screen readers get the label, and no space is kept for it. */
export const HiddenLabel: Story = { args: { labelPosition: 'hidden' } };

/**
 * Bare boxes in a table, each named after its row. The box for all rows is above the table: in a
 * header cell it would name the column for screen readers.
 */
export const InTable: Story = {
  render: () => ({
    props: listProps([
      { name: 'Ocean', chosen: true },
      { name: 'Desert', chosen: false },
    ]),
    template: `
      <kawai-checkbox
        size="sm"
        label="All"
        [value]="all()"
        [indeterminate]="some()"
        (valueChange)="chooseAll($event)"
      />
      <table
        style="margin-block-start: 0.5rem; border-spacing: 0 0.25rem; color: var(--kawai-sys-color-text);
          font-size: var(--kawai-sys-font-size-md); text-align: start"
      >
        <thead>
          <tr><td></td><th scope="col">Biome</th></tr>
        </thead>
        <tbody>
          @for (row of rows; track row.name) {
            <tr>
              <td style="padding-inline-end: 0.5rem">
                <kawai-checkbox
                  [label]="{ text: 'Select ' + row.name, position: 'hidden' }"
                  [(value)]="row.chosen"
                />
              </td>
              <td>{{ row.name }}</td>
            </tr>
          }
        </tbody>
      </table>
    `,
  }),
  tags: ['small-targets'],
};

/** `required`, with a `hint` under the label. */
export const Required: Story = {
  args: { labelText: 'I accept the terms', required: true, hint: 'You can withdraw this later' },
};

/** `error` under the label, above the hint, and the box in the error color. */
export const WithError: Story = {
  tags: ['screenshot'],
  args: {
    labelText: 'I accept the terms',
    required: true,
    hint: 'You can withdraw this later',
    error: 'Accept the terms of use to create your account',
  },
};

/** `disabled`: faded, in every state. They stay focusable, and nothing toggles them. */
export const Disabled: Story = {
  render: () => ({
    template: `
      <div style="display: grid; gap: 0.5rem">
        <kawai-checkbox id="disabled-off" label="Off" disabled />
        <kawai-checkbox id="disabled-on" label="On" disabled [value]="true" />
        <kawai-checkbox id="disabled-some" label="Some chosen" disabled [indeterminate]="true" />
      </div>
    `,
  }),
};

/** Inside a `<fieldset disabled>` it looks like a `disabled` checkbox (under it). */
export const InDisabledFieldset: Story = {
  render: () => ({
    template: `
      <div style="display: grid; gap: 0.5rem">
        <fieldset disabled style="margin: 0; padding: 0; border: 0">
          <legend style="padding: 0">Debug</legend>
          <kawai-checkbox id="fieldset-checkbox" label="Grid" [value]="true" />
        </fieldset>
        <kawai-checkbox id="disabled-checkbox" label="Grid" [value]="true" disabled />
      </div>
    `,
  }),
};

/**
 * `readonly`, beside checkboxes that can be used. `readonlyStyle: 'locked'` (the
 * default): a flat gray box with no outline, its mark in the text color.
 */
export const ReadOnly: Story = {
  tags: ['screenshot'],
  render: () => ({
    template: `
      <div style="display: grid; grid-template-columns: repeat(2, max-content); gap: 0.5rem 1.5rem">
        <kawai-checkbox id="editable-off" label="Off" />
        <kawai-checkbox id="editable-on" label="On" [value]="true" />
        <kawai-checkbox id="readonly-off" label="Read-only" readonly />
        <kawai-checkbox id="readonly-on" label="Read-only" readonly [value]="true" />
      </div>
    `,
  }),
};

/** `readonlyStyle: 'hollow'`: no fill, the mark and outline in the checked color, dashed while empty. */
export const ReadOnlyHollow: Story = {
  render: () => ({
    template: `
      <div style="display: grid; grid-template-columns: repeat(2, max-content); gap: 0.5rem 1.5rem">
        <kawai-checkbox id="hollow-off" label="Off" readonlyStyle="hollow" readonly />
        <kawai-checkbox id="hollow-on" label="On" readonlyStyle="hollow" readonly [value]="true" />
        <kawai-checkbox id="hollow-raised-off" look="raised" label="Off, raised" readonlyStyle="hollow" readonly />
        <kawai-checkbox id="hollow-raised-on" look="raised" label="On, raised" readonlyStyle="hollow" readonly [value]="true" />
      </div>
    `,
  }),
};

/** `size`: boxes of 16, 20 (the default) and 24px. `sm` is under the 24px pointer target on purpose. */
export const Sizes: Story = {
  tags: ['small-targets', 'screenshot'],
  render: () => ({
    template: `
      <div id="sizes" style="display: grid; gap: 1rem">
        <kawai-checkbox id="size-sm" label="Small" size="sm" hint="A hint" [value]="true" />
        <kawai-checkbox id="size-md" label="Medium" size="md" hint="A hint" [value]="true" />
        <kawai-checkbox id="size-lg" label="Large" size="lg" hint="A hint" [value]="true" />
      </div>
    `,
  }),
};

/**
 * `kawaiCheckboxMark` replaces the check and the dash, told which one it stands for. An icon takes
 * `1em` as its size. A round box needs only its radius token.
 */
export const Mark: Story = {
  decorators: [moduleMetadata({ imports: [KawaiCheckboxComponent, KawaiCheckboxMarkDirective] })],
  render: () => ({
    template: `
      <div style="display: grid; gap: 0.5rem">
        <kawai-checkbox label="Favourite" [value]="true">
          <ng-template kawaiCheckboxMark let-state>{{ state === 'checked' ? '★' : '☆' }}</ng-template>
        </kawai-checkbox>
        <kawai-checkbox id="mark-icon" label="Visited" [value]="true">
          <ng-template kawaiCheckboxMark>
            <svg viewBox="0 0 16 16" width="1em" height="1em" fill="currentColor" focusable="false">
              <circle cx="8" cy="8" r="5" />
            </svg>
          </ng-template>
        </kawai-checkbox>
        <kawai-checkbox label="Round" [value]="true" style="--kawai-comp-checkbox-box-radius: 50%" />
      </div>
    `,
  }),
};

/** `motion`: `subtle` fades colors, `expressive` also draws the mark and gives under a press. */
export const Motion: Story = {
  render: () => ({
    template: `
      <div style="display: grid; gap: 0.5rem">
        <kawai-checkbox id="motion-none" label="None" motion="none" />
        <kawai-checkbox id="motion-subtle" label="Subtle" motion="subtle" />
        <kawai-checkbox id="motion-expressive" label="Expressive" motion="expressive" />
      </div>
    `,
  }),
};

/** `label.position: 'top'`: above the box, like most other controls' labels. */
export const LabelOnTop: Story = {
  args: { labelPosition: 'top', hint: 'Drawn over the terrain' },
};

/** `label.position: 'start'` puts the label before the box, in the same line. */
export const LabelAtStart: Story = { tags: ['modes'], args: { labelPosition: 'start' } };

/** At the start, a fixed label width lines several controls up. */
export const LabelAtStartAligned: Story = {
  args: { labelPosition: 'start', labelWidth: '7rem', labelAlign: 'end' },
};

/**
 * `look="glass"`: a frosted, see-through box over an image or a busy background. On, it keeps its
 * solid primary fill. Visible labels would sit on the backdrop itself, so they are hidden here.
 */
export const Glass: Story = {
  // See-through glass may lose text contrast: `test:a11y` skips that one rule here.
  tags: ['screenshot', 'clear-glass'],
  decorators: [glassBackdrop],
  render: () => ({
    template: `
      <div style="display: grid; grid-template-columns: repeat(5, max-content); gap: 1rem">
        <kawai-checkbox id="glass-off" look="glass" [label]="{ text: 'Grid', position: 'hidden' }" />
        <kawai-checkbox
          id="glass-on"
          look="glass"
          [label]="{ text: 'Snap', position: 'hidden' }"
          [value]="true"
        />
        <kawai-checkbox
          id="glass-invalid"
          look="glass"
          [label]="{ text: 'Terms', position: 'hidden' }"
          invalid
        />
        <kawai-checkbox
          id="glass-readonly"
          look="glass"
          [label]="{ text: 'Rulers', position: 'hidden' }"
          readonly
          [value]="true"
        />
        <kawai-checkbox
          id="glass-disabled"
          look="glass"
          [label]="{ text: 'Guides', position: 'hidden' }"
          disabled
          [value]="true"
        />
      </div>
    `,
  }),
};

/**
 * The same inside `kawai-contrast="strong"` (on `<html>` or any element): the opaque glass level, whose
 * control borders keep 3:1 over any backdrop.
 */
export const GlassStrong: Story = strongGlassStory(Glass);

/** `look="raised"`: a box with a soft shadow and no border. Read-only and disabled ones lie flat. */
export const Raised: Story = { ...raisedStory(Glass), tags: ['screenshot'] };

/** App-wide defaults with `provideKawaiDefaults()`: large boxes with wrapping labels. */
export const AppDefaults: Story = {
  args: { labelText: LONG_LABEL },
  decorators: [
    applicationConfig({
      providers: [provideKawaiDefaults({ checkbox: { size: 'lg', label: { truncate: false } } })],
    }),
  ],
  render: (args) => ({
    props: args,
    template: `<kawai-checkbox [label]="labelText" [(value)]="value" />`,
  }),
};

/**
 * `haptics`: what the user feels on a phone. Here a function that says what it was given: `on` and
 * `off`. With `true` Chrome on Android vibrates for 24 ms. Off by default: switch it on for every
 * control with the shared `provideKawaiDefaults({ haptics })` key.
 */
export const Haptics: Story = hapticsStory({
  template: '<kawai-checkbox label="Clouds" [haptics]="play" />',
});
