import { Component, Type, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  FormField,
  disabled,
  form,
  maxLength,
  minLength,
  readonly,
  required,
} from '@angular/forms/signals';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../../../defaults/kawai-defaults';
import { expectNoAxeViolations } from '../../../testing/axe';
import { recordHaptics } from '../../../testing/haptics';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import { RowLookup, ValueLookup } from '../../shared/select/select-lookup';
import {
  KawaiSelectContentDirective,
  KawaiSelectHeaderDirective,
  KawaiSelectOptionDirective,
  KawaiSelectValueDirective,
} from '../../shared/select/select-templates.directive';
import {
  KawaiSelectCompare,
  KawaiSelectReadonlyOpen,
  KawaiSelectUnknownValue,
} from '../../shared/select/select.model';
import { rowOf } from '../../shared/select/select.util';
import { KawaiMultiSelectValueDirective } from './multi-select-templates.directive';
import { KawaiMultiSelectComponent } from './multi-select.component';
import {
  KawaiMultiSelectClearScope,
  KawaiMultiSelectCounter,
  KawaiMultiSelectMaxLengthBehavior,
  KawaiMultiSelectSelectAll,
  KawaiMultiSelectSelectAllOverflow,
  KawaiMultiSelectValueOrder,
} from './multi-select.model';

// #region Helpers

interface Track {
  id: number;
  name: string;
  album?: string;
  locked?: boolean;
}

const TRACKS: readonly Track[] = [
  { id: 1, name: 'Aurora' },
  { id: 2, name: 'Breeze' },
  { id: 3, name: 'Comet', locked: true },
  { id: 4, name: 'Breaker' },
];

/**
 * jsdom has no popovers: its own stylesheet hides every `[popover]`, and nothing in a hidden element
 * takes focus. This shows the box while the component does.
 */
const popoverStyles = document.createElement('style');
popoverStyles.textContent =
  '.popup.shown { display: flex !important; } .box.shown { display: flex !important; }';

/** What dev mode warned about. */
let warnings: string[] = [];
let fixture: ComponentFixture<unknown>;

async function render<T>(component: Type<T>): Promise<T> {
  const created = TestBed.createComponent(component);
  fixture = created;
  await settle();
  return created.componentInstance;
}

/** Lets renders, the timeout after an outside click and the next frame pass. */
async function settle(): Promise<void> {
  await fixture.whenStable();
  await new Promise<void>((resolve) => setTimeout(resolve, 20));
  await fixture.whenStable();
}

