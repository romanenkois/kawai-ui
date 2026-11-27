import type { Meta, StoryObj } from '@storybook/angular';

import { SpinnerComponent } from '../../src/public-api';

interface Args {
  label: string;
  /** Story only: `--kawai-comp-spinner-size`. */
  spinnerSize: string;
  /** Story only: `--kawai-comp-spinner-color`. */
  spinnerColor: string;
}

const meta: Meta<Args> = {
  title: 'Components/Spinner',
  component: SpinnerComponent,
  args: { label: 'Loading results', spinnerSize: '', spinnerColor: '' },
  argTypes: {
    label: {
      description:
        '`label`: the accessible name when the spinner stands on its own. Empty: decorative, hidden from screen readers.',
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
        [label]="label"
        [style.--kawai-comp-spinner-size]="spinnerSize || null"
        [style.--kawai-comp-spinner-color]="spinnerColor || null"
      />
    `,
  }),
};
export default meta;
type Story = StoryObj<Args>;

/** On its own, with a `label`: a `progressbar` named "Loading results". */
export const Default: Story = {};

/**
 * Sized from the surrounding font (`1em`) and drawn in `currentColor`, so it fits into text.
 * Without a label it is decorative: the text next to it says what is happening.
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
