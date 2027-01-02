import { Component, ErrorHandler, effect, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../../../defaults/kawai-defaults';
import { expectNoAxeViolations } from '../../../testing/axe';
import { recordHaptics } from '../../../testing/haptics';
import { followZone } from '../../../testing/zone';
import { KawaiDeepPartial } from '../../../utils';
import {
  KawaiPopupAnchor,
  KawaiPopupDismissOptions,
  KawaiPopupRender,
} from '../../shared/popup/popup.model';
import { KawaiButtonComponent } from '../button/button.component';
import { KawaiTextFieldComponent } from '../text-field/text-field.component';
import { KawaiDropdownContentDirective } from './dropdown-templates.directive';
import { KawaiDropdownTriggerDirective } from './dropdown-trigger.directive';
import { KawaiDropdownComponent } from './dropdown.component';

// #region Helpers

/**
 * jsdom has no layout. An element's box is what a spec gives its id here; a dropdown's box (by the
 * id of its `<kawai-dropdown>`) has that size and sits where its `left` and `top` put it.
 */
const boxes = new Map<string, { left: number; top: number; width: number; height: number }>();

function mockLayout(): void {
  vi.spyOn(document.documentElement, 'clientWidth', 'get').mockReturnValue(1000);
  vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(600);
  vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
    this: Element,
  ): DOMRect {
    const isBox = this.classList.contains('box');
    const { left, top, width, height } = boxes.get(
      (isBox ? this.parentElement?.id : this.id) ?? '',
    ) ?? { left: 0, top: 0, width: 0, height: 0 };
    const style = this instanceof HTMLElement && isBox ? this.style : null;
    return new DOMRect(
      left + (parseFloat(style?.left ?? '') || 0),
      top + (parseFloat(style?.top ?? '') || 0),
      width,
      height,
    );
  });
}

/**
 * jsdom has no popovers: its own stylesheet hides every `[popover]`, and nothing in a hidden element
 * takes focus. This shows the box while the component does.
 */
const popoverStyles = document.createElement('style');
popoverStyles.textContent = '.box.shown { display: flex !important; }';

/** What dev mode warned about, since the last {@link recordWarnings}. */
let warnings: string[] = [];

function recordWarnings(): void {
  warnings = [];
  vi.spyOn(console, 'warn').mockImplementation((message: unknown) => {
    warnings.push(String(message));
  });
}

let fixture: ComponentFixture<unknown>;

function element(selector: string): HTMLElement {
  const found = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(selector);
  if (!found) {
    throw new Error(`${selector} is not rendered`);
  }
  return found;
}

/** The box of the dropdown with this id. */
function boxOf(id: string): HTMLElement {
  return element(`#${id} > .box`);
}

function isOpen(id: string): boolean {
  const { classList } = boxOf(id);
  return classList.contains('shown') && !classList.contains('closing');
}

function placeOf(id: string): { left: string; top: string } {
  const { left, top } = boxOf(id).style;
  return { left: left, top: top };
}

/** Lets renders, the timeout after an outside click and the next frame pass. */
async function settle(): Promise<void> {
  await fixture.whenStable();
  await new Promise<void>((resolve) => setTimeout(resolve, 40));
  await fixture.whenStable();
}

/** A press as a browser reports it, focus on the pressed control included. */
async function press(target: HTMLElement, released: HTMLElement = target): Promise<void> {
  target.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, composed: true }));
  if (target.tabIndex >= 0) {
    target.focus();
  } else if (document.activeElement instanceof HTMLElement) {
    document.activeElement.blur();
  }
  released.dispatchEvent(new MouseEvent('pointerup', { bubbles: true, composed: true }));
  released.click();
  await settle();
}

async function pressKey(key: string): Promise<KeyboardEvent> {
  const event = new KeyboardEvent('keydown', { key: key, bubbles: true, cancelable: true });
  (document.activeElement ?? document.body).dispatchEvent(event);
  await settle();
  return event;
}

/** Tab, as far as the page notices: the key, then focus somewhere else. */
async function tabTo(target: HTMLElement): Promise<void> {
  document.activeElement?.dispatchEvent(
    new KeyboardEvent('keydown', { key: 'Tab', bubbles: true, cancelable: true }),
  );
  target.focus();
  if (document.activeElement !== target) {
    throw new Error(`#${target.id} did not take focus`);
  }
  await settle();
}

async function scroll(target: Node): Promise<void> {
  target.dispatchEvent(new Event('scroll'));
  await settle();
}

async function render<T>(
  host: new () => T,
  defaults: KawaiDefaultsConfig = {},
): Promise<ComponentFixture<T>> {
  TestBed.configureTestingModule({ providers: [provideKawaiDefaults(defaults)] });
  const created = TestBed.createComponent(host);
  fixture = created;
  // In the page, so elements take focus.
  document.body.appendChild(created.nativeElement as HTMLElement);
  await settle();
  return created;
}

beforeEach(() => {
  boxes.clear();
  mockLayout();
  document.head.appendChild(popoverStyles);
});

afterEach(() => {
  popoverStyles.remove();
  (fixture.nativeElement as HTMLElement).remove();
  vi.restoreAllMocks();
});

// #endregion Helpers

@Component({
  template: `
    <button id="before" type="button">Before</button>
    <kawai-button id="kawai" aria-label="More" [kawaiDropdownTrigger]="actions">⋯</kawai-button>
    <kawai-dropdown #actions id="actions" (openChange)="log.push($event)">
      <button id="rename" type="button" (click)="actions.hide(); afterHide()">Rename</button>
      <button id="nested-trigger" type="button" [kawaiDropdownTrigger]="nested">More</button>
      <kawai-dropdown
        #nested
        id="nested"
        [dismiss]="nestedStays() ? false : undefined"
        (openChange)="nestedLog.push($event)"
      >
        <button id="deep" type="button">Deep</button>
      </kawai-dropdown>
    </kawai-dropdown>

    <button id="native" type="button" [kawaiDropdownTrigger]="other">Other</button>
    <kawai-dropdown
      #other
      id="other"
      [dismiss]="otherDismiss()"
      (openChange)="otherLog.push($event)"
    >
      <span id="text">Text</span>
    </kawai-dropdown>

    <kawai-dropdown #pinned id="pinned" [dismiss]="false" [anchor]="anchorButton"
      >Card</kawai-dropdown
    >

    <button #anchorButton id="toggle" type="button" (click)="other.toggle()">Toggle</button>
    <button id="move" type="button" (click)="other.show({ anchor: point })">Move</button>
    <button id="pin" type="button" (click)="pinned.show()">Pin</button>
    <kawai-button id="disabled" [disabled]="true">Off</kawai-button>
    <button id="after" type="button">After</button>
  `,
  imports: [KawaiButtonComponent, KawaiDropdownComponent, KawaiDropdownTriggerDirective],
})
class HostComponent {
  readonly log: boolean[] = [];
  readonly nestedLog: boolean[] = [];
  readonly otherLog: boolean[] = [];
  readonly nestedStays = signal<boolean>(false);
  readonly otherDismiss = signal<boolean | KawaiDeepPartial<KawaiPopupDismissOptions>>(true);
  readonly point: KawaiPopupAnchor = { x: 300, y: 200 };
  focusedAfterHide: string | undefined;

