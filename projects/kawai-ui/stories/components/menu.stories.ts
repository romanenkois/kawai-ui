import {
  type Meta,
  type StoryObj,
  applicationConfig,
  componentWrapperDecorator,
  moduleMetadata,
} from '@storybook/angular';
import { fn, waitFor } from 'storybook/test';

import {
  KawaiButtonComponent,
  type KawaiLook,
  KawaiMenuComponent,
  KawaiMenuContextTriggerDirective,
  type KawaiMenuItem,
  KawaiMenuItemDirective,
  type KawaiMenuSize,
  KawaiMenuTriggerDirective,
  type KawaiMotion,
  type KawaiPopupAlign,
  type KawaiPopupRender,
  type KawaiPopupSide,
  provideKawaiDefaults,
} from '../../src/public-api';
import { glassBackdrop, raisedStory, strongGlassStory } from '../shared/glass-backdrop';
import { hapticsStory } from '../shared/haptics-story';

/** The `position` and `dismiss` options flattened into separate controls. */
interface Args {
  items: readonly string[];
  positionSide: KawaiPopupSide;
  positionAlign: KawaiPopupAlign;
  dismissOutsideClick: boolean;
  render: KawaiPopupRender;
  stopClicks: boolean;
  look: KawaiLook;
  size: KawaiMenuSize;
  motion: KawaiMotion;
  action: (action: string) => void;
  itemClicked: (item: string) => void;
  openChange: (open: boolean) => void;
}

/** Room for a menu to open in. */
function room(blockSize: string): ReturnType<typeof componentWrapperDecorator> {
  return componentWrapperDecorator(
    (story) => `<div style="min-block-size: ${blockSize}">${story}</div>`,
  );
}

/** Opens the story's menu from the keyboard, so its first item is marked, and waits for it. */
function openWith(trigger: string): NonNullable<Story['play']> {
  return async ({ canvasElement }) => {
    const button = canvasElement.querySelector<HTMLElement>(
      `[id$="${trigger}"] button, button[id$="${trigger}"]`,
    );
    if (!button) {
      throw new Error(`#${trigger} is not rendered`);
    }

    button.click();
    await waitFor(() => {
      if (button.getAttribute('aria-expanded') !== 'true') {
        throw new Error(`#${trigger} did not open its menu`);
      }
    });
  };
}

const TILE_ACTIONS: readonly (KawaiMenuItem & { icon: string; shortcut?: string })[] = [
  { actionId: 'inspect', label: 'Inspect', icon: '◎', shortcut: 'I' },
  { actionId: 'copy-id', label: 'Copy id', icon: '⧉', shortcut: 'C' },
  { actionId: 'parent', label: 'Go to parent', icon: '↑', disabled: true },
  { actionId: 'delete', label: 'Delete', icon: '✕', danger: true },
];

