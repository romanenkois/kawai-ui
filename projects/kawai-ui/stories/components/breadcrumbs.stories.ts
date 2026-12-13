import {
  type Meta,
  type StoryObj,
  applicationConfig,
  componentWrapperDecorator,
  moduleMetadata,
} from '@storybook/angular';
import { fn } from 'storybook/test';

import {
  type KawaiBreadcrumbsButtonItem,
  KawaiBreadcrumbsComponent,
  KawaiBreadcrumbsIconDirective,
  type KawaiBreadcrumbsItem,
  type KawaiBreadcrumbsLinkClick,
  KawaiBreadcrumbsSeparatorDirective,
  provideKawaiDefaults,
} from '../../src/public-api';

/** A tile's path: each id is its parent's with one more letter. */
const TILE: KawaiBreadcrumbsItem[] = [
  '07',
  '07-m',
  '07-mb',
  '07-mbk',
  '07-mbkq',
  '07-mbkqz',
  '07-mbkqzr',
].map((id) => ({ text: id, value: id }));

const PAGES: KawaiBreadcrumbsItem[] = [
  { text: 'Home', link: '#home' },
  { text: 'Planets', link: '#planets' },
  { text: 'Gas giants', link: '#gas-giants' },
  { text: 'Jupiter', link: '#jupiter' },
];

const LONG: KawaiBreadcrumbsItem[] = [
  { text: 'Planets', value: 'planets' },
  { text: 'A moon with a name far too long for any row it will ever be in', value: 'moon' },
  { text: 'The crater with the second longest name in the whole solar system', value: 'crater' },
];

const HOME_ICON = `
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="1.5">
    <path d="M2 7.5 8 2.5l6 5M3.5 6.5v7h9v-7" />
  </svg>`;

const meta: Meta<KawaiBreadcrumbsComponent> = {
  title: 'Components/Breadcrumbs',
  component: KawaiBreadcrumbsComponent,
  decorators: [
    moduleMetadata({
      imports: [KawaiBreadcrumbsIconDirective, KawaiBreadcrumbsSeparatorDirective],
    }),
    componentWrapperDecorator(
      (story) => `<div id="row" style="max-inline-size: 16rem">${story}</div>`,
    ),
  ],
  args: { items: TILE, itemClicked: fn(), linkClicked: fn() },
  argTypes: {
    items: { control: 'object' },
    overflow: {
      description: 'What a path too long for its row does. Default `scroll`.',
      control: 'inline-radio',
      options: ['scroll', 'wrap', 'expand'],
    },
    separator: {
      description: 'Text between crumbs, hidden from screen readers. Default `›`.',
      control: 'text',
    },
    strings: {
      description: 'Text for screen readers, for translation: `strings.path` and `strings.more`.',
      control: 'object',
    },
    ariaLabel: { name: 'aria-label', description: 'Name of this path.', control: 'text' },
  },
  // The story is the parent: stepping up shortens the path, and links stay in the story.
  render: (args) => {
    const props = {
      ...args,
      stepTo: function (item: KawaiBreadcrumbsButtonItem): void {
        props.items = props.items.slice(0, props.items.indexOf(item) + 1);
      },
      follow: function ({ item, event }: KawaiBreadcrumbsLinkClick): void {
        event.preventDefault();
        props.items = props.items.slice(0, props.items.indexOf(item) + 1);
      },
    };
    return {
      props: { state: props },
      template: `
        <kawai-breadcrumbs
          [items]="state.items"
          [overflow]="state.overflow"
          [separator]="state.separator"
          [strings]="state.strings"
          [aria-label]="state.ariaLabel"
          (itemClicked)="state.stepTo($event); state.itemClicked($event)"
          (linkClicked)="state.follow($event); state.linkClicked($event)"
        >
          <ng-template kawaiBreadcrumbsIcon="home">${HOME_ICON}</ng-template>
        </kawai-breadcrumbs>
      `,
    };
  },
};
export default meta;
type Story = StoryObj<KawaiBreadcrumbsComponent>;