  afterHide(): void {
    this.focusedAfterHide = document.activeElement?.closest('kawai-button')?.id;
  }
}

describe('kawaiDropdownTrigger', () => {
  let host: HostComponent;

  beforeEach(async () => {
    host = (await render(HostComponent)).componentInstance;
  });

  it('opens on one click and closes on the next', async () => {
    const button = element('#kawai button');

    await press(button);
    expect(isOpen('actions')).toBe(true);
    await press(button);
    expect(isOpen('actions')).toBe(false);
    expect(host.log).toEqual([true, false]);
  });

  it('tells screen readers on the real button, inside a kawai-button too', async () => {
    for (const { selector, id } of [
      { selector: '#kawai button', id: 'actions' },
      { selector: '#native', id: 'other' },
    ]) {
      const button = element(selector);
      expect(button.getAttribute('aria-expanded')).toBe('false');
      expect(button.getAttribute('aria-controls')).toBe(element(`#${id} > .box > .content`).id);

      await press(button);
      expect(button.getAttribute('aria-expanded')).toBe('true');
      await press(button);
      expect(button.getAttribute('aria-expanded')).toBe('false');
    }
    expect(element('#kawai').hasAttribute('aria-expanded')).toBe(false);
  });

  it('leaves focus on the button, and gives it back before the code after hide()', async () => {
    const button = element('#kawai button');

    await press(button);
    expect(document.activeElement).toBe(button);

    await press(element('#rename'));
    expect(host.focusedAfterHide).toBe('kawai');
    expect(document.activeElement).toBe(button);
  });

  it('takes focus when a click left it nowhere, as Safari does, and only then', async () => {
    const button = element('#kawai button');

    button.click();
    await settle();
    expect(document.activeElement).toBe(button);

    element('#after').focus();
    element('#native').click();
    await settle();
    expect(document.activeElement).toBe(element('#after'));
  });

  it('makes a native button with no type a plain one, and leaves a type alone', () => {
    fixture.destroy();
    TestBed.resetTestingModule();
    fixture = TestBed.createComponent(FormComponent);

    expect(element('#typeless').getAttribute('type')).toBe('button');
    expect(element('#submit').getAttribute('type')).toBe('submit');
  });

  it('has no accessibility violations, closed and open', async () => {
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
    await press(element('#kawai button'));
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });
});

describe('KawaiDropdownComponent dismissal', () => {
  let host: HostComponent;

  beforeEach(async () => {
    host = (await render(HostComponent)).componentInstance;
  });

  it('closes on a click outside, without taking focus back', async () => {
    await press(element('#kawai button'));
    await tabTo(element('#rename'));
    await press(element('#after'));

    expect(isOpen('actions')).toBe(false);
    expect(document.activeElement).toBe(element('#after'));
  });

  it("closes on a right-click outside, which keeps the browser's menu", async () => {
    await press(element('#kawai button'));
    const after = element('#after');
    after.dispatchEvent(new MouseEvent('pointerdown', { bubbles: true, button: 2 }));
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 });
    after.dispatchEvent(event);
    await settle();

    expect(isOpen('actions')).toBe(false);
    expect(event.defaultPrevented).toBe(false);
  });

  it('neither opens on a click beside the button in its kawai-button nor cancels it', async () => {
    // Where the button's own label is: a row or a link around it still hears of the click.
    const event = new MouseEvent('click', { bubbles: true, cancelable: true });
    element('#kawai').dispatchEvent(event);
    await settle();

    expect(isOpen('actions')).toBe(false);
    expect(event.defaultPrevented).toBe(false);
  });

  it('closes on a click on a disabled kawai-button, which stops its click', async () => {
    await press(element('#native'));
    await press(element('#disabled button'));

    expect(isOpen('other')).toBe(false);
  });

  it('stays open on a click inside, and on a drag from inside to outside', async () => {
    await press(element('#native'));
    await press(element('#text'));
    await press(element('#text'), element('#after'));

    expect(isOpen('other')).toBe(true);
  });

  it('can be toggled and moved by a button of the app', async () => {
    await press(element('#toggle'));
    expect(isOpen('other')).toBe(true);

    await press(element('#move'));
    expect(isOpen('other')).toBe(true);
    expect(placeOf('other')).toEqual({ left: '300px', top: '200px' });
    expect(host.otherLog).toEqual([true]);

    await press(element('#toggle'));
    expect(isOpen('other')).toBe(false);
    expect(host.otherLog).toEqual([true, false]);
  });

  it('closes on Escape, cancels the key and gives focus back from inside', async () => {
    await press(element('#kawai button'));
    await tabTo(element('#rename'));
    const event = await pressKey('Escape');

    expect(isOpen('actions')).toBe(false);
    expect(event.defaultPrevented).toBe(true);
    expect(document.activeElement).toBe(element('#kawai button'));
  });

  it('leaves Escape alone when something inside handled it', async () => {
    await press(element('#kawai button'));
    await tabTo(element('#rename'));
    element('#rename').addEventListener('keydown', (event) => {
      event.preventDefault();
    });
    await pressKey('Escape');

    expect(isOpen('actions')).toBe(true);
  });

  it('closes when Tab leaves it and its trigger together', async () => {
    await press(element('#kawai button'));
    await tabTo(element('#rename'));
    await tabTo(element('#kawai button'));
    expect(isOpen('actions')).toBe(true);

    await tabTo(element('#rename'));
    await tabTo(element('#after'));
    expect(isOpen('actions')).toBe(false);
    expect(document.activeElement).toBe(element('#after'));

    // From the trigger, with nothing to focus inside, and backwards.
    await press(element('#native'));
    await tabTo(element('#before'));
    expect(isOpen('other')).toBe(false);
  });

  it('can turn each way off', async () => {
    host.otherDismiss.set({ escape: false, focusOut: false, scroll: false });
    await press(element('#native'));

    const event = await pressKey('Escape');
    await tabTo(element('#after'));
    boxes.set('native', { left: 0, top: 50, width: 80, height: 30 });
    await scroll(document);
    expect(isOpen('other')).toBe(true);
    expect(event.defaultPrevented).toBe(false);

    await press(element('#before'));
    expect(isOpen('other')).toBe(false);
  });

  it('closes on a scroll that moves its anchor, and on no other', async () => {
    boxes.set('native', { left: 10, top: 100, width: 80, height: 30 });
    await press(element('#native'));

    await scroll(document);
    await scroll(element('#before'));
    expect(isOpen('other')).toBe(true);

    boxes.set('native', { left: 10, top: 60, width: 80, height: 30 });
    await scroll(element('#other > .box > .content'));
    expect(isOpen('other')).toBe(true);
    await scroll(document);
    expect(isOpen('other')).toBe(false);
  });

  it('follows a scroll while focus is inside, instead of closing', async () => {
    boxes.set('kawai-button', { left: 0, top: 0, width: 0, height: 0 });
    const { id } = element('#kawai button');
    boxes.set(id, { left: 10, top: 100, width: 80, height: 30 });
    await press(element('#kawai button'));
    await tabTo(element('#rename'));
    expect(placeOf('actions')).toEqual({ left: '10px', top: '130px' });

    boxes.set(id, { left: 10, top: 60, width: 80, height: 30 });
    await scroll(document);
    expect(isOpen('actions')).toBe(true);
    expect(placeOf('actions')).toEqual({ left: '10px', top: '90px' });
  });

  it('closes the topmost one that lets Escape, under one that does not', async () => {
    await press(element('#pin'));
    host.otherDismiss.set({ outsideClick: false, escape: false });
    await press(element('#native'));

    const event = await pressKey('Escape');
    expect(event.defaultPrevented).toBe(true);
    expect(isOpen('pinned')).toBe(false);
    expect(isOpen('other')).toBe(true);
  });

  describe('that stays open', () => {
    it('ignores a click outside, Tab and other dropdowns, and closes on Escape', async () => {
      host.otherDismiss.set(false);
      await press(element('#native'));

      await press(element('#after'));
      await tabTo(element('#before'));
      await press(element('#kawai button'));
      expect(isOpen('other')).toBe(true);
      expect(isOpen('actions')).toBe(true);

      await pressKey('Escape');
      expect(isOpen('actions')).toBe(false);
      expect(isOpen('other')).toBe(true);
      await pressKey('Escape');
      expect(isOpen('other')).toBe(false);
    });

    it('follows its anchor and hides while that is out of view', async () => {
      host.otherDismiss.set(false);
      boxes.set('native', { left: 10, top: 100, width: 80, height: 30 });
      await press(element('#native'));

      boxes.set('native', { left: 10, top: 40, width: 80, height: 30 });
      await scroll(document);
      expect(placeOf('other')).toEqual({ left: '10px', top: '70px' });

      boxes.set('native', { left: 10, top: -60, width: 80, height: 30 });
      await scroll(document);
      expect(isOpen('other')).toBe(true);
      expect(boxOf('other').classList).toContain('anchor-hidden');

      boxes.set('native', { left: 10, top: 40, width: 80, height: 30 });
      await scroll(document);
      expect(boxOf('other').classList).not.toContain('anchor-hidden');
      expect(placeOf('other')).toEqual({ left: '10px', top: '70px' });
    });

    it('closes on Tab or a scroll only when asked to', async () => {
      host.otherDismiss.set({ outsideClick: false, focusOut: true, scroll: true });
      await press(element('#native'));
      await tabTo(element('#after'));
      expect(isOpen('other')).toBe(false);

      await press(element('#native'));
      boxes.set('native', { left: 0, top: 50, width: 80, height: 30 });
      await scroll(document);
      expect(isOpen('other')).toBe(false);
    });
  });
});

