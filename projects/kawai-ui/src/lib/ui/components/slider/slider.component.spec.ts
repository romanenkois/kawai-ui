import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormField, disabled, form, max, min, readonly } from '@angular/forms/signals';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../../../defaults/kawai-defaults';
import { expectNoAxeViolations } from '../../../testing/axe';
import { SliderHandleDirective } from './slider-templates.directive';
import { SliderComponent } from './slider.component';
import { SliderFormat } from './slider.model';

// jsdom has no pointer capture; browsers do.
beforeAll(() => {
  Object.defineProperty(Element.prototype, 'setPointerCapture', {
    configurable: true,
    value: (): void => undefined,
  });
});

/** The parts of a rendered slider. */
interface Parts {
  host: HTMLElement;
  handle: HTMLInputElement;
  zone: HTMLElement;
  rail: HTMLElement;
  knob: HTMLElement;
}

function parts(root: HTMLElement, selector = 'kawai-slider'): Parts {
  const host = root.querySelector<HTMLElement>(selector);
  const handle = host?.querySelector<HTMLInputElement>('input[type="range"]');
  const zone = host?.querySelector<HTMLElement>('.zone');
  const rail = host?.querySelector<HTMLElement>('.rail');
  const knob = host?.querySelector<HTMLElement>('.knob');
  if (!host || !handle || !zone || !rail || !knob) throw new Error(`${selector} not rendered`);
  return { host, handle, zone, rail, knob };
}

/** Gives the rail a box: 200px wide (or tall when vertical), from 0. */
function layOut(rail: HTMLElement, vertical = false): void {
  const box = vertical
    ? DOMRect.fromRect({ x: 0, y: 0, width: 16, height: 200 })
    : DOMRect.fromRect({ x: 0, y: 0, width: 200, height: 16 });
  vi.spyOn(rail, 'getBoundingClientRect').mockReturnValue(box);
}

function pointer(
  target: Element,
  type: string,
  at: { x?: number; y?: number; pointerType?: string; pointerId?: number } = {},
): PointerEvent {
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    clientX: at.x ?? 0,
    clientY: at.y ?? 0,
    pointerId: at.pointerId ?? 1,
    pointerType: at.pointerType ?? 'mouse',
    button: 0,
  });
  target.dispatchEvent(event);
  return event;
}

function key(handle: HTMLInputElement, name: string, shiftKey = false): KeyboardEvent {
  const event = new KeyboardEvent('keydown', {
    key: name,
    shiftKey,
    bubbles: true,
    cancelable: true,
  });
  handle.dispatchEvent(event);
  return event;
}

/**
 * A local level under the app level, plus instances with and without their own configuration.
 * The local level also sets the shared `label` key, which every component key beats.
 */
@Component({
  imports: [SliderComponent],
  providers: [
    provideKawaiDefaults({
      label: { align: 'center', truncate: true },
      slider: { label: { truncate: false }, endLabels: 'below' },
    }),
  ],
  template: `
    <kawai-slider id="plain" label="Volume" [(value)]="volume" />
    <kawai-slider
      id="own"
      [label]="{ text: 'Zoom', position: 'start' }"
      [value]="5"
      display="field"
      [endLabels]="null"
      [ticks]="{ at: [0, 50, 100], labels: true }"
      orientation="vertical"
      tooltip
    />
  `,
})
class HostComponent {
  readonly volume = signal<number>(30);
}