function all(selector: string): HTMLElement[] {
  return Array.from((fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>(selector));
}
function element(selector: string): HTMLElement {
  const [found] = all(selector);
  if (!(found instanceof HTMLElement)) {
    throw new Error(`${selector} is not rendered`);
  }
  return found;
}
function trigger(): HTMLElement {
  return element('.trigger');
}
function shown(): string {
  return trigger().textContent.trim();
}
function isOpen(): boolean {
  const { classList } = element('.popup');
  return classList.contains('shown') && !classList.contains('closing');
}
function options(): string[] {
  return all('[role="option"]').map((each) => each.textContent.trim());
}
/** The options marked as chosen, by place. */
function chosen(): number[] {
  return all('[role="option"]').flatMap((each, index) =>
    each.getAttribute('aria-selected') === 'true' ? [index] : [],
  );
}
/** The text of the option that has the focus. */
function focused(): string | undefined {
  return document.activeElement?.getAttribute('role') === 'option'
    ? document.activeElement.textContent.trim()
    : undefined;
}
function status(): string {
  return element('kawai-multi-select > [role="status"]').textContent;
}

/** A key on what has the focus. A button's own click on Enter and Space comes with it. */
async function key(name: string, init: KeyboardEventInit = {}): Promise<KeyboardEvent> {
  const target = document.activeElement ?? document.body;
  const event = new KeyboardEvent('keydown', {
    key: name,
    bubbles: true,
    cancelable: true,
    composed: true,
    ...init,
  });
  target.dispatchEvent(event);
  const released = document.activeElement ?? document.body;
  const keyup = new KeyboardEvent('keyup', { key: name, bubbles: true, cancelable: true });
  released.dispatchEvent(keyup);
  if (
    target === released &&
    target instanceof HTMLButtonElement &&
    !event.defaultPrevented &&
    !keyup.defaultPrevented &&
    (name === 'Enter' || name === ' ')
  ) {
    target.click();
  }
  await settle();
  return event;
}
async function open(): Promise<void> {
  trigger().click();
  await settle();
}
async function choose(index: number): Promise<void> {
  all('[role="option"]')[index].click();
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

@Component({
  template: `
    <button id="before">Before</button>
    <kawai-multi-select
      label="Tracks"
      optionValue="id"
      optionLabel="name"
      optionDisabled="locked"
      [options]="options()"
      [knownOptions]="known()"
      [unknownValue]="unknown()"
      [loading]="loading()"
      [disabled]="disabled()"
      [readonly]="readonly()"
      [readonlyOpen]="readonlyOpen()"
      [required]="required()"
      [maxLength]="maxLength()"
      [clearButton]="clearButton()"
      [clearScope]="clearScope()"
      [error]="error()"
      [(value)]="value"
      (valueChange)="changes.push($event)"
      (touch)="touches = touches + 1"
    />
    <button id="after">After</button>
  `,
  imports: [KawaiMultiSelectComponent],
})
class TracksComponent {
  readonly options = signal<readonly Track[]>(TRACKS);
  readonly known = signal<readonly Track[]>([]);
  readonly unknown = signal<KawaiSelectUnknownValue | undefined>(undefined);
  readonly loading = signal<boolean>(false);
  readonly disabled = signal<boolean>(false);
  readonly readonly = signal<boolean>(false);
  readonly readonlyOpen = signal<KawaiSelectReadonlyOpen | undefined>(undefined);
  readonly required = signal<boolean>(false);
  readonly maxLength = signal<number | undefined>(undefined);
  readonly clearButton = signal<boolean | 'always'>(false);
  readonly clearScope = signal<KawaiMultiSelectClearScope | undefined>(undefined);
  readonly error = signal<string | undefined>(undefined);
  readonly value = signal<readonly number[]>([]);
  readonly changes: (readonly number[])[] = [];
  readonly select =
    viewChild.required<KawaiMultiSelectComponent<Track, 'id'>>(KawaiMultiSelectComponent);
  touches = 0;
}

describe('KawaiMultiSelectComponent', () => {
  it('is a combobox named by its label, closed, with a placeholder', async () => {
    await render(TracksComponent);

    expect(trigger().getAttribute('role')).toBe('combobox');
    expect(element('label').getAttribute('for')).toBe(trigger().id);
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(trigger().getAttribute('aria-haspopup')).toBe('listbox');
    expect(shown()).toBe('Choose…');
    expect(all('[role="option"]')).toHaveLength(0); // made on opening
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });

  it('chooses and takes back with clicks, staying open, in the order chosen', async () => {
    const app = await render(TracksComponent);
    await open();
    expect(element('[role="listbox"]').getAttribute('aria-multiselectable')).toBe('true');
    expect(all('[role="option"] .box')).toHaveLength(4); // checkboxes by default

    await choose(3);
    await choose(0);
    expect(isOpen()).toBe(true);
    expect(focused()).toBe('Aurora');
    expect(chosen()).toEqual([0, 3]);
    expect(shown()).toBe('Breaker, Aurora');
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);

    await choose(3);
    expect(chosen()).toEqual([0]);
    expect(shown()).toBe('Aurora');
    await choose(0);
    expect(shown()).toBe('Choose…');
    expect(app.value()).toEqual([]);
    expect(app.changes).toEqual([[4], [4, 1], [1], []]);
    expect(app.touches).toBe(0);
  });

  it("never changes the app's own array", async () => {
    const app = await render(TracksComponent);
    const own = Object.freeze([2]);
    app.value.set(own);
    await settle();
    expect(app.changes).toEqual([]); // not for a value set from outside
    await open();
    await choose(0);
    expect(own).toEqual([2]);
    expect(app.value()).toEqual([2, 1]);
  });

  it('chooses with Enter and Space, and a held key chooses nothing', async () => {
    const app = await render(TracksComponent);
    await open();
    await key('Enter', { repeat: true });
    expect(app.value()).toEqual([]);
    await key('Enter');
    await key('ArrowDown');
    await key(' ');
    expect(app.value()).toEqual([1, 2]);
    expect(isOpen()).toBe(true);
    await key('Enter');
    expect(app.value()).toEqual([1]);

    await key('Escape');
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(trigger());
    expect(app.value()).toEqual([1]);
    await key(' ');
    expect(isOpen()).toBe(true);
  });

  it('opens at the first chosen option in the list, not the first one chosen', async () => {
    const app = await render(TracksComponent);
    app.value.set([4, 2]);
    await settle();
    await open();
    expect(focused()).toBe('Breeze');
    await key('Escape');

    app.value.set([]);
    await settle();
    await key('ArrowDown');
    expect(focused()).toBe('Aurora');
    await key('Escape');
    await key('End');
    expect(focused()).toBe('Breaker');
  });

  it('reaches a disabled option, and neither chooses it nor takes it back', async () => {
    const app = await render(TracksComponent);
    await open();
    await choose(2);
    expect(app.changes).toEqual([]);
    app.value.set([3, 1]);
    await settle();
    expect(chosen()).toEqual([0, 2]);
    await choose(2);
    await key('End');
    await key('ArrowUp');
    expect(focused()).toBe('Comet');
    await key('Enter');
    expect(app.changes).toEqual([]);
  });

  it('closes on Tab and on a press on the field, and is touched once focus leaves it', async () => {
    const app = await render(TracksComponent);
    await open();
    await choose(1);
    trigger().click();
    await settle();
    expect(isOpen()).toBe(false);
    expect(app.touches).toBe(0);

    await open();
    element('#after').focus(); // where Tab goes
    await settle();
    expect(isOpen()).toBe(false);
    expect(app.touches).toBe(1);
    expect(app.value()).toEqual([2]);
  });

  it('opens and closes from code', async () => {
    const app = await render(TracksComponent);
    app.select().focus();
    app.select().show();
    await settle();
    expect(focused()).toBe('Aurora');
    app.select().hide();
    await settle();
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(trigger());
  });

  it('clears, but for disabled options unless clearScope says so, nor when required', async () => {
    const app = await render(TracksComponent);
    app.clearButton.set(true);
    await settle();
    expect(element('.clear').classList).toContain('hidden'); // keeps its space
    app.value.set([3, 1]);
    await settle();
    expect(element('.clear').getAttribute('aria-label')).toBe('Clear Tracks');
    element('.clear').click();
    await settle();
    expect(app.changes).toEqual([[3]]); // Comet is locked
    expect(element('.clear').classList).toContain('hidden'); // nothing left it takes back
    expect(document.activeElement).toBe(trigger());
    app.clearScope.set('all');
    await settle();
    element('.clear').click();
    await settle();
    expect(app.value()).toEqual([]);
    app.value.set([3]);

    app.required.set(true);
    await settle();
    expect(all('.clear')).toHaveLength(0);
    expect(trigger().getAttribute('aria-required')).toBe('true');
    app.clearButton.set('always');
    await settle();
    expect(all('.clear')).toHaveLength(1);
  });

  it('stops at maxLength: the others are disabled until one is taken back', async () => {
    const app = await render(TracksComponent);
    const unavailable = (): number[] =>
      all('[role="option"]').flatMap((each, index) =>
        each.getAttribute('aria-disabled') === 'true' ? [index] : [],
      );
    app.maxLength.set(2);
    await settle();
    await open();
    expect(unavailable()).toEqual([2]); // the locked one
    await choose(0);
    expect(status()).toBe('');
    await choose(1);
    expect(unavailable()).toEqual([2, 3]);
    expect(status()).toBe('You have already selected 2 of 2');
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);

    await choose(3);
    expect(app.value()).toEqual([1, 2]);
    await key('End');
    expect(focused()).toBe('Breaker'); // still reached
    await key('Enter');
    expect(app.value()).toEqual([1, 2]);

    await choose(0);
    expect(unavailable()).toEqual([2]);
    expect(status()).toBe('');
    await choose(3);
    expect(app.value()).toEqual([2, 4]);
  });

  it('never cuts more values than maxLength set from outside, and takes them back', async () => {
    const app = await render(TracksComponent);
    app.maxLength.set(1);
    app.value.set([1, 2, 4]);
    await settle();
    expect(shown()).toBe('Aurora, Breeze, Breaker');
    expect(app.changes).toEqual([]);
    await open();
    await choose(0);
    await choose(0);
    expect(app.value()).toEqual([2, 4]);
  });

  it('shows the texts, and how many are chosen once they do not fit', async () => {
    TestBed.configureTestingModule({
      providers: [provideKawaiDefaults({ tooltip: { showDelay: 0 } })],
    });
    // jsdom has no layout: a letter is 10px wide, the field's room 100px.
    vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: HTMLElement,
    ) {
      const letters = this.dataset['text']?.length;
      return new DOMRect(0, 0, letters === undefined ? 100 : letters * 10, 0);
    });
    const app = await render(TracksComponent);
    app.options.set(
      Array.from({ length: 12 }, (_, index) => ({ id: index + 1, name: `T${index + 1}` })),
    );
    app.value.set([3, 1]);
    await settle();
    expect(shown()).toBe('T3, T1');
    app.value.set([3, 1, 2]);
    await settle();
    expect(shown()).toBe('T3, T1, T2'); // exactly as wide as its room
    app.value.set(app.options().map(({ id }) => id));
    await settle();
    expect(shown()).toBe('12 selected');

    element('.trigger .text').dispatchEvent(new MouseEvent('mouseenter'));
    await settle();
    expect(document.querySelector('.kawai-tooltip')?.textContent.trim()).toBe(
      'T1, T2, T3, T4, T5, T6, T7, T8, T9, T10, T11, T12',
    );
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);

    app.options.set([{ id: 1, name: 'A single long name' }]);
    app.value.set([1]);
    await settle();
    expect(shown()).toBe('A single long name'); // cut off, with a tooltip
  });

  it('opens a read-only one only to look, as readonlyOpen says', async () => {
    const app = await render(TracksComponent);
    app.value.set([4, 2]);
    app.readonly.set(true);
    app.clearButton.set(true);
    await settle();
    expect(element('.clear').classList).toContain('hidden');
    await open();
    expect(isOpen()).toBe(false);

    app.readonlyOpen.set('chosen');
    await settle();
    await open();
    expect(options()).toEqual(['Breaker', 'Breeze']);
    expect(chosen()).toEqual([0, 1]);
    await key('Escape');

    app.readonlyOpen.set('all');
    await settle();
    await open();
    expect(options()).toHaveLength(4);
    await choose(0);
    await key('Enter');
    expect(app.value()).toEqual([4, 2]);
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });

  it('stays closed but focusable while disabled', async () => {
    const app = await render(TracksComponent);
    app.disabled.set(true);
    await settle();
    await open();
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(trigger());
    expect(trigger().getAttribute('aria-disabled')).toBe('true');
  });

  it('announces an error that appears while focus is in it', async () => {
    const app = await render(TracksComponent);
    trigger().focus();
    app.error.set('Choose fewer');
    await settle();
    expect(status()).toBe('Choose fewer');
    expect(trigger().getAttribute('aria-invalid')).toBe('true');
  });

  it('announces an error that appears while the list is open, before the limit', async () => {
    const app = await render(TracksComponent);
    app.maxLength.set(2);
    await settle();
    await open();
    await choose(0);
    await choose(1);
    expect(status()).toBe('You have already selected 2 of 2');
    app.error.set('Breeze and Aurora clash');
    await settle();
    expect(status()).toBe('Breeze and Aurora clash');
    app.error.set(undefined);
    await settle();
    expect(status()).toBe('You have already selected 2 of 2');
  });
});

