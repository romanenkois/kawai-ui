import { Component } from '@angular/core';
import { applicationConfig, moduleMetadata, type Meta, type StoryObj } from '@storybook/angular';

import {
  ButtonComponent,
  SpinnerComponent,
  type SpinnerBuiltInVariant,
  provideKawaiDefaults,
} from '../../src/public-api';

/**
 * An app's own spinner drawing, for the custom stories: three dots that bounce in turn. It fills
 * the spinner's box, draws in `currentColor` and slows down under reduced motion, as an app
 * component should.
 */
@Component({
  selector: 'kawai-sb-dots-spinner',
  template: `<span></span><span></span><span></span>`,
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
})
class DotsSpinnerComponent {}

/** Every built-in style, in the order the docs list them. */
const VARIANTS: SpinnerBuiltInVariant[] = [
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
 * `variant` and `ghost` are `spinnerVariant` and `spinnerGhost`.
 */
interface Args {
  accessibleName: string;
  spinnerVariant: SpinnerBuiltInVariant;
  spinnerGhost: boolean;
  /** Story only: `--kawai-comp-spinner-size`. */
  spinnerSize: string;
  /** Story only: `--kawai-comp-spinner-color`. */
  spinnerColor: string;
}

const meta: Meta<Args> = {
  title: 'Components/Spinner',
  component: SpinnerComponent,
  args: {
    accessibleName: 'Loading results',
    spinnerVariant: 'arc',
    spinnerGhost: false,
    spinnerSize: '',
    spinnerColor: '',
  },
  argTypes: {
    accessibleName: {
      description:
        '`aria-label`: the accessible name when the spinner stands on its own, never shown. Empty: decorative, hidden from screen readers.',
    },
    spinnerVariant: {
      description:
        '`variant`: the built-in style. An app component class also works, see the Custom component story.',
      control: 'select',
      options: VARIANTS,
    },
    spinnerGhost: { description: '`ghost`: a still, faint copy of the shape behind it.' },
    spinnerSize: {
      description: 'Story only: `--kawai-comp-spinner-size`, e.g. `2rem`. Empty: `1em`.',
    },
    spinnerColor: {
      description:
        'Story only: `--kawai-comp-spinner-color`, e.g. `var(--kawai-sys-color-primary)`. Empty: `currentColor`.',
    },
  },
  parameters: { layout: 'centered' },
  render: (args) => ({
    props: args,
    template: `
      <kawai-spinner
        [aria-label]="accessibleName"
        [variant]="spinnerVariant"
        [ghost]="spinnerGhost"
        [style.--kawai-comp-spinner-size]="spinnerSize || null"
        [style.--kawai-comp-spinner-color]="spinnerColor || null"
      />
    `,
  }),
};
export default meta;
type Story = StoryObj<Args>;

/** On its own, with an `aria-label`: a `progressbar` named "Loading results". */
export const Default: Story = {};

/** Every built-in style: on its own, then with `ghost`. */
export const Variants: Story = {
  render: () => ({
    props: { variants: VARIANTS },
    template: `
      <div
        style="display: grid; grid-template-columns: repeat(4, auto); gap: 1.5rem 3rem;
          justify-items: center; font-size: 2.5rem; color: var(--kawai-sys-color-primary)"
      >
        @for (variant of variants; track variant) {
          <div style="display: flex; gap: 1rem">
            <kawai-spinner [id]="'variant-' + variant" [variant]="variant" [aria-label]="variant" />
            <kawai-spinner
              [id]="'ghost-' + variant"
              [variant]="variant"
              ghost
              [aria-label]="variant + ' with ghost'"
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
      <p style="font-size: 1.25rem; color: var(--kawai-sys-color-primary)">
        <kawai-spinner /> Fetching the latest numbers…
      </p>
    `,
  }),
};

/** Size and color come from tokens, set on the spinner or any ancestor. */
export const Tokens: Story = {
  args: {
    spinnerSize: '2.5rem',
    spinnerColor: 'var(--kawai-sys-color-primary)',
    spinnerGhost: true,
  },
};

/**
 * An app's own component as `variant`: `kawai-spinner` keeps the size, color, `aria-label` and
 * `progressbar` role, and draws the component inside. This one is three bouncing dots.
 */
export const CustomComponent: Story = {
  render: () => ({
    props: { dots: DotsSpinnerComponent },
    template: `
      <kawai-spinner
        [variant]="dots"
        aria-label="Loading results"
        style="--kawai-comp-spinner-size: 2.5rem; color: var(--kawai-sys-color-primary)"
      />
    `,
  }),
};

/**
 * `provideKawaiDefaults({ spinner: { variant: 'comet', ghost: true } })` at the app level: every
 * spinner without its own inputs follows, the one in a loading `kawai-button` included.
 */
export const AppDefaults: Story = {
  decorators: [
    applicationConfig({
      providers: [provideKawaiDefaults({ spinner: { variant: 'comet', ghost: true } })],
    }),
    moduleMetadata({ imports: [ButtonComponent] }),
  ],
  render: () => ({
    template: `
      <div style="display: flex; align-items: center; gap: 1.5rem">
        <kawai-spinner
          aria-label="Loading results"
          style="--kawai-comp-spinner-size: 2.5rem; color: var(--kawai-sys-color-primary)"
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
      providers: [provideKawaiDefaults({ spinner: { variant: DotsSpinnerComponent } })],
    }),
  ],
  render: () => ({
    template: `
      <p style="font-size: 1.25rem; color: var(--kawai-sys-color-primary)">
        <kawai-spinner /> Fetching the latest numbers…
      </p>
    `,
  }),
};
