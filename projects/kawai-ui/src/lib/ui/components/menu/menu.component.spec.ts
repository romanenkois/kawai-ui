import { Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../../../defaults/kawai-defaults';
import { expectNoAxeViolations } from '../../../testing/axe';
import { recordHaptics } from '../../../testing/haptics';
import { KawaiButtonComponent } from '../button/button.component';
import { KawaiDropdownTriggerDirective } from '../dropdown/dropdown-trigger.directive';
import { KawaiDropdownComponent } from '../dropdown/dropdown.component';
import { KawaiMenuContextTriggerDirective } from './menu-context-trigger.directive';
import { KawaiMenuItemDirective } from './menu-templates.directive';
import { KawaiMenuTriggerDirective } from './menu-trigger.directive';
import { KawaiMenuComponent } from './menu.component';
import type { KawaiMenuActionId, KawaiMenuItem, KawaiMenuRequest } from './menu.model';
import { menuRowOf } from './menu.util';

// #region Helpers

/**
 * jsdom has no popovers: its own stylesheet hides every `[popover]`, and nothing in a hidden element
 * takes focus. This shows the box while the component does.
 */
const popoverStyles = document.createElement('style');
popoverStyles.textContent = '.box.shown { display: flex !important; }';

let warnings: string[] = [];
let fixture: ComponentFixture<unknown>;

function element(selector: string): HTMLElement {
  const found = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(selector);
  if (!found) {
    throw new Error(`${selector} is not rendered`);
  }
  return found;
}

function isOpen(id = 'menu'): boolean {
  const { classList } = element(`#${id} > .box`);
  return classList.contains('shown') && !classList.contains('closing');
}

function list(id = 'menu'): HTMLElement {
  return element(`#${id} [role="menu"]`);
}

function items(id = 'menu'): HTMLElement[] {
  return Array.from(list(id).querySelectorAll<HTMLElement>('[role="menuitem"]'));
}

function item(label: string, id = 'menu'): HTMLElement {
  const found = items(id).find(({ textContent }) => textContent.includes(label));
  if (!found) {
    throw new Error(`no item ${label} in #${id}`);
  }
  return found;
}

/** The text of what has the focus: an item's label. */
function focused(): string {
  return document.activeElement?.textContent.trim() ?? '';
}

/** jsdom has no layout: a box sits where its `left` and `top` put it, all else at the corner. */
function mockLayout(): void {
  vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1000);
  vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(600);
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: Element,
  ): DOMRect {
    const style = this instanceof HTMLElement && this.classList.contains('box') ? this.style : null;
    return new DOMRect(parseFloat(style?.left ?? '') || 0, parseFloat(style?.top ?? '') || 0, 0, 0);
  });
}

/** Lets renders, the timeout after an outside click and the next frame pass. */
async function settle(): Promise<void> {
  await fixture.whenStable();
  await new Promise<void>((resolve) => setTimeout(resolve, 40));
  await fixture.whenStable();
}

/** A mouse button goes down, which moves the focus, as in a browser. */
function pointerDown(target: HTMLElement, button = 0): void {
  target.dispatchEvent(
    new MouseEvent('pointerdown', { bubbles: true, composed: true, button: button }),
  );
  const taker = target.closest<HTMLElement>('button, [tabindex]');
  if (taker) {
    taker.focus();
  } else if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
}

/** A press of the mouse as a browser reports it. */
async function press(target: HTMLElement): Promise<void> {
  pointerDown(target);
  target.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, composed: true }));
  target.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, detail: 1 }));
  await settle();
}

/** Opens a menu as Enter on its button does: a click no mouse made. */
async function openByKeyboard(id: string): Promise<void> {
  const button = element(`#${id}`);
  button.focus();
  button.click();
  await settle();
}

async function pressKey(key: string, init: KeyboardEventInit = {}): Promise<KeyboardEvent> {
  const event = new KeyboardEvent('keydown', {
    key: key,
    bubbles: true,
    cancelable: true,
    ...init,
  });
  (document.activeElement ?? document.body).dispatchEvent(event);
  await settle();
  return event;
}