describe('KawaiDropdownComponent, several open', () => {
  let host: HostComponent;

  beforeEach(async () => {
    host = (await render(HostComponent)).componentInstance;
    await press(element('#kawai button'));
    await press(element('#nested-trigger'));
  });

  it('keeps the outer one open, and says it has an open one inside', () => {
    expect(isOpen('actions')).toBe(true);
    expect(isOpen('nested')).toBe(true);
    expect(element('#actions').classList).toContain('has-open-child');
    expect(element('#nested').classList).not.toContain('has-open-child');
  });

  it('counts a click in the inner one as inside both', async () => {
    await press(element('#deep'));
    expect(isOpen('actions')).toBe(true);
    expect(isOpen('nested')).toBe(true);
  });

  it('closes only the inner one on a click in the outer one', async () => {
    element('#rename').addEventListener('click', (event) => {
      event.stopImmediatePropagation();
    });
    await press(element('#actions > .box > .content'));
    expect(isOpen('nested')).toBe(false);
    expect(isOpen('actions')).toBe(true);
    expect(element('#actions').classList).not.toContain('has-open-child');
  });

  it('closes one per Escape, each giving focus back', async () => {
    await tabTo(element('#deep'));
    await pressKey('Escape');
    expect(isOpen('nested')).toBe(false);
    expect(isOpen('actions')).toBe(true);
    expect(document.activeElement).toBe(element('#nested-trigger'));

    await pressKey('Escape');
    expect(isOpen('actions')).toBe(false);
    expect(document.activeElement).toBe(element('#kawai button'));
  });

  it('closes the inner one with the outer one, a stay-open one too, and the inner first', async () => {
    host.nestedStays.set(true);
    await settle();
    const order: string[] = [];
    host.nestedLog.push = (): number => order.push('nested');
    host.log.push = (): number => order.push('outer');

    await tabTo(element('#deep'));
    await press(element('#kawai button'));
    expect(isOpen('nested')).toBe(false);
    expect(isOpen('actions')).toBe(false);
    expect(order).toEqual(['nested', 'outer']);
    expect(document.activeElement).toBe(element('#kawai button'));
  });

  it('closes both when an unrelated one opens', async () => {
    await press(element('#native'));
    expect(isOpen('nested')).toBe(false);
    expect(isOpen('actions')).toBe(false);
    expect(isOpen('other')).toBe(true);
  });
});

@Component({
  template: `
    <form>
      <button id="typeless" [kawaiDropdownTrigger]="menu">Open</button>
      <button id="submit" type="submit" [kawaiDropdownTrigger]="menu">Open and send</button>
    </form>
    <kawai-dropdown #menu>Text</kawai-dropdown>
  `,
  imports: [KawaiDropdownComponent, KawaiDropdownTriggerDirective],
})
class FormComponent {}

@Component({
  template: `
    <button id="outer-trigger" type="button" [kawaiDropdownTrigger]="outer">Outer</button>
    <kawai-dropdown #outer id="outer">
      <button id="inner-trigger" type="button" [kawaiDropdownTrigger]="inner">Inner</button>
      <kawai-dropdown #inner id="inner" [(open)]="innerOpen">Inner</kawai-dropdown>
    </kawai-dropdown>
  `,
  imports: [KawaiDropdownComponent, KawaiDropdownTriggerDirective],
})
class WaitingComponent {
  readonly innerOpen = signal<boolean>(true);
}

describe('KawaiDropdownComponent bound open in a closed one', () => {
  it('waits, and opens with the one around it', async () => {
    await render(WaitingComponent);
    expect(isOpen('inner')).toBe(false);

    await press(element('#outer-trigger'));
    expect(isOpen('outer')).toBe(true);
    expect(isOpen('inner')).toBe(true);
    expect(element('#outer').classList).toContain('has-open-child');
  });
});

