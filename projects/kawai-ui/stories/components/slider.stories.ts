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
  type KawaiDeepPartial,
  KawaiSliderComponent,
  type KawaiSliderDisplayAlign,
  type KawaiSliderDisplayKind,
  type KawaiSliderDisplayOptions,
  type KawaiSliderDisplayPosition,
  type KawaiSliderEndLabels,
  type KawaiSliderFormat,
  KawaiSliderHandleDirective,
  type KawaiSliderHandleShape,
  type KawaiSliderOrientation,
  type KawaiSliderReadonlyStyle,
  type KawaiSliderTickOptions,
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
  value: number;
  min: number;
  max: number;
  step: number;
  /** `0` in the controls: left out (a tenth of the range). */
  largeStep: number;
  disabled: boolean;
  readonly: boolean;
  handle: KawaiSliderHandleShape;
  readonlyStyle: KawaiSliderReadonlyStyle;
  invalid: boolean;
  displayKind: KawaiSliderDisplayKind | 'none';
  displayPosition: KawaiSliderDisplayPosition;
  displayAlign: KawaiSliderDisplayAlign;
  tooltip: boolean;
  ticksAt: 'none' | 'steps' | 'ends and middle';
  ticksLabelled: boolean;
  tickMax: number;
  endLabels: KawaiSliderEndLabels | 'none';
  orientation: KawaiSliderOrientation;
  /** Story only: `--kawai-comp-slider-label-width`. */
  labelWidth: string;
  /** Story only: `--kawai-comp-slider-track-length`. */
  trackLength: string;
  valueChange: (value: number) => void;
  valueCommit: (value: number) => void;
}

/** Rebuilds `display` from the flattened controls. */
function displayOptions(args: Args): KawaiDeepPartial<KawaiSliderDisplayOptions> | null {
  if (args.displayKind === 'none') {
    return null;
  }
  return { kind: args.displayKind, position: args.displayPosition, align: args.displayAlign };
}

/** Rebuilds `ticks` from the flattened controls. */
function tickOptions(args: Args): KawaiDeepPartial<KawaiSliderTickOptions> | null {
  if (args.ticksAt === 'none') {
    return null;
  }
  const at = args.ticksAt === 'steps' ? 'steps' : [args.min, (args.min + args.max) / 2, args.max];
  return { at: at, labels: args.ticksLabelled, max: args.tickMax };
}