const meta: Meta<Args> = {
  title: 'Components/Menu',
  component: KawaiMenuComponent,
  decorators: [
    moduleMetadata({
      imports: [
        KawaiButtonComponent,
        KawaiMenuContextTriggerDirective,
        KawaiMenuItemDirective,
        KawaiMenuTriggerDirective,
      ],
    }),
  ],
  args: {
    items: ['Edit', 'Copy', 'Delete'],
    positionSide: 'bottom',
    positionAlign: 'start',
    dismissOutsideClick: true,
    render: 'top-layer',
    stopClicks: false,
    look: 'plain',
    size: 'md',
    motion: 'subtle',
    action: fn(),
    itemClicked: fn(),
    openChange: fn(),
  },
  argTypes: {
    positionSide: {
      description: '`position.side`, or `position` as a shorthand.',
      control: 'inline-radio',
      options: ['top', 'right', 'bottom', 'left'],
    },
    positionAlign: {
      description: '`position.align`',
      control: 'inline-radio',
      options: ['start', 'center', 'end'],
    },
    dismissOutsideClick: {
      description: '`dismiss.outsideClick`, or `dismiss` as a shorthand: `false` stays open.',
    },
    render: { control: 'inline-radio', options: ['top-layer', 'inline', 'contained'] },
    look: { control: 'inline-radio', options: ['plain', 'raised', 'glass'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    motion: { control: 'inline-radio', options: ['none', 'subtle', 'expressive'] },
  },
  render: (args) => ({
    props: {
      ...args,
      position: { side: args.positionSide, align: args.positionAlign },
    },
    template: `
      <kawai-button variant="primary-hollow" id="trigger" [kawaiMenuTrigger]="actions" aria-label="More actions">⋯</kawai-button>
      <kawai-menu
        #actions
        id="menu"
        [items]="items"
        [position]="position"
        [dismiss]="dismissOutsideClick"
        [render]="render"
        [stopClicks]="stopClicks"
        [look]="look"
        [size]="size"
        [motion]="motion"
        (action)="action($event)"
        (itemClicked)="itemClicked($event)"
        (openChange)="openChange($event)"
      />
    `,
  }),
};

export default meta;
type Story = StoryObj<Args>;

/**
 * A "⋯" button with a few actions, given as plain strings. `kawaiMenuTrigger` opens and closes the
 * menu; a press closes it and emits the string in `action`. With the button focused, Enter, Space
 * and the arrow keys open it too.
 */
export const Default: Story = {};

/** The same, opened from the keyboard: its first item is marked. */
export const Open: Story = {
  tags: ['modes', 'screenshot'],
  decorators: [room('12rem')],
  play: openWith('trigger'),
};

/**
 * Objects: `actionId` is what `action` emits, `label` what shows. `disabled` greys an item out; the
 * keyboard still reaches it, so screen readers hear of it. `danger` is for what can't be undone: it
 * is only a color, so the label has to say it too.
 */
export const Objects: Story = {
  tags: ['modes', 'screenshot'],
  decorators: [room('13rem')],
  render: (args) => ({
    props: { action: args.action, items: TILE_ACTIONS, last: 'nothing' },
    template: `
      <kawai-button variant="primary-hollow" id="objects" [kawaiMenuTrigger]="tile">Tile</kawai-button>
      <kawai-menu #tile id="objects-menu" [items]="items" (action)="last = $event; action($event)" />
      <p>Last action: {{ last }}</p>
    `,
  }),
  play: openWith('objects'),
};

/**
 * Your own objects, as they are: `itemKeys` names the keys that hold the id and the label, or reads
 * them with a function.
 */
export const OwnObjects: Story = {
  decorators: [room('10rem')],
  render: (args) => ({
    props: {
      action: args.action,
      formats: [
        { extension: 'png', name: 'Image' },
        { extension: 'csv', name: 'Table' },
      ],
    },
    template: `
      <kawai-button variant="primary-hollow" [kawaiMenuTrigger]="formatMenu">Export</kawai-button>
      <kawai-menu
        #formatMenu
        [items]="formats"
        [itemKeys]="{ actionId: 'extension', label: 'name' }"
        (action)="action($event)"
      />
    `,
  }),
};

/**
 * `kawaiMenuItem` draws the inside of every item: here an icon, the label and a shortcut. Handed
 * the items once more, it is type-checked. The keyboard, the disabled state and the press stay the
 * menu's, and typing still finds an item by its `label`.
 */
export const ItemTemplate: Story = {
  tags: ['screenshot'],
  decorators: [room('13rem')],
  render: (args) => ({
    props: { action: args.action, items: TILE_ACTIONS },
    template: `
      <kawai-button variant="primary-hollow" id="template" [kawaiMenuTrigger]="tile">Tile</kawai-button>
      <kawai-menu #tile id="template-menu" [items]="items" (action)="action($event)">
        <ng-template [kawaiMenuItem]="items" let-item>
          <span aria-hidden="true" class="icon">{{ item.icon }}</span>
          {{ item.label }}
          @if (item.shortcut) {
            <kbd class="shortcut" style="margin-inline-start: auto; font: inherit">{{ item.shortcut }}</kbd>
          }
        </ng-template>
      </kawai-menu>
    `,
  }),
  play: openWith('template'),
};

/**
 * A label longer than the menu may be wide (`--kawai-comp-menu-max-width`) stays on one line, with
 * its whole text in a tooltip while the item is active.
 */
export const LongLabels: Story = {
  decorators: [room('10rem')],
  render: () => ({
    props: {
      items: [
        'Rename',
        'Move every ship in range to the nearest harbour that still has room for all of them',
      ],
    },
    template: `
      <kawai-button variant="primary-hollow" id="long" [kawaiMenuTrigger]="long">Fleet</kawai-button>
      <kawai-menu #long id="long-menu" [items]="items" />
    `,
  }),
  play: openWith('long'),
};

/** More items than the screen has room for: the menu scrolls, and the arrow keys bring items in. */
export const ManyItems: Story = {
  render: () => ({
    props: { items: Array.from({ length: 60 }, (_item, index) => `Action ${index + 1}`) },
    template: `
      <kawai-button variant="primary-hollow" id="many" [kawaiMenuTrigger]="many">Many</kawai-button>
      <kawai-menu #many id="many-menu" [items]="items" />
    `,
  }),
};

/**
 * Opened from code where a canvas is clicked: `show({ anchor: { x, y, element } })`. A click
 * elsewhere in it moves the menu. With no button to name it, it needs an `aria-label`.
 */
export const AtAPoint: Story = {
  render: (args) => ({
    props: {
      action: args.action,
      at: (event: MouseEvent, element: HTMLElement) => ({
        x: event.clientX,
        y: event.clientY,
        element: element,
      }),
    },
    template: `
      <div
        #area
        id="point-area"
        style="block-size: 16rem; display: grid; place-items: center; border: 1px dashed var(--kawai-sys-color-border); border-radius: var(--kawai-sys-radius-md); cursor: crosshair"
        (click)="tile.show({ anchor: at($event, area) })"
      >
        Click anywhere in here
      </div>
      <kawai-menu #tile id="point-menu" aria-label="Tile actions" [items]="['Inspect', 'Copy id', 'Go to parent']" (action)="action($event)" />
    `,
  }),
};

/**
 * `kawaiMenuContextTrigger`: a right-click in the area opens the menu there, in place of the
 * browser's; Shift+F10 opens it at what has the focus. Never the only way to an action, since
 * iPhones and some keyboards can't ask for it: the "⋯" button shares the same menu. `menuRequested`
 * says where it was asked for, with no `point` for the keyboard.
 */
export const ContextMenu: Story = {
  render: (args) => ({
    props: { action: args.action, items: TILE_ACTIONS, point: undefined },
    template: `
      <div
        id="context-area"
        [kawaiMenuContextTrigger]="tile"
        (menuRequested)="point = $event.point"
        style="block-size: 16rem; display: flex; gap: 1rem; align-items: center; justify-content: center; border: 1px dashed var(--kawai-sys-color-border); border-radius: var(--kawai-sys-radius-md)"
      >
        Right-click anywhere in here
        <kawai-button variant="primary-hollow" id="context-button" [kawaiMenuTrigger]="tile" aria-label="Tile actions">⋯</kawai-button>
      </div>
      <kawai-menu #tile id="context-menu" aria-label="Tile actions" [items]="items" (action)="action($event)" />
      <p>Asked for: {{ point ? 'by the mouse at ' + point.x + ', ' + point.y : point === null ? 'by the keyboard' : 'not yet' }}</p>
    `,
  }),
};

/** One menu for the button of every row: each button's `(click)` says which row it is about. */
export const SharedByRows: Story = {
  decorators: [room('14rem')],
  render: () => ({
    props: { biomes: ['Ocean', 'Desert', 'Forest'], biome: '', done: 'nothing yet' },
    template: `
      @for (name of biomes; track name) {
        <div style="display: flex; justify-content: space-between; align-items: center; inline-size: 16rem">
          {{ name }}
          <kawai-button variant="tertiary" [aria-label]="'Actions for ' + name" [kawaiMenuTrigger]="shared" (click)="biome = name">⋯</kawai-button>
        </div>
      }
      <kawai-menu #shared [items]="['Rename', 'Delete']" (action)="done = $event + ' ' + biome" />
      <p>Done: {{ done }}</p>
    `,
  }),
};

/** The built-in sizes: items as tall as a button of that size (24, 32 and 40px). */
export const Sizes: Story = {
  decorators: [room('11rem')],
  render: () => ({
    props: { sizes: ['sm', 'md', 'lg'], open: { sm: true, md: true, lg: true } },
    template: `
      <div style="display: grid; grid-template-columns: repeat(3, 9rem)">
        @for (size of sizes; track size) {
          <div>
            <kawai-button variant="primary-hollow" [size]="size" [id]="'size-' + size" [kawaiMenuTrigger]="menu">{{ size }}</kawai-button>
            <kawai-menu #menu [id]="'size-' + size + '-menu'" [size]="size" [dismiss]="false" [(open)]="open[size]" [items]="['Edit', 'Copy', 'Delete']" />
          </div>
        }
      </div>
    `,
  }),
};

/** `look="glass"`: the page shows through, blurred. */
export const Glass: Story = {
  // See-through glass may lose text contrast: `test:a11y` skips that one rule here.
  tags: ['screenshot', 'clear-glass'],
  decorators: [glassBackdrop],
  render: () => ({
    props: { items: TILE_ACTIONS },
    template: `
      <div style="padding-block-end: 9rem">
        <kawai-button id="glass-trigger" look="glass" variant="secondary-hollow" [kawaiMenuTrigger]="tile">Tile</kawai-button>
        <kawai-menu #tile id="glass-menu" look="glass" [items]="items" />
      </div>
    `,
  }),
  play: openWith('glass-trigger'),
};

/**
 * The same inside `kawai-contrast="strong"` (on `<html>` or any element): the opaque glass level, whose
 * text keeps 4.5:1 and whose borders 3:1 over any backdrop.
 */
export const GlassStrong: Story = strongGlassStory(Glass);

/** `look="raised"`: no border, and a deeper shadow under the box. */
export const Raised: Story = { ...raisedStory(Glass), tags: ['screenshot'] };

/**
 * `motion`: `subtle` (the default) fades in and out, `expressive` also grows from its button, and
 * `none` appears and goes at once, as every one does with reduced motion.
 */
export const Motion: Story = {
  decorators: [room('10rem')],
  render: () => ({
    props: { motions: ['none', 'subtle', 'expressive'] },
    template: `
      <div style="display: flex; gap: 1rem">
        @for (motion of motions; track motion) {
          <kawai-button variant="primary-hollow" [kawaiMenuTrigger]="menu">{{ motion }}</kawai-button>
          <kawai-menu #menu [motion]="motion" [items]="['Edit', 'Copy', 'Delete']" />
        }
      </div>
    `,
  }),
};

/**
 * App-wide defaults, here `provideKawaiDefaults({ menu: { position: 'right', size: 'lg' } })`. The
 * second menu sets its own `position`, which wins.
 */
export const WithAppDefaults: Story = {
  decorators: [
    applicationConfig({
      providers: [provideKawaiDefaults({ menu: { position: 'right', size: 'lg' } })],
    }),
    room('12rem'),
  ],
  render: () => ({
    template: `
      <div style="display: grid; gap: 1rem; justify-items: start">
        <kawai-button variant="primary-hollow" [kawaiMenuTrigger]="defaults">From app defaults</kawai-button>
        <kawai-menu #defaults [items]="['Edit', 'Copy']" />
        <kawai-button variant="primary-hollow" [kawaiMenuTrigger]="own">Its own position</kawai-button>
        <kawai-menu #own position="bottom" [items]="['Edit', 'Copy']" />
      </div>
    `,
  }),
};

/**
 * `haptics`: what the user feels on a phone. Here a function that says what it was given: `open`
 * and `close` for its trigger, a right-click, Escape and a click outside, and `press` for an item.
 * Off by default: switch it on for every control with the shared `provideKawaiDefaults({ haptics })`
 * key.
 */
export const Haptics: Story = hapticsStory({
  template: `
    <div>
      <button type="button" [kawaiMenuTrigger]="menu">Actions</button>
      <kawai-menu #menu [haptics]="play" [items]="['Edit', 'Copy']" />
    </div>
  `,
});