/** A right-click: the mouse's own, or what a browser sends for Shift+F10. */
async function rightClick(
  target: HTMLElement,
  init: MouseEventInit = { button: 2 },
): Promise<MouseEvent> {
  if (init.button === 2) {
    pointerDown(target, 2);
  }
  const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, ...init });
  target.dispatchEvent(event);
  await settle();
  return event;
}

function moveMouse(target: HTMLElement, x: number): void {
  target.dispatchEvent(
    new PointerEvent('pointermove', { bubbles: true, pointerType: 'mouse', clientX: x }),
  );
}

async function render(host: new () => unknown): Promise<void> {
  fixture = TestBed.createComponent(host);
  await settle();
}

beforeEach(() => {
  document.head.append(popoverStyles);
  warnings = [];
  vi.spyOn(console, 'warn').mockImplementation((message: unknown) => {
    warnings.push(String(message));
  });
});

afterEach(() => {
  popoverStyles.remove();
  vi.restoreAllMocks();
});

// #endregion Helpers

// #region Opening and pressing

@Component({
  template: `
    <button id="more" aria-label="More actions" [kawaiMenuTrigger]="menu">⋯</button>
    <kawai-menu
      #menu
      id="menu"
      [items]="items()"
      (action)="actions.push($event); focusSeen = focusedId()"
      (itemClicked)="clicked.push($event)"
      (openChange)="changes.push($event)"
    />
    <kawai-button id="own" aria-label="Own" [kawaiMenuTrigger]="menu">⋯</kawai-button>
    <button id="after">After</button>
  `,
  imports: [KawaiButtonComponent, KawaiMenuComponent, KawaiMenuTriggerDirective],
})
class StringsComponent {
  readonly menu = viewChild.required<KawaiMenuComponent<string>>('menu');
  readonly items = signal<string[]>(['Edit', 'Copy', 'Cut', 'Delete']);
  readonly actions: string[] = [];
  readonly clicked: string[] = [];
  readonly changes: boolean[] = [];
  focusSeen = '';

  focusedId(): string {
    return document.activeElement?.id ?? '';
  }
}