describe('SliderComponent', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});
  let fixture: ComponentFixture<HostComponent>;

  function slider(id: string): HTMLElement {
    const element = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${id}`);
    if (!element) throw new Error(`#${id} not rendered`);
    return element;
  }

  beforeEach(async () => {
    appDefaults.set({ slider: { label: { align: 'end' }, display: { position: 'top' } } });
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults(appDefaults)] });
    fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
  });

  it('resolves configuration through app and local levels', () => {
    const plain = slider('plain');
    const label = plain.querySelector<HTMLElement>('.label');
    expect(label?.style.textAlign).toBe('end'); // app level, component key
    expect(label?.classList).not.toContain('kawai-label-truncate'); // local level
    expect(plain.classList).toContain('display-top'); // app level
    expect(plain.classList).toContain('end-labels-below'); // local level
    expect(plain.querySelector('.readout-text')?.textContent).toBe('30');
    expect(plain.querySelector('.end-label-min')?.textContent).toBe('0');
    expect(plain.querySelector('.end-label-max')?.textContent).toBe('100');
    expect(plain.querySelector('.tick')).toBeNull(); // ticks are off by default
    expect(plain.querySelector('.bubble')).toBeNull(); // so is the tooltip
    expect(plain.querySelector('span.knob')).not.toBeNull(); // a circle by default
    expect(plain.className).not.toMatch(/handle-|pointing/);
  });

  it('lets instance inputs win, and turns a null default back on', () => {
    const own = slider('own');
    expect(own.classList).toContain('label-start');
    expect(own.classList).toContain('vertical');
    expect(own.classList).not.toContain('end-labels-below'); // `null` on the instance
    expect(own.querySelector('.end-label')).toBeNull();
    expect(own.querySelector('input.field')).not.toBeNull();
    expect(own.querySelectorAll('.tick')).toHaveLength(3);
    expect(
      Array.from(own.querySelectorAll('.tick-label')).map((tick) => tick.textContent.trim()),
    ).toEqual(['0', '50', '100']);
    expect(own.querySelector('.bubble')?.textContent).toBe('5');
    expect(own.querySelector('input[type="range"]')?.getAttribute('aria-orientation')).toBe(
      'vertical',
    );
  });

  it('lets the component key beat the shared label key, even from a farther level', async () => {
    // Local `label.align` is center, app `slider.label.align` is end: the component key wins.
    expect(slider('plain').querySelector<HTMLElement>('.label')?.style.textAlign).toBe('end');
    appDefaults.set({});
    await fixture.whenStable();
    expect(slider('plain').querySelector<HTMLElement>('.label')?.style.textAlign).toBe('center');
  });

  it('follows a signal default live', async () => {
    appDefaults.set({ slider: { display: null } });
    await fixture.whenStable();
    expect(slider('plain').querySelector('.display')).toBeNull();
    appDefaults.set({ slider: { display: 'field' } });
    await fixture.whenStable();
    expect(slider('plain').querySelector('input.field')).not.toBeNull();
    expect(slider('plain').classList).toContain('display-end'); // library default position
  });

  it('names the handle with the label and says the formatted value', () => {
    const { handle } = parts(fixture.nativeElement as HTMLElement, '#plain');
    expect(handle.labels?.[0]?.textContent).toBe('Volume');
    expect(handle.getAttribute('aria-valuetext')).toBe('30');
    expect(handle.min).toBe('0');
    expect(handle.max).toBe('100');
    expect(handle.step).toBe('1');
  });

  it('has no axe violations', async () => {
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });
});

