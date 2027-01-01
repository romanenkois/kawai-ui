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
  KawaiButtonComponent,
  KawaiTextFieldComponent,
  type KawaiTextFieldCounter,
  type KawaiTextFieldMaxLengthBehavior,
  type KawaiTextFieldMessagePosition,
  type KawaiTextFieldOverflowMode,
  KawaiTextFieldPrefixDirective,
  KawaiTextFieldSuffixDirective,
  type KawaiTextFieldType,
  provideKawaiDefaults,
} from '../../src/public-api';
import { glassBackdrop, raisedStory, strongGlassStory } from '../shared/glass-backdrop';
import {
  LABEL_ARGS,
  LABEL_ARG_TYPES,
  type LabelArgs,
  labelOptions,
} from '../shared/label-controls';

interface Args extends LabelArgs {
  value: string;
  type: KawaiTextFieldType;
  placeholder: string;
  hint: string;
  hintPosition: KawaiTextFieldMessagePosition;
  error: string;
  errorPosition: KawaiTextFieldMessagePosition;
  overflowMode: KawaiTextFieldOverflowMode;
  minLines: number;
  maxLines: number | null;
  lineBreaks: boolean;
  maxLength: number | undefined;
  maxLengthBehavior: KawaiTextFieldMaxLengthBehavior;
  counter: KawaiTextFieldCounter | null;
  clearButton: boolean;
  passwordButton: boolean;
  autocomplete: string;
  required: boolean;
  readonly: boolean;
  disabled: boolean;
  /** Story only: `--kawai-comp-text-field-label-width`. */
  labelWidth: string;
  valueChange: (value: string) => void;
}

const LONG_TEXT =
  'The save from the long evening when the northern harbour finally opened to trade again';
const LONG_ERROR =
  'There is no tile with this id. Tile ids are two digits, a dash and two letters, like 07-mb.';
const SEARCH_ICON = `
  <svg aria-hidden="true" focusable="false" viewBox="0 0 16 16" width="1em" height="1em"
    fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round">
    <circle cx="7" cy="7" r="4.5" /><path d="M10.5 10.5l3 3" />
  </svg>`;
const LOCK_ICON = `
  <svg aria-hidden="true" focusable="false" viewBox="0 0 16 16" width="1em" height="1em"
    fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round">
    <rect x="3" y="7" width="10" height="6.5" rx="1" /><path d="M5 7V5a3 3 0 0 1 6 0v2" />
  </svg>`;

/** The field with every control bound, around `content` (its templates). */
const field = (content = ''): string => `
  <kawai-text-field
    [style.--kawai-comp-text-field-label-width]="labelWidth || null"
    [label]="label"
    [value]="value"
    [type]="type"
    [placeholder]="placeholder || undefined"
    [hint]="hint"
    [hintPosition]="hintPosition"
    [error]="error"
    [errorPosition]="errorPosition"
    [overflow]="overflow"
    [lineBreaks]="lineBreaks"
    [maxLength]="maxLength"
    [maxLengthBehavior]="maxLengthBehavior"
    [counter]="counter"
    [clearButton]="clearButton"
    [passwordButton]="passwordButton"
    [autocomplete]="autocomplete || undefined"
    [required]="required"
    [readonly]="readonly"
    [disabled]="disabled"
    (valueChange)="value = $event; valueChange($event)"
  >${content}</kawai-text-field>`;

const props = (args: Args): Record<string, unknown> => ({
  ...args,
  label: labelOptions(args),
  overflow: { mode: args.overflowMode, minLines: args.minLines, maxLines: args.maxLines },
});

/** The same field with templates inside. */
const withTemplates =
  (content: string): Story['render'] =>
  (args) => ({ props: props(args), template: field(content) });

