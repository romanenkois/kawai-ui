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
  KawaiDropdownComponent,
  KawaiDropdownContentDirective,
  type KawaiDropdownSize,
  KawaiDropdownTriggerDirective,
  type KawaiLook,
  type KawaiMotion,
  type KawaiPopupAlign,
  type KawaiPopupRender,
  type KawaiPopupSide,
  KawaiSwitchComponent,
  KawaiTextFieldComponent,
  provideKawaiDefaults,
} from '../../src/public-api';
import { glassBackdrop, raisedStory, strongGlassStory } from '../shared/glass-backdrop';
import { hapticsStory } from '../shared/haptics-story';

/** The `position` and `dismiss` options flattened into separate controls. */
interface Args {
  positionSide: KawaiPopupSide;
  positionAlign: KawaiPopupAlign;
  dismissOutsideClick: boolean;
  dismissEscape: boolean;
  dismissFocusOut: 'default' | 'on' | 'off';
  dismissScroll: 'default' | 'on' | 'off';
  render: KawaiPopupRender;
  stopClicks: boolean;
  look: KawaiLook;
  size: KawaiDropdownSize;
  motion: KawaiMotion;
  openChange: (open: boolean) => void;
}

/** `default` leaves the option out, so it follows `outsideClick` and `render`. */
function optional(value: 'default' | 'on' | 'off'): boolean | undefined {
  return value === 'default' ? undefined : value === 'on';
}

/** Presses the story's trigger and waits for the dropdown, so axe and the screenshot see it. */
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
        throw new Error(`#${trigger} did not open its dropdown`);
      }
    });
  };
}

/** Room for a dropdown to open in. */
function room(blockSize: string): ReturnType<typeof componentWrapperDecorator> {
  return componentWrapperDecorator(
    (story) => `<div style="min-block-size: ${blockSize}">${story}</div>`,
  );
}

const ACTIONS_STYLE = 'display: grid; justify-items: stretch';
const PLAIN_TEXT = 'margin: 0; max-inline-size: 16rem';

const meta: Meta<Args> = {
  title: 'Components/Dropdown',
  component: KawaiDropdownComponent,
  decorators: [
    moduleMetadata({
      imports: [
        KawaiButtonComponent,
        KawaiDropdownContentDirective,
        KawaiDropdownTriggerDirective,
        KawaiSwitchComponent,
        KawaiTextFieldComponent,
      ],
    }),
  ],
  args: {
    positionSide: 'bottom',
    positionAlign: 'start',
    dismissOutsideClick: true,
    dismissEscape: true,
    dismissFocusOut: 'default',
    dismissScroll: 'default',
    render: 'top-layer',
    stopClicks: false,
    look: 'plain',
    size: 'md',
    motion: 'subtle',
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
    dismissEscape: { description: '`dismiss.escape`' },
    dismissFocusOut: {
      description: '`dismiss.focusOut`; `default` follows `outsideClick`.',
      control: 'inline-radio',
      options: ['default', 'on', 'off'],
    },
    dismissScroll: {
      description: '`dismiss.scroll`; `default` follows `outsideClick` and `render`.',
      control: 'inline-radio',
      options: ['default', 'on', 'off'],
    },
    render: { control: 'inline-radio', options: ['top-layer', 'inline', 'contained'] },
    look: { control: 'inline-radio', options: ['plain', 'glass'] },
    size: { control: 'inline-radio', options: ['sm', 'md', 'lg'] },
    motion: { control: 'inline-radio', options: ['none', 'subtle', 'expressive'] },
  },
  render: (args) => ({
    props: {
      ...args,
      position: { side: args.positionSide, align: args.positionAlign },
      dismiss: {
        outsideClick: args.dismissOutsideClick,
        escape: args.dismissEscape,
        focusOut: optional(args.dismissFocusOut),
        scroll: optional(args.dismissScroll),
      },
      renamed: 0,
    },
    template: `
      <kawai-button variant="primary-hollow" id="trigger" [kawaiDropdownTrigger]="actions" aria-label="More actions">⋯</kawai-button>
      <kawai-dropdown
        #actions
        id="dropdown"
        [position]="position"
        [dismiss]="dismiss"
        [render]="render"
        [stopClicks]="stopClicks"
        [look]="look"
        [size]="size"
        [motion]="motion"
        (openChange)="openChange($event)"
      >
        <div style="${ACTIONS_STYLE}">
          <kawai-button variant="tertiary" width="full" (click)="actions.hide(); renamed = renamed + 1">Rename</kawai-button>
          <kawai-button variant="tertiary" width="full" (click)="actions.hide()">Duplicate</kawai-button>
          <kawai-button variant="tertiary" width="full" (click)="actions.hide()">Delete</kawai-button>
        </div>
      </kawai-dropdown>
    `,
  }),
};

