import {
  type Meta,
  type StoryObj,
  applicationConfig,
  componentWrapperDecorator,
  moduleMetadata,
} from '@storybook/angular';
import { fn } from 'storybook/test';

import {
  KawaiAccordionBodyDirective,
  KawaiAccordionComponent,
  KawaiAccordionHeadingDirective,
  type KawaiAccordionHeadingOptions,
  KawaiAccordionIndicatorDirective,
  type KawaiAccordionIndicatorOptions,
  type KawaiAccordionLayoutOptions,
  type KawaiAccordionOverflow,
  type KawaiDeepPartial,
  type KawaiHeadingLevel,
  type KawaiLabelAlign,
  type KawaiTooltipPosition,
  provideKawaiDefaults,
} from '../../src/public-api';
import { glassBackdrop, raisedStory, strongGlassStory } from '../shared/glass-backdrop';
import { hapticsStory } from '../shared/haptics-story';

/** The `heading`, `indicator` and `layout` options flattened into separate controls. */
interface Args {
  headingText: string;
  headingTruncate: boolean;
  headingTooltip: KawaiTooltipPosition | 'none';
  headingAlign: KawaiLabelAlign;
  headingLevel: KawaiHeadingLevel;
  indicatorPosition: 'start' | 'end' | 'none';
  indicatorRotate: 'default' | 'on' | 'off';
  layoutBody: KawaiAccordionLayoutOptions['body'];
  layoutInnerCorners: KawaiAccordionLayoutOptions['innerCorners'];
  layoutBorder: boolean;
  expanded: boolean;
  overflow: KawaiAccordionOverflow;
  region: boolean;
  disabled: boolean;
  content: string;
  expandedChange: (expanded: boolean) => void;
}

function headingOptions(args: Args): KawaiDeepPartial<KawaiAccordionHeadingOptions> {
  return {
    text: args.headingText,
    truncate: args.headingTruncate,
    tooltip: args.headingTooltip === 'none' ? null : { position: args.headingTooltip },
    align: args.headingAlign,
  };
}

function indicatorOptions(args: Args): KawaiDeepPartial<KawaiAccordionIndicatorOptions> | null {
  if (args.indicatorPosition === 'none') {
    return null;
  }
  return args.indicatorRotate === 'default'
    ? { position: args.indicatorPosition }
    : { position: args.indicatorPosition, rotate: args.indicatorRotate === 'on' };
}

function layoutOptions(args: Args): KawaiDeepPartial<KawaiAccordionLayoutOptions> {
  return {
    body: args.layoutBody,
    innerCorners: args.layoutInnerCorners,
    border: args.layoutBorder,
  };
}

const BODY = `<ng-template kawaiAccordionBody><p style="margin: 0">{{ content }}</p></ng-template>`;

/** Renders the accordion with `inner` as its templates. The story owns `expanded`, like an app. */
function render(inner: string): NonNullable<Meta<Args>['render']> {
  return (args) => ({
    props: {
      ...args,
      heading: headingOptions(args),
      indicator: indicatorOptions(args),
      layout: layoutOptions(args),
    },
    template: `
      <kawai-accordion
        [heading]="heading"
        [headingLevel]="headingLevel"
        [indicator]="indicator"
        [layout]="layout"
        [expanded]="expanded"
        [overflow]="overflow"
        [region]="region"
        [disabled]="disabled"
        (expandedChange)="expanded = $event; expandedChange($event)"
      >
        ${inner}
      </kawai-accordion>
    `,
  });
}