const meta: Meta<Args> = {
  title: 'Components/Text field',
  component: KawaiTextFieldComponent,
  decorators: [
    moduleMetadata({
      imports: [KawaiButtonComponent, KawaiTextFieldPrefixDirective, KawaiTextFieldSuffixDirective],
    }),
    componentWrapperDecorator((story) => `<div style="max-inline-size: 20rem">${story}</div>`),
  ],
  args: {
    ...LABEL_ARGS,
    labelText: 'Save name',
    value: '',
    type: 'text',
    placeholder: '',
    hint: '',
    hintPosition: 'border',
    error: '',
    errorPosition: 'border',
    overflowMode: 'scroll',
    minLines: 1,
    maxLines: null,
    lineBreaks: false,
    maxLength: undefined,
    maxLengthBehavior: 'allow',
    counter: 0,
    clearButton: false,
    passwordButton: true,
    autocomplete: '',
    required: false,
    readonly: false,
    disabled: false,
    labelWidth: '',
    valueChange: fn(),
  },
  argTypes: {
    ...LABEL_ARG_TYPES,
    value: { description: '`value`: the text. Two-way: `[(value)]`.' },
    type: {
      description: '`type`: the native type. Only `text` can grow.',
      control: 'select',
      options: ['text', 'password', 'email', 'url', 'tel', 'search'],
    },
    placeholder: { description: '`placeholder`. Gone once typing starts: help goes in `hint`.' },
    hint: { description: '`hint`: short help for filling the field in.' },
    hintPosition: {
      description: '`hintPosition`: in the bottom border (one line) or below the box.',
      control: 'inline-radio',
      options: ['border', 'below'],
    },
    error: { description: "`error`: the app's error text. Makes the field invalid by itself." },
    errorPosition: {
      description:
        '`errorPosition`: in the bottom border, in place of a hint there, or below the box.',
      control: 'inline-radio',
      options: ['border', 'below'],
    },
    overflowMode: {
      description: '`overflow.mode`, or `overflow` as a shorthand: scroll sideways, or grow.',
      control: 'inline-radio',
      options: ['scroll', 'grow'],
    },
    minLines: { description: '`overflow.minLines`: height of an empty growing field.' },
    maxLines: {
      description: '`overflow.maxLines`: then it scrolls up and down. `null`: no limit.',
      control: 'number',
    },
    lineBreaks: { description: '`lineBreaks`: Enter starts a new line (a text area).' },
    maxLength: { description: '`maxLength`: the most characters.', control: 'number' },
    maxLengthBehavior: {
      description: '`maxLengthBehavior`: go over and be invalid, or stop typing.',
      control: 'inline-radio',
      options: ['allow', 'stop'],
    },
    counter: {
      description:
        '`counter`: shows after this many characters, or a share of the limit (`75%`). `0`: always; `null`: never.',
      control: 'select',
      options: [0, 10, '75%', null],
    },
    clearButton: { description: '`clearButton`: shown while there is text to clear.' },
    passwordButton: { description: '`passwordButton`: show/hide, with `type="password"`.' },
    autocomplete: { description: '`autocomplete`: set it on passwords.' },
    required: {
      description: '`required`: `*` after the label, and screen readers say "required".',
    },
    readonly: { description: "`readonly`: can't be edited, but doesn't look disabled." },
    disabled: { description: "`disabled`: can't be edited, looks faded, stays focusable." },
    labelWidth: {
      description:
        'Story only: `--kawai-comp-text-field-label-width`, e.g. `6rem`, for `label.position: start`. Empty keeps the default (fits the text).',
    },
  },
  render: (args) => ({ props: props(args), template: field() }),
};
export default meta;
type Story = StoryObj<Args>;

export const Default: Story = { tags: ['screenshot'] };

/**
 * `look="glass"`: a frosted, see-through field for a form over an image or a busy background. The
 * texts in its border (label, hint, counter, error) get the same tint and blur, so they read as
 * inside the field; the labels here sit in the border too. Usable with a hint and counter, with an
 * error, read-only and disabled.
 */
export const Glass: Story = {
  // See-through glass may lose text contrast: `test:a11y` skips that one rule here.
  tags: ['screenshot', 'clear-glass'],
  decorators: [glassBackdrop],
  render: () => ({
    template: `
      <div style="display: grid; gap: 1.5rem; justify-self: stretch">
        <kawai-text-field
          id="glass-field"
          look="glass"
          [label]="{ text: 'Tile', position: 'border' }"
          value="07-mb"
          hint="For example 07-mb"
          [maxLength]="10"
        />
        <kawai-text-field
          id="glass-field-error"
          look="glass"
          [label]="{ text: 'Go to tile', position: 'border' }"
          value="99-xx"
          error="No tile 99-xx on this map"
        />
        <kawai-text-field id="glass-field-readonly" look="glass" [label]="{ text: 'Map', position: 'border' }" value="Harbour" readonly />
        <kawai-text-field id="glass-field-disabled" look="glass" [label]="{ text: 'Seed', position: 'border' }" value="4127" disabled />
      </div>
    `,
  }),
};