export default meta;
type Story = StoryObj<Args>;

/**
 * A few actions behind a "⋯" button. `kawaiDropdownTrigger` opens and closes the dropdown and tells
 * screen readers so; Tab goes from the button into it. Each action calls `hide()` first: a click
 * inside never closes it by itself.
 */
export const Default: Story = {};

/** The same, open. */
export const Open: Story = {
  tags: ['modes', 'screenshot'],
  decorators: [room('12rem')],
  play: openWith('trigger'),
};

/**
 * `position`: a side (`top`, `right`, `bottom`, `left`) and where along it the box lines up
 * (`start`, `center`, `end`). A side without room gives way to the opposite one. `start` above and
 * below follows the text direction.
 */
export const Positions: Story = {
  decorators: [room('24rem')],
  render: () => ({
    props: {
      sides: ['top', 'right', 'bottom', 'left'],
      aligns: ['start', 'center', 'end'],
    },
    template: `
      <div style="display: grid; grid-template-columns: repeat(3, max-content); gap: 1rem; padding: 6rem 10rem">
        @for (side of sides; track side) {
          @for (align of aligns; track align) {
            <div>
              <kawai-button variant="primary-hollow" [id]="'position-' + side + '-' + align" width="8rem" [kawaiDropdownTrigger]="box">{{ side }} {{ align }}</kawai-button>
              <kawai-dropdown #box [position]="{ side: side, align: align }">
                <p style="margin: 0; inline-size: 9rem">On the {{ side }}, lined up at the {{ align }}.</p>
              </kawai-dropdown>
            </div>
          }
        }
      </div>
    `,
  }),
};

/**
 * Near the edges of the screen: at the bottom it opens above, at the side it moves back into view,
 * and content taller than the room on either side scrolls inside. Long text with nothing to focus
 * in it makes the box itself a tab stop, so the arrow keys can scroll it.
 */
export const AtTheEdges: Story = {
  parameters: { layout: 'fullscreen' },
  render: () => ({
    props: { lines: Array.from({ length: 40 }, (_line, index) => index + 1) },
    template: `
      <div id="edges" style="position: relative; block-size: 100vh; min-block-size: 20rem">
        <div style="position: absolute; inset-block-end: 1rem; inset-inline-start: 1rem">
          <kawai-button variant="primary-hollow" id="edge-bottom" [kawaiDropdownTrigger]="bottom">At the bottom</kawai-button>
          <kawai-dropdown #bottom id="edge-bottom-dropdown"><p style="${PLAIN_TEXT}">No room below, so it opens above its button.</p></kawai-dropdown>
        </div>
        <div style="position: absolute; inset-block-start: 1rem; inset-inline-end: 1rem">
          <kawai-button variant="primary-hollow" id="edge-side" [kawaiDropdownTrigger]="side">At the side</kawai-button>
          <kawai-dropdown #side id="edge-side-dropdown"><p style="${PLAIN_TEXT}">Wider than its button, so it moves back into view.</p></kawai-dropdown>
        </div>
        <div style="position: absolute; inset-block-start: 40%; inset-inline-start: 1rem">
          <kawai-button variant="primary-hollow" id="edge-tall" [kawaiDropdownTrigger]="tall">Taller than the screen</kawai-button>
          <kawai-dropdown #tall id="edge-tall-dropdown">
            @for (line of lines; track line) {
              <p style="${PLAIN_TEXT}">Line {{ line }} of a long text.</p>
            }
          </kawai-dropdown>
        </div>
      </div>
    `,
  }),
};