@Component({
  template: `
    <button id="trigger" type="button" [kawaiDropdownTrigger]="card">Card</button>
    <kawai-dropdown #card id="card">Card</kawai-dropdown>
  `,
  imports: [KawaiDropdownComponent, KawaiDropdownTriggerDirective],
})
class EffectComponent {
  readonly card = viewChild.required<KawaiDropdownComponent>('card');
  readonly tile = signal<KawaiPopupAnchor | null>(null);
  readonly moving = signal<boolean>(false);
  readonly toggles = signal<number>(0);

  constructor() {
    effect(() => {
      const tile = this.tile();
      if (tile) {
        this.card().show({ anchor: tile });
      }
    });
    effect(() => {
      if (this.moving()) {
        this.card().hide();
      }
    });
    effect(() => {
      if (this.toggles()) {
        this.card().toggle();
      }
    });
  }
}

describe("KawaiDropdownComponent called from an app's effect", () => {
  let host: EffectComponent;

  beforeEach(async () => {
    host = (await render(EffectComponent)).componentInstance;
  });

  it('stays closed once the user has closed it', async () => {
    host.tile.set({ x: 300, y: 200 });
    await settle();
    expect(isOpen('card')).toBe(true);

    await pressKey('Escape');
    expect(isOpen('card')).toBe(false);

    host.tile.set({ x: 100, y: 200 });
    await settle();
    expect(placeOf('card')).toEqual({ left: '100px', top: '200px' });
  });

  it('stays open when the user opens it after a hide()', async () => {
    host.moving.set(true);
    await settle();
    await press(element('#trigger'));
    expect(isOpen('card')).toBe(true);
  });

  it('toggles once per change', async () => {
    host.toggles.set(1);
    await settle();
    expect(isOpen('card')).toBe(true);
    host.toggles.set(2);
    await settle();
    expect(isOpen('card')).toBe(false);
  });
});

@Component({
  template: `
    <button id="native-trigger" type="button" [kawaiDropdownTrigger]="native">Native</button>
    <kawai-dropdown #native id="native-form">
      <button type="button">First</button>
      <input id="native-field" aria-label="Name" />
    </kawai-dropdown>
    <button id="kawai-trigger" type="button" [kawaiDropdownTrigger]="kawai">Kawai</button>
    <kawai-dropdown #kawai id="kawai-form">
      <button type="button">First</button>
      <kawai-text-field id="kawai-field" label="Name" />
    </kawai-dropdown>
  `,
  imports: [KawaiDropdownComponent, KawaiDropdownTriggerDirective, KawaiTextFieldComponent],
})
class AutofocusComponent {}

describe('KawaiDropdownComponent with autofocus inside', () => {
  beforeEach(async () => {
    await render(AutofocusComponent);
    // Lint keeps it out of templates, since on a page it takes focus as the page loads.
    for (const selector of ['#native-field', '#kawai-field']) {
      element(selector).setAttribute('autofocus', '');
    }
  });

  it('opens with focus on that element, and gives it back', async () => {
    await press(element('#native-trigger'));
    expect(document.activeElement).toBe(element('#native-field'));

    await pressKey('Escape');
    expect(document.activeElement).toBe(element('#native-trigger'));
  });

  it('focuses the control inside a kawai one', async () => {
    await press(element('#kawai-trigger'));
    expect(document.activeElement).toBe(element('#kawai-field input'));
  });
});

@Component({
  template: `
    <div id="row">
      <button id="trigger" type="button" [kawaiDropdownTrigger]="menu" (click)="log.push('own')">
        ⋯
      </button>
      <kawai-dropdown #menu id="menu" [stopClicks]="stopClicks()">
        <button id="rename" type="button" (click)="log.push('rename')">Rename</button>
      </kawai-dropdown>
    </div>
    <button id="other-trigger" type="button" [kawaiDropdownTrigger]="other">Other</button>
    <kawai-dropdown #other id="other" [dismiss]="false">Other</kawai-dropdown>
  `,
  imports: [KawaiDropdownComponent, KawaiDropdownTriggerDirective],
})
class RowComponent {
  readonly stopClicks = signal<boolean | undefined>(undefined);
  readonly log: string[] = [];
}

describe('KawaiDropdownComponent stopClicks', () => {
  let host: RowComponent;

  async function renderRow(defaults: KawaiDefaultsConfig = {}): Promise<void> {
    host = (await render(RowComponent, defaults)).componentInstance;
    element('#row').addEventListener('click', () => {
      host.log.push('row');
    });
  }

  it('lets clicks on to the elements around it by default', async () => {
    await renderRow();
    await press(element('#trigger'));
    await press(element('#rename'));
    expect(host.log).toEqual(['own', 'row', 'rename', 'row']);
  });

  it("keeps the trigger's and the box's clicks, which still work", async () => {
    await renderRow();
    host.stopClicks.set(true);
    await settle();

    await press(element('#trigger'));
    expect(isOpen('menu')).toBe(true);
    await press(element('#rename'));
    expect(host.log).toEqual(['own', 'rename']);

    await press(element('#other-trigger'));
    expect(isOpen('menu')).toBe(false);
  });

  it('takes the app default, which an instance can undo', async () => {
    await renderRow({ dropdown: { stopClicks: true } });
    await press(element('#trigger'));
    expect(host.log).toEqual(['own']);

    host.stopClicks.set(false);
    await settle();
    await press(element('#rename'));
    expect(host.log).toEqual(['own', 'rename', 'row']);
  });
});

@Component({
  template: `
    @for (row of rows(); track row) {
      <button
        type="button"
        [id]="'row-' + row"
        [kawaiDropdownTrigger]="shared"
        (click)="active.set(row)"
      >
        {{ row }}
      </button>
    }
    <kawai-dropdown #shared id="shared" (openChange)="log.push($event)">
      <ng-template kawaiDropdownContent>
        <button id="save" type="button">Save {{ active() }}</button>
      </ng-template>
    </kawai-dropdown>
    <button id="code" type="button" (click)="shared.show()">From code</button>

    <kawai-dropdown id="outer" [open]="true">
      <span id="projected">Projected</span>
      <kawai-dropdown id="inner">
        <ng-template kawaiDropdownContent><span id="inner-content">Inner</span></ng-template>
      </kawai-dropdown>
    </kawai-dropdown>
  `,
  imports: [KawaiDropdownComponent, KawaiDropdownContentDirective, KawaiDropdownTriggerDirective],
})
class SharedComponent {
  readonly rows = signal<string[]>(['a', 'b', 'c']);
  readonly active = signal<string>('');
  readonly log: boolean[] = [];
}

/** jsdom has no `ResizeObserver`: this one lets a spec report a change of what each watches. */
class FakeResizeObserver {
  static readonly all = new Set<FakeResizeObserver>();
  readonly watched = new Set<Element>();

  constructor(private readonly _callback: () => void) {
    FakeResizeObserver.all.add(this);
  }