/**
 * The same inside `kawai-contrast="strong"` (on `<html>` or any element): nearly opaque glass, whose
 * text keeps 4.5:1 and whose control borders 3:1 over any backdrop.
 */
export const GlassStrong: Story = strongGlassStory(Glass);

/**
 * `look="raised"`: a soft shadow and no border; the texts in the border sit on a small patch of the
 * field. An error keeps its red border. Read-only and disabled ones lie flat.
 */
export const Raised: Story = { ...raisedStory(Glass), tags: ['screenshot'] };

/** The hint sits in the bottom border, on one line. */
export const Hint: Story = { args: { labelText: 'Go to tile', hint: 'For example 07-mb' } };

/** The error takes the hint's place in the border; screen readers still get both. */
export const Error: Story = {
  args: { ...Hint.args, value: '99-xx', error: 'There is no tile 99-xx' },
};

/**
 * Text too long for the border is cut off; a tooltip shows it in full on hover and while the
 * field has focus. The counter keeps its place.
 */
export const LongError: Story = {
  args: { ...Hint.args, value: '99-xx', error: LONG_ERROR, maxLength: 20 },
};

/** `hintPosition` and `errorPosition` `below`: both show under the box, and wrap. */
export const MessagesBelow: Story = {
  args: {
    ...Hint.args,
    value: '99-xx',
    error: LONG_ERROR,
    hintPosition: 'below',
    errorPosition: 'below',
  },
};

/** Nothing moves when an error appears: the space for it is always there. */
export const ErrorMovesNothing: Story = {
  render: () => ({
    template: `
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem">
        <kawai-text-field id="without-error" label="Seed" value="42" />
        <kawai-text-field id="with-error" label="Seed" value="42" error="Too short" />
      </div>
    `,
  }),
};

/** With a `maxLength`, a counter sits in the bottom border. */
export const Counter: Story = { args: { value: 'Harbour', maxLength: 20 } };

/** `counter="75%"`: only once three quarters of the limit are used. `[counter]="120"` counts. */
export const CounterNearLimit: Story = {
  args: { value: 'Northern harbour', maxLength: 20, counter: '75%' },
};

/** Going over the limit is allowed, and makes the field invalid. `maxLengthBehavior="stop"` stops it. */
export const TooLong: Story = {
  args: { value: 'Northern harbour, evening', maxLength: 20, error: 'This name is too long' },
};

/** The app's own templates inside the box: fixed parts of a value here. */
export const PrefixAndSuffix: Story = {
  tags: ['modes'],
  args: { labelText: 'Export to', value: 'maps/harbour' },
  render: withTemplates(`
    <ng-template kawaiTextFieldPrefix>https://</ng-template>
    <ng-template kawaiTextFieldSuffix>.json</ng-template>`),
};

/** A button in the suffix follows the field through the template's context. */
export const SuffixButton: Story = {
  args: { labelText: 'Seed', value: '8841' },
  render: withTemplates(`
    <ng-template kawaiTextFieldSuffix let-disabled="disabled">
      <kawai-button variant="tertiary" size="sm" [disabled]="disabled" (click)="value = '1309'"
        >Random</kawai-button
      >
    </ng-template>`),
};

/** A search box: the app's icon as prefix, the clear button, and a label only screen readers get. */
export const Search: Story = {
  args: {
    labelText: 'Search tiles',
    labelPosition: 'hidden',
    type: 'search',
    placeholder: 'Search tiles',
    value: 'harbour',
    clearButton: true,
  },
  render: withTemplates(`<ng-template kawaiTextFieldPrefix>${SEARCH_ICON}</ng-template>`),
};