describe('KawaiMenuComponent', () => {
  let host: StringsComponent;

  beforeEach(async () => {
    await render(StringsComponent);
    host = fixture.componentInstance as StringsComponent;
  });

  it('shows each string as an item, only while open', async () => {
    expect(items()).toHaveLength(0);
    await press(element('#more'));
    expect(items().map(({ textContent }) => textContent.trim())).toEqual(host.items());

    await press(element('#more'));
    expect(isOpen()).toBe(false);
    expect(items()).toHaveLength(0);
  });

  it('closes, gives the focus back, and only then emits the string both ways', async () => {
    await press(element('#more'));
    await press(item('Copy'));

    expect(isOpen()).toBe(false);
    expect(host.actions).toEqual(['Copy']);
    expect(host.clicked).toEqual(['Copy']);
    expect(host.focusSeen).toBe('more');
    expect(host.changes).toEqual([true, false]);
  });

  it('tells screen readers on the real button, inside a kawai-button too', async () => {
    for (const button of [element('#more'), element('#own button')]) {
      expect(button.getAttribute('aria-haspopup')).toBe('menu');
      expect(button.getAttribute('aria-expanded')).toBe('false');
      expect(button.getAttribute('aria-controls')).toBe(list().id);

      await press(button);
      expect(button.getAttribute('aria-expanded')).toBe('true');
      expect(list().getAttribute('aria-labelledby')).toBe(button.id);
      await press(button);
    }
    expect(warnings).toEqual([]);
  });

  it('marks the first item for the keyboard, and none for the mouse', async () => {
    await openByKeyboard('more');
    expect(focused()).toBe('Edit');
    await pressKey('Escape');

    await press(element('#more'));
    expect(document.activeElement).toBe(list());
    expect(list().querySelector('.active')).toBeNull();
    await pressKey('ArrowUp');
    expect(focused()).toBe('Delete');
  });

  it('opens with the arrow keys on its button, at either end', async () => {
    element('#more').focus();
    expect((await pressKey('ArrowDown')).defaultPrevented).toBe(true);
    expect(focused()).toBe('Edit');
    await pressKey('Escape');
    expect(document.activeElement).toBe(element('#more'));

    await pressKey('ArrowUp');
    expect(focused()).toBe('Delete');
  });

  it('moves with the arrow keys, round at the ends, and with Home and End', async () => {
    await openByKeyboard('more');
    await pressKey('ArrowUp');
    expect(focused()).toBe('Delete');
    await pressKey('ArrowDown');
    expect(focused()).toBe('Edit');
    await pressKey('End');
    expect(focused()).toBe('Delete');
    await pressKey('Home');
    expect(focused()).toBe('Edit');
  });

  it('finds an item by typing', async () => {
    await openByKeyboard('more');
    await pressKey('c');
    expect(focused()).toBe('Copy');
    await pressKey('u');
    expect(focused()).toBe('Cut');
  });

  it('presses an item with Enter and Space, not while the key is held down', async () => {
    await openByKeyboard('more');
    await pressKey('Enter', { repeat: true });
    expect(host.actions).toEqual([]);

    await pressKey('Enter');
    expect(host.actions).toEqual(['Edit']);
    expect((await pressKey('Enter', { repeat: true })).defaultPrevented).toBe(true); // the button
  });

  it('does not open again as the Space that pressed an item is let go', async () => {
    await openByKeyboard('more');
    await pressKey(' ');
    expect(document.activeElement).toBe(element('#more'));

    const release = new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true });
    element('#more').dispatchEvent(release);
    expect(release.defaultPrevented).toBe(true);

    await pressKey(' ');
    const ownRelease = new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true });
    element('#more').dispatchEvent(ownRelease);
    expect(ownRelease.defaultPrevented).toBe(false);
  });

  it('closes on Tab with the focus back first, so the browser moves on from the button', async () => {
    await openByKeyboard('more');
    const tab = await pressKey('Tab');
    expect(tab.defaultPrevented).toBe(false);
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(element('#more'));
  });

  it('marks an item under a mouse that moves, not under a resting one', async () => {
    await openByKeyboard('more');
    moveMouse(item('Cut'), 10);
    await settle();
    expect(focused()).toBe('Edit');

    moveMouse(item('Cut'), 11);
    await settle();
    expect(focused()).toBe('Cut');
    expect(item('Cut').classList).toContain('active');
  });

  it('takes the focus again when it moves to another button', async () => {
    await press(element('#more'));
    await press(element('#own button'));
    expect(isOpen()).toBe(true);
    expect(element('#more').getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(list());
  });

  it('follows items that change while it is open', async () => {
    await openByKeyboard('more');
    await pressKey('End');
    host.items.set(['Edit', 'Paste']);
    await settle();
    expect(focused()).toBe('Paste');

    host.items.set([]);
    await settle();
    expect(document.activeElement).toBe(list());
  });

  it('keeps the focus on the same item when others come and go around it', async () => {
    await openByKeyboard('more');
    await pressKey('ArrowDown');
    expect(focused()).toBe('Copy');

    host.items.set(['New', 'Edit', 'Copy', 'Delete']);
    await settle();
    expect(focused()).toBe('Copy');
    expect(item('Copy').classList).toContain('active');

    host.items.set(['Copy', 'Delete']);
    await settle();
    expect(focused()).toBe('Copy');
    await pressKey('Enter');
    expect(host.actions).toEqual(['Copy']);
  });

  it('opens from code, closes, and toggles', async () => {
    host.menu().show({ anchor: { x: 10, y: 10 } });
    await settle();
    expect(isOpen()).toBe(true);
    expect(document.activeElement).toBe(list());

    host.menu().toggle();
    await settle();
    expect(isOpen()).toBe(false);

    host.menu().toggle();
    await settle();
    expect(isOpen()).toBe(true);
    host.menu().hide();
    expect(isOpen()).toBe(false);
  });

  it('closes on a click and on a right-click outside', async () => {
    await press(element('#more'));
    await press(element('#after'));
    expect(isOpen()).toBe(false);

    await press(element('#more'));
    const event = await rightClick(element('#after'));
    expect(isOpen()).toBe(false);
    expect(event.defaultPrevented).toBe(false); // the browser's own menu opens there
  });

  it('has no accessibility violations, closed and open', async () => {
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
    await openByKeyboard('more');
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });
});