  static report(target: Element): void {
    for (const observer of [...FakeResizeObserver.all]) {
      if (observer.watched.has(target)) {
        observer._callback();
      }
    }
  }

  observe(target: Element): void {
    this.watched.add(target);
  }

  unobserve(target: Element): void {
    this.watched.delete(target);
  }

  disconnect(): void {
    this.watched.clear();
  }
}

describe('KawaiDropdownComponent, one for several triggers', () => {
  let host: SharedComponent;

  function expanded(): string[] {
    return host
      .rows()
      .filter((row) => element(`#row-${row}`).getAttribute('aria-expanded') === 'true');
  }

  beforeEach(async () => {
    FakeResizeObserver.all.clear();
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);
    recordWarnings();
    host = (await render(SharedComponent)).componentInstance;
    boxes.set('row-a', { left: 0, top: 0, width: 50, height: 30 });
    boxes.set('row-b', { left: 100, top: 0, width: 50, height: 30 });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('moves to the trigger pressed, which alone is expanded, and stays open', async () => {
    await press(element('#row-a'));
    const content = element('#save');
    expect(expanded()).toEqual(['a']);

    await press(element('#row-b'));
    expect(expanded()).toEqual(['b']);
    expect(placeOf('shared')).toEqual({ left: '100px', top: '30px' });
    expect(element('#save')).toBe(content);
    expect(content.textContent).toContain('Save b');
    expect(host.log).toEqual([true]);

    await tabTo(content);
    await pressKey('Escape');
    expect(document.activeElement).toBe(element('#row-b'));
  });

  it('opens from code at the last trigger used, or the first in the page', async () => {
    await press(element('#code'));
    expect(expanded()).toEqual(['a']);
    await pressKey('Escape');

    await press(element('#row-b'));
    await press(element('#row-b'));
    await press(element('#code'));
    expect(expanded()).toEqual(['b']);
  });

  it('closes at once when its anchor leaves the page', async () => {
    await press(element('#row-b'));
    const anchor = element('#row-b');
    host.rows.set(['a', 'c']);
    await settle();
    FakeResizeObserver.report(anchor);
    await settle();

    expect(isOpen('shared')).toBe(false);
    expect(host.log).toEqual([true, false]);
  });

  it('creates a content template on opening and destroys it after closing', async () => {
    expect((fixture.nativeElement as HTMLElement).querySelector('#save')).toBeNull();
    await press(element('#row-a'));

    let finish = (): void => undefined;
    const finished = new Promise<void>((resolve) => {
      finish = resolve;
    });
    Object.defineProperty(element('#shared > .box > .surface'), 'getAnimations', {
      value: () => [{ finished: finished }],
    });
    await pressKey('Escape');
    expect(boxOf('shared').classList).toContain('closing');
    expect(boxOf('shared').hasAttribute('inert')).toBe(true);
    expect(element('#save')).toBeTruthy();

    finish();
    await settle();
    expect(boxOf('shared').classList).not.toContain('shown');
    expect((fixture.nativeElement as HTMLElement).querySelector('#save')).toBeNull();
  });

  it('turns back when it opens again while closing, with the same content', async () => {
    await press(element('#row-a'));
    const content = element('#save');
    Object.defineProperty(element('#shared > .box > .surface'), 'getAnimations', {
      value: () => [{ finished: new Promise<void>(() => undefined) }],
    });
    await pressKey('Escape');
    await press(element('#row-a'));

    expect(isOpen('shared')).toBe(true);
    expect(boxOf('shared').hasAttribute('inert')).toBe(false);
    expect(element('#save')).toBe(content);
  });

  it('leaves the template of a dropdown inside it to that one', () => {
    expect(element('#outer > .box > .content > #projected')).toBeTruthy();
    expect((fixture.nativeElement as HTMLElement).querySelector('#inner-content')).toBeNull();
  });
});

@Component({
  template: `
    <button id="held-trigger" type="button" [kawaiDropdownTrigger]="held">Held</button>
    <kawai-dropdown #held id="held" [open]="open()" (openChange)="log.push($event)">
      <button id="held-inside" type="button">Inside</button>
    </kawai-dropdown>
    <button id="second-trigger" type="button" [kawaiDropdownTrigger]="second">Second</button>
    <kawai-dropdown #second id="second" [open]="secondOpen()">Second</kawai-dropdown>

    <button id="two-way-trigger" type="button" [kawaiDropdownTrigger]="twoWay">Two-way</button>
    <kawai-dropdown #twoWay id="two-way" [(open)]="shown">
      <button id="two-way-inside" type="button">Inside</button>
    </kawai-dropdown>

    <button id="reshow" type="button" (click)="twoWay.hide(); twoWay.show({ anchor: point })">
      Show elsewhere
    </button>
    <button
      id="reshow-twice"
      type="button"
      (click)="twoWay.hide(); twoWay.show(); twoWay.show({ anchor: point })"
    >
      Show elsewhere, asked twice
    </button>
    <button id="reshow-plain" type="button" (click)="twoWay.hide(); twoWay.show()">Again</button>
    <button id="refused" type="button" (click)="second.show({ anchor: point })">Refused</button>
  `,
  imports: [KawaiDropdownComponent, KawaiDropdownTriggerDirective],
})
class BoundComponent {
  readonly open = signal<boolean>(true);
  readonly secondOpen = signal<boolean>(true);
  readonly shown = signal<boolean>(false);
  readonly point: KawaiPopupAnchor = { x: 300, y: 200 };
  readonly log: boolean[] = [];
}

describe('KawaiDropdownComponent with a bound open', () => {
  let host: BoundComponent;

  beforeEach(async () => {
    host = (await render(BoundComponent)).componentInstance;
  });

  it('opens from the start, next to its trigger, with no entrance', () => {
    expect(isOpen('held')).toBe(true);
    expect(boxOf('held').classList).toContain('instant');
    expect(element('#held-trigger').getAttribute('aria-expanded')).toBe('true');
  });

  it('keeps two that are bound open from closing each other', () => {
    expect(isOpen('held')).toBe(true);
    expect(isOpen('second')).toBe(true);
  });

  it('goes back to a one-way value, with its focus and nothing seen to close', async () => {
    host.secondOpen.set(false);
    await settle();
    host.log.length = 0;
    await tabTo(element('#held-inside'));

    const classes: string[] = [];
    const watcher = new MutationObserver(() => {
      classes.push(boxOf('held').className);
    });
    watcher.observe(boxOf('held'), { attributes: true, attributeFilter: ['class'] });
    await pressKey('Escape');
    expect(host.log).toEqual([false, true]);
    expect(document.activeElement).toBe(element('#held-inside'));

    await press(element('#two-way-trigger'));
    watcher.disconnect();
    expect(isOpen('two-way')).toBe(true);
    expect(isOpen('held')).toBe(true);
    expect(classes.filter((each) => each.includes('closing'))).toEqual([]);
  });

  it('follows the parent both ways', async () => {
    host.open.set(false);
    await settle();
    expect(isOpen('held')).toBe(false);

    host.shown.set(true);
    await settle();
    expect(isOpen('two-way')).toBe(true);
    await tabTo(element('#two-way-inside'));
    await pressKey('Escape');
    expect(isOpen('two-way')).toBe(false);
    expect(host.shown()).toBe(false);
    expect(document.activeElement).toBe(element('#two-way-trigger'));
  });

  it('moves on a hide() and show() in one go, as it does unbound', async () => {
    boxes.set('two-way-trigger', { left: 10, top: 20, width: 80, height: 30 });
    await press(element('#two-way-trigger'));
    expect(placeOf('two-way')).toEqual({ left: '10px', top: '50px' });

    for (const id of ['reshow', 'reshow-twice']) {
      await press(element(`#${id}`));
      expect(isOpen('two-way')).toBe(true);
      expect(placeOf('two-way')).toEqual({ left: '300px', top: '200px' });

      await press(element('#reshow-plain'));
      expect(isOpen('two-way')).toBe(true);
      expect(placeOf('two-way')).toEqual({ left: '10px', top: '50px' });
    }
  });

  it('forgets the anchor of a show() its parent refused', async () => {
    boxes.set('second-trigger', { left: 10, top: 20, width: 80, height: 30 });
    host.secondOpen.set(false);
    await settle();
    await press(element('#refused'));
    expect(isOpen('second')).toBe(false);

    host.secondOpen.set(true);
    await settle();
    expect(placeOf('second')).toEqual({ left: '10px', top: '50px' });
  });

  it("emits the return to the bound value in Angular's zone", async () => {
    host.secondOpen.set(false);
    await settle();
    const isInZone = followZone();
    const inZone: boolean[] = [];
    host.log.push = (): number => inZone.push(isInZone());

    await tabTo(element('#held-inside'));
    await pressKey('Escape');
    expect(inZone).toEqual([true, true]);
  });
});

@Component({
  template: `
    @if (alive()) {
      <button id="trigger" type="button" [kawaiDropdownTrigger]="box">Open</button>
      @if (between()) {
        <button id="between" type="button">Between</button>
      }
      <kawai-dropdown
        #box
        id="box"
        [render]="render()"
        [anchor]="anchor()"
        [position]="{ side: 'right' }"
        (openChange)="log.push($event)"
      >
        Text
        @if (focusable()) {
          <button id="focusable" type="button">Go</button>
        }
      </kawai-dropdown>
    }
    <div id="area">Area</div>
    <button id="at-a-point" type="button" (click)="dropdown()?.show({ anchor: point })">
      At a point
    </button>
  `,
  imports: [KawaiDropdownComponent, KawaiDropdownTriggerDirective],
})
class PlaceComponent {
  readonly dropdown = viewChild<KawaiDropdownComponent>('box');
  readonly point: KawaiPopupAnchor = { x: 300, y: 200 };
  readonly alive = signal<boolean>(true);
  readonly between = signal<boolean>(false);
  readonly focusable = signal<boolean>(false);
  readonly render = signal<KawaiPopupRender | undefined>(undefined);
  readonly anchor = signal<KawaiPopupAnchor | undefined>(undefined);
  readonly log: boolean[] = [];
}

describe('KawaiDropdownComponent place', () => {
  let host: PlaceComponent;
  beforeEach(async () => {
    recordWarnings();
    host = (await render(PlaceComponent)).componentInstance;
    boxes.set('trigger', { left: 100, top: 50, width: 80, height: 30 });
    boxes.set('area', { left: 200, top: 300, width: 400, height: 200 });
    boxes.set('box', { left: 0, top: 0, width: 120, height: 90 });
  });

  it('opens on its side of the trigger, and says which', async () => {
    await press(element('#trigger'));
    expect(placeOf('box')).toEqual({ left: '180px', top: '50px' });
    expect(element('#box').classList).toContain('side-right');
  });

  it('takes the anchor input over the trigger, live, and keeps the trigger expanded', async () => {
    host.anchor.set(element('#area'));
    await press(element('#trigger'));
    expect(placeOf('box')).toEqual({ left: '600px', top: '300px' });
    expect(element('#trigger').getAttribute('aria-expanded')).toBe('true');

    host.anchor.set({ x: 20, y: 40 });
    await settle();
    expect(placeOf('box')).toEqual({ left: '20px', top: '40px' });
  });

  it('keeps a point where it is on the screen, or with its element', async () => {
    host.anchor.set({ x: 250, y: 350, element: element('#area') });
    await press(element('#trigger'));
    expect(placeOf('box')).toEqual({ left: '250px', top: '350px' });

    boxes.set('area', { left: 200, top: 280, width: 400, height: 200 });
    window.dispatchEvent(new Event('resize'));
    await settle();
    expect(placeOf('box')).toEqual({ left: '250px', top: '330px' });
  });

  it('is a popover only in the top layer', async () => {
    expect(boxOf('box').getAttribute('popover')).toBe('manual');
    for (const mode of ['inline', 'contained'] as const) {
      host.render.set(mode);
      await settle();
      expect(boxOf('box').hasAttribute('popover')).toBe(false);
    }
    await press(element('#trigger'));
    expect(boxOf('box').classList).toContain('contained');
  });

  it('follows a contained one by default, and never hides it', async () => {
    host.render.set('contained');
    await settle();
    await press(element('#trigger'));

    boxes.set('trigger', { left: 100, top: -100, width: 80, height: 30 });
    await scroll(document);
    expect(isOpen('box')).toBe(true);
    expect(boxOf('box').classList).not.toContain('anchor-hidden');

    // Unlike a scroll, a resize places it again.
    window.dispatchEvent(new Event('resize'));
    await settle();
    expect(boxOf('box').classList).not.toContain('anchor-hidden');
  });

  it('is a named tab stop while it scrolls with nothing to focus inside', async () => {
    const content = element('#box > .box > .content');
    vi.spyOn(content, 'scrollHeight', 'get').mockReturnValue(900);
    vi.spyOn(content, 'clientHeight', 'get').mockReturnValue(80);
    await press(element('#trigger'));

    expect(boxOf('box').classList).toContain('capped');
    expect(content.getAttribute('tabindex')).toBe('0');
    expect(content.getAttribute('role')).toBe('group');
    expect(content.getAttribute('aria-labelledby')).toBe('trigger');

    host.focusable.set(true);
    await settle();
    expect(content.hasAttribute('tabindex')).toBe(false);
    expect(content.hasAttribute('role')).toBe(false);
  });

  it('warns once when that tab stop has no trigger to name it', async () => {
    const content = element('#box > .box > .content');
    vi.spyOn(content, 'scrollHeight', 'get').mockReturnValue(900);
    vi.spyOn(content, 'clientHeight', 'get').mockReturnValue(80);
    await press(element('#trigger'));
    await pressKey('Escape');
    expect(warnings).toEqual([]);

    for (let i = 0; i < 2; i++) {
      await press(element('#at-a-point'));
      expect(content.getAttribute('tabindex')).toBe('0');
      await pressKey('Escape');
    }
    expect(warnings).toEqual([expect.stringContaining('no name for screen readers')]);
  });

  it('emits nothing when it is destroyed while open', async () => {
    await press(element('#trigger'));
    host.log.length = 0;
    host.alive.set(false);
    await settle();
    await press(element('#area'));
    await pressKey('Escape');

    expect(host.log).toEqual([]);
  });

  it('warns when something Tab stops at is between an inline one and its trigger', async () => {
    host.render.set('inline');
    await settle();
    await press(element('#trigger'));
    expect(warnings).toEqual([]);
    await press(element('#trigger'));

    host.between.set(true);
    await settle();
    await press(element('#trigger'));
    expect(warnings).toEqual([expect.stringContaining('right after its trigger')]);
  });
});

@Component({
  template: `
    <div id="parent"><kawai-dropdown #lost id="lost">Lost</kawai-dropdown></div>
    <button id="show-lost" type="button" (click)="lost.show()">Show</button>

    <div id="not-a-button" [kawaiDropdownTrigger]="lost">Open</div>
    <button id="bound" type="button" [attr.aria-expanded]="true" [kawaiDropdownTrigger]="lost">
      Bound
    </button>
    <kawai-dropdown role="dialog">Dialog</kawai-dropdown>
    <kawai-dropdown [attr.aria-label]="'Host'">Host</kawai-dropdown>
    <kawai-dropdown>
      Lost text
      <ng-template kawaiDropdownContent>Template</ng-template>
    </kawai-dropdown>
  `,
  imports: [KawaiDropdownComponent, KawaiDropdownContentDirective, KawaiDropdownTriggerDirective],
})
class MistakesComponent {}

@Component({
  template: `
    <div id="parent"><kawai-dropdown #lost id="lost">Lost</kawai-dropdown></div>
    <button id="show-lost" type="button" (click)="lost.show()">Show</button>
  `,
  imports: [KawaiDropdownComponent],
})
class NoAnchorComponent {}

@Component({
  template: `
    <div id="scroller" style="overflow-y: auto">
      <button id="unpositioned" type="button" [kawaiDropdownTrigger]="cut">Open</button>
      <span id="container">
        <kawai-dropdown #cut id="cut" render="contained">Text</kawai-dropdown>
      </span>
    </div>
  `,
  imports: [KawaiDropdownComponent, KawaiDropdownTriggerDirective],
})
class UnpositionedComponent {}

@Component({
  template: `
    <button id="one" type="button" [kawaiDropdownTrigger]="shared">One</button>
    <button id="two" type="button" [kawaiDropdownTrigger]="shared">Two</button>
    <kawai-dropdown #shared render="inline">Text</kawai-dropdown>
  `,
  imports: [KawaiDropdownComponent, KawaiDropdownTriggerDirective],
})
class SharedInlineComponent {}

/** `held` is around the box: what keeps an `inline` one in it is the spec's to add. */
@Component({
  template: `
    <div id="held" style="overflow-y: hidden">
      <button id="held-trigger" type="button" [kawaiDropdownTrigger]="inside">Open</button>
      <kawai-dropdown #inside id="inside" [render]="render()">Text</kawai-dropdown>
    </div>
  `,
  imports: [KawaiDropdownComponent, KawaiDropdownTriggerDirective],
})
class CutOffComponent {
  readonly render = signal<KawaiPopupRender>('inline');
}

describe('KawaiDropdownComponent dev-mode warnings', () => {
  beforeEach(() => {
    recordWarnings();
  });

  it('names each mistake once', async () => {
    await render(MistakesComponent);

    expect(warnings.sort()).toEqual([
      expect.stringContaining('`aria-label` is on <kawai-dropdown>'),
      expect.stringContaining('`role="dialog"` needs a name'),
      expect.stringContaining('has a `kawaiDropdownContent` template'),
      expect.stringContaining('`aria-expanded` is bound on its button too'),
      expect.stringContaining("it is on <div>, which isn't a button"),
    ]);
  });

  it('opens by its parent element when there is nothing to open next to', async () => {
    await render(NoAnchorComponent);
    boxes.set('parent', { left: 40, top: 20, width: 100, height: 50 });
    await press(element('#show-lost'));

    expect(placeOf('lost')).toEqual({ left: '40px', top: '70px' });
    expect(warnings).toEqual([expect.stringContaining('nothing to open next to')]);
  });

  it('asks for a positioned scroll container around a contained one', async () => {
    await render(UnpositionedComponent);
    await press(element('#unpositioned'));

    expect(warnings).toEqual([expect.stringContaining('Give it `position: relative`')]);
  });

  it('asks for a positioned element around both, when the nearest holds only the box', async () => {
    await render(UnpositionedComponent);
    vi.spyOn(boxOf('cut'), 'offsetParent', 'get').mockReturnValue(element('#container'));
    await press(element('#unpositioned'));

    expect(warnings).toEqual([expect.stringContaining('has to hold its anchor too')]);
  });

  it('asks for one dropdown per trigger outside the top layer', async () => {
    await render(SharedInlineComponent);

    expect(warnings).toEqual([expect.stringContaining('Give each trigger its own')]);
  });

  describe('an inline one cut off', () => {
    let host: CutOffComponent;

    beforeEach(async () => {
      host = (await render(CutOffComponent)).componentInstance;
      boxes.set('held-trigger', { left: 20, top: 10, width: 80, height: 30 });
      boxes.set('inside', { left: 0, top: 0, width: 200, height: 100 });
      holdIn({ width: 300, height: 60 });
    });

    /** jsdom has no layout: the size of the element around the box. */
    function holdIn(size: { width: number; height: number }): void {
      const held = element('#held');
      boxes.set('held', { left: 0, top: 0, ...size });
      vi.spyOn(held, 'clientWidth', 'get').mockReturnValue(size.width);
      vi.spyOn(held, 'clientHeight', 'get').mockReturnValue(size.height);
    }

    it.each([
      ['transform', 'translateX(0px)'],
      ['filter', 'blur(1px)'],
      ['contain', 'layout'],
      ['will-change', 'opacity, transform'],
    ])('names the `%s` that holds it, once', async (property, value) => {
      element('#held').style.setProperty(property, value);
      await press(element('#held-trigger'));
      await pressKey('Escape');
      await press(element('#held-trigger'));

      expect(warnings).toEqual([expect.stringContaining(`the \`${property}\` on <div>`)]);
    });

    it('says nothing when only an `overflow` is around it', async () => {
      await press(element('#held-trigger'));

      expect(warnings).toEqual([]);
    });

    it('says nothing when it fits in what holds it', async () => {
      element('#held').style.setProperty('transform', 'translateX(0px)');
      holdIn({ width: 300, height: 200 });
      await press(element('#held-trigger'));

      expect(warnings).toEqual([]);
    });

    it('says nothing in the top layer, which nothing holds', async () => {
      element('#held').style.setProperty('transform', 'translateX(0px)');
      host.render.set('top-layer');
      await settle();
      await press(element('#held-trigger'));

      expect(warnings).toEqual([]);
    });
  });
});

@Component({
  template: `
    <button id="plain-trigger" type="button" [kawaiDropdownTrigger]="plain">Plain</button>
    <kawai-dropdown #plain id="plain">Plain</kawai-dropdown>
    <button id="own-trigger" type="button" [kawaiDropdownTrigger]="own">Own</button>
    <kawai-dropdown
      #own
      id="own"
      position="bottom"
      render="top-layer"
      look="plain"
      variant="primary"
      size="lg"
      [dismiss]="true"
      >Own</kawai-dropdown
    >
  `,
  imports: [KawaiDropdownComponent, KawaiDropdownTriggerDirective],
  providers: [provideKawaiDefaults({ dropdown: { position: { align: 'end' } } })],
})
class DefaultsComponent {}

describe('KawaiDropdownComponent defaults chain', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});

  beforeEach(async () => {
    appDefaults.set({
      dropdown: {
        position: 'left',
        dismiss: false,
        render: 'inline',
        look: 'glass',
        size: 'sm',
      },
    });
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults(appDefaults)] });
    fixture = TestBed.createComponent(DefaultsComponent);
    document.body.appendChild(fixture.nativeElement as HTMLElement);
    await settle();
    for (const id of ['plain-trigger', 'own-trigger']) {
      boxes.set(id, { left: 400, top: 200, width: 80, height: 30 });
    }
    for (const id of ['plain', 'own']) {
      boxes.set(id, { left: 0, top: 0, width: 200, height: 100 });
    }
  });

  it('merges the app and the local level for an instance without inputs', async () => {
    await press(element('#plain-trigger'));
    expect(placeOf('plain')).toEqual({ left: '200px', top: '130px' }); // left (app), end (local)
    expect(boxOf('plain').hasAttribute('popover')).toBe(false);

    await press(element('#own-trigger'));
    expect(isOpen('plain')).toBe(true); // stays open (app)
  });

  it('lets instance inputs win', async () => {
    await press(element('#own-trigger'));
    expect(placeOf('own')).toEqual({ left: '280px', top: '230px' }); // bottom (own), end (local)
    expect(boxOf('own').getAttribute('popover')).toBe('manual');

    await press(document.body);
    expect(isOpen('own')).toBe(false);
  });

  it('follows a signal default live, while open too', async () => {
    await press(element('#plain-trigger'));
    appDefaults.set({});
    await settle();
    expect(placeOf('plain')).toEqual({ left: '280px', top: '230px' }); // library default side
    expect(boxOf('plain').getAttribute('popover')).toBe('manual');
    expect(isOpen('plain')).toBe(true);

    await press(document.body);
    expect(isOpen('plain')).toBe(false);
  });
});