describe('SliderComponent keys', () => {
  @Component({
    imports: [SliderComponent],
    template: `
      <div [attr.dir]="dir()">
        <kawai-slider
          label="Hysteresis"
          [min]="1"
          [max]="3"
          [step]="0.05"
          [orientation]="orientation()"
          [largeStep]="largeStep()"
          [(value)]="value"
          (valueCommit)="commits.push($event)"
        />
      </div>
    `,
  })
  class KeysComponent {
    readonly value = signal<number>(1.5);
    readonly dir = signal<'ltr' | 'rtl'>('ltr');
    readonly orientation = signal<'horizontal' | 'vertical'>('horizontal');
    readonly largeStep = signal<number | undefined>(undefined);
    readonly commits: number[] = [];
  }

  let fixture: ComponentFixture<KeysComponent>;
  let handle: HTMLInputElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(KeysComponent);
    await fixture.whenStable();
    ({ handle } = parts(fixture.nativeElement as HTMLElement));
  });

  async function press(name: string, shiftKey = false): Promise<number> {
    key(handle, name, shiftKey);
    await fixture.whenStable();
    return fixture.componentInstance.value();
  }

  it('steps by step with the arrows, without float noise, and commits each key', async () => {
    expect(await press('ArrowRight')).toBe(1.55);
    expect(await press('ArrowUp')).toBe(1.6);
    expect(await press('ArrowLeft')).toBe(1.55);
    expect(await press('ArrowDown')).toBe(1.5);
    expect(fixture.componentInstance.commits).toEqual([1.55, 1.6, 1.55, 1.5]);
    expect(handle.getAttribute('aria-valuetext')).toBe('1.50'); // step's decimals
  });

  it('moves by a large step with Page keys and Shift+arrow, and to the ends with Home and End', async () => {
    // A tenth of 1..3, in steps: 0.2.
    expect(await press('PageUp')).toBe(1.7);
    expect(await press('ArrowLeft', true)).toBe(1.5);
    fixture.componentInstance.largeStep.set(0.5);
    await fixture.whenStable();
    expect(await press('PageDown')).toBe(1);
    expect(await press('PageDown')).toBe(1); // stays at the end, no commit
    expect(await press('End')).toBe(3);
    expect(await press('Home')).toBe(1);
    expect(fixture.componentInstance.commits).toEqual([1.7, 1.5, 1, 3, 1]);
  });

  it('swaps Left and Right in right-to-left text, but not Up and Down', async () => {
    fixture.componentInstance.dir.set('rtl');
    await fixture.whenStable();
    expect(await press('ArrowLeft')).toBe(1.55);
    expect(await press('ArrowRight')).toBe(1.5);
    expect(await press('ArrowUp')).toBe(1.55);
  });

  it('increases with Up and Right when vertical, also in right-to-left text', async () => {
    fixture.componentInstance.orientation.set('vertical');
    fixture.componentInstance.dir.set('rtl');
    await fixture.whenStable();
    expect(await press('ArrowRight')).toBe(1.55);
    expect(await press('ArrowUp')).toBe(1.6);
    expect(await press('ArrowLeft')).toBe(1.55);
    expect(await press('ArrowDown')).toBe(1.5);
  });

  it('keeps the page from scrolling at the ends, and leaves keys with modifiers alone', async () => {
    await press('End');
    expect(key(handle, 'ArrowRight').defaultPrevented).toBe(true);
    expect(key(handle, 'Tab').defaultPrevented).toBe(false);
    const alt = new KeyboardEvent('keydown', { key: 'ArrowLeft', altKey: true, cancelable: true });
    handle.dispatchEvent(alt);
    expect(alt.defaultPrevented).toBe(false);
  });
});