const meta: Meta<Args> = {
  title: 'Components/Accordion',
  component: KawaiAccordionComponent,
  decorators: [
    moduleMetadata({
      imports: [
        KawaiAccordionBodyDirective,
        KawaiAccordionHeadingDirective,
        KawaiAccordionIndicatorDirective,
      ],
    }),
    componentWrapperDecorator((story) => `<div style="max-inline-size: 20rem">${story}</div>`),
  ],
  args: {
    headingText: 'Details',
    headingTruncate: true,
    headingTooltip: 'bottom',
    headingAlign: 'start',
    headingLevel: 2,
    indicatorPosition: 'end',
    indicatorRotate: 'default',
    layoutBody: 'attached',
    layoutInnerCorners: 'rounded',
    layoutBorder: true,
    expanded: true,
    overflow: 'hidden',
    region: true,
    disabled: false,
    content: 'Body content. It expands and collapses with a height animation.',
    expandedChange: fn(),
  },
  argTypes: {
    headingText: { description: '`heading.text`, or `heading` as a shorthand.' },
    headingTruncate: { description: '`heading.truncate`' },
    headingTooltip: {
      description: '`heading.tooltip.position`; `none` is `heading.tooltip: null`.',
      control: 'inline-radio',
      options: ['top', 'bottom', 'left', 'right', 'none'],
    },
    headingAlign: {
      description: '`heading.align` within the header.',
      control: 'inline-radio',
      options: ['start', 'center', 'end'],
    },
    headingLevel: {
      description: 'Heading element around the header button: `2` is `<h2>`.',
      control: 'inline-radio',
      options: [1, 2, 3, 4, 5, 6],
    },
    indicatorPosition: {
      description: '`indicator.position`; `none` is `indicator: null`.',
      control: 'inline-radio',
      options: ['start', 'end', 'none'],
    },
    indicatorRotate: {
      description: '`indicator.rotate`; `default` leaves it out (on for the chevron).',
      control: 'inline-radio',
      options: ['default', 'on', 'off'],
    },
    layoutBody: {
      description: '`layout.body`, or `layout` as a shorthand.',
      control: 'inline-radio',
      options: ['attached', 'separated'],
    },
    layoutInnerCorners: {
      description: '`layout.innerCorners`: separated layout only, while expanded.',
      control: 'inline-radio',
      options: ['rounded', 'square'],
    },
    layoutBorder: { description: '`layout.border`' },
    overflow: { control: 'inline-radio', options: ['hidden', 'scroll'] },
    region: {
      description:
        '`region`: the expanded body is a `region` landmark named by the header button. Turn off where many accordions sit together.',
      control: 'boolean',
    },
    disabled: {
      description:
        '`disabled`: the header button stays focusable (`aria-disabled`) but never toggles.',
    },
    content: { description: 'Story only: text placed in the body template.' },
  },
  render: render(BODY),
};
export default meta;
type Story = StoryObj<Args>;

export const Expanded: Story = { tags: ['modes', 'screenshot'] };

export const Collapsed: Story = { args: { expanded: false } };

/**
 * No `[expanded]` binding at all: the accordion starts collapsed and its header button opens and
 * closes it by itself. `(expandedChange)` still reports each press.
 */
export const WithoutBinding: Story = {
  render: (args) => ({
    props: args,
    template: `
      <kawai-accordion id="unbound" heading="Opens by itself" (expandedChange)="expandedChange($event)">
        <ng-template kawaiAccordionBody><p style="margin: 0">No state in the parent.</p></ng-template>
      </kawai-accordion>
    `,
  }),
};

/** `disabled`: the header button stays focusable but never toggles; the body keeps its state. */
export const Disabled: Story = { args: { disabled: true } };

/** Inside a `<fieldset disabled>` the header looks like a `disabled` one (below it). */
export const InDisabledFieldset: Story = {
  render: () => ({
    template: `
      <div style="display: grid; gap: 0.5rem">
        <fieldset disabled style="margin: 0; padding: 0; border: 0">
          <legend style="padding: 0">Shipping</legend>
          <kawai-accordion id="fieldset-accordion" heading="Address" [expanded]="false">
            <ng-template kawaiAccordionBody><p style="margin: 0">Street and city.</p></ng-template>
          </kawai-accordion>
        </fieldset>
        <kawai-accordion id="disabled-accordion" heading="Address" [expanded]="false" disabled>
          <ng-template kawaiAccordionBody><p style="margin: 0">Street and city.</p></ng-template>
        </kawai-accordion>
      </div>
    `,
  }),
};

