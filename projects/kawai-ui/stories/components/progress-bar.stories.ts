import { signal } from '@angular/core';
import {
  type Meta,
  type StoryObj,
  applicationConfig,
  componentWrapperDecorator,
  moduleMetadata,
} from '@storybook/angular';

import {
  type KawaiProgressBarCheckpoint,
  KawaiProgressBarCheckpointDirective,
  type KawaiProgressBarCheckpointOnSegments,
  type KawaiProgressBarCheckpointShape,
  KawaiProgressBarComponent,
  type KawaiProgressBarDisplayAlign,
  type KawaiProgressBarDisplayPosition,
  type KawaiProgressBarStatus,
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
  value: number;
  indeterminate: boolean;
  min: number;
  max: number;
  status: KawaiProgressBarStatus;
  buffer: number | undefined;
  segments: number | number[] | undefined;
  checkpoints: KawaiProgressBarCheckpoint[];
  /** `checkpointStyle.shape`. */
  checkpointShape: KawaiProgressBarCheckpointShape;
  /** `checkpointStyle.onSegments`. */
  checkpointOnSegments: KawaiProgressBarCheckpointOnSegments;
  /** `display.position`; `none` is `display: null`. */
  displayPosition: KawaiProgressBarDisplayPosition | 'none';
  displayAlign: KawaiProgressBarDisplayAlign;
  /** `strings.status.success`. */
  statusSuccess: string;
  /** `strings.status.error`. */
  statusError: string;
  announceStart: boolean;
  /** `announce.every`; 0 is `null`. */
  announceEvery: number;
  announceEnd: boolean;
  announceCheckpoints: boolean;
  /** `strings.announce.progress`. */
  announceProgressLabel: string;
  /** `strings.announce.end`. */
  announceEndLabel: string;
  endMark: boolean;
  /** Story only: `--kawai-comp-progress-bar-label-width`. */
  labelWidth: string;
}

const STAGES: KawaiProgressBarCheckpoint[] = [
  { value: 10, label: 'Faces' },
  { value: 40, label: 'Subdivide' },
  { value: 70, label: 'Meshing' },
];