/**
 * Opened from code, at a point: `show({ anchor: { x: $event.clientX, y: $event.clientY } })`. A
 * click elsewhere in the area moves it there instead of closing it. With `element` in the anchor,
 * the point moves with that element while the page scrolls. The button calls `toggle()` with a point
 * of the screen, which nothing moves.
 */
export const AtAPoint: Story = {
  render: () => ({
    props: {
      spot: { x: 0, y: 0 },
      place: function (
        this: { spot: { x: number; y: number } },
        event: MouseEvent,
        area: HTMLElement,
      ): { x: number; y: number; element: HTMLElement } {
        const { left, top } = area.getBoundingClientRect();
        this.spot = {
          x: Math.round(event.clientX - left),
          y: Math.round(event.clientY - top),
        };
        return { x: event.clientX, y: event.clientY, element: area };
      },
    },
    template: `
      <div
        #area
        id="point-area"
        style="block-size: 16rem; display: grid; place-items: center; border: 1px dashed var(--kawai-sys-color-border); border-radius: var(--kawai-sys-radius-md); cursor: crosshair"
        (click)="card.show({ anchor: place($event, area) })"
      >
        Click anywhere in here
      </div>
      <kawai-button variant="primary-hollow" id="point-corner" style="margin-block-start: 1rem" (click)="card.toggle({ anchor: { x: 40, y: 40 } })">In the corner of the screen</kawai-button>
      <kawai-dropdown #card id="point-dropdown" [position]="{ side: 'right', align: 'start' }">
        <div style="display: grid; gap: 0.5rem; justify-items: start">
          <strong>Tile {{ spot.x }}, {{ spot.y }}</strong>
          <span>Ocean, 12°C</span>
          <kawai-button size="sm" (click)="card.hide()">Explore</kawai-button>
        </div>
      </kawai-dropdown>
    `,
  }),
};

/**
 * `[dismiss]="false"`: it stays open on a click outside, on Tab and when other dropdowns open. While
 * the page scrolls, it follows its button and hides while that is out of view. Escape still closes
 * it.
 */
export const StayOpen: Story = {
  render: () => ({
    template: `
      <div
        id="stay-scroller"
        role="region"
        aria-label="Scrolling page"
        tabindex="0"
        style="block-size: 16rem; overflow: auto; border: 1px solid var(--kawai-sys-color-border)"
      >
        <div style="block-size: 48rem; padding: 6rem 1rem">
          <kawai-button variant="primary-hollow" id="stay-open" [kawaiDropdownTrigger]="pinned">Pin the card</kawai-button>
          <kawai-dropdown #pinned id="stay-dropdown" [dismiss]="false">
            <p style="${PLAIN_TEXT}">Scroll: it stays with its button.</p>
          </kawai-dropdown>
        </div>
      </div>
    `,
  }),
  play: openWith('stay-open'),
};

/**
 * One inside another: opening the inner one keeps the outer one open, a click in the outer one
 * closes only the inner, and Escape closes one at a time. Closing the outer closes both.
 */