describe('KawaiMultiSelectComponent at maxLength', () => {
  @Component({
    template: `
      <kawai-multi-select
        label="Tracks"
        optionValue="id"
        optionLabel="name"
        optionDisabled="locked"
        [options]="tracks"
        [multiple]="multiple()"
        [maxLength]="maxLength()"
        [maxLengthBehavior]="behavior()"
        [counter]="counter()"
        [limitTooltip]="limitTooltip()"
        [motion]="motion()"
        [(value)]="value"
      />
    `,
    imports: [KawaiMultiSelectComponent],
  })
  class LimitComponent {
    readonly tracks = TRACKS;
    readonly multiple = signal<boolean>(true);
    readonly maxLength = signal<number | undefined>(2);
    readonly behavior = signal<KawaiMultiSelectMaxLengthBehavior | undefined>(undefined);
    readonly counter = signal<KawaiMultiSelectCounter | null | undefined>(undefined);
    readonly limitTooltip = signal<boolean | undefined>(undefined);
    readonly motion = signal<KawaiMotion | undefined>(undefined);
    readonly value = signal<readonly number[]>([1, 2]);
  }

  const WHY = 'You have already selected 2 of 2';

  const counted = (): string | null => all('.counter')[0]?.textContent.trim() ?? null;
  const tooltip = (): string | null =>
    document.querySelector('.kawai-tooltip')?.textContent.trim() ?? null;
  const shaken = (): number[] =>
    all('[role="option"]').flatMap((each, index) => (each.querySelector('.shaken') ? [index] : []));
  /** What an option's description says; `null` without one. */
  const reason = (index: number): string | null => {
    const id = all('[role="option"]')[index].getAttribute('aria-describedby');
    return id === null ? null : (document.getElementById(id)?.textContent ?? 'missing');
  };
  const pointAt = async (index: number): Promise<void> => {
    const option = all('[role="option"]')[index];
    // jsdom has no PointerEvent.
    const event = new MouseEvent('pointermove', { bubbles: true, clientY: index + 1 });
    Object.defineProperty(event, 'pointerType', { value: 'mouse' });
    option.dispatchEvent(event);
    await settle();
  };

  it('counts in the border from the start, and screen readers hear it with the field', async () => {
    const app = await render(LimitComponent);
    app.value.set([]);
    await settle();
    expect(counted()).toBe('0/2');
    expect(element('.counter').getAttribute('aria-hidden')).toBe('true');
    const id = trigger().getAttribute('aria-describedby') ?? '';
    expect(document.getElementById(id)?.textContent).toBe('0 of 2 selected');

    await open();
    await choose(3);
    expect(counted()).toBe('1/2');
    expect(document.getElementById(id)?.textContent).toBe('1 of 2 selected');
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);

    app.multiple.set(false);
    await settle();
    expect(counted()).toBeNull();
    app.multiple.set(true);
    app.maxLength.set(undefined);
    await settle();
    expect(counted()).toBeNull();
    expect(trigger().hasAttribute('aria-describedby')).toBe(false);
  });

  it('counts from a number or a share of the limit on, never with null, always over it', async () => {
    const app = await render(LimitComponent);
    app.maxLength.set(4);
    app.counter.set('75%');
    await settle();
    expect(counted()).toBeNull(); // 2 of 4
    app.value.set([1, 2, 3]);
    await settle();
    expect(counted()).toBe('3/4');
    app.counter.set(4);
    await settle();
    expect(counted()).toBeNull();
    app.maxLength.set(2);
    await settle();
    expect(counted()).toBe('3/2');
    expect(element('.counter').classList).toContain('over');
    app.counter.set(null);
    await settle();
    expect(counted()).toBeNull();
  });

  it('says why with each option at the limit, not with one the app disabled', async () => {
    const app = await render(LimitComponent);
    await open();
    expect([0, 1, 2, 3].map(reason)).toEqual([null, null, null, WHY]);
    app.limitTooltip.set(false);
    await settle();
    expect(reason(3)).toBe(WHY); // screen readers need no tooltip
    app.behavior.set('allow');
    await settle();
    expect(reason(3)).toBeNull();
  });

  it('answers a press, a key and the mouse on an option at the limit with a tooltip', async () => {
    const app = await render(LimitComponent);
    await open();
    await choose(3);
    expect(app.value()).toEqual([1, 2]);
    expect(tooltip()).toBe(WHY);
    // Its own text is there for the eyes only: the option has the description.
    expect(all('[role="option"]')[3].getAttribute('aria-describedby')).not.toContain('tooltip');

    await choose(1); // takes one back, so there is room again
    expect(tooltip()).toBeNull();
    await choose(1);
    expect(app.value()).toEqual([1, 2]);
    expect(tooltip()).toBeNull(); // not until it is asked again

    await key('End');
    await key('Enter');
    expect(tooltip()).toBe(WHY);
    await key('Home');
    expect(tooltip()).toBeNull();

    await pointAt(3);
    all('.why')[0].dispatchEvent(new MouseEvent('mouseenter'));
    await new Promise<void>((resolve) => setTimeout(resolve, 600)); // `showDelay`
    expect(tooltip()).toBe(WHY);
    await pointAt(0);
    expect(tooltip()).toBeNull();

    await choose(2); // disabled by the app: no reason to give
    expect(tooltip()).toBeNull();
    await choose(3);
    expect(tooltip()).toBe(WHY);
    await key('Escape');
    expect(tooltip()).toBeNull();
  });

  it('has the whole text of a cut off option in that tooltip, and none with it turned off', async () => {
    const app = await render(LimitComponent);
    await open();
    const text = all('[role="option"] .text')[3];
    Object.defineProperty(text, 'scrollWidth', { value: 300 });
    Object.defineProperty(text, 'clientWidth', { value: 100 });
    await choose(3);
    expect(tooltip()).toBe(`Breaker. ${WHY}`);

    app.limitTooltip.set(false);
    await settle();
    expect(tooltip()).toBeNull();
    await choose(3);
    expect(tooltip()).toBeNull();
  });

  it('shakes an option that is pressed in vain, with expressive motion only', async () => {
    // jsdom has no Web Animations API: here every element runs the shake, until it is `over`.
    let running = [{ animationName: 'shake' }];
    Object.defineProperty(Element.prototype, 'getAnimations', {
      configurable: true,
      value: (): unknown[] => running,
    });
    try {
      const app = await render(LimitComponent);
      await open();
      await choose(3);
      expect(shaken()).toEqual([]);

      app.motion.set('expressive');
      await settle();
      await choose(3);
      expect(shaken()).toEqual([3]);
      await choose(2); // one the app disabled does too
      expect(shaken()).toEqual([2]);
      const row = element('.shaken');
      element('.shaken .text').dispatchEvent(new Event('animationend', { bubbles: true }));
      await settle();
      expect(shaken()).toEqual([2]); // an animation of the app's, in its own template
      row.dispatchEvent(new Event('animationend', { bubbles: true }));
      await settle();
      expect(shaken()).toEqual([]);
      await choose(0);
      expect(shaken()).toEqual([]);

      running = []; // reduced motion: nothing runs, so nothing would end it
      await choose(2);
      expect(shaken()).toEqual([]);
    } finally {
      Reflect.deleteProperty(Element.prototype, 'getAnimations');
    }
  });

  it('takes the counter, the tooltip and the texts from the defaults', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideKawaiDefaults({
          multiSelect: {
            counter: null,
            limitTooltip: false,
            strings: { counter: '{count} von {max}', limit: 'Schon {count} von {max}' },
          },
        }),
      ],
    });
    const app = await render(LimitComponent);
    expect(counted()).toBeNull();
    await open();
    expect(reason(3)).toBe('Schon 2 von 2');
    await choose(3);
    expect(tooltip()).toBeNull();

    app.counter.set(0);
    app.limitTooltip.set(true);
    await settle();
    expect(counted()).toBe('2/2');
    expect(element('.counter + .unseen').textContent).toBe('2 von 2');
    await choose(3);
    expect(tooltip()).toBe('Schon 2 von 2');
  });
});

