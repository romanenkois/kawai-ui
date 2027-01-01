import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';
import { waitFor } from 'storybook/test';

import { KawaiTooltipDirective, type KawaiTooltipPosition } from '../../src/public-api';
import { glassBackdrop, raisedStory, strongGlassStory } from '../shared/glass-backdrop';

/** `kawaiTooltip` options flattened into separate controls. */
interface Args {
  text: string;
  position: KawaiTooltipPosition;
  showDelay: number;
  hideDelay: number;
}

const meta: Meta<Args> = {
  title: 'Directives/Tooltip',
  decorators: [moduleMetadata({ imports: [KawaiTooltipDirective] })],
  args: { text: 'Saves the current draft', position: 'bottom', showDelay: 300, hideDelay: 100 },
  argTypes: {
    text: { description: '`text`, or the whole `kawaiTooltip` value as a shorthand.' },
    position: {
      description: '`position`. Flips to the opposite side when there is no room.',
      control: 'inline-radio',
      options: ['top', 'bottom', 'left', 'right'],
    },
    showDelay: {
      description:
        '`showDelay`: milliseconds of hover before it opens. Keyboard focus opens at once.',
    },
    hideDelay: {
      description:
        '`hideDelay`: milliseconds it stays after the pointer leaves, so the pointer can move onto it.',
    },
  },
  parameters: { layout: 'centered' },
};
export default meta;
type Story = StoryObj<Args>;

/**
 * Shown on hover (after `showDelay`) and on keyboard focus; stays open while the pointer is on
 * the tooltip itself; hidden on leave (after `hideDelay`), blur, Escape and scroll.
 */
export const Default: Story = {
  tags: ['modes', 'screenshot'],
  render: (args) => ({
    props: args,
    template: `<button type="button" [kawaiTooltip]="{ text: text, position: position, showDelay: showDelay, hideDelay: hideDelay }">Save</button>`,
  }),
};

/**
 * `look="glass"`: a frosted, see-through tooltip, for hosts over an image or a busy background. The
 * first one opens with the story; hover or focus the other to see it over the backdrop.
 */
export const Glass: Story = {
  // See-through glass may lose text contrast: `test:a11y` skips that one rule here.
  tags: ['screenshot', 'clear-glass'],
  decorators: [glassBackdrop],
  render: () => ({
    template: `
      <div style="display: flex; gap: 1rem; padding-block-end: 3rem">
        <button id="glass-tooltip" type="button" [kawaiTooltip]="{ text: 'Saves the current draft', look: 'glass', showDelay: 0 }">
          Save
        </button>
        <button type="button" [kawaiTooltip]="{ text: 'Shares a read-only link', look: 'glass', size: 'lg' }">
          Share
        </button>
      </div>
    `,
  }),
  // Opens the first tooltip, so axe, the screenshot and the style checks see the glass itself.
  play: async ({ canvasElement }) => {
    const button = canvasElement.querySelector('[id$="glass-tooltip"]');
    if (!button) {
      throw new Error('Glass: the first button is not rendered');
    }

    button.dispatchEvent(new MouseEvent('mouseenter'));
    await waitFor(() => {
      if (!document.querySelector('.kawai-tooltip:popover-open')) {
        throw new Error('Glass: the tooltip did not open');
      }
    });
  },
};

/**
 * The same inside `kawai-contrast="strong"` (on `<html>` or any element): nearly opaque glass, whose
 * text keeps 4.5:1 and whose control borders 3:1 over any backdrop.
 */
export const GlassStrong: Story = strongGlassStory(Glass);

/** `look="raised"`: no border, and a deeper shadow. */
export const Raised: Story = { ...raisedStory(Glass), tags: ['screenshot'] };

/** The shorthand: just the text, every other option at its default. */
export const Shorthand: Story = {
  render: () => ({
    template: `<button type="button" kawaiTooltip="Saves the current draft">Save</button>`,
  }),
};

/**
 * With `onlyWhenTruncated: true`, the tooltip only opens when the host's text is cut off.
 * The first line fits, so it shows no tooltip; the second is truncated, so it does, and it is
 * a tab stop so the keyboard can open it too.
 */
export const OnlyWhenTruncated: Story = {
  render: (args) => ({
    props: { ...args, long: `${args.text}, and keeps a backup copy` },
    styles: [
      `p { inline-size: 12rem; margin: 0.25rem 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }`,
    ],
    template: `
      <p [kawaiTooltip]="{ text: 'Short text', onlyWhenTruncated: true }">Short text</p>
      <p [kawaiTooltip]="{ text: long, position: position, onlyWhenTruncated: true }">{{ long }}</p>
    `,
  }),
};

/**
 * The built-in sizes, `sm`, `md` (the default) and `lg`: set one with `size`, for every
 * component of a section with the shared `provideKawaiDefaults({ size })` key, or add your own
 * in `tooltip.sizes`. Hover or focus each button to see its tooltip.
 */
export const Sizes: Story = {
  render: () => ({
    props: {},
    template: `
      <div id="sizes" style="display: grid; gap: 1rem; justify-items: start">
        <button id="size-sm" type="button" [kawaiTooltip]="{ text: 'A sm tooltip', size: 'sm' }">Small</button>
        <button id="size-md" type="button" [kawaiTooltip]="{ text: 'A md tooltip', size: 'md' }">Medium</button>
        <button id="size-lg" type="button" [kawaiTooltip]="{ text: 'A lg tooltip', size: 'lg' }">Large</button>
      </div>
    `,
  }),
};

/**
 * `motion`: with `expressive` the tooltip fades and grows in, and fades out; with `subtle` (the
 * default) and `none` it appears and goes at once. Its text is announced from the start either
 * way.
 */
export const Motion: Story = {
  render: () => ({
    props: {},
    template: `
      <div style="display: grid; gap: 1rem; justify-items: start">
        <button id="motion-subtle" type="button" [kawaiTooltip]="{ text: 'Appears at once', motion: 'subtle' }">Subtle</button>
        <button id="motion-expressive" type="button" [kawaiTooltip]="{ text: 'Fades in and out', motion: 'expressive' }">Expressive</button>
      </div>
    `,
  }),
};