describe('SliderComponent pointer', () => {
  @Component({
    imports: [SliderComponent],
    template: `
      <div [attr.dir]="dir()">
        <kawai-slider
          label="Cache"
          [step]="10"
          [orientation]="orientation()"
          [(value)]="value"
          (valueCommit)="commits.push($event)"
        />
      </div>
    `,
  })
  class PointerComponent {
    readonly value = signal<number>(20);
    readonly dir = signal<'ltr' | 'rtl'>('ltr');
    readonly orientation = signal<'horizontal' | 'vertical'>('horizontal');
    readonly changes: number[] = [];
    readonly commits: number[] = [];
  }

  let fixture: ComponentFixture<PointerComponent>;
  let slider: Parts;

  beforeEach(async () => {
    fixture = TestBed.createComponent(PointerComponent);
    await fixture.whenStable();
    slider = parts(fixture.nativeElement as HTMLElement);
    layOut(slider.rail);
  });

  it('sends the handle to a pressed point, snapped, and commits on release', async () => {
    const { zone, handle, host } = slider;
    pointer(zone, 'pointerdown', { x: 105 }); // 52.5 → 50
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe(50);
    expect(document.activeElement).toBe(handle);
    expect(host.classList).toContain('jumping');
    expect(fixture.componentInstance.commits).toEqual([]);
    pointer(zone, 'pointerup', { x: 105 });
    expect(fixture.componentInstance.commits).toEqual([50]);
  });

  it('shows no focus ring or tooltip after a press, until a key', async () => {
    const { zone, handle, host } = slider;
    pointer(zone, 'pointerdown', { x: 105 });
    pointer(zone, 'pointerup', { x: 105 });
    await fixture.whenStable();
    expect(host.classList).toContain('pointer-focus');
    key(handle, 'ArrowLeft');
    await fixture.whenStable();
    expect(host.classList).not.toContain('pointer-focus');
  });

  it('updates the value live while dragging, and commits once, also when let go outside', async () => {
    const { zone, knob, host } = slider;
    pointer(knob, 'pointerdown', { x: 40 }); // on the handle: no jump
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe(20);
    expect(host.classList).toContain('dragging');
    pointer(zone, 'pointermove', { x: 80 });
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe(40);
    expect(host.classList).not.toContain('jumping');
    pointer(zone, 'pointermove', { x: 400 }); // past the end (pointer capture)
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe(100);
    pointer(zone, 'pointerup', { x: 400 });
    await fixture.whenStable();
    expect(host.classList).not.toContain('dragging');
    expect(fixture.componentInstance.commits).toEqual([100]);
  });

  it('commits nothing when a drag ends where it started', () => {
    const { zone, knob } = slider;
    pointer(knob, 'pointerdown', { x: 40 });
    pointer(zone, 'pointermove', { x: 90 });
    pointer(zone, 'pointermove', { x: 40 });
    pointer(zone, 'pointerup', { x: 40 });
    expect(fixture.componentInstance.commits).toEqual([]);
  });

  it('waits for a touch on the track to end, so a swipe that scrolls changes nothing', async () => {
    const { zone } = slider;
    pointer(zone, 'pointerdown', { x: 150, pointerType: 'touch' });
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe(20);
    pointer(zone, 'pointercancel', { x: 150, pointerType: 'touch' }); // the page scrolled
    expect(fixture.componentInstance.value()).toBe(20);

    pointer(zone, 'pointerdown', { x: 150, pointerType: 'touch' });
    pointer(zone, 'pointerup', { x: 150, pointerType: 'touch' }); // a tap
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe(80);
    expect(fixture.componentInstance.commits).toEqual([80]);
  });

  it('mirrors the track in right-to-left text', async () => {
    fixture.componentInstance.dir.set('rtl');
    await fixture.whenStable();
    pointer(slider.zone, 'pointerdown', { x: 40 });
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe(80);
  });

  it('puts min at the bottom when vertical', async () => {
    fixture.componentInstance.orientation.set('vertical');
    await fixture.whenStable();
    layOut(slider.rail, true);
    pointer(slider.zone, 'pointerdown', { y: 40 });
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe(80);
  });

  it('ignores buttons other than the main one', async () => {
    slider.zone.dispatchEvent(
      new PointerEvent('pointerdown', {
        bubbles: true,
        clientX: 150,
        button: 2,
        pointerType: 'mouse',
      }),
    );
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe(20);
  });

  it('takes a screen reader adjustment of the native handle, and commits on change', async () => {
    const { handle } = slider;
    handle.value = '30';
    handle.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe(30);
    handle.dispatchEvent(new Event('change'));
    expect(fixture.componentInstance.commits).toEqual([30]);
  });
});