describe('KawaiMultiSelectComponent select all', () => {
  @Component({
    template: `
      <kawai-multi-select
        #select
        label="Tracks"
        optionValue="id"
        optionLabel="name"
        optionDisabled="locked"
        [options]="options()"
        [selectAll]="selectAll()"
        [selectAllOverflow]="overflow()"
        [maxLength]="maxLength()"
        [maxLengthBehavior]="behavior()"
        [valueOrder]="order()"
        [multiple]="multiple()"
        [readonly]="readonly()"
        readonlyOpen="all"
        [(value)]="value"
        (valueChange)="changes.push($event)"
      />
      <button id="own" [disabled]="!select.canToggleAll()" (click)="select.toggleAll()">All</button>
    `,
    imports: [KawaiMultiSelectComponent],
  })
  class AllComponent {
    readonly options = signal<readonly Track[]>(TRACKS);
    readonly selectAll = signal<boolean | KawaiMultiSelectSelectAll>(true);
    readonly overflow = signal<KawaiMultiSelectSelectAllOverflow | undefined>(undefined);
    readonly maxLength = signal<number | undefined>(undefined);
    readonly behavior = signal<KawaiMultiSelectMaxLengthBehavior | undefined>(undefined);
    readonly order = signal<KawaiMultiSelectValueOrder | undefined>(undefined);
    readonly multiple = signal<boolean>(true);
    readonly readonly = signal<boolean>(false);
    readonly value = signal<readonly number[]>([]);
    readonly changes: (readonly number[])[] = [];
    readonly select =
      viewChild.required<KawaiMultiSelectComponent<Track, 'id'>>(KawaiMultiSelectComponent);
  }

  function box(): HTMLInputElement {
    const input = element('.select-all input');
    if (!(input instanceof HTMLInputElement)) {
      throw new Error('"Select all" is not a checkbox');
    }
    return input;
  }
  /** What the checkbox shows. */
  function boxState(): string {
    if (box().indeterminate) {
      return 'mixed';
    }
    return box().checked ? 'on' : 'off';
  }
  async function press(): Promise<void> {
    box().click();
    await settle();
  }

  it('chooses all and takes them back, leaving disabled options and hidden choices alone', async () => {
    const app = await render(AllComponent);
    app.value.set([99, 4]); // 99: chosen, but not in the list
    await settle();
    await open();
    expect(element('.content').getAttribute('role')).toBe('dialog');
    expect(element('.select-all label').textContent.trim()).toBe('Select all');
    expect(boxState()).toBe('mixed');
    expect(focused()).toBe('Breaker'); // the list still gets the focus
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);

    await press();
    expect(app.value()).toEqual([99, 4, 1, 2]);
    expect(app.changes).toHaveLength(1);
    expect(boxState()).toBe('mixed'); // Comet is locked
    await press();
    expect(app.value()).toEqual([99]);
    expect(boxState()).toBe('off');

    app.options.set(TRACKS.filter(({ locked }) => !locked));
    await settle();
    await press();
    expect(boxState()).toBe('on');
    await choose(0);
    expect(boxState()).toBe('mixed');
    expect(isOpen()).toBe(true);
  });

  it('is pressed by Ctrl+A on the options, but not without it', async () => {
    const app = await render(AllComponent);
    await open();
    const event = await key('a', { ctrlKey: true });
    expect(event.defaultPrevented).toBe(true);
    expect(app.value()).toEqual([1, 2, 4]);
    await key('a', { metaKey: true });
    expect(app.value()).toEqual([]);

    app.selectAll.set(false);
    await settle();
    expect(all('.select-all')).toHaveLength(0);
    expect((await key('a', { ctrlKey: true })).defaultPrevented).toBe(false);
    expect(app.value()).toEqual([]);
  });

  it('fills up to maxLength, is off with `disable`, and goes over it with `allow`', async () => {
    const app = await render(AllComponent);
    app.maxLength.set(2);
    await settle();
    await open();
    await press();
    expect(app.value()).toEqual([1, 2]);
    expect(boxState()).toBe('mixed');
    await press(); // no room for more: takes them back
    expect(app.value()).toEqual([]);
    expect(boxState()).toBe('off');

    app.overflow.set('disable');
    await settle();
    expect(box().getAttribute('aria-disabled')).toBe('true');
    const reason = document.getElementById(box().getAttribute('aria-describedby') ?? '');
    expect(reason?.textContent).toBe('No more than 2');
    await press();
    app.select().chooseAll();
    await settle();
    expect(app.value()).toEqual([]);
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);

    app.behavior.set('allow');
    await settle();
    expect(box().getAttribute('aria-disabled')).toBeNull();
    await press();
    expect(app.value()).toEqual([1, 2, 4]);
    expect(status()).toBe('');
  });

  it('says why it is off when choices it leaves alone take up the limit', async () => {
    const app = await render(AllComponent);
    const why = (): string | null | undefined =>
      document.getElementById(box().getAttribute('aria-describedby') ?? '')?.textContent;
    app.maxLength.set(2);
    app.value.set([98, 99]); // not in the list
    await settle();
    await open();
    expect(box().getAttribute('aria-disabled')).toBe('true');
    expect(why()).toBe('No more than 2');
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);

    app.value.set([98, 1]); // one it can take back
    await settle();
    expect(box().getAttribute('aria-disabled')).toBeNull();
    expect(why()).toBeUndefined();

    app.value.set([98, 99]);
    app.options.set(TRACKS.filter(({ locked }) => locked)); // nothing to choose: not the limit
    await settle();
    expect(box().getAttribute('aria-disabled')).toBe('true');
    expect(why()).toBeUndefined();
  });

  it("works from the app's own buttons, closed or open", async () => {
    const app = await render(AllComponent);
    app.selectAll.set(false);
    await settle();
    element('#own').click();
    await settle();
    expect(app.value()).toEqual([1, 2, 4]);
    expect(app.select().allChosen()).toBe('mixed');
    element('#own').click();
    await settle();
    expect(app.value()).toEqual([]);
    expect(app.select().allChosen()).toBe(false);

    app.select().chooseNone(); // nothing to take back: nothing is emitted
    expect(app.changes).toHaveLength(2);
    app.readonly.set(true);
    app.value.set([1]);
    await settle();
    expect(app.select().allChosen()).toBe('mixed');
    app.select().chooseAll();
    app.select().chooseNone();
    expect(app.value()).toEqual([1]);
    expect(element('#own').matches(':disabled')).toBe(true);
  });

  it('is not there while read-only, with one choice, or over content of your own', async () => {
    const app = await render(AllComponent);
    app.readonly.set(true);
    await settle();
    await open();
    expect(options()).toHaveLength(4);
    expect(all('.select-all')).toHaveLength(0);
    app.readonly.set(false);
    app.multiple.set(false);
    await settle();
    expect(all('.select-all')).toHaveLength(0);
    expect(element('.content').getAttribute('role')).toBeNull();
  });

  it('counts options that count as the same one once', async () => {
    const app = await render(AllComponent);
    app.options.set([TRACKS[0], TRACKS[0], TRACKS[1]]);
    await settle();
    app.select().chooseAll();
    await settle();
    expect(app.value()).toEqual([1, 2]);
    expect(app.select().allChosen()).toBe(true);
  });

  it('says the same of the options while read-only, whatever the list shows then', async () => {
    @Component({
      template: `<kawai-multi-select
        label="Biomes"
        [options]="['Ocean', 'Desert', 'Tundra']"
        [knownOptions]="['Lagoon']"
        [readonly]="readonly()"
        [value]="value()"
      />`,
      imports: [KawaiMultiSelectComponent],
    })
    class ReadonlyComponent {
      readonly readonly = signal<boolean>(false);
      readonly value = signal<readonly string[]>(['Ocean']);
      readonly select =
        viewChild.required<KawaiMultiSelectComponent<string>>(KawaiMultiSelectComponent);
    }
    const app = await render(ReadonlyComponent);
    for (const readonly of [false, true]) {
      app.readonly.set(readonly);
      app.value.set(['Ocean']);
      await settle();
      expect(app.select().allChosen()).toBe('mixed');
      app.value.set(['Lagoon']); // not in the list
      await settle();
      expect(app.select().allChosen()).toBe(false);
      app.value.set(['Ocean', 'Desert', 'Tundra']);
      await settle();
      expect(app.select().allChosen()).toBe(true);
    }
  });

  it("puts choices where the list has them with valueOrder 'options'", async () => {
    const app = await render(AllComponent);
    app.order.set('options');
    app.value.set([99, 4, 1]);
    await settle();
    expect(app.value()).toEqual([99, 4, 1]); // from outside: as it was
    await open();
    await choose(1);
    expect(app.value()).toEqual([1, 2, 4, 99]);
    await choose(0);
    app.select().chooseAll();
    expect(app.value()).toEqual([1, 2, 4, 99]);
  });
});