export const Nested: Story = {
  decorators: [room('20rem')],
  render: () => ({
    props: { ocean: true, desert: false },
    template: `
      <kawai-button variant="primary-hollow" id="nested-outer" [kawaiDropdownTrigger]="filter">Filter</kawai-button>
      <kawai-dropdown #filter id="nested-outer-dropdown" size="lg">
        <div style="display: grid; gap: 0.75rem; justify-items: start">
          <kawai-text-field label="Name" />
          <kawai-button variant="primary-hollow" id="nested-inner" [kawaiDropdownTrigger]="biomes">Biomes</kawai-button>
          <kawai-dropdown #biomes id="nested-inner-dropdown" position="right">
            <div style="display: grid; gap: 0.5rem">
              <kawai-switch label="Ocean" [(value)]="ocean" />
              <kawai-switch label="Desert" [(value)]="desert" />
            </div>
          </kawai-dropdown>
        </div>
      </kawai-dropdown>
    `,
  }),
};

/**
 * `render="inline"`: in the page's own stacking, so your own drawer with a `z-index` above 1 covers
 * it (`--kawai-comp-dropdown-z-index` sets another), while an ancestor's `overflow` still doesn't cut
 * it off. Set it once for the app with
 * `provideKawaiDefaults({ dropdown: { render: 'inline' } })`. Each trigger needs its own dropdown
 * right after it.
 */
export const Inline: Story = {
  render: () => ({
    template: `
      <div style="position: relative; block-size: 14rem">
        <div id="inline-clip" style="overflow: hidden; block-size: 4rem; padding: 1rem; border: 1px solid var(--kawai-sys-color-border)">
          <kawai-button variant="primary-hollow" id="inline" [kawaiDropdownTrigger]="box">Open under the drawer</kawai-button>
          <kawai-dropdown #box id="inline-dropdown" render="inline" [dismiss]="false">
            <p style="margin: 0; inline-size: 20rem">The box around the button doesn't cut it off, and the drawer covers it.</p>
          </kawai-dropdown>
        </div>
        <div
          id="inline-drawer"
          style="position: absolute; inset-block: 0; inset-inline-start: 14rem; inline-size: 12rem; z-index: 10; padding: 1rem; box-sizing: border-box; background: var(--kawai-sys-color-surface-hover); color: var(--kawai-sys-color-text)"
        >
          A drawer of the app
        </div>
      </div>
    `,
  }),
  play: openWith('inline'),
};

/**
 * `render="contained"`: inside its scroll container, which needs `position: relative`. It scrolls
 * with the rows and is cut off at the container's edge like them. Each row has its own dropdown,
 * with a content template so nothing in it exists while it is closed.
 */
export const Contained: Story = {
  render: () => ({
    props: { rows: ['Ocean', 'Desert', 'Forest', 'Tundra', 'Swamp', 'Steppe', 'Reef', 'Dunes'] },
    template: `
      <div
        id="contained-list"
        role="region"
        aria-label="Biomes"
        tabindex="0"
        style="position: relative; overflow: auto; inline-size: 18rem; block-size: 14rem; border: 1px solid var(--kawai-sys-color-border)"
      >
        @for (row of rows; track row) {
          <div style="display: flex; justify-content: space-between; align-items: center; padding: 0.25rem 0.5rem">
            {{ row }}
            <span>
              <kawai-button [id]="'contained-' + row" variant="tertiary" [aria-label]="'Actions for ' + row" [kawaiDropdownTrigger]="menu">⋯</kawai-button>
              <kawai-dropdown #menu [id]="'contained-' + row + '-dropdown'" render="contained" [position]="{ align: 'end' }">
                <ng-template kawaiDropdownContent>
                  <div style="${ACTIONS_STYLE}">
                    <kawai-button variant="tertiary" width="full" (click)="menu.hide()">Rename</kawai-button>
                    <kawai-button variant="tertiary" width="full" (click)="menu.hide()">Delete</kawai-button>
                  </div>
                </ng-template>
              </kawai-dropdown>
            </span>
          </div>
        }
      </div>
    `,
  }),
};

/**
 * `stopClicks`: a press on "⋯" or on an action stays in the dropdown. Without it the click goes on to
 * the elements around it, as clicks do, and here would open the row too. Set it once for an app full
 * of clickable rows with `provideKawaiDefaults({ dropdown: { stopClicks: true } })`. The cell's own
 * text alignment and `white-space` don't reach the box.
 */