@Component({
  template: `
    <input id="field" aria-label="Note" />
    <kawai-menu id="menu" aria-label="Actions" [open]="true" [dismiss]="false" [items]="items()" />
  `,
  imports: [KawaiMenuComponent],
})
class StaysOpenComponent {
  readonly items = signal<string[]>(['Edit', 'Delete']);
}

describe('KawaiMenuComponent that stays open', () => {
  let host: StaysOpenComponent;

  beforeEach(async () => {
    await render(StaysOpenComponent);
    host = fixture.componentInstance as StaysOpenComponent;
  });

  it('marks the item under the mouse, but leaves the focus in a field elsewhere', async () => {
    element('#field').focus();
    moveMouse(item('Delete'), 10);
    moveMouse(item('Delete'), 11);
    await settle();
    expect(item('Delete').classList).toContain('active');
    expect(document.activeElement).toBe(element('#field'));
  });

  it('takes no focus when its items change', async () => {
    moveMouse(item('Delete'), 10);
    moveMouse(item('Delete'), 11);
    await settle();
    host.items.set(['Delete']);
    await settle();
    expect(item('Delete').classList).toContain('active');
    expect(document.activeElement).toBe(document.body);
  });
});

@Component({
  template: `
    <div id="row">
      <button id="more" [kawaiMenuTrigger]="menu">More</button>
      <kawai-menu
        #menu
        id="menu"
        aria-labelledby="title"
        [stopClicks]="stopClicks()"
        [items]="['Edit']"
      />
    </div>
    <h2 id="title">Row actions</h2>

    <button id="card-button" [kawaiDropdownTrigger]="card">Card</button>
    <kawai-dropdown #card id="card">
      <button id="nested" [kawaiMenuTrigger]="inner">Inner</button>
    </kawai-dropdown>
    <kawai-menu #inner id="inner" [items]="['Copy']" />

    <button id="refused" [kawaiMenuTrigger]="bound">Bound</button>
    <kawai-menu
      #bound
      id="bound"
      [items]="['Cut']"
      [open]="false"
      (openChange)="asked.push($event)"
    />
  `,
  imports: [
    KawaiDropdownComponent,
    KawaiDropdownTriggerDirective,
    KawaiMenuComponent,
    KawaiMenuTriggerDirective,
  ],
})
class AroundComponent {
  readonly stopClicks = signal<boolean>(false);
  readonly asked: boolean[] = [];
  rowClicks = 0;
}

describe('KawaiMenuComponent and what is around it', () => {
  let host: AroundComponent;

  beforeEach(async () => {
    await render(AroundComponent);
    host = fixture.componentInstance as AroundComponent;
    element('#row').addEventListener('click', () => {
      host.rowClicks++;
    });
  });

  it('keeps clicks on its button and items from the row only with stopClicks', async () => {
    await press(element('#more'));
    await press(item('Edit'));
    expect(host.rowClicks).toBe(2);

    host.stopClicks.set(true);
    await settle();
    await press(element('#more'));
    await press(item('Edit'));
    expect(isOpen()).toBe(false);
    expect(host.rowClicks).toBe(2);
  });

  it("is named by the app's aria-labelledby rather than by its button", async () => {
    await press(element('#more'));
    expect(list().getAttribute('aria-labelledby')).toBe('title');
  });

  it('keeps the dropdown open that its button is in', async () => {
    await press(element('#card-button'));
    await press(element('#nested'));
    expect(isOpen('inner')).toBe(true);
    expect(isOpen('card')).toBe(true);
  });

  it('stays closed when its parent keeps a bound open at false', async () => {
    await press(element('#refused'));
    expect(host.asked[0]).toBe(true);
    expect(isOpen('bound')).toBe(false);
    expect(element('#refused').getAttribute('aria-expanded')).toBe('false');
  });
});

// #endregion Opening and pressing

// #region Objects

interface TileAction extends KawaiMenuItem<'inspect' | 'parent' | 'delete'> {
  icon: string;
}

