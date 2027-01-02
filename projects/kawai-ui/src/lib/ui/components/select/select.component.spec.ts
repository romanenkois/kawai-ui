import { Component, Type, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormField, disabled, form, readonly, required } from '@angular/forms/signals';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../../../defaults/kawai-defaults';
import { expectNoAxeViolations } from '../../../testing/axe';
import { recordHaptics } from '../../../testing/haptics';
import { Typeahead, findByText, foldText } from '../../../utils/list/typeahead';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import type { KawaiPopupRender, KawaiPopupSide } from '../../shared/popup/popup.model';
import {
  KawaiSelectContentDirective,
  KawaiSelectEmptyDirective,
  KawaiSelectFooterDirective,
  KawaiSelectHeaderDirective,
  KawaiSelectIndicatorDirective,
  KawaiSelectLoadingDirective,
  KawaiSelectOptionDirective,
  KawaiSelectPrefixDirective,
  KawaiSelectSuffixDirective,
  KawaiSelectValueDirective,
} from '../../shared/select/select-templates.directive';
import { KawaiSelectReadonlyOpen, KawaiSelectUnknownValue } from '../../shared/select/select.model';
import { isSameValue, rowOf } from '../../shared/select/select.util';
import { KawaiDropdownTriggerDirective } from '../dropdown/dropdown-trigger.directive';
import { KawaiDropdownComponent } from '../dropdown/dropdown.component';
import { KawaiSelectComponent } from './select.component';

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
  return element('kawai-select > [role="status"]').textContent;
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
/** A press on the field beside its text: on the arrow, say. */
function pressBox(init: MouseEventInit = {}): void {
  element('.indicator').dispatchEvent(
    new MouseEvent('mousedown', { bubbles: true, cancelable: true, ...init }),
  );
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
    <kawai-select
      label="Track"
      optionValue="id"
      optionLabel="name"
      optionDisabled="locked"
      [options]="options()"
      [knownOptions]="known()"
      [unknownValue]="unknown()"
      [loading]="loading()"
      [hasMore]="hasMore()"
      [disabled]="disabled()"
      [readonly]="readonly()"
      [readonlyOpen]="readonlyOpen()"
      [required]="required()"
      [clearButton]="clearButton()"
      [deselectable]="deselectable()"
      [error]="error()"
      [hint]="hint()"
      [(value)]="value"
      (valueChange)="changes.push($event)"
      (loadMore)="pages = pages + 1"
      (touch)="touches = touches + 1"
    />
    <button id="after">After</button>
  `,
  imports: [KawaiSelectComponent],
})
class TrackComponent {
  readonly options = signal<readonly Track[]>(TRACKS);
  readonly known = signal<readonly Track[]>([]);
  readonly unknown = signal<KawaiSelectUnknownValue | undefined>(undefined);
  readonly loading = signal<boolean>(false);
  readonly hasMore = signal<boolean>(false);
  readonly disabled = signal<boolean>(false);
  readonly readonly = signal<boolean>(false);
  readonly readonlyOpen = signal<KawaiSelectReadonlyOpen | undefined>(undefined);
  readonly required = signal<boolean>(false);
  readonly clearButton = signal<boolean | 'always'>(false);
  readonly deselectable = signal<boolean>(false);
  readonly error = signal<string | undefined>(undefined);
  readonly hint = signal<string | undefined>(undefined);
  readonly value = signal<number | null>(null);
  readonly changes: (number | null)[] = [];
  readonly select = viewChild.required<KawaiSelectComponent<Track, 'id'>>(KawaiSelectComponent);
  pages = 0;
  touches = 0;
}

describe('KawaiSelectComponent', () => {
  it('is a combobox named by its label, closed, with a placeholder', async () => {
    await render(TrackComponent);

    expect(trigger().getAttribute('role')).toBe('combobox');
    expect(element('label').textContent.trim()).toBe('Track');
    expect(element('label').getAttribute('for')).toBe(trigger().id);
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(trigger().getAttribute('aria-haspopup')).toBe('listbox');
    expect(shown()).toBe('Choose…');
    expect(all('[role="option"]')).toHaveLength(0); // made on opening
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });

  it('opens at the chosen option, chooses with a click and goes back to the field', async () => {
    const app = await render(TrackComponent);
    app.value.set(2);
    await settle();
    expect(shown()).toBe('Breeze');

    await open();
    expect(isOpen()).toBe(true);
    expect(trigger().getAttribute('aria-expanded')).toBe('true');
    expect(trigger().getAttribute('aria-controls')).toBe(element('[role="listbox"]').id);
    expect(options()).toEqual(['Aurora', 'Breeze', 'Comet', 'Breaker']);
    expect(chosen()).toEqual([1]);
    expect(focused()).toBe('Breeze');
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);

    await choose(3);
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(trigger());
    expect(trigger().getAttribute('aria-expanded')).toBe('false');
    expect(app.value()).toBe(4);
    expect(app.changes).toEqual([4]); // not for the value set from outside
    expect(shown()).toBe('Breaker');
  });

  it('closes when the chosen option is chosen again, and takes it back with `deselectable`', async () => {
    const app = await render(TrackComponent);
    app.value.set(2);
    await open();
    await choose(1);
    expect(isOpen()).toBe(false);
    expect(app.changes).toEqual([]);

    app.deselectable.set(true);
    await settle();
    await open();
    await choose(1);
    expect(isOpen()).toBe(false);
    expect(app.changes).toEqual([null]);
    expect(shown()).toBe('Choose…');
  });

  it('closes on a press on the field while open', async () => {
    await render(TrackComponent);
    await open();
    trigger().click();
    await settle();
    expect(isOpen()).toBe(false);
  });

  it('focuses the field, without opening, on a click on its label', async () => {
    await render(TrackComponent);
    element('label').click();
    await settle();
    expect(document.activeElement).toBe(trigger());
    expect(isOpen()).toBe(false);
  });

  it('reaches a disabled option but never chooses it', async () => {
    const app = await render(TrackComponent);
    await open();
    await key('ArrowDown');
    await key('ArrowDown');
    expect(focused()).toBe('Comet');
    expect(document.activeElement?.getAttribute('aria-disabled')).toBe('true');
    await key('Enter');
    await choose(2);
    expect(isOpen()).toBe(true);
    expect(app.changes).toEqual([]);
  });

  it('opens and closes from code, with focus going in and back', async () => {
    const app = await render(TrackComponent);
    app.select().focus();
    app.select().show();
    await settle();
    expect(focused()).toBe('Aurora');
    app.select().hide();
    await settle();
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(trigger());
  });

  it('is touched once focus leaves it, its list included', async () => {
    const app = await render(TrackComponent);
    await open();
    await choose(0);
    expect(app.touches).toBe(0);
    element('#after').focus();
    await settle();
    expect(app.touches).toBe(1);
  });

  it('announces an error that appears while focus is in it', async () => {
    const app = await render(TrackComponent);
    trigger().focus();
    app.error.set('Pick another one');
    await settle();
    expect(status()).toBe('Pick another one');
    expect(trigger().getAttribute('aria-invalid')).toBe('true');
    expect(element('.error').textContent.trim()).toBe('Pick another one');
  });
});

describe('KawaiSelectComponent keyboard', () => {
  it('opens at the chosen option, the first, the last, or a letter', async () => {
    const app = await render(TrackComponent);
    app.value.set(2);
    await settle();

    for (const [name, expected] of [
      ['ArrowDown', 'Breeze'],
      ['ArrowUp', 'Breeze'],
      ['Enter', 'Breeze'],
      [' ', 'Breeze'],
      ['Home', 'Aurora'],
      ['End', 'Breaker'],
      ['a', 'Aurora'],
    ]) {
      trigger().focus();
      await key(name);
      expect([name, isOpen(), focused()]).toEqual([name, true, expected]);
      await key('Escape');
      expect(isOpen()).toBe(false);
      expect(document.activeElement).toBe(trigger());
    }
    expect(app.value()).toBe(2);
  });

  it('moves with the arrows, Home, End and pages, and stops at the ends', async () => {
    const app = await render(TrackComponent);
    app.options.set(
      Array.from({ length: 25 }, (_, index) => ({ id: index, name: `Track ${index}` })),
    );
    await open();

    const steps: [string, string][] = [
      ['ArrowUp', 'Track 0'],
      ['ArrowDown', 'Track 1'],
      ['PageDown', 'Track 11'],
      ['PageDown', 'Track 21'],
      ['PageDown', 'Track 24'],
      ['ArrowDown', 'Track 24'],
      ['PageUp', 'Track 14'],
      ['Home', 'Track 0'],
      ['End', 'Track 24'],
    ];
    for (const [name, expected] of steps) {
      await key(name);
      expect([name, focused()]).toEqual([name, expected]);
    }
    // Only the active one is a tab stop.
    expect(all('[role="option"][tabindex="0"]')).toHaveLength(1);
  });

  it('finds an option by typing, cycling on one letter', async () => {
    await render(TrackComponent);
    await open();
    await key('b');
    expect(focused()).toBe('Breeze');
    await key('b');
    expect(focused()).toBe('Breaker');
    await key('b');
    expect(focused()).toBe('Breeze');
  });

  it('takes Space as part of a word being typed, not as a choice', async () => {
    const app = await render(TrackComponent);
    app.options.set([
      { id: 1, name: 'New age' },
      { id: 2, name: 'New wave' },
    ]);
    await settle();
    await open();
    for (const letter of 'new w') {
      const event = new KeyboardEvent('keydown', { key: letter, bubbles: true, cancelable: true });
      document.activeElement?.dispatchEvent(event);
    }
    await settle();
    expect(focused()).toBe('New wave');
    expect(isOpen()).toBe(true);
    expect(app.changes).toEqual([]);
  });

  it('goes back into the list with Down after the focus went to the field', async () => {
    await render(TrackComponent);
    await open();
    await key('ArrowDown');
    trigger().focus(); // Shift+Tab
    await settle();
    expect(isOpen()).toBe(true);
    await key('ArrowDown');
    expect(focused()).toBe('Breeze');
  });

  it('chooses with Enter and Space, and a held Enter chooses nothing', async () => {
    const app = await render(TrackComponent);
    await open();
    await key('Enter', { repeat: true });
    expect(isOpen()).toBe(true);
    await key('Enter');
    expect(app.value()).toBe(1);
    expect(isOpen()).toBe(false);

    trigger().focus();
    await key('ArrowDown');
    await key('End');
    await key(' ');
    expect(app.value()).toBe(4);
    expect(isOpen()).toBe(false); // the released Space didn't open it again

    await key(' ');
    expect(isOpen()).toBe(true);
  });

  it('closes on Alt+Up and on Tab, keeping the value', async () => {
    const app = await render(TrackComponent);
    app.value.set(1);
    await open();
    await key('ArrowDown');
    await key('ArrowUp', { altKey: true });
    expect(isOpen()).toBe(false);

    await key('ArrowDown', { altKey: true });
    expect(isOpen()).toBe(true);
    await key('ArrowDown');
    element('#after').focus(); // where Tab goes
    await settle();
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(element('#after'));
    expect(app.value()).toBe(1);
    expect(app.touches).toBe(1);
  });
});

describe('KawaiSelectComponent options and values', () => {
  it('takes plain options, and keeps the whole option as the value without optionValue', async () => {
    @Component({
      template: `
        <kawai-select label="Biome" [options]="biomes" [(value)]="biome" />
        <kawai-select label="Track" optionLabel="name" [options]="tracks()" [(value)]="track" />
      `,
      imports: [KawaiSelectComponent],
    })
    class PlainComponent {
      readonly biomes: readonly string[] = ['Ocean', 'Desert'];
      readonly biome = signal<string | null>('Desert');
      readonly tracks = signal<readonly Track[]>(TRACKS);
      readonly track = signal<Track | null>({ id: 2, name: 'Breeze' }); // the same data, made anew
    }
    const app = await render(PlainComponent);
    expect(all('.trigger').map((each) => each.textContent.trim())).toEqual(['Desert', 'Breeze']);

    all('.trigger')[1].click();
    await settle();
    expect(chosen()).toEqual([1]);
    await choose(0);
    expect(app.track()).toBe(TRACKS[0]);
  });

  it('marks only the option clicked when two have the same value, with optionId', async () => {
    @Component({
      template: `<kawai-select
        label="Track"
        optionValue="name"
        optionLabel="album"
        optionId="id"
        [options]="tracks()"
        [(value)]="name"
      />`,
      imports: [KawaiSelectComponent],
    })
    class TwinsComponent {
      readonly tracks = signal<readonly Track[]>([
        { id: 1, name: 'Intro', album: 'First' },
        { id: 2, name: 'Intro', album: 'Second' },
      ]);
      readonly name = signal<string | null>('Intro');
    }
    const app = await render(TwinsComponent);
    await open();
    expect(chosen()).toEqual([0]); // set from outside: the first with it

    await choose(1);
    expect(shown()).toBe('Second');
    await open();
    expect(chosen()).toEqual([1]);

    // Loaded again in another order: still the one clicked.
    app.tracks.set([
      { id: 2, name: 'Intro', album: 'Second' },
      { id: 1, name: 'Intro', album: 'First' },
    ]);
    await settle();
    expect(chosen()).toEqual([0]);

    // Gone from the list: kept, and the other one isn't marked for it.
    app.tracks.set([{ id: 1, name: 'Intro', album: 'First' }]);
    await settle();
    expect(chosen()).toEqual([]);
    expect(shown()).toBe('Second');
    expect(app.name()).toBe('Intro');
    expect(warnings).toEqual([]);
  });

  it('finds a whole option by its id when its other fields changed', async () => {
    @Component({
      template: `<kawai-select
        label="Track"
        optionLabel="name"
        optionId="id"
        [options]="tracks"
        [value]="saved"
      />`,
      imports: [KawaiSelectComponent],
    })
    class RenamedComponent {
      readonly tracks = TRACKS;
      readonly saved: Track = { id: 2, name: 'Old name' };
    }
    await render(RenamedComponent);
    expect(shown()).toBe('Breeze');
    await open();
    expect(chosen()).toEqual([1]);
  });

  it('compares by content, by reference, or as the app says', async () => {
    @Component({
      template: `<kawai-select
        label="Track"
        optionLabel="name"
        [options]="tracks"
        [compare]="compare()"
        [value]="saved"
      />`,
      imports: [KawaiSelectComponent],
    })
    class CompareComponent {
      readonly tracks = TRACKS;
      readonly saved: Track = { id: 2, name: 'BREEZE' };
      readonly compare = signal<
        'content' | 'reference' | ((first: unknown, second: unknown) => boolean)
      >('content');
    }
    const app = await render(CompareComponent);
    await open();
    expect(chosen()).toEqual([]);
    app.compare.set((first, second) => (first as Track).id === (second as Track).id);
    await settle();
    expect(chosen()).toEqual([1]);
    app.compare.set('reference');
    await settle();
    expect(chosen()).toEqual([]);
  });

  it('keeps a value whose option comes later, left, or never comes', async () => {
    const app = await render(TrackComponent);
    app.options.set([]);
    app.loading.set(true);
    app.value.set(2);
    await settle();
    expect(shown()).toBe('2'); // the value itself, until its option is there
    expect(warnings).toEqual([]);

    app.options.set(TRACKS);
    app.loading.set(false);
    await settle();
    expect(shown()).toBe('Breeze');

    app.options.set([TRACKS[0]]);
    await settle();
    expect(shown()).toBe('Breeze'); // seen before
    expect(app.value()).toBe(2);

    app.value.set(99);
    await settle();
    expect(shown()).toBe('99');
    expect(warnings.some((warning) => warning.includes('knownOptions'))).toBe(true);
    app.unknown.set('placeholder');
    await settle();
    expect(shown()).toBe('Choose…');
    app.known.set([{ id: 99, name: 'Zenith' }]);
    await settle();
    expect(shown()).toBe('Zenith');
    await open();
    expect(options()).toEqual(['Aurora']); // known ones never show in the list
    expect(app.changes).toEqual([]);
  });

  it('follows the text of a choice that is not in the list', async () => {
    const app = await render(TrackComponent);
    app.known.set([{ id: 77, name: '…' }]);
    app.value.set(77);
    await settle();
    expect(shown()).toBe('…');
    app.known.set([{ id: 77, name: 'Zenith' }]);
    await settle();
    expect(shown()).toBe('Zenith');
    app.known.set([]);
    await settle();
    expect(shown()).toBe('Zenith');
  });

  it('reads a remembered option again, and takes a newer object for it', async () => {
    @Component({
      template: `<kawai-select
        label="Track"
        optionId="id"
        [options]="options()"
        [optionLabel]="text"
        [value]="value()"
      />`,
      imports: [KawaiSelectComponent],
    })
    class LanguageComponent {
      readonly language = signal<string>('en');
      readonly options = signal<readonly Track[]>(TRACKS);
      readonly value = signal<Track>(TRACKS[0]);
      readonly text = (track: Track): string => `${track.name} (${this.language()})`;
    }
    const app = await render(LanguageComponent);
    app.options.set([]);
    await settle();
    expect(shown()).toBe('Aurora (en)');
    app.language.set('uk');
    await settle();
    expect(shown()).toBe('Aurora (uk)');
    app.value.set({ id: 1, name: 'Aurora II' });
    await settle();
    expect(shown()).toBe('Aurora II (uk)');
  });

  it('counts an empty string as no choice, unless an option has it', async () => {
    @Component({
      template: `<kawai-select
        label="Biome"
        optionValue="value"
        optionLabel="label"
        clearButton
        value=""
        [options]="biomes()"
      />`,
      imports: [KawaiSelectComponent],
    })
    class EmptyStringComponent {
      readonly biomes = signal<readonly { value: string; label: string }[]>([
        { value: 'sea', label: 'Ocean' },
      ]);
    }
    const app = await render(EmptyStringComponent);
    expect(shown()).toBe('Choose…');
    expect(element('.clear').classList).toContain('hidden');
    expect(warnings).toEqual([]);
    app.biomes.set([{ value: '', label: 'Any biome' }]);
    await settle();
    expect(shown()).toBe('Any biome');
    expect(element('.clear').classList).not.toContain('hidden');
  });

  it('shows an option that stands for no choice', async () => {
    @Component({
      template: `<kawai-select
        label="Biome"
        optionValue="value"
        optionLabel="label"
        [options]="biomes"
        [(value)]="biome"
      />`,
      imports: [KawaiSelectComponent],
    })
    class AnyComponent {
      readonly biomes: readonly { value: string | null; label: string }[] = [
        { value: null, label: 'Any biome' },
        { value: 'sea', label: 'Ocean' },
      ];
      readonly biome = signal<string | null>(null);
    }
    await render(AnyComponent);
    expect(shown()).toBe('Any biome');
    await open();
    expect(chosen()).toEqual([0]);
  });

  it('warns about options it cannot tell apart or has no text for, and unknown keys', async () => {
    @Component({
      template: `
        <kawai-select label="Twins" optionValue="name" optionLabel="name" [options]="twins" />
        <kawai-select label="Mute" [options]="tracks" />
        <kawai-select label="Gone" optionValue="album" optionLabel="name" [options]="tracks" />
        <kawai-select label="" [options]="['a']" />
      `,
      imports: [KawaiSelectComponent],
    })
    class WarnedComponent {
      readonly twins: readonly Track[] = [
        { id: 1, name: 'Intro' },
        { id: 2, name: 'Intro' },
      ];
      readonly tracks = TRACKS;
    }
    await render(WarnedComponent);
    const has = (...parts: string[]): boolean =>
      warnings.some((warning) => parts.every((part) => warning.includes(part)));
    expect(has('"Twins"', 'optionId')).toBe(true);
    expect(has('"Mute"', 'optionLabel')).toBe(true);
    expect(has('"Gone"', 'optionValue')).toBe(true);
    expect(has('no accessible name')).toBe(true);
  });
});

describe('KawaiSelectComponent states', () => {
  it('stays closed but focusable while disabled, and closes when it becomes so', async () => {
    const app = await render(TrackComponent);
    app.disabled.set(true);
    await settle();
    await open();
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(trigger());
    expect(trigger().getAttribute('aria-disabled')).toBe('true');
    app.select().show();
    await key('ArrowDown');
    expect(isOpen()).toBe(false);

    app.disabled.set(false);
    await settle();
    await open();
    expect(isOpen()).toBe(true);
    app.disabled.set(true);
    await settle();
    expect(isOpen()).toBe(false);
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });

  it('says it is read-only, and opens only to look, as readonlyOpen says', async () => {
    const app = await render(TrackComponent);
    app.value.set(2);
    app.readonly.set(true);
    app.clearButton.set(true);
    app.hint.set('From the save');
    await settle();
    expect(trigger().getAttribute('aria-readonly')).toBe('true');
    const described = (trigger().getAttribute('aria-describedby') ?? '')
      .split(' ')
      .map((id) => document.getElementById(id)?.textContent);
    expect(described).toEqual(['From the save', 'Read only']);
    expect(element('.clear').classList).toContain('hidden');
    await open();
    expect(isOpen()).toBe(false);

    app.readonlyOpen.set('chosen');
    await settle();
    await open();
    expect(options()).toEqual(['Breeze']);
    await choose(0);
    await key('Escape');

    app.readonlyOpen.set('all');
    await settle();
    await open();
    expect(options()).toHaveLength(4);
    await choose(0);
    await key('Enter');
    expect(isOpen()).toBe(true);
    expect(app.value()).toBe(2);
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });

  it('clears, unless required without `always`', async () => {
    const app = await render(TrackComponent);
    app.clearButton.set(true);
    await settle();
    expect(element('.clear').classList).toContain('hidden'); // keeps its space
    app.value.set(2);
    await settle();
    expect(element('.clear').getAttribute('aria-label')).toBe('Clear Track');
    element('.clear').click();
    await settle();
    expect(app.changes).toEqual([null]);
    expect(shown()).toBe('Choose…');
    expect(document.activeElement).toBe(trigger());

    app.required.set(true);
    await settle();
    expect(all('.clear')).toHaveLength(0);
    expect(trigger().getAttribute('aria-required')).toBe('true');
    app.clearButton.set('always');
    await settle();
    expect(all('.clear')).toHaveLength(1);
  });

  it('says it is loading or empty, and moves focus to the options once they come', async () => {
    const app = await render(TrackComponent);
    app.options.set([]);
    app.loading.set(true);
    await settle();
    await open();
    expect(status()).toBe('Loading');
    expect(element('.status').textContent.trim()).toBe('Loading');
    expect(document.activeElement).toBe(element('.content'));
    expect(trigger().getAttribute('aria-controls')).toBe(element('.content').id);
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);

    app.loading.set(false);
    await settle();
    expect(status()).toBe('Nothing to choose from');

    app.options.set(TRACKS);
    await settle();
    expect(status()).toBe('');
    expect(focused()).toBe('Aurora');
    expect(app.touches).toBe(0);
  });

  it('asks for more once per page, and after a failed load only when the user goes on', async () => {
    const app = await render(TrackComponent);
    app.hasMore.set(true);
    await settle();
    expect(app.pages).toBe(0); // closed
    await open();
    expect(app.pages).toBe(1); // jsdom has no layout: the end is always near
    element('kawai-select-list').dispatchEvent(new Event('scroll'));
    await settle();
    expect(app.pages).toBe(1);

    app.loading.set(true);
    await settle();
    expect(element('.status').textContent.trim()).toBe('Loading');
    app.options.set([...TRACKS, { id: 5, name: 'Dune' }]);
    app.loading.set(false);
    await settle();
    expect(app.pages).toBe(2);
    app.loading.set(true);
    await settle();
    app.options.set([...app.options()]); // the same options in a new array
    app.loading.set(false);
    await settle();
    expect(app.pages).toBe(2); // the request failed: never again by itself

    const list = element('kawai-select-list');
    list.scrollTop = 40;
    list.dispatchEvent(new Event('scroll'));
    await settle();
    expect(app.pages).toBe(3);
    list.scrollTop = 80;
    list.dispatchEvent(new Event('scroll'));
    await settle();
    expect(app.pages).toBe(3); // still waiting for that one

    app.loading.set(true);
    await settle();
    app.loading.set(false);
    await settle();
    list.scrollTop = 60; // the loading row went
    list.dispatchEvent(new Event('scroll'));
    await key('ArrowUp');
    expect(app.pages).toBe(3);
    await key('End');
    expect(app.pages).toBe(4);

    app.loading.set(true);
    await settle();
    app.loading.set(false);
    await settle();
    await key('Escape');
    await open();
    expect(app.pages).toBe(5);

    app.hasMore.set(false);
    app.options.set(TRACKS);
    await settle();
    expect(app.pages).toBe(5);
  });

  it('stays where it was scrolled when options come after a press on an empty part', async () => {
    const app = await render(TrackComponent);
    app.value.set(1);
    await settle();
    await open();
    await key('End');
    const content = element('.content');
    content.focus(); // as a press on the loading row does
    app.options.set([...TRACKS, { id: 5, name: 'Dune' }]);
    await settle();
    expect(document.activeElement).toBe(content);
    expect(element('.option.active').textContent.trim()).toBe('Breaker');
    await key('ArrowDown');
    expect(focused()).toBe('Dune');
  });

  it('lets a bound open decide', async () => {
    @Component({
      template: `<kawai-select label="Biome" [options]="['Ocean']" [open]="open()" />`,
      imports: [KawaiSelectComponent],
    })
    class BoundComponent {
      readonly open = signal<boolean>(true);
    }
    const app = await render(BoundComponent);
    expect(isOpen()).toBe(true);
    expect(focused()).toBeUndefined(); // open from the start: the page keeps its focus
    await key('Escape');
    expect(isOpen()).toBe(true);
    app.open.set(false);
    await settle();
    expect(isOpen()).toBe(false);
  });

  it('shows the focus ring when a key opens it, after a press the app turned down', async () => {
    @Component({
      template: `<kawai-select
        label="Biome"
        [options]="['Ocean']"
        [open]="open()"
        (openChange)="open.set($event && allowed)"
      />`,
      imports: [KawaiSelectComponent],
    })
    class RefusingComponent {
      readonly open = signal<boolean>(false);
      allowed = false;
    }
    const app = await render(RefusingComponent);
    trigger().click();
    await settle();
    expect(isOpen()).toBe(false);

    app.allowed = true;
    const focus = vi.spyOn(HTMLElement.prototype, 'focus');
    await key('ArrowDown');
    await settle();
    expect(focused()).toBe('Ocean');
    expect(focus).toHaveBeenLastCalledWith({ preventScroll: true, focusVisible: undefined });
  });

  it.each(['disabled', 'readonly'] as const)(
    'shows nothing while a bound open meets %s, and opens after',
    async (state) => {
      @Component({
        template: `<kawai-select
          label="Biome"
          [options]="['Ocean']"
          [open]="true"
          [disabled]="blocked() && state === 'disabled'"
          [readonly]="blocked() && state === 'readonly'"
          (openChange)="changes.push($event)"
        />`,
        imports: [KawaiSelectComponent],
      })
      class PinnedComponent {
        readonly state = state;
        readonly blocked = signal<boolean>(true);
        readonly changes: boolean[] = [];
      }
      const app = await render(PinnedComponent);
      expect(isOpen()).toBe(false);
      expect(app.changes).toEqual([false, true]); // told once, and the binding won

      app.blocked.set(false);
      await settle();
      expect(isOpen()).toBe(true);
      app.blocked.set(true);
      await settle();
      expect(isOpen()).toBe(false);
      expect(app.changes).toEqual([false, true, false, true]);
    },
  );

  it('turns a two-way bound open off while disabled, and stays closed after', async () => {
    @Component({
      template: `<kawai-select
        label="Biome"
        [options]="['Ocean']"
        [disabled]="disabled()"
        [(open)]="open"
      />`,
      imports: [KawaiSelectComponent],
    })
    class TwoWayComponent {
      readonly open = signal<boolean>(true);
      readonly disabled = signal<boolean>(true);
    }
    const app = await render(TwoWayComponent);
    expect(app.open()).toBe(false);
    app.open.set(true);
    await settle();
    expect(app.open()).toBe(false);

    app.disabled.set(false);
    await settle();
    expect(isOpen()).toBe(false);
    await open();
    expect(isOpen()).toBe(true);
    expect(focused()).toBe('Ocean'); // not as one open from the start
  });

  it('starts at the chosen option when open from the start', async () => {
    @Component({
      template: `<kawai-select label="Biome" [options]="biomes" [open]="true" value="Tundra" />`,
      imports: [KawaiSelectComponent],
    })
    class StartComponent {
      readonly biomes = ['Ocean', 'Desert', 'Tundra'];
    }
    await render(StartComponent);
    expect(focused()).toBeUndefined();
    expect(element('[role="option"][tabindex="0"]').textContent.trim()).toBe('Tundra');
  });

  it('stays closed in a disabled fieldset', async () => {
    @Component({
      template: `<fieldset disabled>
        <kawai-select label="Biome" [options]="['Ocean']" />
      </fieldset>`,
      imports: [KawaiSelectComponent],
    })
    class FieldsetComponent {
      readonly select = viewChild.required<KawaiSelectComponent<string>>(KawaiSelectComponent);
    }
    const app = await render(FieldsetComponent);
    app.select().show();
    pressBox();
    await settle();
    expect(isOpen()).toBe(false);
  });

  it('opens on a press beside the text, but not on one for the browser menu', async () => {
    await render(TrackComponent);
    pressBox({ button: 2 });
    pressBox({ button: 1 });
    pressBox({ ctrlKey: true });
    await settle();
    expect(isOpen()).toBe(false);
    pressBox();
    await settle();
    expect(isOpen()).toBe(true);
  });
});

describe('KawaiSelectComponent popup options', () => {
  @Component({
    template: `
      <div id="row">
        <kawai-select
          label="Biome"
          [options]="['Ocean', 'Desert']"
          [stopClicks]="stopClicks()"
          [position]="position()"
          [render]="render()"
          [motion]="motion()"
        />
      </div>
    `,
    imports: [KawaiSelectComponent],
  })
  class PopupComponent {
    readonly stopClicks = signal<boolean | undefined>(undefined);
    readonly position = signal<KawaiPopupSide | undefined>(undefined);
    readonly render = signal<KawaiPopupRender | undefined>(undefined);
    readonly motion = signal<KawaiMotion | undefined>(undefined);
  }

  it('lets clicks on to what is around it, unless `stopClicks`', async () => {
    const app = await render(PopupComponent);
    let clicks = 0;
    element('#row').addEventListener('click', () => {
      clicks++;
    });
    await open();
    await choose(1);
    expect(clicks).toBe(2);

    app.stopClicks.set(true);
    await settle();
    await open();
    await choose(0);
    expect(shown()).toBe('Ocean');
    expect(clicks).toBe(2);
  });

  it('opens on the side and in the place asked for', async () => {
    const app = await render(PopupComponent);
    expect(element('.popup').getAttribute('popover')).toBe('manual');
    app.position.set('right');
    app.render.set('inline');
    await settle();
    expect(element('.popup').hasAttribute('popover')).toBe(false);
    await open();
    expect(element('kawai-select').classList).toContain('side-right');
  });

  it('hands `motion` on to the list', async () => {
    const app = await render(PopupComponent);
    await open();
    expect(element('kawai-select-list').classList).not.toContain('still');
    app.motion.set('none');
    await settle();
    expect(element('kawai-select').classList).toContain('kawai-motion-none');
    expect(element('kawai-select-list').classList).toContain('still');
    app.motion.set('expressive');
    await settle();
    expect(element('kawai-select-list').classList).toContain('expressive');
  });

  it('shows the whole text of a cut-off option while the keyboard is on it', async () => {
    // jsdom has no layout: every text counts as cut off.
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockReturnValue(200);
    TestBed.configureTestingModule({
      providers: [provideKawaiDefaults({ tooltip: { showDelay: 0 } })],
    });
    await render(PopupComponent);
    await open();
    await key('ArrowDown');
    const tooltips = (): string[] =>
      Array.from(document.querySelectorAll('.kawai-tooltip')).map((tooltip) =>
        tooltip.textContent.trim(),
      );
    expect(tooltips()).toEqual(['Desert']);
    await key('ArrowUp');
    expect(tooltips()).toEqual(['Ocean']);
  });
});

describe('KawaiSelectComponent slots', () => {
  @Component({
    template: `
      <kawai-select label="Track" optionLabel="name" [options]="tracks" [(value)]="track">
        <ng-template
          [kawaiSelectOption]="tracks"
          let-track
          let-selected="selected"
          let-disabled="disabled"
          ><i class="mine">{{ track.id }}{{ selected ? '!' : '' }}{{ disabled ? '-' : '' }}</i>
        </ng-template>
        <ng-template [kawaiSelectValue]="tracks" let-track
          ><i class="picked">#{{ track?.id }}</i></ng-template
        >
        <ng-template kawaiSelectIndicator let-open>{{ open ? 'up' : 'down' }}</ng-template>
        <ng-template kawaiSelectPrefix><i class="pre">pre</i></ng-template>
        <ng-template kawaiSelectSuffix let-value><i class="suf">suf</i></ng-template>
        <ng-template [kawaiSelectHeader]="tracks" let-shown
          ><button id="more" [kawaiDropdownTrigger]="card">{{ shown.length }} tracks</button
          ><kawai-dropdown #card id="card">Card</kawai-dropdown></ng-template
        >
        <ng-template kawaiSelectFooter><button id="manage">Manage</button></ng-template>
      </kawai-select>
    `,
    imports: [
      KawaiDropdownComponent,
      KawaiDropdownTriggerDirective,
      KawaiSelectComponent,
      KawaiSelectFooterDirective,
      KawaiSelectHeaderDirective,
      KawaiSelectIndicatorDirective,
      KawaiSelectOptionDirective,
      KawaiSelectPrefixDirective,
      KawaiSelectSuffixDirective,
      KawaiSelectValueDirective,
    ],
  })
  class SlotsComponent {
    readonly tracks = TRACKS;
    readonly track = signal<Track | null>(TRACKS[1]);
  }

  it('draws options, the choice, the arrow and both affixes, with the label still heard', async () => {
    await render(SlotsComponent);
    expect(element('.picked').textContent).toBe('#2');
    expect(element('.trigger .unseen').textContent).toBe('Breeze');
    expect(element('.indicator').textContent.trim()).toBe('down');
    expect(element('.pre').closest('.trigger')).toBeNull(); // beside the button, never in it
    expect(all('.suf')).toHaveLength(1);

    await open();
    expect(all('.mine').map((each) => each.textContent)).toEqual(['1', '2!', '3', '4']);
    // The template doesn't show the names, so they are heard from an unseen text.
    expect(all('[role="option"] .unseen').map((each) => each.textContent)).toEqual([
      'Aurora',
      'Breeze',
      'Comet',
      'Breaker',
    ]);
    expect(element('.indicator').textContent.trim()).toBe('up');
  });

  it('is a dialog around the list with a header or footer, whose popups are nested', async () => {
    await render(SlotsComponent);
    expect(trigger().getAttribute('aria-haspopup')).toBe('dialog');
    await open();
    const dialog = element('.content');
    expect(dialog.getAttribute('role')).toBe('dialog');
    expect(dialog.getAttribute('aria-label')).toBe('Track');
    expect(trigger().getAttribute('aria-controls')).toBe(dialog.id);
    expect(element('#more').textContent).toBe('4 tracks');
    expect(focused()).toBe('Breeze2!'); // the list, not the header
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);

    element('#more').focus();
    element('#more').click();
    await settle();
    expect(element('#card > .box').classList).toContain('shown');
    expect(isOpen()).toBe(true); // the dropdown is in it
  });

  it('hears an option as it is drawn when that shows its label', async () => {
    @Component({
      template: `<kawai-select label="Track" optionLabel="name" [options]="tracks">
        <ng-template [kawaiSelectOption]="tracks" let-track>{{ track.name }}, 3 min</ng-template>
      </kawai-select>`,
      imports: [KawaiSelectComponent, KawaiSelectOptionDirective],
    })
    class NamedComponent {
      readonly tracks = TRACKS;
    }
    await render(NamedComponent);
    await open();
    expect(all('[role="option"] .unseen')).toHaveLength(0);
    expect(options()[0]).toBe('Aurora, 3 min');
  });

  it('keeps a tab stop in the list, at the chosen option, under a filter in the header', async () => {
    @Component({
      template: `
        <kawai-select label="Biome" [options]="shown()" [(value)]="biome">
          <ng-template kawaiSelectHeader>
            <!-- eslint-disable-next-line @angular-eslint/template/no-autofocus -->
            <input id="filter" autofocus />
          </ng-template>
        </kawai-select>
      `,
      imports: [KawaiSelectComponent, KawaiSelectHeaderDirective],
    })
    class FilterComponent {
      readonly shown = signal<readonly string[]>(['Ocean', 'Desert', 'Tundra', 'Taiga']);
      readonly biome = signal<string | null>('Taiga');
    }
    const app = await render(FilterComponent);
    await open();
    expect(document.activeElement).toBe(element('#filter'));
    const tabStops = (): string[] =>
      all('[role="option"][tabindex="0"]').map((each) => each.textContent.trim());
    expect(tabStops()).toEqual(['Taiga']);

    app.shown.set(['Desert', 'Tundra']);
    await settle();
    expect(document.activeElement).toBe(element('#filter'));
    expect(tabStops()).toEqual(['Tundra']);
    element('[role="option"][tabindex="0"]').focus();
    await key('ArrowUp');
    expect(focused()).toBe('Desert');
  });

  it("chooses with a click whatever classes the app's template has", async () => {
    @Component({
      template: `
        <kawai-select label="Biome" [options]="biomes" [(value)]="biome">
          <ng-template [kawaiSelectOption]="biomes" let-each>
            <span class="option custom"
              ><b>{{ each === 'Desert' ? '☀' : each }}</b></span
            >
          </ng-template>
        </kawai-select>
      `,
      imports: [KawaiSelectComponent, KawaiSelectOptionDirective],
    })
    class ClassesComponent {
      readonly biomes = ['Ocean', 'Desert'];
      readonly biome = signal<string | null>(null);
    }
    const app = await render(ClassesComponent);
    await open();
    expect(all('[role="option"] > .row > .unseen').map((each) => each.textContent)).toEqual([
      'Desert',
    ]);
    all('[role="option"] b')[1].click();
    await settle();
    expect(app.biome()).toBe('Desert');
  });

  it('shows its own empty state', async () => {
    @Component({
      template: `<kawai-select label="Track" [options]="[]"
        ><ng-template kawaiSelectEmpty><b class="none">No tracks yet</b></ng-template></kawai-select
      >`,
      imports: [KawaiSelectComponent, KawaiSelectEmptyDirective],
    })
    class EmptyComponent {}
    await render(EmptyComponent);
    await open();
    expect(element('.none').textContent).toBe('No tracks yet');
    expect(status()).toBe('Nothing to choose from');
  });

  it('shows its own loading state, in place of the spinner and its text', async () => {
    @Component({
      template: `<kawai-select label="Track" [options]="['Aurora']" loading [motion]="motion()">
        @if (own()) {
          <ng-template kawaiSelectLoading><b class="rows">Two more</b></ng-template>
        }
      </kawai-select>`,
      imports: [KawaiSelectComponent, KawaiSelectLoadingDirective],
    })
    class LoadingComponent {
      readonly own = signal<boolean>(false);
      readonly motion = signal<KawaiMotion>('none');
    }
    const app = await render(LoadingComponent);
    await open();
    expect(element('.status').textContent.trim()).toBe('Loading');
    // Its own words say it: the spinner is only seen, and moves as the select does.
    expect(element('.status kawai-spinner').hasAttribute('aria-label')).toBe(false);
    expect(element('.status kawai-spinner').classList).toContain('kawai-motion-none');
    app.motion.set('expressive');
    await settle();
    expect(element('.status kawai-spinner').classList).toContain('kawai-motion-expressive');
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);

    app.own.set(true);
    await settle();
    expect(element('.status').textContent.trim()).toBe('Two more');
    expect(all('.status kawai-spinner')).toHaveLength(0);
    expect(status()).toBe('Loading');
  });

  it("keeps the loading spinner's color and size, whatever the spinner defaults say", async () => {
    TestBed.configureTestingModule({
      providers: [
        provideKawaiDefaults({ size: 'lg', spinner: { variant: 'primary', size: 'lg' } }),
      ],
    });
    @Component({
      template: `<kawai-select label="Track" [options]="['Aurora']" loading />`,
      imports: [KawaiSelectComponent],
    })
    class LoadingComponent {}
    await render(LoadingComponent);
    await open();
    const { style } = element('.status kawai-spinner');
    expect(style.getPropertyValue('--_kawai-spinner-variant-color')).toBe('currentColor');
    expect(style.getPropertyValue('--_kawai-spinner-size-size')).toBe('1em');
  });

  it('hands the whole popup over, with toggle, isSelected and close', async () => {
    @Component({
      template: `<kawai-select
        label="Track"
        optionLabel="name"
        [options]="tracks"
        [(value)]="track"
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
      </kawai-select>`,
      imports: [KawaiSelectComponent, KawaiSelectContentDirective],
    })
    class ContentComponent {
      readonly tracks = TRACKS;
      readonly track = signal<Track | null>(TRACKS[0]);
    }
    const app = await render(ContentComponent);
    await open();
    expect(all('kawai-select-list')).toHaveLength(0);
    expect(document.activeElement).toBe(all('.tile')[0]);
    expect(all('.tile').map((each) => each.getAttribute('aria-pressed'))).toEqual([
      'true',
      'false',
      'false',
      'false',
    ]);
    all('.tile')[1].click();
    await settle();
    expect(app.track()).toBe(TRACKS[1]);
    expect(isOpen()).toBe(false);
    expect(document.activeElement).toBe(trigger());

    await open();
    element('#close').click();
    await settle();
    expect(isOpen()).toBe(false);
  });
});

describe('KawaiSelectComponent in forms', () => {
  it('works with a reactive FormControl', async () => {
    @Component({
      template: `<kawai-select
          label="Biome"
          error="Choose one"
          [options]="['Ocean', 'Desert']"
          [formControl]="biome"
        /><button id="after">After</button>`,
      imports: [KawaiSelectComponent, ReactiveFormsModule],
    })
    class ReactiveComponent {
      readonly biome = new FormControl<string | null>(null, {
        // eslint-disable-next-line @typescript-eslint/unbound-method
        validators: Validators.required,
      });
    }
    const app = await render(ReactiveComponent);
    expect(trigger().getAttribute('aria-required')).toBe('true');
    expect(trigger().hasAttribute('aria-invalid')).toBe(false); // not touched yet

    trigger().focus();
    element('#after').focus();
    await settle();
    expect(app.biome.touched).toBe(true);
    expect(trigger().getAttribute('aria-invalid')).toBe('true');

    await open();
    await choose(1);
    expect(app.biome.value).toBe('Desert');
    app.biome.reset();
    await settle();
    expect(shown()).toBe('Choose…');
    app.biome.disable();
    await settle();
    expect(trigger().getAttribute('aria-disabled')).toBe('true');
  });

  it('works with ngModel', async () => {
    @Component({
      template: `<kawai-select
        label="Biome"
        [options]="['Ocean', 'Desert']"
        [(ngModel)]="biome"
      />`,
      imports: [FormsModule, KawaiSelectComponent],
    })
    class NgModelComponent {
      biome: string | null = 'Ocean';
    }
    const app = await render(NgModelComponent);
    expect(shown()).toBe('Ocean');
    await open();
    await choose(1);
    expect(app.biome).toBe('Desert');
  });

  it('works with Signal Forms, with its message, disabled and readonly', async () => {
    @Component({
      template: `<kawai-select
          label="Track"
          optionValue="id"
          optionLabel="name"
          [options]="tracks"
          [formField]="game.track"
        /><button id="after">After</button>`,
      imports: [FormField, KawaiSelectComponent],
    })
    class SignalFormComponent {
      readonly tracks = TRACKS;
      readonly fixed = signal<boolean>(false);
      readonly locked = signal<boolean>(false);
      readonly model = signal<{ track: number | null }>({ track: null });
      readonly game = form(this.model, (path) => {
        required(path.track, { message: 'Choose a track' });
        readonly(path.track, { when: () => this.fixed() });
        disabled(path.track, { when: () => this.locked() });
      });
    }
    const app = await render(SignalFormComponent);
    trigger().focus();
    element('#after').focus();
    await settle();
    expect(app.game.track().touched()).toBe(true);
    expect(element('.error').textContent.trim()).toBe('Choose a track');

    app.game.track().focusBoundControl();
    expect(document.activeElement).toBe(trigger());
    await open();
    await choose(0);
    expect(app.model().track).toBe(1);
    expect(all('.error')).toHaveLength(0);

    app.fixed.set(true);
    await settle();
    expect(trigger().getAttribute('aria-readonly')).toBe('true');
    app.locked.set(true);
    await settle();
    expect(trigger().getAttribute('aria-disabled')).toBe('true');
  });
});

describe('KawaiSelectComponent defaults', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});

  @Component({
    template: `
      <kawai-select id="plain" label="Plain" [options]="['a']" value="a" />
      <kawai-select
        id="own"
        optionMark="none"
        clearButton="false"
        [label]="{ text: 'Own', position: 'start' }"
        [options]="['a']"
        [strings]="{ placeholder: 'Own…' }"
      />
    `,
    imports: [KawaiSelectComponent],
    providers: [provideKawaiDefaults({ select: { optionMark: 'checkbox' } })],
  })
  class DefaultsComponent {}

  beforeEach(async () => {
    appDefaults.set({
      label: { position: 'border' },
      select: {
        optionMark: 'none',
        clearButton: true,
        label: { truncate: false },
        strings: { placeholder: 'App…', clear: 'Leeren: {label}' },
      },
    });
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults(appDefaults)] });
    await render(DefaultsComponent);
  });

  it('merges app and local levels, and lets the instance win', async () => {
    expect(all('#plain .edge > .label')).toHaveLength(1); // the shared `label` key
    // Its own `label` key.
    expect(element('#own > .label').classList).not.toContain('kawai-label-truncate');
    expect(element('#plain .clear').getAttribute('aria-label')).toBe('Leeren: Plain');
    element('#plain .trigger').click();
    await settle();
    expect(all('#plain [role="option"] .box')).toHaveLength(1); // the local level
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

describe('select helpers', () => {
  it('compares plain data by content, in any depth, loops included', () => {
    const same = (first: unknown, second: unknown): boolean =>
      isSameValue({ first: first, second: second, compare: 'content' });
    expect(same({ a: [1, { b: 2 }] }, { a: [1, { b: 2 }] })).toBe(true);
    expect(same({ a: 1 }, { a: 1, b: undefined })).toBe(false);
    expect(same(new Date(5), new Date(5))).toBe(true);
    expect(same(new Map(), new Map())).toBe(false);
    expect(same(1, '1')).toBe(false);
    expect(same(null, undefined)).toBe(true);
    expect(same(null, 0)).toBe(false);

    const first: Record<string, unknown> = { name: 'a' };
    first['self'] = first;
    const second: Record<string, unknown> = { name: 'a' };
    second['self'] = second;
    expect(same(first, second)).toBe(true);
  });

  it('matches typing without case or accents, by word or by letter', () => {
    expect(foldText('Éclair')).toBe('eclair');
    const rows = ['Alpha', 'Beta', 'Bravo', 'Émile'].map((option) =>
      rowOf({
        option: option,
        keys: { value: undefined, label: undefined, id: undefined, disabled: undefined },
      }),
    );
    expect(findByText({ rows: rows, text: 'br', active: 1 })).toBe(2);
    expect(findByText({ rows: rows, text: 'b', active: 1 })).toBe(2);
    expect(findByText({ rows: rows, text: 'e', active: 0 })).toBe(3);
    expect(findByText({ rows: rows, text: 'x', active: 0 })).toBe(-1);
  });

  it('starts a new word after a pause', () => {
    vi.useFakeTimers();
    try {
      const typeahead = new Typeahead();
      expect(typeahead.add('n')).toBe('n');
      expect(typeahead.add('e')).toBe('ne');
      vi.advanceTimersByTime(800);
      expect(typeahead.isTyping()).toBe(false);
      expect(typeahead.add('w')).toBe('w');
    } finally {
      vi.useRealTimers();
    }
  });
});

describe('KawaiSelectComponent haptics', () => {
  let app: TrackComponent;
  let played: string[];

  beforeEach(async () => {
    const recorded = recordHaptics();
    played = recorded.played;
    TestBed.configureTestingModule({
      providers: [provideKawaiDefaults({ haptics: recorded.haptics })],
    });
    app = await render(TrackComponent);
  });

  it('plays select for a choice, nothing for opening or for the one already chosen', async () => {
    await open();
    expect(played).toEqual([]);
    await choose(1);
    expect(app.value()).toBe(2);
    expect(played).toEqual(['select']);
    await open();
    await choose(1);
    await open();
    await key('Escape');
    expect(played).toEqual(['select']);
  });

  it('plays deselect when the choice is taken back or cleared, nothing for code', async () => {
    app.value.set(1);
    app.deselectable.set(true);
    app.clearButton.set(true);
    await settle();
    await open();
    await choose(0);
    expect(app.value()).toBeNull();
    expect(played).toEqual(['deselect']);

    app.value.set(2);
    await settle();
    element('.clear').click();
    await settle();
    expect(app.value()).toBeNull();
    expect(played).toEqual(['deselect', 'deselect']);
  });
});
