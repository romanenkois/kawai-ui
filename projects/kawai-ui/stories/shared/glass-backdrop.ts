import { type IStory, type StoryObj, componentWrapperDecorator } from '@storybook/angular';

/**
 * A busy backdrop for `glass` stories: a gradient and a few shapes behind the story, all from sys
 * colors, so it follows light and dark mode and shows the blur. Text outside the glass parts
 * would sit on it unchecked: stories keep their labels hidden or inside the glass.
 */
export const glassBackdrop = componentWrapperDecorator((story) => glassBackdropAround(story));

/** The space around a `raised` story, so its shadows aren't cut off. */
const raisedPage = componentWrapperDecorator(
  (story) =>
    `<div style="display: grid; gap: 1rem; justify-items: start; padding: 1rem">${story}</div>`,
);

/** `glassBackdrop` inside `kawai-contrast="strong"`, for glass at strong contrast. */
export const strongGlassBackdrop = componentWrapperDecorator(
  (story) => `<div kawai-contrast="strong">${glassBackdropAround(story)}</div>`,
);

/**
 * The `GlassStrong` twin of a `Glass` story: the same story inside `kawai-contrast="strong"`, with its
 * ids renamed (`glass-…` to `strong-glass-…`) so the two never share one on the docs page. It keeps
 * every axe rule, and takes no `screenshot` tag: `test-styles` measures strong contrast instead.
 */
export function strongGlassStory<Args>(glass: StoryObj<Args>): StoryObj<Args> {
  const render = glass.render;
  if (!render) {
    throw new Error('strongGlassStory: the Glass story has no render');
  }

  return {
    ...glass,
    tags: [],
    decorators: [strongGlassBackdrop],
    render: (args, context): IStory => {
      const rendered = render(args, context);
      return {
        ...rendered,
        template: rendered.template?.replaceAll('id="glass-', 'id="strong-glass-'),
      };
    },
  };
}

/**
 * The `Raised` twin of a `Glass` story: the same controls in `look="raised"`, on the page instead of
 * a busy backdrop, with their ids renamed (`glass-…` to `raised-glass-…`). Storybook reads tags from
 * the story file's text, never from a call, so the story adds its own:
 * `{ ...raisedStory(Glass), tags: ['screenshot'] }`.
 */
export function raisedStory<Args>(glass: StoryObj<Args>): StoryObj<Args> {
  const render = glass.render;
  if (!render) {
    throw new Error('raisedStory: the Glass story has no render');
  }

  return {
    ...glass,
    tags: [],
    decorators: [raisedPage],
    render: (args, context): IStory => {
      const rendered = render(args, context);
      return {
        ...rendered,
        template: rendered.template
          ?.replaceAll('look="glass"', 'look="raised"')
          .replaceAll("look: 'glass'", "look: 'raised'")
          .replaceAll('id="glass-', 'id="raised-glass-'),
      };
    },
  };
}

/** The backdrop of `glassBackdrop` around any markup, for a story that shows glass in one part. */
export function glassBackdropAround(content: string): string {
  return `
    <div
      style="position: relative; overflow: hidden; padding: 2rem; border-radius: var(--kawai-sys-radius-md);
        background: linear-gradient(135deg, var(--kawai-sys-color-primary), var(--kawai-sys-color-secondary) 55%, var(--kawai-sys-color-success))"
    >
      <span
        aria-hidden="true"
        style="position: absolute; inset-block-start: -1.5rem; inset-inline-start: 35%; inline-size: 7rem;
          block-size: 7rem; border-radius: 50%; background: var(--kawai-sys-color-surface)"
      ></span>
      <span
        aria-hidden="true"
        style="position: absolute; inset-block-end: -2rem; inset-inline-start: 1rem; inline-size: 9rem;
          block-size: 4rem; rotate: -12deg; background: var(--kawai-sys-color-text)"
      ></span>
      <span
        aria-hidden="true"
        style="position: absolute; inset-block: 0; inset-inline-end: 3rem; inline-size: 1.5rem;
          background: repeating-linear-gradient(var(--kawai-sys-color-on-primary) 0 0.25rem, transparent 0.25rem 0.75rem)"
      ></span>
      <div style="position: relative; display: grid; gap: 1rem; justify-items: start">${content}</div>
    </div>
  `;
}