/** `indicator="start"` puts the chevron before the heading. */
export const IndicatorAtStart: Story = { tags: ['modes'], args: { indicatorPosition: 'start' } };

/** `[indicator]="null"` renders no indicator. */
export const NoIndicator: Story = { args: { indicatorPosition: 'none' } };

/** `heading.align: 'center'` centers the heading text in the header. */
export const CenteredHeading: Story = { args: { headingAlign: 'center' } };

/** `layout="separated"`: header and body are separate boxes with a gap between them. */
export const Separated: Story = { args: { layoutBody: 'separated' } };

/** Separated with `innerCorners: 'square'`: the facing corners turn square while expanded. */
export const SeparatedSquareCorners: Story = {
  args: { layoutBody: 'separated', layoutInnerCorners: 'square' },
};

/**
 * `look="glass"`: a frosted, see-through item in the text color, for an accordion over an image or
 * a busy background, attached and separated. In the separated layout the body's drop shadow stops
 * at the collapse clip.
 */
export const Glass: Story = {
  // See-through glass may lose text contrast: `test:a11y` skips that one rule here.
  tags: ['screenshot', 'clear-glass'],
  decorators: [glassBackdrop],
  render: (args) => ({
    props: args,
    template: `
      <div style="display: grid; gap: 1rem; justify-self: stretch">
        <kawai-accordion id="glass-accordion" look="glass" heading="Shipping" [(expanded)]="expanded">
          ${BODY}
        </kawai-accordion>
        <kawai-accordion look="glass" heading="Returns" layout="separated" [expanded]="true">
          ${BODY}
        </kawai-accordion>
      </div>
    `,
  }),
};

/**
 * The same inside `kawai-contrast="strong"` (on `<html>` or any element): nearly opaque glass, whose
 * text keeps 4.5:1 and whose control borders 3:1 over any backdrop.
 */
export const GlassStrong: Story = strongGlassStory(Glass);

/** `look="raised"`: an item that stands up from the page with a soft shadow and no border. */
export const Raised: Story = { ...raisedStory(Glass), tags: ['screenshot'] };

/**
 * `[layout]="{ border: false }"` removes the outline, which `plain` only draws under strong
 * contrast and `glass` always, and the line between header and body of a variant that has one.
 */
export const NoBorder: Story = { args: { layoutBorder: false } };

/** A heading too long for the header is truncated; the full text shows in a tooltip. */
export const LongHeading: Story = {
  args: { headingText: 'A very long accordion heading that does not fit on one line' },
};

/** With `heading.truncate: false`, a long heading wraps instead. */
export const LongHeadingWrapping: Story = {
  args: {
    headingText: 'A very long accordion heading that does not fit on one line',
    headingTruncate: false,
  },
};

/** With `overflow: 'scroll'`, wide content scrolls inside the body instead of being clipped. */
export const ScrollingBody: Story = {
  args: { overflow: 'scroll', content: 'unbroken_wide_content_'.repeat(6) },
};

/**
 * A `kawaiAccordionHeading` template replaces the heading text and lays itself out. The
 * `heading` text becomes the header button's accessible label.
 */
export const CustomHeading: Story = {
  args: { headingText: 'Billing, 2 issues' },
  render: render(`
    <ng-template kawaiAccordionHeading let-expanded>
      <span style="display: flex; gap: 0.5rem; align-items: center">
        <span>Billing</span>
        <span style="padding: 0 0.375rem; border-radius: 999px; background: var(--kawai-sys-color-surface-hover); font-weight: 400">
          2 issues{{ expanded ? '' : ' (collapsed)' }}
        </span>
      </span>
    </ng-template>
    ${BODY}
  `),
};