describe('KawaiMultiSelectComponent with one choice', () => {
  @Component({
    template: `
      <kawai-multi-select
        label="Tracks"
        optionValue="id"
        optionLabel="name"
        [options]="tracks"
        [multiple]="multiple()"
        [deselectable]="deselectable()"
        [(value)]="value"
        (valueChange)="changes.push($event)"
      />
    `,
    imports: [KawaiMultiSelectComponent],
  })
  class OneComponent {
    readonly tracks = TRACKS;
    readonly multiple = signal<boolean>(false);
    readonly deselectable = signal<boolean>(false);
    readonly value = signal<readonly number[]>([]);
    readonly changes: (readonly number[])[] = [];
  }

  it('replaces the choice and stays open, with a check in place of the checkboxes', async () => {
    const app = await render(OneComponent);
    await open();
    expect(element('[role="listbox"]').getAttribute('aria-multiselectable')).toBeNull();
    expect(all('[role="option"] .box')).toHaveLength(0);
    await choose(1);
    await choose(0);
    expect(app.value()).toEqual([1]);
    expect(isOpen()).toBe(true);
    expect(chosen()).toEqual([0]);
    expect(all('.check svg')).toHaveLength(1);

    await choose(0);
    expect(app.changes).toEqual([[2], [1]]); // the chosen one again: nothing
    app.deselectable.set(true);
    await settle();
    await choose(0);
    expect(app.value()).toEqual([]);
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });

  it('cuts the value to its first when several are chosen, and says so', async () => {
    const app = await render(OneComponent);
    app.multiple.set(true);
    app.value.set([4, 1, 2]);
    await settle();
    expect(app.changes).toEqual([]);
    app.multiple.set(false);
    await settle();
    expect(app.value()).toEqual([4]);
    expect(app.changes).toEqual([[4]]);
    expect(shown()).toBe('Breaker');

    app.value.set([1, 2]);
    await settle();
    expect(app.value()).toEqual([1]);
  });
});

describe('KawaiMultiSelectComponent options and values', () => {
  it('keeps values whose options come later, left, or never come', async () => {
    const app = await render(TracksComponent);
    app.options.set([]);
    app.loading.set(true);
    app.value.set([2, 4]);
    await settle();
    expect(shown()).toBe('2, 4'); // the values themselves, until their options are there
    expect(warnings).toEqual([]);

    app.options.set(TRACKS);
    app.loading.set(false);
    await settle();
    expect(shown()).toBe('Breeze, Breaker');

    // Another page of a search on a server: what was chosen stays, and more can be.
    app.options.set([{ id: 9, name: 'Zenith' }]);
    await settle();
    expect(shown()).toBe('Breeze, Breaker');
    await open();
    expect(chosen()).toEqual([]);
    await choose(0);
    expect(app.value()).toEqual([2, 4, 9]);
    expect(shown()).toBe('Breeze, Breaker, Zenith');

    app.value.set([2, 99]);
    await settle();
    expect(shown()).toBe('Breeze, 99');
    const unknown = (): number =>
      warnings.filter((warning) => warning.includes('knownOptions')).length;
    expect(unknown()).toBe(1);
    await choose(0);
    expect(unknown()).toBe(1); // not again with each choice
    app.value.set([2, 99]);
    app.unknown.set('placeholder');
    await settle();
    expect(shown()).toBe('Breeze');
    app.value.set([99]);
    await settle();
    expect(shown()).toBe('Choose…');
    app.known.set([{ id: 99, name: 'Saved' }]);
    await settle();
    expect(shown()).toBe('Saved');
    expect(options()).toEqual(['Zenith']); // known ones never show in the list
  });

  it('says how many are chosen when none of them has a text, unless unknownValue hides it', async () => {
    @Component({
      template: `<kawai-multi-select
        label="Tracks"
        optionLabel="name"
        clearButton
        [options]="[]"
        [optionValue]="valueOf"
        [value]="[{ id: 1 }, { id: 2 }]"
        [unknownValue]="unknown()"
      />`,
      imports: [KawaiMultiSelectComponent],
    })
    class ObjectsComponent {
      readonly unknown = signal<KawaiSelectUnknownValue>('value');
      readonly valueOf = (track: Track): { id: number } => ({ id: track.id });
    }
    const app = await render(ObjectsComponent);
    expect(shown()).toBe('2 selected');
    app.unknown.set('placeholder');
    await settle();
    expect(shown()).toBe('Choose…');
  });

  it('puts `strings.separator` between the texts', async () => {
    TestBed.configureTestingModule({
      providers: [provideKawaiDefaults({ strings: { multiSelect: { separator: ' · ' } } })],
    });
    const app = await render(TracksComponent);
    app.value.set([1, 2]);
    await settle();
    expect(shown()).toBe('Aurora · Breeze');
  });

  it('takes plain options, and whole options as values without optionValue', async () => {
    @Component({
      template: `
        <kawai-multi-select label="Biomes" [options]="biomes" [(value)]="chosen" />
        <kawai-multi-select
          label="Tracks"
          optionLabel="name"
          [options]="tracks"
          [compare]="compare()"
          [(value)]="saved"
        />
      `,
      imports: [KawaiMultiSelectComponent],
    })
    class PlainComponent {
      readonly biomes: readonly string[] = ['Ocean', 'Desert'];
      readonly chosen = signal<string[]>(['Desert']);
      readonly tracks = TRACKS;
      readonly compare = signal<KawaiSelectCompare>('content');
      readonly saved = signal<Track[]>([{ id: 2, name: 'Breeze' }]); // the same data, made anew
    }
    const app = await render(PlainComponent);
    expect(all('.trigger').map((each) => each.textContent.trim())).toEqual(['Desert', 'Breeze']);

    all('.trigger')[1].click();
    await settle();
    expect(chosen()).toEqual([1]);
    app.compare.set('reference');
    await settle();
    expect(chosen()).toEqual([]);
    app.compare.set((first, second) => (first as Track).id === (second as Track).id);
    await settle();
    expect(chosen()).toEqual([1]);
    await choose(1);
    await choose(0);
    expect(app.saved()).toEqual([TRACKS[0]]);
    expect(app.saved()[0]).toBe(TRACKS[0]);
  });

  it('tells options with the same value apart by optionId', async () => {
    @Component({
      template: `<kawai-multi-select
        label="Tracks"
        optionValue="name"
        optionLabel="album"
        optionId="id"
        [options]="tracks()"
        [(value)]="names"
      />`,
      imports: [KawaiMultiSelectComponent],
    })
    class TwinsComponent {
      readonly tracks = signal<readonly Track[]>([
        { id: 1, name: 'Intro', album: 'First' },
        { id: 2, name: 'Intro', album: 'Second' },
        { id: 3, name: 'Intro', album: 'Third' },
      ]);
      readonly names = signal<string[]>(['Intro', 'Intro']);
    }
    const app = await render(TwinsComponent);
    await open();
    expect(chosen()).toEqual([0, 1]); // set from outside: the first ones with it

    await choose(0);
    expect(chosen()).toEqual([1]);
    await choose(2);
    expect(chosen()).toEqual([1, 2]);
    expect(shown()).toBe('Second, Third');
    expect(app.names()).toEqual(['Intro', 'Intro']);

    // Loaded again in another order: still the ones clicked.
    app.tracks.update((tracks) => [...tracks].reverse());
    await settle();
    expect(chosen()).toEqual([0, 1]);
    expect(shown()).toBe('Second, Third');
    expect(warnings).toEqual([]);
  });

  it('finds whole options by their id when their other fields changed', async () => {
    @Component({
      template: `<kawai-multi-select
        label="Tracks"
        optionLabel="name"
        optionId="id"
        [options]="tracks"
        [(value)]="saved"
      />`,
      imports: [KawaiMultiSelectComponent],
    })
    class RenamedComponent {
      readonly tracks = TRACKS;
      readonly saved = signal<Track[]>([
        { id: 2, name: 'Old name' },
        { id: 8, name: 'Gone' },
      ]);
    }
    const app = await render(RenamedComponent);
    expect(shown()).toBe('Breeze, Gone');
    await open();
    expect(chosen()).toEqual([1]);
    await choose(1);
    expect(app.saved().map(({ id }) => id)).toEqual([8]);
  });

  it('warns about options it cannot tell apart', async () => {
    @Component({
      template: `<kawai-multi-select
        label="Twins"
        optionValue="name"
        optionLabel="name"
        [options]="twins"
      />`,
      imports: [KawaiMultiSelectComponent],
    })
    class TwinsWarnedComponent {
      readonly twins: readonly Track[] = [
        { id: 1, name: 'Intro' },
        { id: 2, name: 'Intro' },
      ];
    }
    await render(TwinsWarnedComponent);
    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain('kawai-multi-select "Twins"');
    expect(warnings[0]).toContain('optionId');
  });
});

