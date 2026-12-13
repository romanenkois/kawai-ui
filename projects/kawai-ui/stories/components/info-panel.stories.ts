import {
  type Meta,
  type StoryObj,
  componentWrapperDecorator,
  moduleMetadata,
} from '@storybook/angular';
import { fn } from 'storybook/test';

import {
  KawaiInfoPanelCellDirective,
  KawaiInfoPanelComponent,
  type KawaiInfoPanelItem,
} from '../../src/public-api';

const meta: Meta<KawaiInfoPanelComponent> = {
  title: 'Components/Info panel',
  component: KawaiInfoPanelComponent,
  decorators: [
    componentWrapperDecorator((story) => `<div style="max-inline-size: 20rem">${story}</div>`),
  ],
  args: { linkClicked: fn() },
  argTypes: {
    headingLevel: {
      description: 'Heading element of `title` items: `3` is `<h3>`.',
      control: 'inline-radio',
      options: [1, 2, 3, 4, 5, 6],
    },
    linksOverflow: {
      description: 'Panel default for fields without their own `linksOverflow`.',
      control: 'inline-radio',
      options: ['wrap', 'scroll'],
    },
    truncatedTabStops: {
      description:
        'Whether cut-off text is a tab stop, so the keyboard can open its tooltip. Default `true`.',
      control: 'boolean',
    },
  },
};
export default meta;
type Story = StoryObj<KawaiInfoPanelComponent>;

const ALL_ITEMS: KawaiInfoPanelItem[] = [
  { type: 'title', text: 'Order #1042' },
  { type: 'simple-text', text: 'Placed yesterday, ships in 2 days.' },
  { type: 'simple-text', text: 'No notes for this order.', muted: true },
  {
    type: 'fields',
    fields: [
      { label: 'Customer', value: 'Ada Lovelace' },
      {
        label: 'Tags',
        links: [
          { text: 'priority', value: 'priority' },
          { text: 'gift', value: 'gift' },
        ],
      },
      { label: 'Related', links: [], value: 'None' },
    ],
  },
  {
    type: 'table',
    columns: ['Item', { label: 'Qty', align: 'end' }, { label: 'Price', align: 'end' }],
    rows: [
      { header: 'Notebook', cells: [2, '12.00'] },
      { header: 'Pen', cells: [5, '7.50'] },
    ],
    footer: { header: 'Total', cells: [7, '19.50'] },
  },
  { type: 'button', link: { text: 'Open order', value: '1042' } },
];

/** Every item type in one panel. */
export const AllItemTypes: Story = { tags: ['modes', 'screenshot'], args: { items: ALL_ITEMS } };

/**
 * Text that does not fit is truncated; hover it to see the full value in a tooltip. Clipped
 * text is also a tab stop, so the keyboard reaches it too. Links and buttons truncate inside
 * themselves, and open their tooltip on keyboard focus.
 */
export const Truncation: Story = {
  args: {
    items: [
      { type: 'title', text: 'A title that is much too long to fit in this narrow panel' },
      {
        type: 'fields',
        fields: [
          { label: 'Address', value: '221B Baker Street, Marylebone, London NW1 6XE' },
          {
            label: 'Reports',
            links: [
              {
                text: 'Quarterly revenue report for every region, product line and sales channel',
                value: 'q3',
              },
            ],
          },
        ],
      },
      {
        type: 'button',
        link: {
          text: 'Open the full order history of this customer, with every invoice and refund',
          value: 'all',
        },
      },
    ],
  },
};

/**
 * `truncatedTabStops: false`: cut-off cells are no tab stops, so Tab goes straight to the next
 * control instead of stopping at every cell. Hover still shows the full text; keyboard users who
 * can see can't open it, while screen readers read every cell in full anyway.
 */