const meta: Meta<Args> = {
  title: 'Components/Slider',
  component: KawaiSliderComponent,
  decorators: [
    componentWrapperDecorator((story) => `<div style="max-inline-size: 24rem">${story}</div>`),
  ],
  args: {
    ...LABEL_ARGS,
    labelText: 'Volume',
    value: 40,
    min: 0,
    max: 100,
    step: 1,
    largeStep: 0,
    disabled: false,
    readonly: false,
    handle: 'circle',
    readonlyStyle: 'locked',
    invalid: false,
    displayKind: 'text',
    displayPosition: 'end',
    displayAlign: 'end',
    tooltip: false,
    ticksAt: 'none',
    ticksLabelled: false,
    tickMax: 25,
    endLabels: 'none',
    orientation: 'horizontal',
    labelWidth: '',
    trackLength: '',
    valueChange: fn(),
    valueCommit: fn(),
  },
  argTypes: {
    ...LABEL_ARG_TYPES,
    value: { description: '`value`: owned by the parent; changes live while dragging.' },
    min: { description: '`min`: the start of the track. Default `0`.' },
    max: { description: '`max`: the end of the track. Default `100`.' },
    step: { description: '`step`: the distance between values; decimals allowed. Default `1`.' },
    largeStep: {
      description:
        '`largeStep`: Page Up / Down and Shift+arrow. `0` here leaves it out: a tenth of the range.',
    },
    disabled: { description: '`disabled`: faded; focusable, but nothing changes the value.' },
    readonly: {
      description:
        '`readonly`: focusable, nothing changes the value; looks as `readonlyStyle` says.',
    },
    handle: {
      description:
        '`handle`: the shape. `triangle` and `pin` point at the line from above, `-opposite` from below. A template replaces it.',
      control: 'inline-radio',
      options: [
        'circle',
        'square',
        'bar',
        'diamond',
        'triangle',
        'triangle-opposite',
        'pin',
        'pin-opposite',
      ],
    },
    readonlyStyle: {
      description: '`readonlyStyle`: the read-only look.',
      control: 'inline-radio',
      options: ['locked', 'hollow', 'normal', 'track'],
    },
    invalid: { description: '`invalid`: screen readers say "invalid" (it is touched here).' },
    displayKind: {
      description: '`display.kind`, or `display` as a shorthand; `none` is `display: null`.',
      control: 'inline-radio',
      options: ['text', 'field', 'none'],
    },
    displayPosition: {
      description: '`display.position`: beside the track, or above or below it.',
      control: 'inline-radio',
      options: ['end', 'top', 'bottom'],
    },
    displayAlign: {
      description: '`display.align` within its area.',
      control: 'inline-radio',
      options: ['start', 'center', 'end'],
    },
    tooltip: {
      description: '`tooltip`: the value on the handle while dragging or keyboard-focused.',
    },
    ticksAt: {
      description: '`ticks.at`: every step, or chosen values; `none` is `ticks: null`.',
      control: 'inline-radio',
      options: ['none', 'steps', 'ends and middle'],
    },
    ticksLabelled: { description: '`ticks.labels`: the value under each mark.' },
    tickMax: { description: '`ticks.max`: at most this many marks for `steps`.' },
    endLabels: {
      description: '`endLabels`: `min` and `max` below or beside the ends; `none` is `null`.',
      control: 'inline-radio',
      options: ['none', 'below', 'beside'],
    },
    orientation: {
      description: '`orientation`: a row, or a column with `min` at the bottom.',
      control: 'inline-radio',
      options: ['horizontal', 'vertical'],
    },
    labelWidth: {
      description:
        'Story only: `--kawai-comp-slider-label-width`, e.g. `6rem`, for `label.position: start`.',
    },
    trackLength: {
      description:
        'Story only: `--kawai-comp-slider-track-length`, the vertical height, e.g. `8rem`.',
    },
  },
  // The parent owns `value`; this story stores each emitted value, like an app would.
  render: (args) => ({
    props: {
      ...args,
      label: labelOptions(args),
      displayArg: displayOptions(args),
      ticksArg: tickOptions(args),
      endLabelsArg: args.endLabels === 'none' ? null : args.endLabels,
    },
    template: `
      <kawai-slider
        [style.--kawai-comp-slider-label-width]="labelWidth || null"
        [style.--kawai-comp-slider-track-length]="trackLength || null"
        [label]="label"
        [value]="value"
        [min]="min"
        [max]="max"
        [step]="step"
        [largeStep]="largeStep || undefined"
        [disabled]="disabled"
        [readonly]="readonly"
        [handle]="handle"
        [readonlyStyle]="readonlyStyle"
        [invalid]="invalid"
        [display]="displayArg"
        [tooltip]="tooltip"
        [ticks]="ticksArg"
        [endLabels]="endLabelsArg"
        [orientation]="orientation"
        (valueChange)="value = $event; valueChange($event)"
        (valueCommit)="valueCommit($event)"
      />
    `,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Default: Story = { tags: ['modes', 'screenshot'] };

/**
 * Decimals with a `format`: every value shown or heard reads "1.25×". `valueCommit` (in the
 * Actions panel) fires only once the handle is let go, for work too slow to redo on every move.
 */
export const DecimalsWithFormat: Story = {
  args: { labelText: 'Split distance', value: 1.5, min: 1, max: 3, step: 0.05, tooltip: true },
  render: (args) => ({
    props: {
      ...args,
      label: labelOptions(args),
      format: ((value: number): string => `${value.toFixed(2)}×`) satisfies KawaiSliderFormat,
    },
    template: `
      <kawai-slider
        id="decimals"
        [label]="label"
        [value]="value"
        [min]="min"
        [max]="max"
        [step]="step"
        [format]="format"
        [tooltip]="tooltip"
        (valueChange)="value = $event; valueChange($event)"
        (valueCommit)="valueCommit($event)"
      />
    `,
  }),
};

/**
 * `look="glass"`: the primary fill and handle on a frosted, see-through track, for a slider over an
 * image or a busy background; the value tooltip is glass too (focus a handle with Tab to see it).
 * Usable, read-only and disabled. The label and display would sit on the backdrop itself, so they
 * are left out here.
 */
export const Glass: Story = {
  // See-through glass may lose text contrast: `test:a11y` skips that one rule here.
  tags: ['screenshot', 'clear-glass'],
  decorators: [glassBackdrop],
  render: () => ({
    template: `
      <div style="display: grid; gap: 1rem; inline-size: 20rem">
        <kawai-slider
          id="glass-slider"
          look="glass"
          [label]="{ text: 'Volume', position: 'hidden' }"
          [value]="40"
          [display]="null"
          tooltip
        />
        <kawai-slider
          id="glass-slider-readonly"
          look="glass"
          [label]="{ text: 'Balance', position: 'hidden' }"
          [value]="60"
          [display]="null"
          readonly
        />
        <kawai-slider
          id="glass-slider-disabled"
          look="glass"
          [label]="{ text: 'Bass', position: 'hidden' }"
          [value]="30"
          [display]="null"
          disabled
        />
      </div>
    `,
  }),
};

/**
 * The same inside `kawai-contrast="strong"` (on `<html>` or any element): nearly opaque glass, whose
 * text keeps 4.5:1 and whose control borders 3:1 over any backdrop.
 */
export const GlassStrong: Story = strongGlassStory(Glass);

/** `look="raised"`: the handle gets a soft shadow; the track stays as in `plain`. */
export const Raised: Story = { ...raisedStory(Glass), tags: ['screenshot'] };

/** `display: 'field'`: type an exact number; it applies once the field is left or on Enter. */
export const TypedField: Story = {
  args: { labelText: 'Cache budget', value: 64, min: 16, max: 512, step: 16, displayKind: 'field' },
};

/** The display above the track, at its start. */
export const DisplayOnTop: Story = {
  args: { displayPosition: 'top', displayAlign: 'start' },
};

/** The field below the track, centred. */
export const FieldBelow: Story = {
  args: { displayKind: 'field', displayPosition: 'bottom', displayAlign: 'center' },
};

/** `display: null`: no value next to the track. */
export const NoDisplay: Story = { args: { displayKind: 'none' } };

/**
 * The readout keeps the space of the wider end, so the track doesn't move while dragging. The
 * ids are measured by `test:styles`.
 */
export const StableReadout: Story = {
  render: () => ({
    template: `
      <div style="display: grid; gap: 1rem">
        <kawai-slider id="readout-low" label="Low" [value]="1" />
        <kawai-slider id="readout-high" label="High" [value]="100" />
      </div>
    `,
  }),
};

/** `tooltip`: the value above the handle while dragging, or while focused from the keyboard. */
export const Tooltip: Story = { args: { tooltip: true, displayKind: 'none' } };

/** `ticks: 'steps'`: a mark at every step. */
export const TickSteps: Story = {
  args: { labelText: 'Rank', value: 3, max: 8, ticksAt: 'steps', ticksLabelled: true },
};

/** `ticks: 'steps'` with a small step: thinned evenly to `ticks.max` marks. */
export const TicksThinned: Story = {
  args: { ticksAt: 'steps', tickMax: 11 },
};

/** `ticks: [0, 50, 100]` with labels. */
export const TickValues: Story = {
  args: { ticksAt: 'ends and middle', ticksLabelled: true },
};

/** `endLabels: 'below'`: `min` and `max` under the track's ends. */
export const EndLabelsBelow: Story = { args: { endLabels: 'below' } };

/** `endLabels: 'beside'`: `min` and `max` before and after the track. */
export const EndLabelsBeside: Story = { args: { endLabels: 'beside' } };

/** `readonlyStyle: 'locked'` (the default): gray, and the handle without its ring. */
export const ReadOnly: Story = { args: { readonly: true } };

/** `readonlyStyle: 'hollow'`: the fill and handle only outlined. */
export const ReadOnlyHollow: Story = { args: { readonly: true, readonlyStyle: 'hollow' } };

/** `readonlyStyle: 'normal'`: read-only, with the usual look. */
export const ReadOnlyNormal: Story = { args: { readonly: true, readonlyStyle: 'normal' } };

/** `readonlyStyle: 'track'`: the fill without a handle. */
export const ReadOnlyTrack: Story = { args: { readonly: true, readonlyStyle: 'track' } };

/** `hollow` with ticks: the marks over the outlined fill take the outline's color. */
export const ReadOnlyTicks: Story = {
  args: {
    labelText: 'Rank',
    value: 3,
    max: 8,
    readonly: true,
    readonlyStyle: 'hollow',
    ticksAt: 'steps',
  },
};

export const Disabled: Story = { args: { disabled: true } };

/** Inside a `<fieldset disabled>` it looks like a `disabled` slider (below it). */
export const InDisabledFieldset: Story = {
  render: () => ({
    template: `
      <fieldset disabled style="margin: 0; padding: 0; border: 0">
        <legend style="padding: 0">Audio</legend>
        <kawai-slider id="fieldset-slider" label="Volume" [value]="40" />
      </fieldset>
      <kawai-slider id="disabled-slider" label="Volume" [value]="40" disabled />
    `,
  }),
};

/** `invalid` while touched: screen readers say "invalid". */
export const Invalid: Story = { args: { invalid: true } };

/** `orientation: 'vertical'`: a column, `min` at the bottom, the display beside it. */
export const Vertical: Story = {
  args: { orientation: 'vertical', tooltip: true, ticksAt: 'ends and middle', ticksLabelled: true },
};

/** Under an app's `box-sizing: border-box` reset the track keeps its length (`test:styles` measures it). */
export const VerticalWithCssReset: Story = {
  render: () => ({
    styles: ['::ng-deep * { box-sizing: border-box }'],
    template: `<kawai-slider label="Volume" orientation="vertical" [value]="40" />`,
  }),
};

/** Vertical with the end labels beside its ends and the field below. */
export const VerticalEndLabels: Story = {
  args: {
    orientation: 'vertical',
    endLabels: 'below',
    displayKind: 'field',
    displayPosition: 'bottom',
    displayAlign: 'start',
    trackLength: '8rem',
  },
};

/** In right-to-left text the track runs from the right; Left and Right swap. */
export const RightToLeft: Story = {
  args: { endLabels: 'below', ticksAt: 'ends and middle', ticksLabelled: true },
  decorators: [componentWrapperDecorator((story) => `<div dir="rtl">${story}</div>`)],
};

/** A label wider than the component is truncated; the full text shows in a tooltip. */
export const LongLabel: Story = {
  args: { labelText: 'Distance at which terrain chunks split into finer ones' },
};

/** `label.position: 'start'` puts the label beside the slider. */
export const LabelAtStart: Story = {
  tags: ['modes'],
  args: { labelPosition: 'start', labelWidth: '6rem' },
};

/** `label.position: 'hidden'`: only screen readers get the label, and no space is kept for it. */
export const HiddenLabel: Story = { args: { labelPosition: 'hidden' } };

/** App-wide defaults: the field below, ticks on, end labels beside. */
export const AppDefaults: Story = {
  decorators: [
    applicationConfig({
      providers: [
        provideKawaiDefaults({
          slider: {
            display: { kind: 'field', position: 'bottom' },
            ticks: 'steps',
            endLabels: 'beside',
          },
        }),
      ],
    }),
  ],
  args: { labelText: 'Rank', value: 4, max: 8 },
  // The defaults reach only what the story leaves out.
  render: (args) => ({
    props: { ...args, label: labelOptions(args) },
    template: `
      <kawai-slider
        [label]="label"
        [value]="value"
        [max]="max"
        (valueChange)="value = $event; valueChange($event)"
      />
    `,
  }),
};

/**
 * In a reactive form. The form sets `disabled`, `invalid` and `touched` itself, and
 * `aria-describedby` links the error text to the handle. Signal Forms (`[formField]`) also sets
 * `min`, `max` and `readonly` from the schema.
 */
export const InForm: Story = {
  decorators: [moduleMetadata({ imports: [ReactiveFormsModule] })],
  render: (args) => ({
    props: {
      ...args,
      label: labelOptions(args),
      volume: new FormControl<number>(10, { nonNullable: true, validators: [Validators.min(20)] }),
    },
    template: `
      <kawai-slider
        [label]="label"
        [formControl]="volume"
        [aria-describedby]="volume.touched && volume.invalid ? 'volume-error' : undefined"
        (valueChange)="valueChange($event)"
      />
      @if (volume.touched && volume.invalid) {
        <p id="volume-error">At least 20, or nobody hears it.</p>
      }
    `,
  }),
};

/** Every `handle` shape. `triangle` and `pin` point at the line from above, `-opposite` from below. */
export const HandleShapes: Story = {
  render: () => ({
    template: `
      <div style="display: grid; gap: 0.75rem">
        <kawai-slider id="handle-circle" label="circle" handle="circle" [value]="40" />
        <kawai-slider id="handle-square" label="square" handle="square" [value]="40" />
        <kawai-slider id="handle-bar" label="bar" handle="bar" [value]="40" />
        <kawai-slider id="handle-diamond" label="diamond" handle="diamond" [value]="40" />
        <kawai-slider id="handle-triangle" label="triangle" handle="triangle" [value]="40" />
        <kawai-slider id="handle-triangle-opposite" label="triangle-opposite" handle="triangle-opposite" [value]="40" />
        <kawai-slider id="handle-pin" label="pin" handle="pin" [value]="40" />
        <kawai-slider id="handle-pin-opposite" label="pin-opposite" handle="pin-opposite" [value]="40" />
      </div>
    `,
  }),
};

/** Vertical: the bar lies across the line; pointing handles sit on its start side, `-opposite` ones on its end side. */
export const VerticalHandleShapes: Story = {
  render: () => ({
    template: `
      <div style="display: flex; flex-wrap: wrap; gap: 1.5rem">
        <kawai-slider id="vertical-circle" label="circle" handle="circle" orientation="vertical" [display]="null" style="--kawai-comp-slider-track-length: 6rem" [value]="40" />
        <kawai-slider id="vertical-bar" label="bar" handle="bar" orientation="vertical" [display]="null" style="--kawai-comp-slider-track-length: 6rem" [value]="40" />
        <kawai-slider id="vertical-triangle" label="triangle" handle="triangle" orientation="vertical" [display]="null" style="--kawai-comp-slider-track-length: 6rem" [value]="40" />
        <kawai-slider id="vertical-triangle-opposite" label="triangle-opposite" handle="triangle-opposite" orientation="vertical" [display]="null" style="--kawai-comp-slider-track-length: 6rem" [value]="40" />
        <kawai-slider id="vertical-pin" label="pin" handle="pin" orientation="vertical" [display]="null" style="--kawai-comp-slider-track-length: 6rem" [value]="40" />
        <kawai-slider id="vertical-pin-opposite" label="pin-opposite" handle="pin-opposite" orientation="vertical" [display]="null" style="--kawai-comp-slider-track-length: 6rem" [value]="40" />
      </div>
    `,
  }),
};

/** Custom handles: a `kawaiSliderHandle` template: the value in a tag. `color` is the handle's color. */
export const CustomHandle: Story = {
  decorators: [moduleMetadata({ imports: [KawaiSliderHandleDirective] })],
  render: (args) => ({
    props: { ...args, label: labelOptions(args) },
    template: `
      <kawai-slider
        id="handle-custom"
        [label]="label"
        [value]="value"
        (valueChange)="value = $event; valueChange($event)"
      >
        <ng-template kawaiSliderHandle let-text="text">
          <span style="display: grid; place-items: center; min-inline-size: 2rem; padding: 0 0.25rem; border: 2px solid currentColor; border-radius: 0.375rem; background: var(--kawai-sys-color-surface); font-size: 0.75rem"><span style="color: var(--kawai-sys-color-text)">{{ text }}</span></span>
        </ng-template>
      </kawai-slider>
    `,
  }),
};

/** An `-opposite` handle sits between the line and its tick labels, which move down for it. */
export const OppositeHandleWithTicks: Story = {
  args: {
    labelText: 'Rank',
    value: 3,
    max: 8,
    handle: 'pin-opposite',
    ticksAt: 'steps',
    ticksLabelled: true,
    tooltip: true,
  },
};

/**
 * The built-in sizes, `sm`, `md` (the default) and `lg`: set one with `size`, for every
 * component of a section with the shared `provideKawaiDefaults({ size })` key, or add your own
 * in `slider.sizes`.
 */
export const Sizes: Story = {
  render: (args) => ({
    props: { ...args, values: { sm: 40, md: 40, lg: 40 } },
    template: `
      <div id="sizes" style="display: grid; gap: 1rem">
        <kawai-slider id="size-sm" size="sm" label="Small" [value]="values.sm" (valueChange)="values.sm = $event; valueChange($event)" />
        <kawai-slider id="size-md" size="md" label="Medium" [value]="values.md" (valueChange)="values.md = $event; valueChange($event)" />
        <kawai-slider id="size-lg" size="lg" label="Large" [value]="values.lg" (valueChange)="values.lg = $event; valueChange($event)" />
      </div>
    `,
  }),
};

/**
 * `haptics`: what the user feels on a phone. Here a function that says what it was given: `step`,
 * and `limit` at the ends of the track. `{ step: 0 }` keeps only the ends. With `true` Chrome on
 * Android vibrates for 24 ms. Off by default: switch it on for every control with the shared
 * `provideKawaiDefaults({ haptics })` key.
 */
export const Haptics: Story = hapticsStory({
  template: '<kawai-slider label="Volume" [step]="10" [haptics]="play" />',
});
