import { Component, inject } from '@angular/core';
import { type Meta, type StoryObj, applicationConfig, moduleMetadata } from '@storybook/angular';

import {
  KAWAI_SPINNER_MOTION,
  KawaiButtonComponent,
  type KawaiSpinnerBuiltInShape,
  KawaiSpinnerComponent,
  type KawaiSpinnerSize,
  type KawaiSpinnerVariant,
  provideKawaiDefaults,
} from '../../src/public-api';

/**
 * An app's own spinner drawing, for the custom stories: three dots that bounce in turn. It fills
 * the spinner's box, draws in `currentColor`, slows down under reduced motion and stands still
 * under `motion: 'none'` (read from `KAWAI_SPINNER_MOTION`), as an app component should.
 */
@Component({
  selector: 'kawai-sb-dots-spinner',
  styles: `
    :host {
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    span {
      inline-size: 26%;
      aspect-ratio: 1;
      border-radius: 50%;
      background: currentColor;
      animation: kawai-sb-dots-bounce 0.9s ease-in-out infinite;
    }
    span:nth-child(2) {
      animation-delay: 0.15s;
    }
    span:nth-child(3) {
      animation-delay: 0.3s;
    }
    @media (prefers-reduced-motion: reduce) {
      span {
        animation-duration: 2.7s;
      }
    }
    :host(.still) span {
      animation: none;
    }
    @keyframes kawai-sb-dots-bounce {
      0%,
      80%,
      100% {
        scale: 0.5;
        opacity: 0.5;
      }
      40% {
        scale: 1;
        opacity: 1;
      }
    }
  `,
  template: `<span></span><span></span><span></span>`,
  host: { '[class.still]': "motion() === 'none'" },
})
class DotsSpinnerComponent {
  protected readonly motion = inject(KAWAI_SPINNER_MOTION);
}

/** Every built-in style, in the order the docs list them. */
const SHAPES: KawaiSpinnerBuiltInShape[] = [
  'arc',
  'breathing',
  'comet',
  'dual',
  'orbit',
  'pulse',
  'ripple',
  'segments',
  'dots',
  'bars',
  'grid',
];

/**
 * No arg may share a name with a member of the component: Storybook copies story props onto the
 * component instance. So the `aria-label` input is `accessibleName` here, not `ariaLabel`, and
 * `shape`, `ghost`, `variant` and `size` are `spinnerShape`, `spinnerGhost`, `spinnerVariant` and
 * `spinnerSizeName`.
 */
interface Args {
  accessibleName: string;
  spinnerShape: KawaiSpinnerBuiltInShape;
  spinnerGhost: boolean;
  spinnerVariant: KawaiSpinnerVariant;
  spinnerSizeName: KawaiSpinnerSize;
  /** Story only: `--kawai-comp-spinner-size`. */
  spinnerSize: string;
}

const meta: Meta<Args> = {
  title: 'Components/Spinner',
  component: KawaiSpinnerComponent,
  args: {
    accessibleName: 'Loading results',
    spinnerShape: 'arc',
    spinnerGhost: false,
    spinnerVariant: 'current',
    spinnerSizeName: 'md',
    spinnerSize: '',
  },
  argTypes: {
    accessibleName: {
      description:
        '`aria-label`: the accessible name when the spinner stands on its own, never shown. Empty: decorative, hidden from screen readers.',
    },
    spinnerShape: {
      description:
        '`shape`: the built-in style. An app component class also works, see the Custom component story.',
      control: 'select',
      options: SHAPES,
    },
    spinnerGhost: { description: '`ghost`: a still, faint copy of the shape behind it.' },
    spinnerVariant: {
      description:
        '`variant`: `current` (the default) takes the text color, `primary` the primary color.',
      control: 'inline-radio',
      options: ['current', 'primary'],
    },
    spinnerSizeName: {
      description: '`size`: `sm`, `md` (default) or `lg`, 0.75, 1 and 1.5 times the text size.',
      control: 'inline-radio',
      options: ['sm', 'md', 'lg'],
    },
    spinnerSize: {
      description:
        'Story only: `--kawai-comp-spinner-size`, e.g. `2rem`; beats `size`. Empty: the size.',
    },
  },
  parameters: { layout: 'centered' },
  render: (args) => ({
    props: args,
    template: `
      <kawai-spinner
        [aria-label]="accessibleName"
        [shape]="spinnerShape"
        [ghost]="spinnerGhost"
        [variant]="spinnerVariant"
        [size]="spinnerSizeName"
        [style.--kawai-comp-spinner-size]="spinnerSize || null"
      />
    `,
  }),
};
export default meta;
type Story = StoryObj<Args>;