/** What the select's specs check in depth, on the same code: that it is wired up here too. */
describe('KawaiMultiSelectComponent field, shared with the select', () => {
  @Component({
    template: `
      <kawai-multi-select
        label="Tracks"
        optionValue="id"
        optionLabel="name"
        [options]="options()"
        [loading]="loading()"
        [hasMore]="hasMore()"
        [(value)]="value"
        (loadMore)="pages = pages + 1"
      />
    `,
    imports: [KawaiMultiSelectComponent],
  })
  class ServerComponent {
    readonly options = signal<readonly Track[]>(TRACKS);
    readonly loading = signal<boolean>(false);
    readonly hasMore = signal<boolean>(false);
    readonly value = signal<readonly number[]>([]);
    pages = 0;
  }

  it('says it is loading or empty, and moves focus to the options once they come', async () => {
    const app = await render(ServerComponent);
    app.options.set([]);
    app.loading.set(true);
    await settle();
    await open();
    expect(status()).toBe('Loading');
    expect(document.activeElement).toBe(element('.content'));
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);

    app.loading.set(false);
    await settle();
    expect(status()).toBe('Nothing to choose from');
    app.options.set(TRACKS);
    await settle();
    expect(status()).toBe('');
    expect(focused()).toBe('Aurora');
  });

  it('asks for more once per page, and keeps the choice and the place when they come', async () => {
    const app = await render(ServerComponent);
    app.value.set([2]);
    app.hasMore.set(true);
    await settle();
    expect(app.pages).toBe(0);
    await open();
    expect(app.pages).toBe(1); // jsdom has no layout: the end is always near

    app.loading.set(true);
    await settle();
    app.options.set([...TRACKS, { id: 5, name: 'Dune' }]);
    app.loading.set(false);
    await settle();
    expect(app.pages).toBe(2);
    expect(chosen()).toEqual([1]);
    expect(focused()).toBe('Breeze');
  });

  it('lets a bound open decide', async () => {
    @Component({
      template: `<kawai-multi-select label="Biomes" [options]="['Ocean']" [open]="open()" />`,
      imports: [KawaiMultiSelectComponent],
    })
    class BoundComponent {
      readonly open = signal<boolean>(true);
    }
    const app = await render(BoundComponent);
    expect(isOpen()).toBe(true);
    await key('Escape');
    expect(isOpen()).toBe(true);
    app.open.set(false);
    await settle();
    expect(isOpen()).toBe(false);
  });

  it('turns a two-way bound open off while disabled', async () => {
    @Component({
      template: `<kawai-multi-select
        label="Biomes"
        [options]="['Ocean']"
        [disabled]="disabled()"
        [(open)]="open"
      />`,
      imports: [KawaiMultiSelectComponent],
    })
    class TwoWayComponent {
      readonly open = signal<boolean>(true);
      readonly disabled = signal<boolean>(true);
    }
    const app = await render(TwoWayComponent);
    expect(app.open()).toBe(false);
    expect(isOpen()).toBe(false);
  });

  it('moves on the closed field and back into the list by keyboard', async () => {
    await render(ServerComponent);
    trigger().focus();
    await key('b');
    expect(isOpen()).toBe(true);
    expect(focused()).toBe('Breeze');

    trigger().focus();
    await key('ArrowDown');
    expect(focused()).toBe('Breeze');
    await key('ArrowUp', { altKey: true });
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(trigger());
  });

  it('focuses the field, without opening, on a click on its label', async () => {
    await render(ServerComponent);
    element('label').click();
    await settle();
    expect(document.activeElement).toBe(trigger());
    expect(isOpen()).toBe(false);
  });

  it('keeps the choice under a filter in the header', async () => {
    @Component({
      template: `
        <kawai-multi-select label="Biomes" [options]="shown()" [(value)]="biomes">
          <ng-template kawaiSelectHeader><input id="filter" /></ng-template>
        </kawai-multi-select>
      `,
      imports: [KawaiMultiSelectComponent, KawaiSelectHeaderDirective],
    })
    class FilterComponent {
      readonly shown = signal<readonly string[]>(['Ocean', 'Desert', 'Tundra']);
      readonly biomes = signal<readonly string[]>(['Ocean', 'Tundra']);
    }
    const app = await render(FilterComponent);
    await open();
    element('#filter').focus();
    app.shown.set(['Desert', 'Tundra']);
    await settle();
    expect(document.activeElement).toBe(element('#filter'));
    expect(chosen()).toEqual([1]);

    await choose(0);
    expect(app.biomes()).toEqual(['Ocean', 'Tundra', 'Desert']);
    expect(shown()).toBe('Ocean, Tundra, Desert');
  });

  it('stays closed when Space chose and the app closed it: its release opens nothing', async () => {
    @Component({
      template: `<kawai-multi-select
        #select
        label="Biomes"
        [options]="['Ocean', 'Desert']"
        [(value)]="biomes"
        (valueChange)="select.hide()"
      />`,
      imports: [KawaiMultiSelectComponent],
    })
    class ClosingComponent {
      readonly biomes = signal<readonly string[]>([]);
    }
    const app = await render(ClosingComponent);
    await open();
    document.activeElement?.dispatchEvent(
      new KeyboardEvent('keydown', { key: ' ', bubbles: true, cancelable: true }),
    );
    expect(app.biomes()).toEqual(['Ocean']);
    expect(document.activeElement).toBe(trigger());

    const release = (): KeyboardEvent => {
      const event = new KeyboardEvent('keyup', { key: ' ', bubbles: true, cancelable: true });
      trigger().dispatchEvent(event);
      return event;
    };
    // Some browsers press a button on the release alone.
    expect(release().defaultPrevented).toBe(true);
    expect(release().defaultPrevented).toBe(false);
    await settle();
    expect(isOpen()).toBe(false);
  });
});