/**
 * A `kawaiAccordionIndicator` template replaces the chevron. It isn't rotated by default, so it
 * can swap symbols using `expanded`.
 */
export const CustomIndicator: Story = {
  render: render(`
    <ng-template kawaiAccordionIndicator let-expanded>{{ expanded ? '−' : '+' }}</ng-template>
    ${BODY}
  `),
};

/**
 * App-level defaults: `provideKawaiDefaults()` in the app config makes every accordion
 * separated, with the indicator at the start. These accordions pass no options of their own;
 * the second one overrides `layout` on the instance, which wins over the app level.
 */
export const WithAppDefaults: Story = {
  decorators: [
    applicationConfig({
      providers: [provideKawaiDefaults({ accordion: { layout: 'separated', indicator: 'start' } })],
    }),
  ],
  render: (args) => ({
    props: args,
    template: `
      <kawai-accordion heading="From app defaults" [(expanded)]="expanded">
        ${BODY}
      </kawai-accordion>
      <div style="block-size: 0.5rem"></div>
      <kawai-accordion heading="Instance: layout attached" layout="attached" [expanded]="true">
        ${BODY}
      </kawai-accordion>
    `,
  }),
};

/**
 * Many accordions side by side, e.g. a sidebar of panels: `region: false` (here for all of them
 * through `provideKawaiDefaults({ accordion: { region: false } })`) keeps their bodies out of the
 * landmark list, so landmark navigation isn't crowded. The headings still structure the page.
 */
export const ManyWithoutRegions: Story = {
  decorators: [
    applicationConfig({ providers: [provideKawaiDefaults({ accordion: { region: false } })] }),
  ],
  render: () => ({
    template: `
      <div style="display: grid; gap: 0.5rem">
        @for (name of ['Map', 'Planet', 'Fleet', 'Research', 'Log']; track name) {
          <kawai-accordion [heading]="name" [headingLevel]="3" [expanded]="true">
            <ng-template kawaiAccordionBody><p style="margin: 0">{{ name }} details.</p></ng-template>
          </kawai-accordion>
        }
      </div>
    `,
  }),
};

/**
 * The built-in sizes, `sm`, `md` (the default) and `lg`: set one with `size`, for every
 * component of a section with the shared `provideKawaiDefaults({ size })` key, or add your own
 * in `accordion.sizes`.
 */
export const Sizes: Story = {
  render: (args) => ({
    props: { ...args, open: { sm: true, md: true, lg: true } },
    template: `
      <div id="sizes" style="display: grid; gap: 1rem">
        <kawai-accordion id="size-sm" heading="Small" size="sm" [expanded]="open.sm" (expandedChange)="open.sm = $event; expandedChange($event)"><ng-template kawaiAccordionBody><p style="margin: 0">The body of a sm accordion.</p></ng-template></kawai-accordion>
        <kawai-accordion id="size-md" heading="Medium" size="md" [expanded]="open.md" (expandedChange)="open.md = $event; expandedChange($event)"><ng-template kawaiAccordionBody><p style="margin: 0">The body of a md accordion.</p></ng-template></kawai-accordion>
        <kawai-accordion id="size-lg" heading="Large" size="lg" [expanded]="open.lg" (expandedChange)="open.lg = $event; expandedChange($event)"><ng-template kawaiAccordionBody><p style="margin: 0">The body of a lg accordion.</p></ng-template></kawai-accordion>
      </div>
    `,
  }),
};

/**
 * `haptics`: what the user feels on a phone. Here a function that says what it was given: `open`
 * and `close`. With `true` Chrome on Android vibrates for 24 ms. Off by default: switch it on for
 * every control with the shared `provideKawaiDefaults({ haptics })` key.
 */
export const Haptics: Story = hapticsStory({
  template:
    '<kawai-accordion heading="Details" [haptics]="play"><ng-template kawaiAccordionBody>The body.</ng-template></kawai-accordion>',
});
