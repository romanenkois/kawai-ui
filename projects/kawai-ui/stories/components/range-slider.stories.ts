import { FormControl, ReactiveFormsModule } from '@angular/forms';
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
  type KawaiRangeSliderCollision,
  KawaiRangeSliderComponent,
  KawaiRangeSliderHandleDirective,
  type KawaiRangeSliderValue,
  type KawaiSliderDisplayAlign,
  type KawaiSliderDisplayKind,
  type KawaiSliderDisplayOptions,
  type KawaiSliderDisplayPosition,
  type KawaiSliderEndLabels,
  type KawaiSliderFormat,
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

/**
 * No arg may share a name with a member of the component (such as its `tickLabels` or
 * `endLabelsValue`): Storybook copies story props onto the component instance.
 */
interface Args extends LabelArgs {
  value: KawaiRangeSliderValue;
  floor: number;
  ceiling: number;
  step: number;
  minGap: number;
  collision: KawaiRangeSliderCollision;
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
  /** Story only: `--kawai-comp-range-slider-label-width`. */
  labelWidth: string;
  valueChange: (value: KawaiRangeSliderValue) => void;
  valueCommit: (value: KawaiRangeSliderValue) => void;
}

function displayOptions(args: Args): KawaiDeepPartial<KawaiSliderDisplayOptions> | null {
  if (args.displayKind === 'none') {
    return null;
  }
  return { kind: args.displayKind, position: args.displayPosition, align: args.displayAlign };
}

function tickOptions(args: Args): KawaiDeepPartial<KawaiSliderTickOptions> | null {
  if (args.ticksAt === 'none') {
    return null;
  }
  const { floor, ceiling } = args;
  const at = args.ticksAt === 'steps' ? 'steps' : [floor, (floor + ceiling) / 2, ceiling];
  return { at: at, labels: args.ticksLabelled, max: args.tickMax };
}