/** On its own, with an `aria-label`: a `progressbar` named "Loading results". */
export const Default: Story = { tags: ['modes', 'screenshot'] };

/** Every built-in style: on its own, then with `ghost`. */
export const Shapes: Story = {
  render: () => ({
    props: { shapes: SHAPES },
    template: `
      <div
        style="display: grid; grid-template-columns: repeat(4, auto); gap: 1.5rem 3rem;
          justify-items: center; font-size: 2.5rem; color: var(--kawai-sys-color-primary-text)"
      >
        @for (shape of shapes; track shape) {
          <div style="display: flex; gap: 1rem">
            <kawai-spinner [id]="'shape-' + shape" [shape]="shape" [aria-label]="shape" />
            <kawai-spinner
              [id]="'ghost-' + shape"
              [shape]="shape"
              ghost
              [aria-label]="shape + ' with ghost'"
            />
          </div>
        }
      </div>
    `,
  }),
};

/**
 * Sized from the surrounding font (`1em`) and drawn in `currentColor`, so it fits into text.
 * Without an `aria-label` it is decorative: the text next to it says what is happening.
 */
export const InText: Story = {
  render: () => ({
    template: `
      <p style="font-size: 1.25rem; color: var(--kawai-sys-color-primary-text)">
        <kawai-spinner /> Fetching the latest numbers…
      </p>
    `,
  }),
};

/**
 * The `primary` variant has its own color; `--kawai-comp-spinner-size`, set on the spinner or any
 * ancestor, beats the size.
 */
export const Tokens: Story = {
  args: {
    spinnerSize: '2.5rem',
    spinnerVariant: 'primary',
    spinnerGhost: true,
  },
};

/**
 * An app's own component as `shape`: `kawai-spinner` keeps the size, color, `aria-label` and
 * `progressbar` role, and draws the component inside. This one is three bouncing dots.
 */
export const CustomComponent: Story = {
  render: () => ({
    props: { dots: DotsSpinnerComponent },
    template: `
      <kawai-spinner
        [shape]="dots"
        aria-label="Loading results"
        style="--kawai-comp-spinner-size: 2.5rem; color: var(--kawai-sys-color-primary-text)"
      />
    `,
  }),
};

/**
 * `provideKawaiDefaults({ spinner: { shape: 'comet', ghost: true } })` at the app level: every
 * spinner without its own inputs follows, the one in a loading `kawai-button` included.
 */
export const AppDefaults: Story = {
  decorators: [
    applicationConfig({
      providers: [provideKawaiDefaults({ spinner: { shape: 'comet', ghost: true } })],
    }),
    moduleMetadata({ imports: [KawaiButtonComponent] }),
  ],
  render: () => ({
    template: `
      <div style="display: flex; align-items: center; gap: 1.5rem">
        <kawai-spinner
          aria-label="Loading results"
          style="--kawai-comp-spinner-size: 2.5rem; color: var(--kawai-sys-color-primary-text)"
        />
        <kawai-button status="loading">Save</kawai-button>
      </div>
    `,
  }),
};

/** An app component set once in `provideKawaiDefaults()` replaces every spinner's drawing. */
export const AppCustomComponent: Story = {
  decorators: [
    applicationConfig({
      providers: [provideKawaiDefaults({ spinner: { shape: DotsSpinnerComponent } })],
    }),
  ],
  render: () => ({
    template: `
      <p style="font-size: 1.25rem; color: var(--kawai-sys-color-primary-text)">
        <kawai-spinner /> Fetching the latest numbers…
      </p>
    `,
  }),
};

/**
 * The built-in sizes, `sm`, `md` (the default) and `lg`: set one with `size`, for every
 * component of a section with the shared `provideKawaiDefaults({ size })` key, or add your own
 * in `spinner.sizes`.
 */
export const Sizes: Story = {
  render: () => ({
    props: {},
    template: `
      <div id="sizes" style="display: grid; gap: 1rem; justify-items: start">
        <kawai-spinner id="size-sm" size="sm" aria-label="Small" />
        <kawai-spinner id="size-md" size="md" aria-label="Medium" />
        <kawai-spinner id="size-lg" size="lg" aria-label="Large" />
      </div>
    `,
  }),
};