export const InAClickableRow: Story = {
  decorators: [room('16rem')],
  render: () => ({
    props: { rows: ['Ocean', 'Desert', 'Forest'], opened: 'no row' },
    template: `
      <p style="margin-block-start: 0">Opened: <span id="row-opened">{{ opened }}</span></p>
      <table style="border-collapse: collapse; inline-size: 20rem">
        <thead>
          <tr>
            <th scope="col" style="text-align: start">Biome</th>
            <th scope="col" style="text-align: end">Actions</th>
          </tr>
        </thead>
        <tbody>
          @for (row of rows; track row) {
            <tr style="cursor: pointer; border-block-start: 1px solid var(--kawai-sys-color-border)" (click)="opened = row">
              <td><kawai-button variant="tertiary">{{ row }}</kawai-button></td>
              <td style="text-align: end; white-space: nowrap">
                <kawai-button [id]="'row-' + row" variant="tertiary" [aria-label]="'Actions for ' + row" [kawaiDropdownTrigger]="menu">⋯</kawai-button>
                <kawai-dropdown #menu [id]="'row-' + row + '-dropdown'" [stopClicks]="true" [position]="{ align: 'end' }">
                  <p style="margin: 0; inline-size: 12rem">Renaming keeps the tiles; deleting gives them back to the ocean.</p>
                  <div style="${ACTIONS_STYLE}">
                    <kawai-button [id]="'row-' + row + '-rename'" variant="tertiary" width="full" (click)="menu.hide()">Rename</kawai-button>
                    <kawai-button variant="tertiary" width="full" (click)="menu.hide()">Delete</kawai-button>
                  </div>
                </kawai-dropdown>
              </td>
            </tr>
          }
        </tbody>
      </table>
    `,
  }),
  play: openWith('row-Ocean'),
};

/**
 * One dropdown for many buttons: it moves to the one pressed, and `(click)` on each says which row
 * it is about. The `<ng-template kawaiDropdownContent>` is created on opening and destroyed once it
 * has closed, so it starts fresh each time.
 */
export const ContentTemplate: Story = {
  decorators: [room('12rem')],
  render: () => ({
    props: { rows: ['Ocean', 'Desert', 'Forest'], active: 'Ocean' },
    template: `
      <div style="display: flex; gap: 1rem">
        @for (row of rows; track row) {
          <kawai-button variant="primary-hollow" [kawaiDropdownTrigger]="shared" (click)="active = row">{{ row }}</kawai-button>
        }
      </div>
      <kawai-dropdown #shared>
        <ng-template kawaiDropdownContent>
          <div style="display: grid; gap: 0.5rem">
            <strong>{{ active }}</strong>
            <kawai-text-field label="New name" />
            <kawai-button (click)="shared.hide()">Save</kawai-button>
          </div>
        </ng-template>
      </kawai-dropdown>
    `,
  }),
};

/**
 * The built-in sizes, `sm`, `md` (the default) and `lg`: the padding around your content. The width
 * follows the content; `--kawai-comp-dropdown-width` sets another.
 */
export const Sizes: Story = {
  decorators: [room('8rem')],
  render: () => ({
    props: { sizes: ['sm', 'md', 'lg'], open: { sm: true, md: true, lg: true } },
    template: `
      <div style="display: grid; grid-template-columns: repeat(3, 9rem)">
        @for (size of sizes; track size) {
          <div>
            <kawai-button variant="primary-hollow" [id]="'size-' + size" [kawaiDropdownTrigger]="box">{{ size }}</kawai-button>
            <kawai-dropdown #box [id]="'size-' + size + '-dropdown'" [size]="size" [dismiss]="false" [(open)]="open[size]">
              <p style="margin: 0">Size {{ size }}</p>
            </kawai-dropdown>
          </div>
        }
      </div>
    `,
  }),
};