describe('SliderComponent display', () => {
  @Component({
    imports: [SliderComponent],
    template: `
      <kawai-slider
        label="Budget"
        [min]="16"
        [max]="256"
        [step]="16"
        [format]="format"
        [display]="display()"
        endLabels="beside"
        [ticks]="ticks()"
        tooltip
        [(value)]="value"
        (valueCommit)="commits.push($event)"
      />
    `,
  })
  class DisplayComponent {
    readonly value = signal<number>(64);
    readonly display = signal<'text' | 'field'>('text');
    readonly ticks = signal<'steps' | { at: 'steps'; max: number }>('steps');
    readonly format: SliderFormat = (value) => `${value} MB`;
    readonly commits: number[] = [];
  }

  let fixture: ComponentFixture<DisplayComponent>;
  let host: HTMLElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(DisplayComponent);
    await fixture.whenStable();
    host = parts(fixture.nativeElement as HTMLElement).host;
  });

  function field(): HTMLInputElement {
    const element = host.querySelector<HTMLInputElement>('input.field');
    if (!element) throw new Error('field not rendered');
    return element;
  }
  async function type(text: string, commit: 'blur' | 'enter'): Promise<void> {
    const input = field();
    input.value = text;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    if (commit === 'blur') input.dispatchEvent(new Event('blur'));
    else input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    await fixture.whenStable();
  }

  it('writes every value with format: display, tooltip, end labels, ticks and what is heard', () => {
    expect(host.querySelector('.readout-text')?.textContent).toBe('64 MB');
    expect(host.querySelector('.bubble')?.textContent).toBe('64 MB');
    expect(host.querySelector('.end-label-min')?.textContent).toBe('16 MB');
    expect(host.querySelector('.end-label-max')?.textContent).toBe('256 MB');
    expect(host.querySelector('input[type="range"]')?.getAttribute('aria-valuetext')).toBe('64 MB');
    // The readout keeps the wider end's space.
    expect(
      Array.from(host.querySelectorAll('.readout-space')).map((space) => space.textContent),
    ).toEqual(['16 MB', '256 MB']);
  });

  it('marks every step, thinned evenly to at most max marks', async () => {
    expect(host.querySelectorAll('.tick')).toHaveLength(16); // 16..256 by 16
    fixture.componentInstance.ticks.set({ at: 'steps', max: 6 });
    await fixture.whenStable();
    const marks = Array.from(host.querySelectorAll<HTMLElement>('.tick')).map((tick) =>
      Number(tick.style.getPropertyValue('--_kawai-slider-tick-at')),
    );
    expect(marks).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
    expect(host.querySelector('.tick-reached')).not.toBeNull();
  });

  it('changes nothing while typing; a number snaps and commits on blur or Enter', async () => {
    fixture.componentInstance.display.set('field');
    await fixture.whenStable();
    expect(field().value).toBe('64');
    field().value = '100';
    field().dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe(64);

    await type('100', 'blur'); // 100 → 96, the nearest step
    expect(fixture.componentInstance.value()).toBe(96);
    expect(field().value).toBe('96');
    await type('999', 'enter'); // clamped
    expect(fixture.componentInstance.value()).toBe(256);
    expect(fixture.componentInstance.commits).toEqual([96, 256]);
  });

  it('shows the value again after an empty entry, and commits nothing unchanged', async () => {
    fixture.componentInstance.display.set('field');
    await fixture.whenStable();
    await type('', 'blur');
    expect(field().value).toBe('64');
    await type('70', 'blur'); // snaps back to 64
    expect(field().value).toBe('64');
    expect(fixture.componentInstance.commits).toEqual([]);
  });

  it('hides the tooltip on Escape until the next key', async () => {
    const { handle } = parts(fixture.nativeElement as HTMLElement);
    key(handle, 'Escape');
    await fixture.whenStable();
    expect(host.classList).toContain('tooltip-dismissed');
    key(handle, 'ArrowRight');
    await fixture.whenStable();
    expect(host.classList).not.toContain('tooltip-dismissed');
  });
});