/**
 * A path that acts in place: every crumb before the last is a button, and stepping up shortens the
 * path. Too long for its row, it scrolls, starting at the current crumb.
 */
export const Default: Story = { tags: ['modes', 'screenshot'] };

/**
 * Crumbs with a `link` are real links, and the path is a navigation landmark. `linkClicked` lets
 * the app navigate with its router; Ctrl-click still opens a new tab.
 */
export const Links: Story = { args: { items: PAGES } };

/** A path that fits its row. */
export const Short: Story = { args: { items: TILE.slice(0, 3) } };

/**
 * In a flex toolbar the row is exactly as wide as the path, and no crumb is cut off, however short
 * the current one is.
 */
export const ShortInToolbar: Story = {
  render: () => ({
    props: {
      chapter: [
        { text: 'Chapter', value: 'chapter' },
        { text: '12', value: '12' },
      ],
      tile: [
        { text: '07', value: '07' },
        { text: '1', value: '1' },
      ],
    },
    template: `
      <div style="display: flex">
        <kawai-breadcrumbs id="toolbar-chapter" aria-label="Chapter" [items]="chapter" />
      </div>
      <div style="display: flex">
        <kawai-breadcrumbs id="toolbar-tile" aria-label="Tile" [items]="tile" />
      </div>
    `,
  }),
};

/** `overflow: 'wrap'`: a long path goes on over more lines. */
export const Wrap: Story = { args: { overflow: 'wrap' } };

/**
 * `overflow: 'expand'`: the crumbs after the first hide behind a `…`, as few as needed. It shows
 * them all, until the path changes.
 */
export const Expand: Story = { tags: ['modes'], args: { overflow: 'expand' } };

/** A row of exactly the path's width, one slightly too narrow, and one in a flex toolbar. */
export const ExpandAtTheEdge: Story = {
  render: () => ({
    props: { items: TILE.slice(0, 4) },
    template: `
      <div style="display: grid; gap: 1rem; inline-size: 30rem">
        <div id="edge-fits" style="inline-size: max-content">
          <kawai-breadcrumbs overflow="expand" aria-label="Fits" [items]="items" />
        </div>
        <div style="inline-size: max-content">
          <div id="edge-narrow" style="inline-size: calc(100% - 1px)">
            <kawai-breadcrumbs overflow="expand" aria-label="Too narrow" [items]="items" />
          </div>
        </div>
        <div style="display: flex; inline-size: 10rem">
          <kawai-breadcrumbs id="edge-flex" overflow="expand" aria-label="In a toolbar" [items]="items" />
        </div>
      </div>
    `,
  }),
};

/** When the first crumb, the `…` and the current one are still too wide, the crumbs are cut off. */
export const ExpandLongCrumbs: Story = { args: { overflow: 'expand', items: LONG } };

/** Only the crumbs that need more than half of the room are cut off: a short one stays whole. */
export const ExpandOneLongCrumb: Story = {
  render: () => ({
    props: {
      longFirst: [LONG[1], LONG[0], { text: 'Io', value: 'io' }],
      longCurrent: LONG,
      two: [LONG[1], { text: 'Io', value: 'io' }],
    },
    template: `
      <div style="display: grid; grid-template-columns: minmax(0, 1fr); gap: 1rem">
        <kawai-breadcrumbs id="long-first" overflow="expand" aria-label="Long first" [items]="longFirst" />
        <kawai-breadcrumbs id="long-current" overflow="expand" aria-label="Long current" [items]="longCurrent" />
        <div style="display: flex">
          <kawai-breadcrumbs id="long-two" overflow="expand" aria-label="Two crumbs" [items]="two" />
        </div>
      </div>
    `,
  }),
};

/** A crumb is never wider than its row; hover or focus it to read it in full. */
export const LongCrumb: Story = { args: { items: LONG } };

/** The same, wrapping. */
export const LongCrumbWrap: Story = { args: { overflow: 'wrap', items: LONG } };