export const WithoutTabStops: Story = {
  args: {
    truncatedTabStops: false,
    items: [
      {
        type: 'table',
        columns: ['Planet', 'Atmosphere', 'Surface'],
        rows: [
          { header: 'Venus', cells: ['Carbon dioxide, nitrogen', 'Volcanic plains'] },
          { header: 'Mars', cells: ['Carbon dioxide, argon', 'Iron oxide dust'] },
        ],
      },
      { type: 'button', link: { text: 'Next control', value: 'next' } },
    ],
  },
};

/** With `linksOverflow: 'scroll'`, a long list of links scrolls on one line instead of wrapping. */
export const ScrollingLinks: Story = {
  args: {
    items: [
      {
        type: 'fields',
        fields: [
          {
            label: 'Tags',
            linksOverflow: 'scroll',
            links: ['alpha', 'beta', 'gamma', 'delta', 'epsilon', 'zeta', 'eta'].map((t) => ({
              text: t,
              value: t,
            })),
          },
        ],
      },
    ],
  },
};

/**
 * `linksOverflow="scroll"` on the panel makes every field's links scroll on one line, unless the
 * field sets its own `linksOverflow`.
 */
export const PanelLinksScroll: Story = {
  args: {
    linksOverflow: 'scroll',
    items: [
      {
        type: 'fields',
        fields: [
          {
            label: 'Tags',
            links: ['alpha', 'beta', 'gamma', 'delta', 'epsilon', 'zeta', 'eta'].map((t) => ({
              text: t,
              value: t,
            })),
          },
          {
            label: 'Wraps',
            linksOverflow: 'wrap',
            links: ['one', 'two', 'three', 'four', 'five', 'six', 'seven'].map((t) => ({
              text: t,
              value: t,
            })),
          },
        ],
      },
    ],
  },
};

/**
 * Table columns: a plain string is a start-aligned column; `{ label, align, template }` sets the
 * alignment (`end` for numbers) and names a projected `<ng-template kawaiInfoPanelCell>` that
 * renders the column's cells. Cells are `string | number`. A templated cell gets no tooltip:
 * here the status template shows a mark and the value as text.
 */
export const TableColumns: Story = {
  decorators: [moduleMetadata({ imports: [KawaiInfoPanelCellDirective] })],
  args: {
    items: [
      {
        type: 'table',
        columns: [
          'Planet',
          { label: 'Moons', align: 'end' },
          { label: 'Status', align: 'center', template: 'status' },
        ],
        rows: [
          { header: 'Earth', cells: [1, 'habitable'] },
          { header: 'Mars', cells: [2, 'surveyed'] },
          { header: 'Jupiter', cells: [95, 'gas giant'] },
        ],
        footer: { header: 'Total', cells: [98, ''] },
      },
    ],
  },
  render: (args) => ({
    props: args,
    template: `
      <kawai-info-panel [items]="items" (linkClicked)="linkClicked($event)">
        <ng-template kawaiInfoPanelCell="status" let-value>
          @if (value) {
            <span aria-hidden="true">{{ value === 'habitable' ? '●' : '○' }}</span> {{ value }}
          }
        </ng-template>
      </kawai-info-panel>
    `,
  }),
};

/**
 * The built-in sizes, `sm`, `md` (the default) and `lg`: set one with `size`, for every
 * component of a section with the shared `provideKawaiDefaults({ size })` key, or add your own
 * in `infoPanel.sizes`.
 */
export const Sizes: Story = {
  render: () => ({
    props: {
      items: [
        { type: 'title', text: 'Tile 07-mb' },
        {
          type: 'fields',
          fields: [
            { label: 'Rank', value: '8' },
            { label: 'Biome', value: 'Tundra' },
          ],
        },
      ],
    },
    template: `
      <div id="sizes" style="display: grid; gap: 1rem">
        <kawai-info-panel id="size-sm" size="sm" [items]="items" />
        <kawai-info-panel id="size-md" size="md" [items]="items" />
        <kawai-info-panel id="size-lg" size="lg" [items]="items" />
      </div>
    `,
  }),
};