describe('KawaiMultiSelectComponent slots', () => {
  it('draws the choice, with the texts still heard', async () => {
    @Component({
      template: `
        <kawai-multi-select
          label="Tracks"
          optionValue="id"
          optionLabel="name"
          [options]="tracks"
          [(value)]="ids"
        >
          <ng-template [kawaiMultiSelectValue]="tracks" let-picked let-values="values">
            @for (track of picked; track track.id) {
              <i class="tag">{{ track.name }}</i>
            }
            <b class="count">{{ values.length }}</b>
          </ng-template>
          <ng-template [kawaiSelectOption]="tracks" let-track let-selected="selected"
            >{{ track.name }}{{ selected ? '!' : '' }}</ng-template
          >
          <ng-template [kawaiSelectHeader]="tracks" let-listed
            >{{ listed.length }} tracks</ng-template
          >
        </kawai-multi-select>
      `,
      imports: [
        KawaiMultiSelectComponent,
        KawaiMultiSelectValueDirective,
        KawaiSelectHeaderDirective,
        KawaiSelectOptionDirective,
      ],
    })
    class SlotsComponent {
      readonly tracks = TRACKS;
      readonly ids = signal<number[]>([]);
    }
    const app = await render(SlotsComponent);
    expect(shown()).toBe('Choose…');
    app.ids.set([98, 99]); // no option known for them (yet): nothing for the template to draw
    await settle();
    expect(shown()).toBe('98, 99');
    expect(all('.count')).toHaveLength(0);
    app.ids.set([]);
    await settle();
    await open();
    await choose(1);
    await choose(0);
    expect(options()).toEqual(['Aurora!', 'Breeze!', 'Comet', 'Breaker']);
    expect(all('.tag').map((each) => each.textContent)).toEqual(['Breeze', 'Aurora']);
    expect(element('.count').textContent).toBe('2');
    expect(element('.tag').closest('[aria-hidden="true"]')).not.toBeNull();
    expect(element('.trigger .unseen').textContent).toBe('Breeze, Aurora');
    expect(element('.header').textContent.trim()).toBe('4 tracks');
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });

  it("warns about the select's slot for the choice", async () => {
    @Component({
      template: `
        <kawai-multi-select label="Biomes" [options]="['Ocean']" [value]="['Ocean']">
          <ng-template kawaiSelectValue>Drawn</ng-template>
        </kawai-multi-select>
      `,
      imports: [KawaiMultiSelectComponent, KawaiSelectValueDirective],
    })
    class WrongSlotComponent {}
    await render(WrongSlotComponent);
    expect(shown()).toBe('Ocean');
    expect(warnings).toEqual([expect.stringContaining('kawaiMultiSelectValue')]);
  });

  it('hands the whole popup over, staying open on toggle', async () => {
    @Component({
      template: `<kawai-multi-select
        label="Tracks"
        optionLabel="name"
        [options]="tracks"
        [(value)]="chosen"
      >
        <ng-template
          [kawaiSelectContent]="tracks"
          let-all
          let-isSelected="isSelected"
          let-toggle="toggle"
          let-close="close"
        >
          @for (each of all; track each.id) {
            <button class="tile" [attr.aria-pressed]="isSelected(each)" (click)="toggle(each)">
              {{ each.name }}
            </button>
          }
          <button id="close" (click)="close()">Close</button>
        </ng-template>
      </kawai-multi-select>`,
      imports: [KawaiMultiSelectComponent, KawaiSelectContentDirective],
    })
    class ContentComponent {
      readonly tracks = TRACKS;
      readonly chosen = signal<Track[]>([TRACKS[0]]);
    }
    const app = await render(ContentComponent);
    await open();
    all('.tile')[1].click();
    all('.tile')[0].click();
    await settle();
    expect(app.chosen()).toEqual([TRACKS[1]]);
    expect(all('.tile').map((each) => each.getAttribute('aria-pressed'))).toEqual([
      'false',
      'true',
      'false',
      'false',
    ]);
    expect(isOpen()).toBe(true);
    element('#close').click();
    await settle();
    expect(isOpen()).toBe(false);
  });
});

describe('KawaiMultiSelectComponent in forms', () => {
  it('works with a reactive FormControl, whose reset() writes null', async () => {
    @Component({
      template: `<kawai-multi-select
          label="Biomes"
          error="Choose one"
          [options]="['Ocean', 'Desert']"
          [formControl]="biomes"
        /><button id="after">After</button>`,
      imports: [KawaiMultiSelectComponent, ReactiveFormsModule],
    })
    class ReactiveComponent {
      readonly biomes = new FormControl<string[] | null>([], {
        // eslint-disable-next-line @typescript-eslint/unbound-method
        validators: Validators.required,
      });
    }
    const app = await render(ReactiveComponent);
    expect(trigger().getAttribute('aria-required')).toBe('true');
    trigger().focus();
    element('#after').focus();
    await settle();
    expect(trigger().getAttribute('aria-invalid')).toBe('true');

    await open();
    await choose(1);
    expect(app.biomes.value).toEqual(['Desert']);
    expect(app.biomes.valid).toBe(true);
    app.biomes.reset();
    await settle();
    expect(shown()).toBe('Choose…');
    await choose(0);
    expect(app.biomes.value).toEqual(['Ocean']);
  });

  it('works with ngModel', async () => {
    @Component({
      template: `<kawai-multi-select
        label="Biomes"
        [options]="['Ocean', 'Desert']"
        [(ngModel)]="biomes"
      />`,
      imports: [FormsModule, KawaiMultiSelectComponent],
    })
    class NgModelComponent {
      biomes: string[] = ['Ocean'];
    }
    const app = await render(NgModelComponent);
    expect(shown()).toBe('Ocean');
    await open();
    await choose(1);
    expect(app.biomes).toEqual(['Ocean', 'Desert']);
  });

  it('works with Signal Forms, where minLength asks for one and maxLength stops', async () => {
    @Component({
      template: `<kawai-multi-select
          label="Tracks"
          optionValue="id"
          optionLabel="name"
          [options]="tracks"
          [formField]="game.tracks"
        /><button id="after">After</button>`,
      imports: [FormField, KawaiMultiSelectComponent],
    })
    class SignalFormComponent {
      readonly tracks = TRACKS;
      readonly fixed = signal<boolean>(false);
      readonly locked = signal<boolean>(false);
      readonly model = signal<{ tracks: number[] }>({ tracks: [] });
      readonly game = form(this.model, (path) => {
        required(path.tracks);
        minLength(path.tracks, 1, { message: 'Choose a track' });
        maxLength(path.tracks, 2);
        readonly(path.tracks, { when: () => this.fixed() });
        disabled(path.tracks, { when: () => this.locked() });
      });
    }
    const app = await render(SignalFormComponent);
    expect(trigger().getAttribute('aria-required')).toBe('true');
    trigger().focus();
    element('#after').focus();
    await settle();
    expect(app.game.tracks().touched()).toBe(true);
    expect(element('.error').textContent.trim()).toBe('Choose a track');

    app.game.tracks().focusBoundControl();
    expect(document.activeElement).toBe(trigger());
    await open();
    await choose(0);
    await choose(3);
    expect(app.model().tracks).toEqual([1, 4]);
    await choose(1); // the schema's maxLength() reached the list
    expect(app.model().tracks).toEqual([1, 4]);
    expect(all('.error')).toHaveLength(0);

    app.fixed.set(true);
    await settle();
    expect(trigger().getAttribute('aria-readonly')).toBe('true');
    app.locked.set(true);
    await settle();
    expect(trigger().getAttribute('aria-disabled')).toBe('true');
  });
});