const TILE_ACTIONS: readonly TileAction[] = [
  { actionId: 'inspect', label: 'Inspect', icon: 'eye' },
  { actionId: 'parent', label: 'Go to parent', icon: 'up', disabled: true },
  { actionId: 'delete', label: 'Delete', icon: 'bin', danger: true },
];

/** An app's own object, with nothing where the menu looks for it. */
interface Format {
  extension: number;
  name: string;
  locked: boolean;
}

@Component({
  template: `
    <button id="open" [kawaiMenuTrigger]="menu">Tile</button>
    <kawai-menu
      #menu
      id="menu"
      [items]="tileActions"
      (action)="ran($event)"
      (itemClicked)="icon = $event.icon"
    >
      <ng-template [kawaiMenuItem]="tileActions" let-item let-danger="danger">
        <i>{{ item.icon }}</i>
        @if (item.icon !== 'bin') {
          {{ item.label }}
        }
        @if (danger) {
          <b>!</b>
        }
      </ng-template>
    </kawai-menu>

    <button id="export" [kawaiMenuTrigger]="exports">Export</button>
    <kawai-menu
      #exports
      id="exports"
      [items]="formats"
      [itemKeys]="{ actionId: 'extension', label: 'name', disabled: isLocked }"
      (action)="exported($event)"
    />

    <button id="bare" [kawaiMenuTrigger]="bares">Bare</button>
    <kawai-menu
      #bares
      id="bares"
      [items]="[{ label: 'No id' }]"
      (action)="bareActions = bareActions + 1"
      (itemClicked)="bareLabel = $event.label"
    />

    <kawai-button id="off" [disabled]="true" [kawaiMenuTrigger]="menu">Off</kawai-button>
  `,
  imports: [
    KawaiButtonComponent,
    KawaiMenuComponent,
    KawaiMenuItemDirective,
    KawaiMenuTriggerDirective,
  ],
})
class ObjectsComponent {
  protected readonly tileActions = TILE_ACTIONS;
  protected readonly formats: Format[] = [
    { extension: 1, name: 'Image', locked: false },
    { extension: 2, name: 'Table', locked: true },
  ];
  ranActions: TileAction['actionId'][] = [];
  exportedIds: number[] = [];
  icon = '';
  bareActions = 0;
  bareLabel = '';

  protected readonly isLocked = (format: Format): boolean => format.locked;

  protected ran(action: TileAction['actionId']): void {
    this.ranActions.push(action);
  }

  protected exported(extension: number): void {
    this.exportedIds.push(extension);
  }
}

