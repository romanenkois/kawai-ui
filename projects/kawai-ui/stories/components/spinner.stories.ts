import type { Meta, StoryObj } from '@storybook/angular';

import { SpinnerComponent } from '../../src/public-api';

/**
 * No arg may share a name with a member of the component: Storybook copies story props onto the
 * component instance. So the `aria-label` input is `accessibleName` here, not `ariaLabel`.
 */
interface Args {
  accessibleName: string;
  /** Story only: `--kawai-comp-spinner-size`. */
  spinnerSize: string;
  /** Story only: `--kawai-comp-spinner-color`. */
  spinnerColor: string;
}

const meta: Meta<Args> = {
  title: 'Components/Spinner',
  component: SpinnerComponent,
  args: { accessibleName: 'Loading results', spinnerSize: '', spinnerColor: '' },
  argTypes: {
    accessibleName: {
      description:
        '`aria-label`: the accessible name when the spinner stands on its own, never shown. Empty: decorative, hidden from screen readers.',
    },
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
  args: { spinnerSize: '2.5rem', spinnerColor: 'var(--kawai-sys-color-primary)' },
};
