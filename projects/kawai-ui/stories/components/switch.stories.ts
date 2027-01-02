import { signal } from '@angular/core';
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
  KawaiSwitchComponent,
  type KawaiSwitchIndicator,
  type KawaiSwitchReadonlyStyle,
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
  loading: boolean;
  disabled: boolean;
  readonly: boolean;
  readonlyStyle: KawaiSwitchReadonlyStyle;
  /** `indicator`; `none` is `null`. */
  indicator: KawaiSwitchIndicator | 'none';
  /** `strings.on`. */
  stateOn: string;
  /** `strings.off`. */
  stateOff: string;
  /** `strings.status.loading`. */
  statusLoading: string;
  statusAnnounceDelay: number | undefined;
  /** Story only: `--kawai-comp-switch-label-width`. */
  labelWidth: string;
  valueChange: (value: boolean) => void;
}

const meta: Meta<Args> = {
  title: 'Components/Switch',
  component: KawaiSwitchComponent,
  decorators: [
    componentWrapperDecorator((story) => `<div style="max-inline-size: 16rem">${story}</div>`),
  ],
  args: {
    ...LABEL_ARGS,
    labelText: 'Wireframe',
    value: false,
    loading: false,
    disabled: false,
    readonly: false,
    readonlyStyle: 'locked',
    indicator: 'icons',
    stateOn: '',
    stateOff: '',
    statusLoading: '',
    statusAnnounceDelay: undefined,
    labelWidth: '',
    valueChange: fn(),
  },
  argTypes: {
    ...LABEL_ARG_TYPES,
    value: { description: '`value`: on or off. Owned by the parent.' },
    loading: {
      description:
        '`loading`: the app is applying a change. A spinner on the thumb; nothing toggles it, but it stays focusable.',
    },
    disabled: {
      description:
        '`disabled`: faded; nothing toggles it, but it stays focusable (`aria-disabled`).',
    },
    readonly: {
      description:
        '`readonly`: looks as `readonlyStyle` says; nothing toggles it, but it stays focusable. Screen readers may say "read only".',
    },
    readonlyStyle: {
      description:
        '`readonlyStyle`: how read-only stands apart. `locked`: flat gray, with no outline. `hollow`: outlined, its thumb a ring.',
      control: 'inline-radio',
      options: ['locked', 'hollow'],
    },
    indicator: {
      description:
        '`indicator`: what shows the state besides colour. `none` is `null`. Hidden from screen readers.',
      control: 'inline-radio',
      options: ['icons', 'text', 'both', 'none'],
    },
    stateOn: {
      description: '`strings.on`: the text while on. Empty keeps the default (`On`).',
    },
    stateOff: {
      description: '`strings.off`: the text while off. Empty keeps the default (`Off`).',
    },
    statusLoading: {
      description:
        '`strings.status.loading`: what screen readers hear while loading; `{label}` becomes the label text. Empty keeps the default (`Applying {label}`).',
    },
    statusAnnounceDelay: {
      description:
        '`statusAnnounceDelay`: milliseconds of loading before `strings.status.loading` is announced. Left out: 2000.',
      control: 'number',
    },
    labelWidth: {
      description:
        'Story only: `--kawai-comp-switch-label-width`, e.g. `6rem`, for `label.position: start`. Empty keeps the default (fits the text).',
    },
  },
  // The parent owns `value`; this story stores each emitted value, like an app would.
  render: (args) => ({
    props: {
      ...args,
      label: labelOptions(args),
      indicatorOption: args.indicator === 'none' ? null : args.indicator,
      stringsOption: {
        ...(args.stateOn ? { on: args.stateOn } : {}),
        ...(args.stateOff ? { off: args.stateOff } : {}),
        ...(args.statusLoading ? { status: { loading: args.statusLoading } } : {}),
      },
    },
    template: `
      <kawai-switch
        [style.--kawai-comp-switch-label-width]="labelWidth || null"
        [label]="label"
        [value]="value"
        [loading]="loading"
        [disabled]="disabled"
        [readonly]="readonly"
        [readonlyStyle]="readonlyStyle"
        [indicator]="indicatorOption"
        [strings]="stringsOption"
        [statusAnnounceDelay]="statusAnnounceDelay"
        (valueChange)="value = $event; valueChange($event)"
      />
    `,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Default: Story = { tags: ['modes', 'screenshot'] };

export const Checked: Story = { args: { value: true } };

/**
 * `indicator` shows the state besides colour: icons on the thumb (the default), `strings.on`
 * and `strings.off` text after the track, both, or nothing. The text keeps the space of the longer word, so
 * nothing moves on a toggle.
 */
export const Indicators: Story = {
  render: () => ({
    template: `
      <div style="display: grid; grid-template-columns: repeat(2, max-content); gap: 1rem 2rem">
        <kawai-switch id="icons-off" label="Icons" indicator="icons" />
        <kawai-switch id="icons-on" label="Icons" indicator="icons" [value]="true" />
        <kawai-switch id="text-off" label="Text" indicator="text" />
        <kawai-switch id="text-on" label="Text" indicator="text" [value]="true" />
        <kawai-switch id="both-off" label="Both" indicator="both" />
        <kawai-switch id="both-on" label="Both" indicator="both" [value]="true" />
        <kawai-switch id="none-off" label="None" [indicator]="null" />
        <kawai-switch id="none-on" label="None" [indicator]="null" [value]="true" />
      </div>
    `,
  }),
};

/**
 * State text longer than the room it has is cut off with an ellipsis; hovering it, or focusing
 * the switch with the keyboard, shows the full word in a tooltip.
 */
export const LongStateText: Story = {
  render: () => ({
    template: `
      <div style="inline-size: 10rem">
        <kawai-switch
          id="long-state"
          [label]="{ text: 'Rahmen', position: 'start' }"
          indicator="text"
          [strings]="{ on: 'Eingeschaltet und angewendet', off: 'Ausgeschaltet' }"
          [value]="true"
        />
      </div>
    `,
  }),
};

/**
 * The state text is translatable, once for the whole app with `provideKawaiDefaults()`, or per
 * instance with `strings`.
 */
export const TranslatedStrings: Story = {
  args: { labelText: 'Drahtgitter', indicator: 'text' },
  decorators: [
    applicationConfig({
      providers: [
        provideKawaiDefaults({
          switch: {
            strings: { on: 'An', off: 'Aus', status: { loading: '{label} wird angewendet' } },
          },
        }),
      ],
    }),
  ],
};

/**
 * `look="glass"`: a frosted, see-through track over an image or a busy background, off, on,
 * read-only and disabled. The on track keeps its solid primary fill. Visible labels would sit on
 * the backdrop itself, so they are hidden here.
 */
export const Glass: Story = {
  // See-through glass may lose text contrast: `test:a11y` skips that one rule here.
  tags: ['screenshot', 'clear-glass'],
  decorators: [glassBackdrop],
  render: () => ({
    template: `
      <div style="display: grid; grid-template-columns: repeat(4, max-content); gap: 1rem">
        <kawai-switch id="glass-off" look="glass" [label]="{ text: 'Grid', position: 'hidden' }" />
        <kawai-switch
          id="glass-on"
          look="glass"
          [label]="{ text: 'Snap', position: 'hidden' }"
          [value]="true"
        />
        <kawai-switch
          id="glass-readonly"
          look="glass"
          [label]="{ text: 'Rulers', position: 'hidden' }"
          readonly
          [value]="true"
        />
        <kawai-switch
          id="glass-disabled"
          look="glass"
          [label]="{ text: 'Guides', position: 'hidden' }"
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

/** `look="raised"`: a paler track while off, and a thumb with a soft shadow. */
export const Raised: Story = { ...raisedStory(Glass), tags: ['screenshot'] };

/** `disabled`: faded, off and on. Both stay focusable, and nothing toggles them. */
export const Disabled: Story = {
  render: () => ({
    template: `
      <div style="display: flex; gap: 2rem">
        <kawai-switch id="disabled-off" label="Off" disabled />
        <kawai-switch id="disabled-on" label="On" disabled [value]="true" />
      </div>
    `,
  }),
};

/** Inside a `<fieldset disabled>` it looks like a `disabled` switch (beside it). */
export const InDisabledFieldset: Story = {
  render: () => ({
    template: `
      <div style="display: flex; gap: 1.5rem; align-items: end">
        <fieldset disabled style="margin: 0; padding: 0; border: 0">
          <legend style="padding: 0">Debug</legend>
          <kawai-switch id="fieldset-switch" label="Grid" [value]="true" />
        </fieldset>
        <kawai-switch id="disabled-switch" label="Grid" [value]="true" disabled />
      </div>
    `,
  }),
};

/**
 * `readonly`, beside switches that can be used. `readonlyStyle: 'locked'` (the default): a
 * flat gray track with no outline, on or off. Both stay focusable.
 */
export const ReadOnly: Story = {
  render: () => ({
    template: `
      <div style="display: grid; grid-template-columns: repeat(2, max-content); gap: 1rem 2rem">
        <kawai-switch id="editable-off" label="Off" />
        <kawai-switch id="editable-on" label="On" [value]="true" />
        <kawai-switch id="readonly-off" label="Read-only off" readonly />
        <kawai-switch id="readonly-on" label="Read-only on" readonly [value]="true" />
      </div>
    `,
  }),
};

/** `readonlyStyle: 'hollow'`: an outlined track, its thumb a ring, in the checked color while on. */
export const ReadOnlyHollow: Story = {
  render: () => ({
    template: `
      <div style="display: grid; grid-template-columns: repeat(2, max-content); gap: 1rem 2rem">
        <kawai-switch id="hollow-off" label="Off" readonlyStyle="hollow" readonly />
        <kawai-switch id="hollow-on" label="On" readonlyStyle="hollow" readonly [value]="true" />
      </div>
    `,
  }),
};

/**
 * `loading`: the app is applying the change. A spinner sits on the thumb and nothing toggles it;
 * after `statusAnnounceDelay` (here 0: once it has rendered) screen readers hear
 * `strings.status.loading` once.
 */
export const Loading: Story = {
  args: { loading: true, value: true, statusAnnounceDelay: 0, labelText: 'Rebuild chunks' },
};

/**
 * A slow apply, as an app does it: the switch toggles, the app sets `loading` until the change
 * is done, then sets it back.
 */
export const SlowApply: Story = {
  render: (args) => {
    // Signals: without zone.js, a timer that changes plain props draws nothing.
    const on = signal<boolean>(false);
    const busy = signal<boolean>(false);
    return {
      props: {
        ...args,
        on: on,
        busy: busy,
        apply: (next: boolean): void => {
          on.set(next);
          busy.set(true);
          setTimeout(() => {
            busy.set(false);
          }, 3000);
        },
      },
      template: `
        <kawai-switch
          label="Rebuild chunks"
          [value]="on()"
          [loading]="busy()"
          (valueChange)="apply($event); valueChange($event)"
        />
      `,
    };
  },
};

/**
 * A slow apply that fails, as an app does it pessimistically: `[value]` one way, set only once
 * the apply succeeds. Here it always fails, so when `loading` ends the switch goes back to the
 * bound value and emits it; the app ignores a `valueChange` equal to its own value.
 */
export const ApplyFails: Story = {
  render: (args) => {
    const on = false;
    // A signal: without zone.js, a timer that changes a plain prop draws nothing.
    const busy = signal<boolean>(false);
    return {
      props: {
        ...args,
        on: on,
        busy: busy,
        apply: (next: boolean): void => {
          // The switch going back after the failure.
          if (next === on) {
            return;
          }
          busy.set(true);
          setTimeout(() => {
            busy.set(false);
          }, 3000);
        },
      },
      template: `
        <kawai-switch
          label="Rebuild chunks"
          [value]="on"
          [loading]="busy()"
          (valueChange)="apply($event); valueChange($event)"
        />
      `,
    };
  },
};

/** A label wider than the component is truncated; the full text shows in a tooltip. */
export const LongLabel: Story = {
  args: { labelText: 'Show chunk bounds and tile outlines while generating' },
};

/** `label.position: 'start'` puts the label beside the switch, in the same line. */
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
 * several switches, and `label.align` aligns the text within it.
 */
export const LabelAtStartAligned: Story = {
  args: { labelPosition: 'start', labelWidth: '7rem', labelAlign: 'end' },
};

/** In right-to-left text the thumb's "on" end is on the left. */
export const RightToLeft: Story = {
  render: () => ({
    template: `
      <div dir="rtl" style="display: flex; gap: 2rem">
        <kawai-switch id="rtl-off" label="כבוי" />
        <kawai-switch id="rtl-on" label="פועל" [value]="true" />
      </div>
    `,
  }),
};

/**
 * In a reactive form that needs the switch on (`Validators.requiredTrue`). The form sets
 * `disabled`, `invalid` and `touched` (screen readers say "invalid" once it is touched), and
 * `aria-describedby` links the error text. Tab through it to see the error. Signal Forms'
 * `required()` also makes screen readers say "required".
 */
export const InForm: Story = {
  decorators: [moduleMetadata({ imports: [ReactiveFormsModule] })],
  render: (args) => ({
    props: {
      ...args,
      label: labelOptions(args),
      accept: new FormControl<boolean>(false, {
        nonNullable: true,
        // eslint-disable-next-line @typescript-eslint/unbound-method
        validators: Validators.requiredTrue,
      }),
    },
    template: `
      <kawai-switch
        [label]="label"
        [formControl]="accept"
        [aria-describedby]="accept.touched && accept.invalid ? 'accept-error' : undefined"
        (valueChange)="valueChange($event)"
      />
      @if (accept.touched && accept.invalid) {
        <p id="accept-error">Accept the terms to continue.</p>
      }
    `,
  }),
  args: { labelText: 'I accept the terms' },
};

/** App defaults: every switch beside its label, with icons and text. */
export const AppDefaults: Story = {
  render: () => ({
    template: `
      <div style="display: grid; gap: 0.5rem">
        <kawai-switch label="Wireframe" />
        <kawai-switch label="Freeze LOD" [value]="true" />
        <kawai-switch label="Chunk bounds" />
      </div>
    `,
  }),
  decorators: [
    applicationConfig({
      providers: [
        provideKawaiDefaults({ switch: { label: { position: 'start' }, indicator: 'both' } }),
      ],
    }),
  ],
};

/**
 * The built-in sizes, `sm`, `md` (the default) and `lg`: set one with `size`, for every
 * component of a section with the shared `provideKawaiDefaults({ size })` key, or add your own
 * in `switch.sizes`. `sm` may be smaller than the 24px pointer target WCAG 2.5.8 asks for.
 */
export const Sizes: Story = {
  render: (args) => ({
    props: { ...args, values: { sm: true, md: true, lg: true } },
    template: `
      <div id="sizes" style="display: grid; gap: 1rem">
        <kawai-switch id="size-sm" size="sm" label="Small" [value]="values.sm" (valueChange)="values.sm = $event; valueChange($event)" />
        <kawai-switch id="size-md" size="md" label="Medium" [value]="values.md" (valueChange)="values.md = $event; valueChange($event)" />
        <kawai-switch id="size-lg" size="lg" label="Large" [value]="values.lg" (valueChange)="values.lg = $event; valueChange($event)" />
      </div>
    `,
  }),
};

/**
 * `haptics`: what the user feels on a phone. Here a function that says what it was given: `on` and
 * `off`. With `true` Chrome on Android vibrates for 24 ms. Off by default: switch it on for every
 * control with the shared `provideKawaiDefaults({ haptics })` key.
 */
export const Haptics: Story = hapticsStory({
  template: '<kawai-switch label="Wireframe" [haptics]="play" />',
});