/** One long crumb alone fills the row. The keyboard can focus it while it is cut off. */
export const LongCurrentAlone: Story = { args: { items: LONG.slice(2) } };

/**
 * `icon` names a projected `kawaiBreadcrumbsIcon` template. With `iconOnly` the text is the name
 * for screen readers, and a tooltip.
 */
export const Icons: Story = {
  args: {
    items: [
      { text: 'Home', link: '#home', icon: 'home', iconOnly: true },
      { text: 'Houses', link: '#houses', icon: 'home' },
      { text: 'Attic', link: '#attic' },
    ],
  },
};

/** The separator as text. */
export const Separator: Story = { args: { items: PAGES.slice(0, 3), separator: '/' } };

/** The separator as a template, for an icon. */
export const SeparatorTemplate: Story = {
  render: () => ({
    props: { items: PAGES.slice(0, 3) },
    template: `
      <kawai-breadcrumbs [items]="items">
        <ng-template kawaiBreadcrumbsSeparator>
          <svg width="8" height="8" viewBox="0 0 8 8" fill="currentColor" style="display: block">
            <circle cx="4" cy="4" r="2" />
          </svg>
        </ng-template>
      </kawai-breadcrumbs>
    `,
  }),
};

/** In right-to-left text the path starts at the right, and `›` mirrors itself. */
export const RightToLeft: Story = {
  render: () => ({
    props: {
      items: ['בית', 'כוכבי לכת', 'ענקי גז', 'צדק', 'ירחים', 'אירופה'].map((text) => ({
        text: text,
        value: text,
      })),
    },
    template: `
      <div dir="rtl" style="display: grid; gap: 1rem">
        <kawai-breadcrumbs id="rtl-scroll" aria-label="גלילה" [items]="items" />
        <kawai-breadcrumbs id="rtl-expand" aria-label="הרחבה" overflow="expand" [items]="items" />
      </div>
    `,
  }),
};

/** App defaults: translated, collapsing, with slashes. */
export const AppDefaults: Story = {
  decorators: [
    applicationConfig({
      providers: [
        provideKawaiDefaults({
          breadcrumbs: {
            overflow: 'expand',
            separator: '/',
            strings: { path: 'Pfad', more: '{count} weitere anzeigen' },
          },
        }),
      ],
    }),
  ],
};

/**
 * The built-in sizes, `sm`, `md` (the default) and `lg`: set one with `size`, for every
 * component of a section with the shared `provideKawaiDefaults({ size })` key, or add your own
 * in `breadcrumbs.sizes`.
 */
export const Sizes: Story = {
  render: (args) => ({
    props: {
      ...args,
      path: [
        { text: 'Home', link: '#home' },
        { text: 'Planets', link: '#planets' },
        { text: 'Jupiter', link: '#jupiter' },
      ],
    },
    template: `
      <div id="sizes" style="display: grid; gap: 1rem">
        <kawai-breadcrumbs id="size-sm" size="sm" [items]="path" (linkClicked)="$event.event.preventDefault(); linkClicked($event)" />
        <kawai-breadcrumbs id="size-md" size="md" [items]="path" (linkClicked)="$event.event.preventDefault(); linkClicked($event)" />
        <kawai-breadcrumbs id="size-lg" size="lg" [items]="path" (linkClicked)="$event.event.preventDefault(); linkClicked($event)" />
      </div>
    `,
  }),
};

/**
 * `motion: 'expressive'`: a crumb shrinks a little while pressed, and the crumbs behind the `…`
 * fade and grow in once it is used.
 */
export const Motion: Story = {
  render: (args) => ({
    props: args,
    template: `
      <div style="display: grid; gap: 1rem; max-inline-size: 14rem">
        <kawai-breadcrumbs id="motion-subtle" motion="subtle" overflow="expand" [items]="items" (itemClicked)="itemClicked($event)" />
        <kawai-breadcrumbs id="motion-expressive" motion="expressive" overflow="expand" [items]="items" (itemClicked)="itemClicked($event)" />
      </div>
    `,
  }),
};