describe('SliderComponent states', () => {
  @Component({
    imports: [SliderComponent],
    template: `
      <kawai-slider
        label="Level"
        [disabled]="disabled()"
        [readonly]="readonly()"
        [readonlyStyle]="readonlyStyle()"
        [invalid]="invalid()"
        [touched]="touched()"
        display="field"
        aria-describedby="level-hint"
        [(value)]="value"
        (touch)="touches = touches + 1"
      /><button id="after">After</button>
    `,
  })
  class StatesComponent {
    readonly value = signal<number>(40);
    readonly disabled = signal<boolean>(false);
    readonly readonly = signal<boolean>(false);
    readonly readonlyStyle = signal<'outlined' | 'normal' | 'track'>('outlined');
    readonly invalid = signal<boolean>(false);
    readonly touched = signal<boolean>(false);
    touches = 0;
  }

  let fixture: ComponentFixture<StatesComponent>;
  let slider: Parts;

  beforeEach(async () => {
    fixture = TestBed.createComponent(StatesComponent);
    await fixture.whenStable();
    slider = parts(fixture.nativeElement as HTMLElement);
    layOut(slider.rail);
  });

  async function tryEverything(): Promise<void> {
    key(slider.handle, 'ArrowRight');
    pointer(slider.zone, 'pointerdown', { x: 180 });
    pointer(slider.zone, 'pointerup', { x: 180 });
    slider.handle.value = '90';
    slider.handle.dispatchEvent(new Event('input'));
    const field = slider.host.querySelector<HTMLInputElement>('input.field');
    if (field) {
      field.value = '10';
      field.dispatchEvent(new Event('blur'));
    }
    await fixture.whenStable();
  }

  it('is focusable but changes nothing while disabled', async () => {
    fixture.componentInstance.disabled.set(true);
    await fixture.whenStable();
    expect(slider.handle.getAttribute('aria-disabled')).toBe('true');
    expect(slider.handle.disabled).toBe(false);
    expect(slider.host.classList).toContain('disabled');
    await tryEverything();
    expect(fixture.componentInstance.value()).toBe(40);
    expect(slider.handle.value).toBe('40');
    expect(document.activeElement).toBe(slider.handle); // the press still focused it
  });

  it('is read-only with readonly, in the look readonlyStyle picks', async () => {
    fixture.componentInstance.readonly.set(true);
    await fixture.whenStable();
    expect(slider.handle.getAttribute('aria-readonly')).toBe('true');
    expect(slider.host.querySelector<HTMLInputElement>('input.field')?.readOnly).toBe(true);
    expect(slider.host.classList).toContain('readonly-outlined');
    await tryEverything();
    expect(fixture.componentInstance.value()).toBe(40);

    fixture.componentInstance.readonlyStyle.set('track');
    await fixture.whenStable();
    expect(slider.host.classList).toContain('readonly-track');
    expect(slider.host.classList).not.toContain('readonly-outlined');
    fixture.componentInstance.readonlyStyle.set('normal');
    await fixture.whenStable();
    expect(slider.host.classList).not.toContain('readonly-track');
    expect(slider.host.classList).not.toContain('readonly-outlined');
  });

  it('says "invalid" only once touched', async () => {
    fixture.componentInstance.invalid.set(true);
    await fixture.whenStable();
    expect(slider.handle.hasAttribute('aria-invalid')).toBe(false);
    fixture.componentInstance.touched.set(true);
    await fixture.whenStable();
    expect(slider.handle.getAttribute('aria-invalid')).toBe('true');
  });

  it('is touched once focus leaves the whole control', () => {
    const field = slider.host.querySelector<HTMLInputElement>('input.field');
    slider.handle.focus();
    field?.focus(); // inside the control
    expect(fixture.componentInstance.touches).toBe(0);
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('#after')?.focus();
    expect(fixture.componentInstance.touches).toBe(1);
  });

  it('hands aria-describedby to the handle and the field, not the host', () => {
    expect(slider.host.hasAttribute('aria-describedby')).toBe(false);
    expect(slider.handle.getAttribute('aria-describedby')).toBe('level-hint');
    expect(slider.host.querySelector('input.field')?.getAttribute('aria-describedby')).toBe(
      'level-hint',
    );
  });

  it('has no axe violations while disabled, read-only and invalid', async () => {
    fixture.componentInstance.disabled.set(true);
    fixture.componentInstance.readonly.set(true);
    fixture.componentInstance.invalid.set(true);
    fixture.componentInstance.touched.set(true);
    await fixture.whenStable();
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });
});