const meta: Meta<Args> = {
  title: 'Components/Progress bar',
  component: KawaiProgressBarComponent,
  decorators: [
    componentWrapperDecorator((story) => `<div style="max-inline-size: 24rem">${story}</div>`),
  ],
  args: {
    ...LABEL_ARGS,
    labelText: 'Generating planet',
    value: 58,
    indeterminate: false,
    min: 0,
    max: 100,
    status: 'active',
    buffer: undefined,
    segments: undefined,
    checkpoints: [],
    checkpointShape: 'circle',
    checkpointOnSegments: 'gap',
    displayPosition: 'end',
    displayAlign: 'end',
    statusSuccess: '',
    statusError: '',
    announceStart: true,
    announceEvery: 25,
    announceEnd: true,
    announceCheckpoints: true,
    announceProgressLabel: '{label}: {value}',
    announceEndLabel: '{label}: {status}',
    endMark: false,
    labelWidth: '',
  },
  argTypes: {
    ...LABEL_ARG_TYPES,
    value: {
      description: '`value`: how far the task is. Owned by the parent.',
      control: { type: 'range', min: 0, max: 100 },
    },
    indeterminate: {
      description: '`indeterminate`: a moving stripe while the amount done is not known.',
    },
    min: { description: '`min`: where the bar is empty.' },
    max: { description: '`max`: where the bar is full.' },
    status: {
      description:
        '`status`: `success` fills the bar, `error` leaves it where it stopped. Owned by the parent.',
      control: 'inline-radio',
      options: ['active', 'success', 'error'],
    },
    buffer: {
      description: '`buffer`: a second, lighter fill ahead of the main one.',
      control: 'number',
    },
    segments: {
      description: '`segments`: a count of equal parts, or the values where parts end.',
      control: 'object',
    },
    checkpoints: { description: '`checkpoints`: points with a text in a tooltip.' },
    checkpointShape: {
      description: '`checkpointStyle.shape`, or `checkpointStyle` as a shorthand.',
      control: 'inline-radio',
      options: ['circle', 'square', 'diamond', 'bar', 'check', 'number'],
    },
    checkpointOnSegments: {
      description:
        '`checkpointStyle.onSegments`: where segments meet, open the track around a checkpoint (`gap`) or put it on top (`overlay`).',
      control: 'inline-radio',
      options: ['gap', 'overlay'],
    },
    displayPosition: {
      description:
        '`display.position`, or `display` as a shorthand: where the value text sits. `none` is `display: null`; the status text still shows.',
      control: 'inline-radio',
      options: ['end', 'top', 'bottom', 'none'],
    },
    displayAlign: {
      description: '`display.align`: where the value text sits in its area.',
      control: 'inline-radio',
      options: ['start', 'center', 'end'],
    },
    statusSuccess: { description: '`strings.status.success`. Empty keeps the default (`Done`).' },
    statusError: { description: '`strings.status.error`. Empty keeps the default (`Failed`).' },
    announceStart: { description: '`announce.start`: say the label when the task starts.' },
    announceEvery: {
      description: '`announce.every`: percent between announced values. 0 is `null`: none.',
    },
    announceEnd: { description: '`announce.end`: say the status text when the task ends.' },
    announceCheckpoints: { description: '`announce.checkpoints`: say each reached checkpoint.' },
    announceProgressLabel: {
      description: '`strings.announce.progress`: how a milestone or reached checkpoint is said.',
    },
    announceEndLabel: { description: '`strings.announce.end`: how the end is said.' },
    endMark: { description: '`endMark`: a dot where "full" is.' },
    labelWidth: {
      description:
        'Story only: `--kawai-comp-progress-bar-label-width`, e.g. `8rem`, for `label.position: start`. Empty keeps the default (fits the text).',
    },
  },
  render: (args) => ({
    props: {
      ...args,
      label: labelOptions(args),
      displayOption:
        args.displayPosition === 'none'
          ? null
          : { position: args.displayPosition, align: args.displayAlign },
      stringsOption: {
        status: {
          ...(args.statusSuccess ? { success: args.statusSuccess } : {}),
          ...(args.statusError ? { error: args.statusError } : {}),
        },
        announce: {
          progress: args.announceProgressLabel,
          end: args.announceEndLabel,
        },
      },
      checkpointStyleOption: {
        shape: args.checkpointShape,
        onSegments: args.checkpointOnSegments,
      },
      announceOption: {
        start: args.announceStart,
        every: args.announceEvery || null,
        end: args.announceEnd,
        checkpoints: args.announceCheckpoints,
      },
    },
    template: `
      <kawai-progress-bar
        [style.--kawai-comp-progress-bar-label-width]="labelWidth || null"
        [label]="label"
        [value]="value"
        [indeterminate]="indeterminate"
        [min]="min"
        [max]="max"
        [status]="status"
        [buffer]="buffer"
        [segments]="segments"
        [checkpoints]="checkpoints"
        [checkpointStyle]="checkpointStyleOption"
        [display]="displayOption"
        [strings]="stringsOption"
        [announce]="announceOption"
        [endMark]="endMark"
      />
    `,
  }),
};
export default meta;
type Story = StoryObj<Args>;

export const Default: Story = { tags: ['screenshot'] };

/**
 * `indeterminate`: a moving stripe while the amount done isn't known. With reduced motion it
 * fills the track and pulses instead.
 */
export const Indeterminate: Story = { args: { indeterminate: true } };

/** The same bar in each mode and status keeps its length: the space of every text is kept. */
export const States: Story = {
  render: () => ({
    template: `
      <div style="display: grid; gap: 1rem">
        <kawai-progress-bar id="state-empty" label="Waiting" [value]="0" />
        <kawai-progress-bar id="state-unknown" label="Preparing" indeterminate />
        <kawai-progress-bar id="state-active" label="Generating" [value]="58" />
        <kawai-progress-bar id="state-success" label="Generated" [value]="100" status="success" />
        <kawai-progress-bar
          id="state-error"
          label="Generating"
          [value]="58"
          status="error"
          aria-describedby="state-error-text"
        />
        <p id="state-error-text" style="margin: 0">The worker ran out of memory.</p>
        <kawai-progress-bar id="state-unknown-error" label="Preparing" indeterminate status="error" />
      </div>
    `,
  }),
};