describe('KawaiMenuComponent with objects', () => {
  let host: ObjectsComponent;

  beforeEach(async () => {
    await render(ObjectsComponent);
    host = fixture.componentInstance as ObjectsComponent;
  });

  it('emits the id, and the whole item', async () => {
    await press(element('#open'));
    await press(item('Inspect'));
    expect(host.ranActions).toEqual(['inspect']);
    expect(host.icon).toBe('eye');
  });

  it('reaches a disabled item, which nothing presses, and stays open', async () => {
    await openByKeyboard('open');
    await pressKey('ArrowDown');
    expect(document.activeElement?.getAttribute('aria-disabled')).toBe('true');

    await pressKey('Enter');
    await press(item('Go to parent'));
    expect(host.ranActions).toEqual([]);
    expect(isOpen()).toBe(true);
  });

  it('marks a disabled item that is pressed, where the focus goes', async () => {
    await openByKeyboard('open');
    await press(item('Go to parent'));
    expect(document.activeElement).toBe(item('Go to parent'));
    expect(item('Go to parent').classList).toContain('active');
    expect(item('Inspect').classList).not.toContain('active');
  });

  it('draws the template, with its state, and keeps typing and the name on the label', async () => {
    await openByKeyboard('open');
    expect(item('bin').querySelector('b')).not.toBeNull();
    expect(item('bin').classList).toContain('danger');
    expect(item('bin').querySelector('.unseen')?.textContent).toBe('Delete');
    expect(item('eye').querySelector('.unseen')).toBeNull();

    await pressKey('d');
    expect(document.activeElement).toBe(item('bin'));
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });

  it("reads the app's own objects by itemKeys", async () => {
    await press(element('#export'));
    expect(items('exports').map(({ textContent }) => textContent.trim())).toEqual([
      'Image',
      'Table',
    ]);
    expect(item('Table', 'exports').getAttribute('aria-disabled')).toBe('true');

    await press(item('Image', 'exports'));
    expect(host.exportedIds).toEqual([1]);
  });

  it('emits only itemClicked for an object with no id', async () => {
    await press(element('#bare'));
    await press(item('No id', 'bares'));
    expect(host.bareActions).toBe(0);
    expect(host.bareLabel).toBe('No id');
  });

  it('stays closed for the arrow keys on a disabled kawai-button', async () => {
    element('#off button').focus();
    await pressKey('ArrowDown');
    expect(isOpen()).toBe(false);
  });

  it('reads a string with functions, and ignores key names on it', () => {
    const row = menuRowOf({
      item: 'Paste',
      keys: { label: 'length', disabled: (text) => text === 'Paste', actionId: () => 7 },
    });
    expect(row).toEqual({
      item: 'Paste',
      actionId: 7,
      label: 'Paste',
      disabled: true,
      danger: false,
    });
  });

  it('types what action emits', () => {
    expectTypeOf<KawaiMenuActionId<string>>().toEqualTypeOf<string>();
    expectTypeOf<KawaiMenuActionId<TileAction>>().toEqualTypeOf<TileAction['actionId']>();
    expectTypeOf<KawaiMenuActionId<Format>>().toEqualTypeOf<never>();
    expectTypeOf<KawaiMenuActionId<Format, { actionId: 'extension' }>>().toEqualTypeOf<number>();
    expectTypeOf<
      KawaiMenuActionId<Format, { actionId: (format: Format) => boolean }>
    >().toEqualTypeOf<boolean>();
    expectTypeOf<KawaiMenuActionId<TileAction, { label: 'icon' }>>().toEqualTypeOf<
      TileAction['actionId']
    >();
  });
});

// #endregion Objects

// #region Right-click

@Component({
  template: `
    <div
      id="area"
      [kawaiMenuContextTrigger]="isOff() ? null : menu"
      (contextmenu)="heard = heard + 1"
      (menuRequested)="requests.push($event)"
    >
      <button id="tile">Tile</button>
      <button id="dots" aria-label="More" [kawaiMenuTrigger]="menu">⋯</button>
      <p id="native" (contextmenu)="$event.stopPropagation()">Text</p>
      <div id="inner" [kawaiMenuContextTrigger]="other">Inner</div>
      <kawai-menu #menu id="menu" aria-label="Tile actions" [items]="['Inspect', 'Copy']" />
    </div>
    <kawai-menu #other id="other" aria-label="Other" [items]="['Other']" />

    <button id="card-button" [kawaiDropdownTrigger]="card">Card</button>
    <kawai-dropdown #card id="card">
      <p id="in-card" [kawaiMenuContextTrigger]="other">In the card</p>
    </kawai-dropdown>
  `,
  imports: [
    KawaiDropdownComponent,
    KawaiDropdownTriggerDirective,
    KawaiMenuComponent,
    KawaiMenuContextTriggerDirective,
    KawaiMenuTriggerDirective,
  ],
})
class AreaComponent {
  readonly isOff = signal<boolean>(false);
  readonly requests: KawaiMenuRequest[] = [];
  heard = 0;
}