describe('SliderComponent value and scale', () => {
  it('shows a value off the scale at the nearest step, without changing it', async () => {
    @Component({
      imports: [SliderComponent],
      template: `
        <kawai-slider label="Rank" [min]="2" [max]="9" [step]="3" [value]="value()" />
        <kawai-slider id="unbound" label="Unbound" [min]="10" [max]="20" />
      `,
    })
    class ScaleComponent {
      readonly value = signal<number>(100);
    }
    const fixture = TestBed.createComponent(ScaleComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const { handle } = parts(root);
    expect(handle.value).toBe('8'); // the top of 2, 5, 8: 9 is off the grid
    fixture.componentInstance.value.set(4);
    await fixture.whenStable();
    expect(handle.value).toBe('5');
    expect(parts(root, '#unbound').handle.value).toBe('10'); // `min` when none is bound
  });

  it('warns when the label has no text', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    @Component({
      imports: [SliderComponent],
      template: `<kawai-slider label="" />`,
    })
    class EmptyLabelComponent {}
    const fixture = TestBed.createComponent(EmptyLabelComponent);
    await fixture.whenStable();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('no accessible name'));
  });
});

describe('SliderComponent in forms', () => {
  it('works with a reactive FormControl: value, changes, disabled and touched', async () => {
    @Component({
      imports: [SliderComponent, ReactiveFormsModule],
      template: `<kawai-slider
          label="Volume"
          [formControl]="volume"
          (valueChange)="changes.push($event)"
        /><button id="after">After</button>`,
    })
    class ReactiveComponent {
      readonly volume = new FormControl<number>(40, { nonNullable: true });
      readonly changes: number[] = [];
    }
    const fixture = TestBed.createComponent(ReactiveComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const { handle } = parts(root);
    const control = fixture.componentInstance.volume;
    expect(handle.value).toBe('40');

    key(handle, 'ArrowRight');
    expect(control.value).toBe(41);
    control.setValue(70);
    await fixture.whenStable();
    expect(handle.value).toBe('70');
    expect(fixture.componentInstance.changes).toEqual([41]);

    handle.focus();
    root.querySelector<HTMLButtonElement>('#after')?.focus();
    expect(control.touched).toBe(true);

    control.disable();
    await fixture.whenStable();
    key(handle, 'ArrowRight');
    expect(control.value).toBe(70);
  });

  it('works with ngModel', async () => {
    @Component({
      imports: [SliderComponent, FormsModule],
      template: `<kawai-slider label="Rank" [max]="8" [(ngModel)]="rank" />`,
    })
    class NgModelComponent {
      rank = 3;
    }
    const fixture = TestBed.createComponent(NgModelComponent);
    await fixture.whenStable();
    const { handle } = parts(fixture.nativeElement as HTMLElement);
    expect(handle.value).toBe('3');
    key(handle, 'End');
    await fixture.whenStable();
    expect(fixture.componentInstance.rank).toBe(8);
  });

  it('works with Signal Forms [formField], which sets min, max, readonly and disabled', async () => {
    @Component({
      imports: [SliderComponent, FormField],
      template: `<kawai-slider label="Factor" [step]="0.25" [formField]="tuning.factor" />`,
    })
    class SignalFormComponent {
      readonly locked = signal<boolean>(false);
      readonly frozen = signal<boolean>(false);
      readonly model = signal<{ factor: number }>({ factor: 1.5 });
      readonly tuning = form(this.model, (path) => {
        min(path.factor, 1);
        max(path.factor, 3);
        disabled(path.factor, { when: () => this.locked() });
        readonly(path.factor, { when: () => this.frozen() });
      });
    }
    const fixture = TestBed.createComponent(SignalFormComponent);
    await fixture.whenStable();
    const { handle } = parts(fixture.nativeElement as HTMLElement);
    const app = fixture.componentInstance;
    expect(handle.min).toBe('1');
    expect(handle.max).toBe('3');
    expect(handle.getAttribute('aria-valuetext')).toBe('1.50');

    key(handle, 'End');
    await fixture.whenStable();
    expect(app.model().factor).toBe(3);

    app.frozen.set(true);
    await fixture.whenStable();
    expect(handle.getAttribute('aria-readonly')).toBe('true');
    key(handle, 'Home');
    expect(app.model().factor).toBe(3);

    app.frozen.set(false);
    app.locked.set(true);
    await fixture.whenStable();
    expect(handle.getAttribute('aria-disabled')).toBe('true');
    key(handle, 'Home');
    expect(app.model().factor).toBe(3);

    app.tuning.factor().focusBoundControl();
    expect(document.activeElement).toBe(handle);
  });
});

describe('SliderComponent handle', () => {
  @Component({
    imports: [SliderComponent, SliderHandleDirective],
    providers: [provideKawaiDefaults({ slider: { handle: 'pin' } })],
    template: `
      <kawai-slider id="level" label="Level" />
      <kawai-slider id="bar" label="Bar" handle="bar" />
      <kawai-slider id="opposite" label="Opposite" handle="triangle-opposite" />
      <kawai-slider id="custom" label="Custom" handle="triangle" [(value)]="value">
        <ng-template kawaiSliderHandle let-value let-text="text" let-dragging="dragging">
          <b class="mine">{{ text }}|{{ value }}|{{ dragging }}</b>
        </ng-template>
      </kawai-slider>
    `,
  })
  class HandleComponent {
    readonly value = signal<number>(30);
  }

  let fixture: ComponentFixture<HandleComponent>;
  function host(id: string): HTMLElement {
    return parts(fixture.nativeElement as HTMLElement, `#${id}`).host;
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(HandleComponent);
    await fixture.whenStable();
  });

  it('draws the shape from the defaults chain, or the instance', () => {
    expect(host('level').classList).toContain('pointing'); // pin, from the local level
    expect(host('level').querySelector('svg.knob path')).not.toBeNull();
    expect(host('level').classList).not.toContain('opposite');
    expect(host('opposite').classList).toContain('pointing');
    expect(host('opposite').classList).toContain('opposite');
    expect(host('opposite').querySelector('svg.knob path')).not.toBeNull();
    expect(host('bar').classList).toContain('handle-bar');
    expect(host('bar').classList).not.toContain('pointing');
    expect(host('bar').querySelector('span.knob')).not.toBeNull();
  });

  it('draws a template instead of the shape, with the value, its text and the drag state', async () => {
    const custom = host('custom');
    expect(custom.classList).toContain('handle-custom');
    expect(custom.classList).not.toContain('pointing'); // the template replaces the shape
    expect(custom.querySelector('svg')).toBeNull();
    expect(custom.querySelector('.knob-custom')?.getAttribute('aria-hidden')).toBe('true');
    expect(custom.querySelector('.mine')?.textContent).toBe('30|30|false');

    const { zone, knob, rail } = parts(fixture.nativeElement as HTMLElement, '#custom');
    layOut(rail);
    pointer(knob, 'pointerdown', { x: 60 });
    pointer(zone, 'pointermove', { x: 100 });
    await fixture.whenStable();
    expect(custom.querySelector('.mine')?.textContent).toBe('50|50|true');
    pointer(zone, 'pointerup', { x: 100 });
  });

  it('has no axe violations', async () => {
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });
});