/**
 * The built-in looks, `plain` (the default) and `glass`. Change them, or add your own, under
 * `looks` in `provideKawaiDefaults()`: colors, a blur, a shadow, a gradient border.
 */
export const Looks: Story = {
  decorators: [room('8rem')],
  render: () => ({
    props: { looks: ['plain', 'glass'] },
    template: `
      <div style="display: grid; grid-template-columns: repeat(2, 12rem)">
        @for (look of looks; track look) {
          <div>
            <kawai-button variant="primary-hollow" [kawaiDropdownTrigger]="box">{{ look }}</kawai-button>
            <kawai-dropdown #box [look]="look" [dismiss]="false"><p style="margin: 0">Look {{ look }}</p></kawai-dropdown>
          </div>
        }
      </div>
    `,
  }),
};

/** `look="glass"`: the page shows through, blurred. A glass button in it still blurs the page. */
export const Glass: Story = {
  // See-through glass may lose text contrast: `test:a11y` skips that one rule here.
  tags: ['screenshot', 'clear-glass'],
  decorators: [glassBackdrop],
  render: () => ({
    template: `
      <div style="padding-block-end: 7rem">
        <kawai-button id="glass-trigger" look="glass" variant="secondary-hollow" [kawaiDropdownTrigger]="card">Tile</kawai-button>
        <kawai-dropdown #card id="glass-dropdown" look="glass" size="lg">
          <div style="display: grid; gap: 0.5rem; justify-items: start">
            <strong>Ocean</strong>
            <span>12°C, 3 ships in range</span>
            <kawai-button look="glass" variant="secondary-hollow" (click)="card.hide()">Explore</kawai-button>
          </div>
        </kawai-dropdown>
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
  decorators: [room('8rem')],
  render: () => ({
    props: { motions: ['none', 'subtle', 'expressive'] },
    template: `
      <div style="display: flex; gap: 1rem">
        @for (motion of motions; track motion) {
          <kawai-button variant="primary-hollow" [kawaiDropdownTrigger]="box">{{ motion }}</kawai-button>
          <kawai-dropdown #box [motion]="motion"><p style="${PLAIN_TEXT}">This one moves with motion {{ motion }}.</p></kawai-dropdown>
        }
      </div>
    `,
  }),
};

/**
 * App-wide defaults, here `provideKawaiDefaults({ dropdown: { position: 'right', size: 'lg' } })`.
 * The second dropdown sets its own `position`, which wins.
 */
export const WithAppDefaults: Story = {
  decorators: [
    applicationConfig({
      providers: [provideKawaiDefaults({ dropdown: { position: 'right', size: 'lg' } })],
    }),
    room('8rem'),
  ],
  render: () => ({
    template: `
      <div style="display: grid; gap: 1rem; justify-items: start">
        <kawai-button variant="primary-hollow" [kawaiDropdownTrigger]="defaults">From app defaults</kawai-button>
        <kawai-dropdown #defaults><p style="${PLAIN_TEXT}">On the right, with the lg padding.</p></kawai-dropdown>
        <kawai-button variant="primary-hollow" [kawaiDropdownTrigger]="own">Its own position</kawai-button>
        <kawai-dropdown #own position="bottom"><p style="${PLAIN_TEXT}">Below, with the lg padding.</p></kawai-dropdown>
      </div>
    `,
  }),
};

/**
 * `haptics`: what the user feels on a phone. Here a function that says what it was given: `open`
 * and `close`. For its trigger, Escape and a click outside, not for `hide()` from your code. With
 * `true` Chrome on Android vibrates for 24 ms. Off by default: switch it on for every control with
 * the shared `provideKawaiDefaults({ haptics })` key.
 */
export const Haptics: Story = hapticsStory({
  template: `
    <div>
      <button type="button" [kawaiDropdownTrigger]="menu">Actions</button>
      <kawai-dropdown #menu [haptics]="play"><p style="${PLAIN_TEXT}">Any content.</p></kawai-dropdown>
    </div>
  `,
});