describe('KawaiDropdownComponent haptics', () => {
  let played: string[];

  async function renderWith(params: {
    host: typeof HostComponent | typeof SharedComponent;
    defaults?: KawaiDefaultsConfig;
  }): Promise<void> {
    const { host, defaults = {} } = params;

    const recorded = recordHaptics();
    played = recorded.played;
    await render<unknown>(host, { haptics: recorded.haptics, ...defaults });
  }

  it('plays open and close for its trigger, Escape and a click outside', async () => {
    await renderWith({ host: HostComponent });
    await press(element('#native'));
    await press(element('#native'));
    expect(played).toEqual(['open', 'close']);
    await press(element('#native'));
    await pressKey('Escape');
    await press(element('#native'));
    await press(element('#after'));
    expect(isOpen('other')).toBe(false);
    expect(played).toEqual(['open', 'close', 'open', 'close', 'open', 'close']);
  });

  it('plays open for another trigger it moves to', async () => {
    await renderWith({ host: SharedComponent });
    // `outer`, which stays open, takes each press for a click outside: within the rate limit.
    const clock = vi.spyOn(performance, 'now').mockReturnValue(1e6);
    await press(element('#row-a'));
    clock.mockReturnValue(2e6);
    await press(element('#row-b'));
    expect(isOpen('shared')).toBe(true);
    expect(played).toEqual(['open', 'open']);
  });

  it('plays nothing for code, a scroll or focus moving on', async () => {
    await renderWith({ host: HostComponent });
    await press(element('#toggle'));
    expect(isOpen('other')).toBe(true);
    await press(element('#toggle'));
    expect(isOpen('other')).toBe(false);
    expect(played).toEqual([]);

    boxes.set('native', { left: 10, top: 100, width: 80, height: 30 });
    await press(element('#native'));
    boxes.set('native', { left: 10, top: 60, width: 80, height: 30 });
    await scroll(document);
    expect(isOpen('other')).toBe(false);
    expect(played).toEqual(['open']);
    await press(element('#native'));
    await tabTo(element('#before'));
    expect(isOpen('other')).toBe(false);
    expect(played).toEqual(['open', 'open']);
  });

  it("gives way to a button trigger's own press, unless that is silent", async () => {
    await renderWith({ host: HostComponent });
    const trigger = element('#kawai button');

    vi.spyOn(performance, 'now').mockReturnValue(1e6);
    await press(trigger);
    expect(isOpen('actions')).toBe(true);
    expect(played).toEqual(['press']);
  });

  it('closes every dropdown a click is outside of, also when the function throws', async () => {
    const error = new Error('no motor');
    await renderWith({
      host: HostComponent,
      defaults: {
        haptics: () => {
          throw error;
        },
      },
    });
    const handleError = vi
      .spyOn(TestBed.inject(ErrorHandler), 'handleError')
      .mockReturnValue(undefined);
    await press(element('#kawai button'));
    await press(element('#nested-trigger'));
    expect(isOpen('nested')).toBe(true);

    handleError.mockClear();
    await press(element('#after'));
    expect(isOpen('nested')).toBe(false);
    expect(isOpen('actions')).toBe(false);
    expect(handleError.mock.calls).toEqual([[error], [error]]);
  });

  it("plays in Angular's zone for Escape and a click outside", async () => {
    const inZone: boolean[] = [];
    let isInZone = (): boolean => false;
    await renderWith({
      host: HostComponent,
      defaults: { haptics: { open: 0, close: () => inZone.push(isInZone()) } },
    });
    isInZone = followZone();

    await press(element('#native'));
    await pressKey('Escape');
    await press(element('#native'));
    await press(element('#after'));
    expect(inZone).toEqual([true, true]);
  });

  it('plays open for a button trigger whose press is silent', async () => {
    await renderWith({ host: HostComponent, defaults: { button: { haptics: { press: 0 } } } });
    vi.spyOn(performance, 'now').mockReturnValue(1e6);
    await press(element('#kawai button'));
    expect(played).toEqual(['open']);
  });
});