/** The show/hide button comes with `type="password"`; the password hides again on submit. */
export const Password: Story = {
  args: {
    labelText: 'Password',
    type: 'password',
    value: 'correct horse',
    autocomplete: 'current-password',
  },
  render: withTemplates(`<ng-template kawaiTextFieldPrefix>${LOCK_ICON}</ng-template>`),
};

/**
 * By default, text wider than the box scrolls sideways. It fades at a side where it goes on,
 * except near the caret. `--kawai-comp-text-field-fade-size: 0px` turns the fade off.
 */
export const LongTextScrolls: Story = { args: { value: LONG_TEXT } };

/** `overflow="grow"`: it wraps and the field gets taller. Enter still submits the form. */
export const LongTextGrows: Story = {
  args: { value: LONG_TEXT, overflowMode: 'grow', clearButton: true },
  render: withTemplates(
    `<ng-template kawaiTextFieldPrefix><b id="grow-prefix">#</b></ng-template>`,
  ),
};

/** One line, scrolling or growing, is the same height; `maxLines` stops the growing. */
export const GrowingHeights: Story = {
  render: () => ({
    props: { long: `${LONG_TEXT}. ${LONG_TEXT}.` },
    template: `
      <div style="display: grid; gap: 0.5rem">
        <kawai-text-field id="one-scroll" label="Scrolls" value="One line" />
        <kawai-text-field id="one-grow" label="Grows" overflow="grow" value="One line" />
        <kawai-text-field
          id="max-lines"
          label="Grows to 3 lines"
          [overflow]="{ mode: 'grow', maxLines: 3 }"
          [value]="long"
        />
        <kawai-text-field
          id="below-max"
          label="Grows to 8 lines"
          [overflow]="{ mode: 'grow', maxLines: 8 }"
          [value]="long"
        />
        <kawai-text-field id="no-limit" label="Grows with the text" overflow="grow" [value]="long" />
      </div>
    `,
  }),
};

/**
 * A page's `text-transform` or word spacing doesn't reach the typed text, nor the hidden copy that
 * sets a growing field's height: both fields are equally tall.
 */
export const GrowingInStyledText: Story = {
  render: () => ({
    props: { long: LONG_TEXT },
    template: `
      <div style="display: grid; gap: 0.5rem">
        <kawai-text-field id="plain-text" label="Plain" overflow="grow" [value]="long" />
        <div style="text-transform: uppercase; word-spacing: 1em; text-indent: 4em">
          <kawai-text-field id="styled-text" label="Styled" overflow="grow" [value]="long" />
        </div>
      </div>
    `,
  }),
};

/** `lineBreaks`: Enter starts a new line. `minLines` sets the height of the empty field. */
export const Notes: Story = {
  name: 'Notes: several lines (text area)',
  args: {
    labelText: 'Notes',
    value: 'Harbour opens at dawn.\nBring timber.',
    lineBreaks: true,
    minLines: 3,
    maxLines: 8,
    maxLength: 200,
  },
};

/** Muted, and nothing changes the text; it stays focusable. */
export const Disabled: Story = {
  args: { value: 'Northern harbour', hint: 'Set by the server', disabled: true, clearButton: true },
};

/** Filled, with the text as usual. */
export const ReadOnly: Story = { args: { value: 'Northern harbour', readonly: true } };

/** Inside a `<fieldset disabled>` it looks like a `disabled` field (beside it). */
export const InDisabledFieldset: Story = {
  render: () => ({
    template: `
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 1rem; align-items: end">
        <fieldset disabled style="margin: 0; padding: 0; border: 0; min-inline-size: 0">
          <legend style="padding: 0">Game</legend>
          <kawai-text-field id="fieldset-field" label="Seed" value="42" />
        </fieldset>
        <kawai-text-field id="disabled-field" label="Seed" value="42" disabled />
      </div>
    `,
  }),
};

/** `label.position: 'start'`: level with the first line; messages stay in the box's column. */
export const LabelAtStart: Story = {
  tags: ['modes'],
  args: {
    labelPosition: 'start',
    labelWidth: '6rem',
    value: LONG_TEXT,
    overflowMode: 'grow',
    hint: 'Shown in the list of saves',
    hintPosition: 'below',
  },
};