const meta: Meta<Args> = {
  title: 'Components/Range slider',
  component: KawaiRangeSliderComponent,
  decorators: [
    componentWrapperDecorator((story) => `<div style="max-inline-size: 24rem">${story}</div>`),
  ],
  args: {
    ...LABEL_ARGS,
    labelText: 'Price',
    value: { start: 20, end: 60 },
    floor: 0,
    ceiling: 100,
    step: 1,
    minGap: 0,
    collision: 'block',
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
    valueChange: fn(),
    valueCommit: fn(),
  },
  argTypes: {
    ...LABEL_ARG_TYPES,
    value: { description: '`value`: `{ start, end }`, owned by the parent; live while dragging.' },
    floor: { description: '`floor`: the start of the track. Default `0`.' },
    ceiling: { description: '`ceiling`: the end of the track. Default `100`.' },
    step: { description: '`step`: the distance between values; decimals allowed. Default `1`.' },
    minGap: { description: '`minGap`: the smallest distance between `start` and `end`.' },
    collision: {
      description: '`collision`: a handle dragged into the other stops (`block`) or pushes it.',
      control: 'inline-radio',
      options: ['block', 'push'],
    },
    disabled: { description: '`disabled`: faded; focusable, but nothing changes the value.' },
    readonly: { description: '`readonly`: focusable, nothing changes the value.' },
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
    invalid: { description: '`invalid`: screen readers say "invalid" on each handle.' },
    displayKind: {
      description: '`display.kind`, or `display` as a shorthand; `none` is `display: null`.',
      control: 'inline-radio',
      options: ['text', 'field', 'none'],
    },
    displayPosition: {
      description: '`display.position`.',
      control: 'inline-radio',
      options: ['end', 'top', 'bottom'],
    },
    displayAlign: {
      description: '`display.align`.',
      control: 'inline-radio',
      options: ['start', 'center', 'end'],
    },
    tooltip: { description: '`tooltip`: each value on its handle while dragged or focused.' },
    ticksAt: {
      description: '`ticks.at`: `steps` or a list of values; `none` is `ticks: null`.',
      control: 'inline-radio',
      options: ['none', 'steps', 'ends and middle'],
    },
    ticksLabelled: { description: '`ticks.labels`' },
    tickMax: { description: '`ticks.max`: at most this many marks for `steps`. Default `25`.' },
    endLabels: {
      description: '`endLabels`: `floor` and `ceiling` below or beside the ends.',
      control: 'inline-radio',
      options: ['none', 'below', 'beside'],
    },
    orientation: {
      description: '`orientation`',
      control: 'inline-radio',
      options: ['horizontal', 'vertical'],
    },
    labelWidth: { description: 'Story only: `--kawai-comp-range-slider-label-width`.' },
  },
  render: (args) => ({
    props: {
      ...args,
      label: labelOptions(args),
      displayArg: displayOptions(args),
      ticksArg: tickOptions(args),
      endLabelsArg: args.endLabels === 'none' ? null : args.endLabels,
    },
    template: `
      <kawai-range-slider
        [style.--kawai-comp-range-slider-label-width]="labelWidth || null"
        [label]="label"
        [value]="value"
        [floor]="floor"
        [ceiling]="ceiling"
        [step]="step"
        [minGap]="minGap"
        [collision]="collision"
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

/** Whole ranks with labelled ticks, as a filter. */
export const Ranks: Story = {
  args: {
    labelText: 'Ranks',
    value: { start: 3, end: 6 },
    ceiling: 8,
    ticksAt: 'steps',
    ticksLabelled: true,
  },
};

/** Decimals with a `format`, on each handle's tooltip and the display. */
export const DecimalsWithFormat: Story = {
  args: {
    labelText: 'Hysteresis',
    value: { start: 1.2, end: 2.4 },
    floor: 1,
    ceiling: 3,
    step: 0.1,
  },
  render: (args) => ({
    props: {
      ...args,
      label: labelOptions(args),
      format: ((value: number): string => `${value.toFixed(1)}×`) satisfies KawaiSliderFormat,
    },
    template: `
      <kawai-range-slider
        [label]="label"
        [value]="value"
        [floor]="floor"
        [ceiling]="ceiling"
        [step]="step"
        [format]="format"
        tooltip
        (valueChange)="value = $event; valueChange($event)"
        (valueCommit)="valueCommit($event)"
      />
    `,
  }),
};

/**
 * `look="glass"`: the primary fill and handles on a frosted, see-through track, for a range slider
 * over an image or a busy background; the value tooltips are glass too (focus a handle with Tab to
 * see one). Usable, read-only and disabled. The label and display would sit on the backdrop itself,
 * so they are left out here.
 */
export const Glass: Story = {
  // See-through glass may lose text contrast: `test:a11y` skips that one rule here.
  tags: ['screenshot', 'clear-glass'],
  decorators: [glassBackdrop],
  render: () => ({
    template: `
      <div style="display: grid; gap: 1rem; inline-size: 20rem">
        <kawai-range-slider
          id="glass-range"
          look="glass"
          [label]="{ text: 'Price', position: 'hidden' }"
          [value]="{ start: 20, end: 60 }"
          [display]="null"
          tooltip
        />
        <kawai-range-slider
          id="glass-range-readonly"
          look="glass"
          [label]="{ text: 'Weight', position: 'hidden' }"
          [value]="{ start: 30, end: 70 }"
          [display]="null"
          readonly
        />
        <kawai-range-slider
          id="glass-range-disabled"
          look="glass"
          [label]="{ text: 'Height', position: 'hidden' }"
          [value]="{ start: 10, end: 50 }"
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

/** `look="raised"`: the handles get a soft shadow; the track stays as in `plain`. */
export const Raised: Story = { ...raisedStory(Glass), tags: ['screenshot'] };

/** The display above the track, at its start. */
export const DisplayOnTop: Story = { args: { displayPosition: 'top', displayAlign: 'start' } };

/** The display below the track, centred. */
export const DisplayBelow: Story = { args: { displayPosition: 'bottom', displayAlign: 'center' } };

/** `display: null`: no values next to the track. */
export const NoDisplay: Story = { args: { displayKind: 'none' } };

/** `ticks: 'steps'` with a small step: thinned evenly to `ticks.max` marks. */
export const TicksThinned: Story = { args: { ticksAt: 'steps', tickMax: 11 } };

/** `ticks: [0, 50, 100]` with labels. */
export const TickValues: Story = { args: { ticksAt: 'ends and middle', ticksLabelled: true } };

/**
 * `display: 'field'`: two boxes to type each end into. A typed number pushes the other end along,
 * also with `collision: 'block'`.
 */
export const TypedFields: Story = {
  args: { displayKind: 'field', displayPosition: 'bottom', displayAlign: 'start' },
};

/** `collision: 'block'` (default) with `minGap: 10`: a handle stops 10 from the other. */
export const BlockWithGap: Story = { args: { minGap: 10, tooltip: true } };

/** `collision: 'push'`: a handle dragged into the other moves it along; they may touch. */
export const PushWithoutGap: Story = { args: { collision: 'push', tooltip: true } };

/** `collision: 'push'` with `minGap: 10`: the other handle is moved along, always 10 away. */
export const PushWithGap: Story = { args: { collision: 'push', minGap: 10, tooltip: true } };

/** Both handles on one value: the first move's direction picks which one moves. */
export const HandlesTogether: Story = { args: { value: { start: 50, end: 50 } } };

/** `endLabels: 'below'`. */
export const EndLabelsBelow: Story = { args: { endLabels: 'below' } };

/** `endLabels: 'beside'`. */
export const EndLabelsBeside: Story = { args: { endLabels: 'beside' } };

/** `readonlyStyle: 'locked'` (the default): gray, and the handle without its ring. */
export const ReadOnly: Story = { args: { readonly: true } };

/** `readonlyStyle: 'hollow'`: the fill and handle only outlined. */
export const ReadOnlyHollow: Story = { args: { readonly: true, readonlyStyle: 'hollow' } };

/** `readonlyStyle: 'normal'`: read-only, with the usual look. */
export const ReadOnlyNormal: Story = { args: { readonly: true, readonlyStyle: 'normal' } };

export const ReadOnlyTrack: Story = { args: { readonly: true, readonlyStyle: 'track' } };

/** `hollow` with ticks: the marks over the outlined fill take the outline's color. */
export const ReadOnlyTicks: Story = {
  args: {
    labelText: 'Ranks',
    value: { start: 3, end: 6 },
    ceiling: 8,
    readonly: true,
    readonlyStyle: 'hollow',
    ticksAt: 'steps',
  },
};

export const Disabled: Story = { args: { disabled: true } };

/** Inside a `<fieldset disabled>` it looks like a `disabled` range slider (below it). */
export const InDisabledFieldset: Story = {
  render: () => ({
    template: `
      <fieldset disabled style="margin: 0; padding: 0; border: 0">
        <legend style="padding: 0">Filter</legend>
        <kawai-range-slider label="Price" [value]="{ start: 20, end: 60 }" />
      </fieldset>
      <kawai-range-slider label="Price" [value]="{ start: 20, end: 60 }" disabled />
    `,
  }),
};

export const Invalid: Story = { args: { invalid: true } };

/** `orientation: 'vertical'`: a column with `floor` at the bottom. */
export const Vertical: Story = {
  args: { orientation: 'vertical', ticksAt: 'steps', endLabels: 'beside', step: 10 },
};

/** Under an app's `box-sizing: border-box` reset the track keeps its length (`test:styles` measures it). */
export const VerticalWithCssReset: Story = {
  render: () => ({
    styles: ['::ng-deep * { box-sizing: border-box }'],
    template: `<kawai-range-slider label="Price" orientation="vertical" [value]="{ start: 20, end: 60 }" />`,
  }),
};

/** In right-to-left text the track runs from the right. */
export const RightToLeft: Story = {
  args: { endLabels: 'below' },
  decorators: [componentWrapperDecorator((story) => `<div dir="rtl">${story}</div>`)],
};

/** A label wider than the component is truncated; the full text shows in a tooltip. */
export const LongLabel: Story = {
  args: { labelText: 'Price per night for the whole apartment, cleaning included' },
};

export const LabelAtStart: Story = {
  tags: ['modes'],
  args: { labelPosition: 'start', labelWidth: '5rem' },
};

/** `label.position: 'hidden'`: only screen readers get the label, and no space is kept for it. */
export const HiddenLabel: Story = { args: { labelPosition: 'hidden' } };

/** The handle names are templates, so an app can translate them once. */
export const TranslatedHandleNames: Story = {
  args: { labelText: 'Preis' },
  decorators: [
    applicationConfig({
      providers: [
        provideKawaiDefaults({
          rangeSlider: { strings: { startHandle: '{label} ab', endHandle: '{label} bis' } },
        }),
      ],
    }),
  ],
};

/** In a reactive form; `aria-describedby` reaches both handles. */
export const InForm: Story = {
  decorators: [moduleMetadata({ imports: [ReactiveFormsModule] })],
  render: (args) => ({
    props: {
      ...args,
      label: labelOptions(args),
      price: new FormControl<KawaiRangeSliderValue>({ start: 20, end: 60 }, { nonNullable: true }),
    },
    template: `
      <kawai-range-slider
        [label]="label"
        [formControl]="price"
        aria-describedby="price-hint"
        (valueChange)="valueChange($event)"
      />
      <p id="price-hint">Per night, in euros.</p>
    `,
  }),
};

/** Every `handle` shape. `triangle` and `pin` point at the line from above, `-opposite` from below. */
export const HandleShapes: Story = {
  render: () => ({
    template: `
      <div style="display: grid; gap: 0.75rem">
        <kawai-range-slider id="handle-circle" label="circle" handle="circle" [value]="{ start: 20, end: 60 }" />
        <kawai-range-slider id="handle-square" label="square" handle="square" [value]="{ start: 20, end: 60 }" />
        <kawai-range-slider id="handle-bar" label="bar" handle="bar" [value]="{ start: 20, end: 60 }" />
        <kawai-range-slider id="handle-diamond" label="diamond" handle="diamond" [value]="{ start: 20, end: 60 }" />
        <kawai-range-slider id="handle-triangle" label="triangle" handle="triangle" [value]="{ start: 20, end: 60 }" />
        <kawai-range-slider id="handle-triangle-opposite" label="triangle-opposite" handle="triangle-opposite" [value]="{ start: 20, end: 60 }" />
        <kawai-range-slider id="handle-pin" label="pin" handle="pin" [value]="{ start: 20, end: 60 }" />
        <kawai-range-slider id="handle-pin-opposite" label="pin-opposite" handle="pin-opposite" [value]="{ start: 20, end: 60 }" />
      </div>
    `,
  }),
};

/** Vertical: the bar lies across the line; pointing handles sit on its start side, `-opposite` ones on its end side. */
export const VerticalHandleShapes: Story = {
  render: () => ({
    template: `
      <div style="display: flex; flex-wrap: wrap; gap: 1.5rem">
        <kawai-range-slider id="vertical-circle" label="circle" handle="circle" orientation="vertical" [display]="null" style="--kawai-comp-range-slider-track-length: 6rem" [value]="{ start: 20, end: 60 }" />
        <kawai-range-slider id="vertical-bar" label="bar" handle="bar" orientation="vertical" [display]="null" style="--kawai-comp-range-slider-track-length: 6rem" [value]="{ start: 20, end: 60 }" />
        <kawai-range-slider id="vertical-triangle" label="triangle" handle="triangle" orientation="vertical" [display]="null" style="--kawai-comp-range-slider-track-length: 6rem" [value]="{ start: 20, end: 60 }" />
        <kawai-range-slider id="vertical-triangle-opposite" label="triangle-opposite" handle="triangle-opposite" orientation="vertical" [display]="null" style="--kawai-comp-range-slider-track-length: 6rem" [value]="{ start: 20, end: 60 }" />
        <kawai-range-slider id="vertical-pin" label="pin" handle="pin" orientation="vertical" [display]="null" style="--kawai-comp-range-slider-track-length: 6rem" [value]="{ start: 20, end: 60 }" />
        <kawai-range-slider id="vertical-pin-opposite" label="pin-opposite" handle="pin-opposite" orientation="vertical" [display]="null" style="--kawai-comp-range-slider-track-length: 6rem" [value]="{ start: 20, end: 60 }" />
      </div>
    `,
  }),
};

/** Custom handles: one `kawaiRangeSliderHandle` template for both handles; `handle` says which it is. */
export const CustomHandle: Story = {
  decorators: [moduleMetadata({ imports: [KawaiRangeSliderHandleDirective] })],
  render: (args) => ({
    props: { ...args, label: labelOptions(args) },
    template: `
      <kawai-range-slider
        id="handle-custom"
        [label]="label"
        [value]="value"
        (valueChange)="value = $event; valueChange($event)"
      >
        <ng-template kawaiRangeSliderHandle let-text="text" let-handle="handle">
          <span style="white-space: nowrap; padding: 0 0.25rem; border: 2px solid currentColor; border-radius: 0.375rem; background: var(--kawai-sys-color-surface); font-size: 0.75rem"><span style="color: var(--kawai-sys-color-text)">{{ handle === 'start' ? 'from' : 'to' }} {{ text }}</span></span>
        </ng-template>
      </kawai-range-slider>
    `,
  }),
};

/** An `-opposite` handle sits between the line and its tick labels, which move down for it. */
export const OppositeHandleWithTicks: Story = {
  args: {
    labelText: 'Ranks',
    value: { start: 3, end: 6 },
    ceiling: 8,
    handle: 'pin-opposite',
    ticksAt: 'steps',
    ticksLabelled: true,
    tooltip: true,
  },
};

/**
 * The built-in sizes, `sm`, `md` (the default) and `lg`: set one with `size`, for every
 * component of a section with the shared `provideKawaiDefaults({ size })` key, or add your own
 * in `rangeSlider.sizes`.
 */
export const Sizes: Story = {
  render: (args) => ({
    props: {
      ...args,
      values: {
        sm: { start: 20, end: 60 },
        md: { start: 20, end: 60 },
        lg: { start: 20, end: 60 },
      },
    },
    template: `
      <div id="sizes" style="display: grid; gap: 1rem">
        <kawai-range-slider id="size-sm" size="sm" label="Small" [value]="values.sm" (valueChange)="values.sm = $event; valueChange($event)" />
        <kawai-range-slider id="size-md" size="md" label="Medium" [value]="values.md" (valueChange)="values.md = $event; valueChange($event)" />
        <kawai-range-slider id="size-lg" size="lg" label="Large" [value]="values.lg" (valueChange)="values.lg = $event; valueChange($event)" />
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
  template: '<kawai-range-slider label="Ranks" [step]="10" [haptics]="play" />',
});