/**
 * `look="glass"`: the fills on a frosted, see-through track, for a bar over an image or a busy
 * background: unknown, active and segmented. The labels and values would sit on the backdrop
 * itself, so they are left out here; so are the done and failed states, whose status text shows
 * even without a value text.
 */
export const Glass: Story = {
  // See-through glass may lose text contrast: `test:a11y` skips that one rule here.
  tags: ['screenshot', 'clear-glass'],
  decorators: [glassBackdrop],
  render: () => ({
    template: `
      <div style="display: grid; gap: 1rem; inline-size: 20rem">
        <kawai-progress-bar
          id="glass-unknown"
          look="glass"
          [label]="{ text: 'Preparing', position: 'hidden' }"
          [display]="null"
          indeterminate
        />
        <kawai-progress-bar
          id="glass-active"
          look="glass"
          [label]="{ text: 'Generating', position: 'hidden' }"
          [display]="null"
          [value]="58"
        />
        <kawai-progress-bar
          id="glass-segments"
          look="glass"
          [label]="{ text: 'Steps', position: 'hidden' }"
          [display]="null"
          [value]="50"
          [segments]="4"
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

/** `look="raised"`: as in `plain`, with nothing to lift: checkpoints only lose their border. */
export const Raised: Story = { ...raisedStory(Glass), tags: ['screenshot'] };

/** A task as an app runs it: unknown while it prepares, then known, then done. */
export const UnknownThenKnown: Story = {
  render: () => {
    // Signals: the timers below then update the view.
    const progress = signal<number>(0);
    const preparing = signal<boolean>(false);
    const result = signal<KawaiProgressBarStatus>('active');
    let timer: ReturnType<typeof setTimeout> | undefined;
    const tick = (): void => {
      preparing.set(false);
      if (progress() === 100) {
        result.set('success');
        return;
      }
      progress.update((value) => value + 2);
      timer = setTimeout(tick, 100);
    };
    const run = (): void => {
      clearTimeout(timer);
      progress.set(0);
      result.set('active');
      preparing.set(true);
      timer = setTimeout(tick, 2000);
    };
    return {
      props: { progress: progress, preparing: preparing, result: result, run: run },
      template: `
        <kawai-progress-bar
          label="Generating planet"
          [value]="progress()"
          [indeterminate]="preparing()"
          [status]="result()"
        />
        <p><button type="button" (click)="run()">Generate</button></p>
      `,
    };
  },
};

/** `display`: the value text beside, above or below the bar, or off. */
export const DisplayPositions: Story = {
  render: () => ({
    template: `
      <div style="display: grid; gap: 1rem">
        <kawai-progress-bar id="display-end" label="End" [value]="58" />
        <kawai-progress-bar id="display-top" label="Top" [value]="58" display="top" />
        <kawai-progress-bar
          id="display-bottom"
          label="Bottom, centred"
          [value]="58"
          [display]="{ position: 'bottom', align: 'center' }"
        />
        <kawai-progress-bar id="display-none" label="None" [value]="58" [display]="null" />
        <kawai-progress-bar
          id="display-none-error"
          label="None, failed"
          [value]="58"
          [display]="null"
          status="error"
        />
      </div>
    `,
  }),
};

/** `format` writes the value, here on a scale of 8 split into as many segments. */
export const CustomFormat: Story = {
  render: () => ({
    props: { rank: (value: number, _min: number, max: number) => `rank ${value} of ${max}` },
    template: `
      <kawai-progress-bar
        label="Subdividing"
        [value]="5"
        [max]="8"
        [segments]="8"
        [format]="rank"
      />
    `,
  }),
};

/** `buffer`: a lighter fill ahead of the main one, e.g. loaded but not processed yet. */
export const Buffer: Story = { args: { labelText: 'Processing tiles', value: 40, buffer: 75 } };

export const EqualSegments: Story = { args: { segments: 5 } };

/** More segments than the gaps leave room for: each keeps a sliver, so the bar stays visible. */
export const ManySegments: Story = { args: { segments: 100 } };

/**
 * `segments` as the values where parts end, for stages of different length. Full ones can have
 * their own color: the variant's `segment.complete.background`.
 */
export const UnequalSegments: Story = { args: { segments: [10, 40, 70, 100] } };

/** The stripe runs through all segments as one. */
export const IndeterminateSegments: Story = { args: { segments: 5, indeterminate: true } };

/**
 * `checkpoints`: points with a text in a tooltip, on hover and keyboard focus. Passed ones fill,
 * and are announced once.
 */
export const Checkpoints: Story = { tags: ['modes'], args: { checkpoints: STAGES } };

/**
 * Where segments meet, the track opens around a checkpoint (`checkpointStyle.onSegments: 'gap'`,
 * the default), by `--kawai-comp-progress-bar-checkpoint-gap` on each side. `overlay` puts it on
 * top of the track. A checkpoint inside a segment is always on top, so the parts still count.
 */
export const CheckpointsOnSegments: Story = {
  render: () => ({
    props: { stages: STAGES, ends: [10, 40, 70, 100] },
    template: `
      <div style="display: grid; gap: 1rem">
        <kawai-progress-bar id="on-gap" label="Gap" [value]="58" [segments]="ends" [checkpoints]="stages" />
        <kawai-progress-bar
          id="on-wide"
          label="Gap, wider by its token"
          style="--kawai-comp-progress-bar-checkpoint-gap: 0.625rem"
          [value]="58"
          [segments]="ends"
          [checkpoints]="stages"
        />
        <kawai-progress-bar
          id="on-overlay"
          label="Overlay"
          [value]="58"
          [segments]="ends"
          [checkpoints]="stages"
          [checkpointStyle]="{ onSegments: 'overlay' }"
        />
        <kawai-progress-bar
          id="on-inside"
          label="Gap, one inside a segment"
          [value]="58"
          [segments]="[40, 100]"
          [checkpoints]="stages"
        />
      </div>
    `,
  }),
};

/** A checkpoint at `min` or `max` makes the track shorter there, so it stays in the component. */
export const CheckpointsAtTheEnds: Story = {
  render: () => ({
    props: {
      ends: [
        { value: 0, label: 'Start' },
        { value: 50, label: 'Halfway' },
        { value: 100, label: 'Finish' },
      ],
    },
    template: `
      <div style="display: grid; gap: 1rem">
        <kawai-progress-bar id="ends-plain" label="Plain" [value]="58" [checkpoints]="ends" />
        <kawai-progress-bar
          id="ends-number"
          label="Segments, numbers, value on top"
          display="top"
          checkpointStyle="number"
          [value]="58"
          [segments]="2"
          [checkpoints]="ends"
        />
      </div>
    `,
  }),
};

/** `checkpointStyle`: the built-in shapes, on segments and on a plain bar. */
export const CheckpointShapes: Story = {
  render: () => ({
    props: {
      shapes: ['circle', 'square', 'diamond', 'bar', 'check', 'number'],
      stages: STAGES,
      ends: [10, 40, 70, 100],
    },
    template: `
      <div style="display: grid; grid-template-columns: 1fr 1fr; gap: 0.75rem 1.5rem">
        @for (shape of shapes; track shape) {
          <kawai-progress-bar
            [id]="'shape-' + shape"
            [label]="shape + ', segments'"
            [value]="58"
            [segments]="ends"
            [checkpoints]="stages"
            [checkpointStyle]="shape"
            [display]="{ position: 'top' }"
          />
          <kawai-progress-bar
            [label]="shape + ', plain'"
            [value]="58"
            [checkpoints]="stages"
            [checkpointStyle]="shape"
            [display]="{ position: 'top' }"
          />
        }
      </div>
    `,
  }),
  decorators: [
    componentWrapperDecorator((story) => `<div style="inline-size: 32rem">${story}</div>`),
  ],
};

/**
 * A `kawaiProgressBarCheckpoint` template draws the checkpoints. The size token is the template's
 * width, so the gaps and the pointer target fit it. Tooltip, focus and name stay the same.
 */
export const CheckpointTemplate: Story = {
  decorators: [moduleMetadata({ imports: [KawaiProgressBarCheckpointDirective] })],
  render: () => ({
    props: { stages: STAGES, ends: [10, 40, 70, 100] },
    template: `
      <kawai-progress-bar
        label="Generating planet"
        style="--kawai-comp-progress-bar-checkpoint-size: 1.25rem"
        [value]="58"
        [segments]="ends"
        [checkpoints]="stages"
      >
        <ng-template kawaiProgressBarCheckpoint let-reached>
          <svg viewBox="0 0 20 20" width="20" height="20" style="display: block">
            <path
              d="M10 1.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L1.500 7.700l5.900-.800z"
              stroke="currentColor"
              [attr.fill]="reached ? 'currentColor' : 'none'"
            />
          </svg>
        </ng-template>
      </kawai-progress-bar>
    `,
  }),
};

/** `endMark`: a dot where "full" is. The fill covers it at the end. */
export const EndMark: Story = { args: { endMark: true } };

/** A label wider than the component is truncated; the full text shows in a tooltip. */
export const LongLabel: Story = {
  args: { labelText: 'Generating the planet, its moons and every tile of their surfaces' },
};

/** A value text wider than the component is cut off too, with the full text in a tooltip. */
export const LongValueText: Story = {
  render: () => ({
    props: {
      files: (value: number, _min: number, max: number) =>
        `${value} of ${max} files copied to the backup drive in the other room, then checked`,
    },
    template: `
      <kawai-progress-bar id="long-value" label="Copying" display="top" [value]="58" [format]="files" />
    `,
  }),
};

/** `label.position: 'start'` puts the label beside the bar, in the same line. */
export const LabelAtStart: Story = { tags: ['modes'], args: { labelPosition: 'start' } };

/** A fixed label width lines up several bars; `label.align` aligns the text within it. */
export const LabelAtStartAligned: Story = {
  args: { labelPosition: 'start', labelWidth: '10rem', labelAlign: 'end' },
};

/** `label.position: 'hidden'`: only screen readers get the label, and no space is kept for it. */
export const HiddenLabel: Story = { args: { labelPosition: 'hidden' } };

/** In right-to-left text the bar fills from the right. */
export const RightToLeft: Story = {
  render: () => ({
    props: { stages: STAGES },
    template: `
      <div dir="rtl" style="display: grid; gap: 1rem">
        <kawai-progress-bar id="rtl-known" label="טוען" [value]="40" [checkpoints]="stages" [segments]="2" />
        <kawai-progress-bar label="מכין" indeterminate />
      </div>
    `,
  }),
};

/** App defaults: translated, the value above the bar, an end mark on every bar. */
export const AppDefaults: Story = {
  render: () => ({
    template: `
      <div style="display: grid; gap: 1rem">
        <kawai-progress-bar label="Planet wird erzeugt" [value]="58" />
        <kawai-progress-bar label="Monde werden erzeugt" [value]="100" status="success" />
      </div>
    `,
  }),
  decorators: [
    applicationConfig({
      providers: [
        provideKawaiDefaults({
          progressBar: {
            display: { position: 'top' },
            endMark: true,
            strings: {
              status: { success: 'Fertig', error: 'Fehlgeschlagen' },
              checkpoint: { reached: '{label} erreicht' },
            },
          },
        }),
      ],
    }),
  ],
};

/**
 * The built-in sizes, `sm`, `md` (the default) and `lg`: set one with `size`, for every
 * component of a section with the shared `provideKawaiDefaults({ size })` key, or add your own
 * in `progressBar.sizes`.
 */
export const Sizes: Story = {
  render: () => ({
    props: {},
    template: `
      <div id="sizes" style="display: grid; gap: 1rem">
        <kawai-progress-bar id="size-sm" size="sm" label="Small" [value]="40" style="inline-size: 16rem" />
        <kawai-progress-bar id="size-md" size="md" label="Medium" [value]="40" style="inline-size: 16rem" />
        <kawai-progress-bar id="size-lg" size="lg" label="Large" [value]="40" style="inline-size: 16rem" />
      </div>
    `,
  }),
};