/** `label.position: 'border'`: in the top border. Other controls treat it as `top`. */
export const LabelInBorder: Story = {
  args: { ...Hint.args, labelPosition: 'border', value: '07-mb', maxLength: 5 },
};

/** A long label in the border is cut off before the corner. */
export const LongLabelInBorder: Story = {
  args: { labelPosition: 'border', labelText: LONG_TEXT, value: '07-mb' },
};

/** `label.position: 'hidden'`: only screen readers get it, and no space is kept for it. */
export const HiddenLabel: Story = {
  args: { labelPosition: 'hidden', placeholder: 'Save name' },
};

/** App-wide: labels in the border, a clear button everywhere, errors below. */
export const AppDefaults: Story = {
  decorators: [
    applicationConfig({
      providers: [
        provideKawaiDefaults({
          label: { position: 'border' },
          textField: {
            clearButton: true,
            errorPosition: 'below',
            strings: { clear: '{label} leeren' },
          },
        }),
      ],
    }),
  ],
  render: () => ({
    template: `
      <kawai-text-field
        label="Spielstand"
        value="Hafen"
        hint="Zum Beispiel Hafen 2"
        error="Diesen Namen gibt es schon"
      />
    `,
  }),
};

/**
 * `required` puts a `*` after the label, in the border too. Change it, or turn it off, with the
 * label's `requiredMark`.
 */
export const Required: Story = {
  args: { required: true, labelPosition: 'border' },
};

/**
 * In a reactive form, which sets `disabled`, `required`, `invalid` and `touched` but has no error
 * texts, so the app binds `error`. With Signal Forms (`[formField]`) the schema's `message` shows
 * by itself. Empty the field and leave it to see the error.
 */
export const InForm: Story = {
  decorators: [moduleMetadata({ imports: [ReactiveFormsModule] })],
  render: () => ({
    props: {
      // The form knows the control is required only from this exact function, unwrapped.
      // eslint-disable-next-line @typescript-eslint/unbound-method
      name: new FormControl<string>('Harbour', Validators.required),
    },
    template: `
      <kawai-text-field
        label="Save name"
        clearButton
        [formControl]="name"
        [error]="name.touched && name.invalid ? 'Give the save a name' : undefined"
      />
    `,
  }),
};

/**
 * The built-in sizes, `sm`, `md` (the default) and `lg`: set one with `size`, for every
 * component of a section with the shared `provideKawaiDefaults({ size })` key, or add your own
 * in `textField.sizes`.
 */
export const Sizes: Story = {
  render: (args) => ({
    props: { ...args, values: { sm: 'Tundra', md: 'Tundra', lg: 'Tundra' } },
    template: `
      <div id="sizes" style="display: grid; gap: 1rem">
        <kawai-text-field id="size-sm" size="sm" label="Small" [value]="values.sm" (valueChange)="values.sm = $event; valueChange($event)" />
        <kawai-text-field id="size-md" size="md" label="Medium" [value]="values.md" (valueChange)="values.md = $event; valueChange($event)" />
        <kawai-text-field id="size-lg" size="lg" label="Large" [value]="values.lg" (valueChange)="values.lg = $event; valueChange($event)" />
      </div>
    `,
  }),
};

/**
 * `motion: 'expressive'`: a hint or error that appears later fades and slides in, and the clear
 * button fades in and out as the text fills and empties. Type, then empty the field.
 */
export const Motion: Story = {
  render: (args) => ({
    props: { ...args, values: { subtle: '', expressive: '' } },
    template: `
      <div style="display: grid; gap: 1rem">
        <kawai-text-field id="motion-subtle" motion="subtle" label="Subtle" clearButton [value]="values.subtle" [error]="values.subtle.length > 5 ? 'At most 5 letters' : undefined" (valueChange)="values.subtle = $event; valueChange($event)" />
        <kawai-text-field id="motion-expressive" motion="expressive" label="Expressive" clearButton [value]="values.expressive" [error]="values.expressive.length > 5 ? 'At most 5 letters' : undefined" (valueChange)="values.expressive = $event; valueChange($event)" />
      </div>
    `,
  }),
};