describe('KawaiMultiSelectComponent defaults', () => {
  it("takes its own key, not the select's", async () => {
    @Component({
      template: `<kawai-multi-select label="Biomes" [options]="['Ocean']" [value]="['Ocean']" />`,
      imports: [KawaiMultiSelectComponent],
    })
    class DefaultsComponent {}
    TestBed.configureTestingModule({
      providers: [
        provideKawaiDefaults({
          select: { optionMark: 'none', strings: { clear: 'Select' } },
          multiSelect: { optionMark: 'check', clearButton: true },
          strings: { multiSelect: { clear: 'Leeren: {label}' } },
        }),
      ],
    });
    await render(DefaultsComponent);
    expect(element('.clear').getAttribute('aria-label')).toBe('Leeren: Biomes');
    await open();
    expect(all('[role="option"] .check')).toHaveLength(1);
    expect(all('[role="option"] .box')).toHaveLength(0);
  });
});

describe('KawaiMultiSelectComponent defaults chain', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});

  @Component({
    template: `
      <kawai-multi-select id="plain" label="Plain" [options]="['a']" [value]="['a']" />
      <kawai-multi-select
        id="own"
        optionMark="none"
        clearButton="false"
        [label]="{ text: 'Own', position: 'start' }"
        [options]="['a']"
        [strings]="{ placeholder: 'Own…' }"
      />
    `,
    imports: [KawaiMultiSelectComponent],
    providers: [
      provideKawaiDefaults({ label: { truncate: true }, multiSelect: { optionMark: 'check' } }),
    ],
  })
  class ChainComponent {}

  beforeEach(async () => {
    appDefaults.set({
      label: { position: 'border' },
      multiSelect: {
        optionMark: 'none',
        clearButton: true,
        label: { truncate: false },
        strings: { placeholder: 'App…', clear: 'Leeren: {label}' },
      },
    });
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults(appDefaults)] });
    await render(ChainComponent);
  });

  it('merges app and local levels, and lets the instance win', async () => {
    expect(all('#plain .edge > .label')).toHaveLength(1); // the shared `label` key
    // Its own `label` key, although the shared one is set nearer.
    expect(element('#own > .label').classList).not.toContain('kawai-label-truncate');
    expect(element('#plain .clear').getAttribute('aria-label')).toBe('Leeren: Plain');
    element('#plain .trigger').click();
    await settle();
    expect(all('#plain [role="option"] .check')).toHaveLength(1); // the local level
    element('#plain .trigger').click();
    await settle();

    expect(element('#own').classList).toContain('label-start');
    expect(all('#own .clear')).toHaveLength(0);
    expect(element('#own .trigger').textContent.trim()).toBe('Own…');
    element('#own .trigger').click();
    await settle();
    expect(all('#own [role="option"] :is(.box, .check)')).toHaveLength(0);
  });

  it('follows a signal default live', async () => {
    appDefaults.set({});
    await settle();
    expect(all('#plain .clear')).toHaveLength(0);
    expect(all('#plain > .label')).toHaveLength(1);
  });
});

describe('multi-select helpers', () => {
  it('compares an object in full only with the few that look like it', () => {
    let reads = 0;
    const track = (id: number): object => ({
      id: id,
      name: `Track ${id}`,
      album: {
        get title(): string {
          reads++;
          return 'Dawn';
        },
      },
    });
    const entries = Array.from({ length: 1000 }, (_, index) => track(index));
    const lookup = new ValueLookup<object>({
      entries: entries,
      keyOf: (entry): object => entry,
      compare: 'content',
    });

    expect(lookup.find(track(998))).toBe(entries[998]);
    expect(reads).toBe(2);
    expect(lookup.find({ name: 'Track 5', album: { title: 'Dawn' }, id: 5 })).toBe(entries[5]);
    expect(lookup.find({ id: 5, name: 'Track 5', album: { title: 'Dusk' } })).toBeNull();
    expect(lookup.find(track(1000))).toBeNull();
  });

  it('finds plain values and objects as the comparison says', () => {
    const entries = [1, '1', null, { a: 1 }, NaN];
    const lookup = (compare: KawaiSelectCompare): ValueLookup<unknown> =>
      new ValueLookup<unknown>({ entries: entries, keyOf: (entry) => entry, compare: compare });

    expect(lookup('content').find('1')).toBe('1');
    expect(lookup('content').find(NaN)).toBe(NaN);
    expect(lookup('content').find({ a: 1 })).toBe(entries[3]);
    expect(lookup('reference').find({ a: 1 })).toBeNull();
    expect(lookup('content').find(2)).toBeNull();
    expect(lookup('content').find(1, () => false)).toBeNull();

    const compared: unknown[] = [];
    const own = lookup((first, second) => {
      compared.push(first, second);
      return String(first) === String(second);
    });
    expect(own.find('1')).toBe(1);
    expect(own.find('x')).toBeNull();
    expect(own.find(undefined)).toBeNull();
    expect(compared).not.toContain(null);
  });

  it('finds a row by its id first, and leaves out the ones taken', () => {
    const rows = [1, 2].map((id) =>
      rowOf({
        option: { id: id, name: 'Intro' },
        keys: { value: 'name', label: 'name', id: 'id', disabled: undefined },
      }),
    );
    const lookup = new RowLookup({ rows: rows, compare: 'content' });
    expect(lookup.find({ value: 'Intro', id: 2 })).toBe(rows[1]);
    expect(lookup.find({ value: 'Intro', id: 3 })).toBeNull();
    expect(lookup.find({ value: 'Intro', id: undefined })).toBe(rows[0]);
    expect(lookup.find({ value: 'Intro', id: undefined, taken: new Set([1]) })).toBe(rows[1]);
  });
});

describe('KawaiMultiSelectComponent haptics', () => {
  @Component({
    template: `
      <kawai-multi-select
        #select
        label="Tracks"
        optionValue="id"
        optionLabel="name"
        optionDisabled="locked"
        selectAll
        clearButton
        [options]="options"
        [maxLength]="maxLength()"
        [(value)]="value"
      />
      <button id="own" (click)="select.toggleAll()">All</button>
    `,
    imports: [KawaiMultiSelectComponent],
  })
  class HapticsComponent {
    readonly options = TRACKS;
    readonly maxLength = signal<number | undefined>(undefined);
    readonly value = signal<readonly number[]>([]);
  }

  let app: HapticsComponent;
  let played: string[];

  beforeEach(async () => {
    const recorded = recordHaptics();
    played = recorded.played;
    TestBed.configureTestingModule({
      providers: [provideKawaiDefaults({ haptics: recorded.haptics })],
    });
    app = await render(HapticsComponent);
  });

  it('plays select and deselect per option, nothing for opening or past maxLength', async () => {
    app.maxLength.set(1);
    await settle();
    await open();
    expect(played).toEqual([]);
    await choose(0);
    await choose(1); // full
    await choose(0);
    expect(app.value()).toEqual([]);
    expect(played).toEqual(['select', 'deselect']);
  });

  it('plays once for select all, by a press or Ctrl+A, and for the clear button', async () => {
    await open();
    element('.select-all input').click();
    await settle();
    expect(app.value()).toHaveLength(3);
    await key('a', { ctrlKey: true });
    expect(app.value()).toHaveLength(0);
    expect(played).toEqual(['select', 'deselect']); // and no `on` or `off` of its checkbox

    await choose(0);
    element('.clear').click();
    await settle();
    expect(app.value()).toEqual([]);
    expect(played).toEqual(['select', 'deselect', 'select', 'deselect']);
  });

  it('plays nothing for toggleAll() from code', async () => {
    element('#own').click();
    await settle();
    expect(app.value()).toHaveLength(3);
    expect(played).toEqual([]);
  });
});