describe('kawaiMenuContextTrigger', () => {
  let host: AreaComponent;

  beforeEach(async () => {
    mockLayout();
    await render(AreaComponent);
    host = fixture.componentInstance as AreaComponent;
  });

  it('opens at the pointer in place of the browser menu, with no item marked', async () => {
    const event = await rightClick(element('#area'), { button: 2, clientX: 40, clientY: 60 });
    expect(event.defaultPrevented).toBe(true);
    expect(isOpen()).toBe(true);
    expect(element('#menu > .box').style.left).toBe('40px');
    expect(document.activeElement).toBe(list());
    expect(warnings).toEqual([]);
  });

  it('moves on another right-click in the area, starting anew', async () => {
    await rightClick(element('#area'), { button: 2, clientX: 40 });
    await pressKey('ArrowDown');
    await rightClick(element('#area'), { button: 2, clientX: 90 });
    expect(isOpen()).toBe(true);
    expect(element('#menu > .box').style.left).toBe('90px');
    expect(document.activeElement).toBe(list());
  });

  it('opens from the keyboard at what has the focus, on the first item', async () => {
    const tile = element('#tile');
    tile.focus();
    await pressKey('F10', { shiftKey: true });
    await rightClick(tile, { button: 0, clientX: 500, clientY: 500 });
    expect(focused()).toBe('Inspect');

    await pressKey('Escape');
    expect(document.activeElement).toBe(tile);
  });

  it('takes Ctrl+click on a Mac for a mouse', async () => {
    await rightClick(element('#tile'), { button: 0, ctrlKey: true });
    expect(document.activeElement).toBe(list());
  });

  it('leaves the browser menu to a part that stops the event, and a right-click on itself', async () => {
    expect((await rightClick(element('#native'))).defaultPrevented).toBe(false);
    expect(isOpen()).toBe(false);

    await rightClick(element('#area'), { button: 2, clientX: 40 });
    const event = await rightClick(item('Copy'), { button: 2, clientX: 90 });
    expect(isOpen()).toBe(true);
    expect(element('#menu > .box').style.left).toBe('40px');
    expect(event.defaultPrevented).toBe(true);
    // The area's own handler doesn't take the item for a tile.
    expect(host.heard).toBe(1);
    expect(host.requests).toHaveLength(1);
  });

  it('says where the menu was asked for: a point for the mouse, none for the keyboard', async () => {
    const tile = element('#tile');
    await rightClick(tile, { button: 2, clientX: 40, clientY: 60 });
    await pressKey('Escape');
    tile.focus();
    await pressKey('F10', { shiftKey: true });
    await rightClick(element('#area'), { button: 0, clientX: 500, clientY: 500 });
    expect(host.requests).toEqual([
      { point: { x: 40, y: 60 }, element: tile },
      { point: null, element: tile },
    ]);
  });

  it("leaves the browser's menu while its menu is null", async () => {
    host.isOff.set(true);
    await settle();
    expect((await rightClick(element('#tile'))).defaultPrevented).toBe(false);
    expect(isOpen()).toBe(false);
    expect(host.requests).toEqual([]);

    host.isOff.set(false);
    await settle();
    await rightClick(element('#tile'));
    expect(isOpen()).toBe(true);
  });

  it('takes an open menu over from its button, which then opens it again', async () => {
    const dots = element('#dots');
    const tile = element('#tile');
    await press(dots);
    expect(dots.getAttribute('aria-expanded')).toBe('true');

    await rightClick(tile, { button: 2, clientX: 40 });
    expect(isOpen()).toBe(true);
    expect(dots.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(list());

    await press(dots);
    expect(isOpen()).toBe(true);
    expect(dots.getAttribute('aria-expanded')).toBe('true');

    await rightClick(tile, { button: 2, clientX: 40 });
    await pressKey('Escape');
    expect(document.activeElement).toBe(tile);
  });

  it('opens the inner menu of two areas', async () => {
    await rightClick(element('#inner'));
    expect(isOpen('other')).toBe(true);
    expect(isOpen('menu')).toBe(false);
  });

  it('closes one menu as the other opens', async () => {
    await rightClick(element('#area'));
    await rightClick(element('#inner'));
    expect(isOpen('menu')).toBe(false);
    expect(isOpen('other')).toBe(true);
    expect(document.activeElement).toBe(list('other'));
  });

  it('keeps the dropdown open that the area is in', async () => {
    await press(element('#card-button'));
    await rightClick(element('#in-card'));
    expect(isOpen('other')).toBe(true);
    expect(isOpen('card')).toBe(true);
  });
});

// #endregion Right-click

// #region Bound open, focus taken by the app

@Component({
  template: `
    <button id="more" [kawaiMenuTrigger]="menu">More</button>
    <kawai-menu #menu id="menu" [items]="['Rename']" [(open)]="open" (action)="field.focus()" />
    <input #field id="field" aria-label="Name" />
  `,
  imports: [KawaiMenuComponent, KawaiMenuTriggerDirective],
})
class BoundComponent {
  readonly open = signal<boolean>(false);
}

describe('KawaiMenuComponent with a bound open', () => {
  it('leaves the focus where the action put it, though it closes after', async () => {
    await render(BoundComponent);
    await openByKeyboard('more');
    await pressKey('Enter');
    expect((fixture.componentInstance as BoundComponent).open()).toBe(false);
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(element('#field'));
  });
});

// #endregion Bound open, focus taken by the app

// #region Defaults, warnings, haptics

@Component({
  template: `
    <button id="plain" [kawaiMenuTrigger]="plain">Plain</button>
    <kawai-menu #plain id="menu" [items]="['Edit']" />
    <kawai-menu id="own" size="md" render="top-layer" [items]="['Edit']" />
    <button id="after">After</button>
  `,
  imports: [KawaiMenuComponent, KawaiMenuTriggerDirective],
  providers: [provideKawaiDefaults({ menu: { size: 'sm' } })],
})
class DefaultsComponent {}

describe('KawaiMenuComponent defaults chain', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});

  function minSize(id: string): string {
    return element(`#${id}`).style.getPropertyValue('--_kawai-menu-size-item-min-size');
  }

  function isPopover(id: string): boolean {
    return element(`#${id} > .box`).hasAttribute('popover');
  }

  beforeEach(async () => {
    appDefaults.set({ menu: { size: 'lg', render: 'inline' } });
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults(appDefaults)] });
    await render(DefaultsComponent);
  });

  it('merges the app and the local level, and lets instance inputs win', () => {
    expect(minSize('menu')).toContain('control-sm'); // local
    expect(isPopover('menu')).toBe(false); // app
    expect(minSize('own')).toContain('control-md');
    expect(isPopover('own')).toBe(true);
  });

  it('follows a signal default live, and not the dropdown key', async () => {
    appDefaults.set({ dropdown: { render: 'inline' } });
    await settle();
    expect(isPopover('menu')).toBe(true);
  });
});

@Component({
  template: `<kawai-menu #menu id="menu" [items]="items()" />`,
  imports: [KawaiMenuComponent],
})
class MistakesComponent {
  readonly menu = viewChild.required<KawaiMenuComponent<{ title: string }>>('menu');
  readonly items = signal<{ title: string }[]>([]);
}

describe('KawaiMenuComponent dev-mode warnings', () => {
  it('names each mistake once', async () => {
    await render(MistakesComponent);
    const host = fixture.componentInstance as MistakesComponent;
    expect(warnings).toEqual([]);

    host.menu().show({ anchor: { x: 0, y: 0 } });
    await settle();
    host.items.set([{ title: 'Edit' }]);
    await settle();
    host.items.set([{ title: 'Copy' }]);
    await settle();

    for (const part of ['no `items`', 'no label', 'no accessible name']) {
      expect(warnings.filter((warning) => warning.includes(part))).toHaveLength(1);
    }
  });
});

describe('KawaiMenuComponent haptics', () => {
  it('plays open and close for the user, press for an item, and nothing for code', async () => {
    const { played, haptics } = recordHaptics();
    TestBed.configureTestingModule({
      providers: [provideKawaiDefaults({ menu: { haptics: haptics } })],
    });
    await render(DefaultsComponent);

    await press(element('#plain'));
    await press(item('Edit'));
    expect(played).toEqual(['open', 'press']);

    await press(element('#plain'));
    await pressKey('Escape');
    expect(played).toEqual(['open', 'press', 'open', 'close']);
  });

  it('plays open for a right-click', async () => {
    const { played, haptics } = recordHaptics();
    TestBed.configureTestingModule({
      providers: [provideKawaiDefaults({ menu: { haptics: haptics } })],
    });
    await render(AreaComponent);
    await rightClick(element('#area'));
    expect(played).toEqual(['open']);
  });
});

// #endregion Defaults, warnings, haptics
