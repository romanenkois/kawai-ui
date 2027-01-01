import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormField, disabled, form, readonly } from '@angular/forms/signals';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../../../defaults/kawai-defaults';
import { expectNoAxeViolations } from '../../../testing/axe';
import { recordHaptics } from '../../../testing/haptics';
import { KawaiRangeSliderHandleDirective } from './range-slider-templates.directive';
import { KawaiRangeSliderComponent } from './range-slider.component';
import { KawaiRangeSliderCollision, KawaiRangeSliderValue } from './range-slider.model';

// jsdom has no pointer capture; browsers do.
beforeAll(() => {
  Object.defineProperty(Element.prototype, 'setPointerCapture', {
    configurable: true,
    value: (): void => undefined,
  });
});

/** The parts of a rendered range slider. */
interface Parts {
  host: HTMLElement;
  start: HTMLInputElement;
  end: HTMLInputElement;
  zone: HTMLElement;
  rail: HTMLElement;
  startKnob: HTMLElement;
  endKnob: HTMLElement;
}

function parts(params: { root: HTMLElement; selector?: string }): Parts {
  const { root, selector = 'kawai-range-slider' } = params;

  const host = root.querySelector<HTMLElement>(selector);
  const handles = Array.from(host?.querySelectorAll<HTMLInputElement>('input[type="range"]') ?? []);
  const start = handles.at(0);
  const end = handles.at(1);
  const zone = host?.querySelector<HTMLElement>('.zone');
  const rail = host?.querySelector<HTMLElement>('.rail');
  const startKnob = host?.querySelector<HTMLElement>('.handle-start .knob');
  const endKnob = host?.querySelector<HTMLElement>('.handle-end .knob');
  if (!host || !start || !end || !zone || !rail || !startKnob || !endKnob) {
    throw new Error(`${selector} not rendered`);
  }
  return {
    host: host,
    start: start,
    end: end,
    zone: zone,
    rail: rail,
    startKnob: startKnob,
    endKnob: endKnob,
  };
}

/** Gives the rail a box: 200px wide (or tall when vertical), from 0. */
function layOut(params: { rail: HTMLElement; vertical?: boolean }): void {
  const { rail, vertical = false } = params;

  const box = vertical
    ? DOMRect.fromRect({ x: 0, y: 0, width: 16, height: 200 })
    : DOMRect.fromRect({ x: 0, y: 0, width: 200, height: 16 });
  vi.spyOn(rail, 'getBoundingClientRect').mockReturnValue(box);
}

function pointer(params: {
  target: Element;
  type: string;
  at?: { x?: number; y?: number; pointerType?: string; pointerId?: number };
}): void {
  const { target, type, at = {} } = params;

  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      clientX: at.x ?? 0,
      clientY: at.y ?? 0,
      pointerId: at.pointerId ?? 1,
      pointerType: at.pointerType ?? 'mouse',
      button: 0,
    }),
  );
}

function key(params: {
  handle: HTMLInputElement;
  name: string;
  shiftKey?: boolean;
}): KeyboardEvent {
  const { handle, name, shiftKey = false } = params;

  const event = new KeyboardEvent('keydown', {
    key: name,
    shiftKey: shiftKey,
    bubbles: true,
    cancelable: true,
  });
  handle.dispatchEvent(event);
  return event;
}

/** A local level under the app level, plus instances with and without their own configuration. */
@Component({
  template: `
    <kawai-range-slider id="plain" label="Ranks" [ceiling]="8" [(value)]="ranks" />
    <kawai-range-slider
      id="own"
      [label]="{ text: 'Price', position: 'start' }"
      [strings]="{ startHandle: 'From {label}' }"
      [value]="{ start: 20, end: 60 }"
      display="field"
      [endLabels]="null"
      ticks="steps"
      orientation="vertical"
      [step]="20"
    />
  `,
  imports: [KawaiRangeSliderComponent],
  providers: [
    provideKawaiDefaults({
      label: { align: 'center' },
      rangeSlider: { label: { truncate: false }, endLabels: 'beside' },
    }),
  ],
})
class HostComponent {
  readonly ranks = signal<KawaiRangeSliderValue>({ start: 3, end: 6 });
}

describe('KawaiRangeSliderComponent', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});
  let fixture: ComponentFixture<HostComponent>;

  function slider(id: string): HTMLElement {
    const element = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${id}`);
    if (!element) {
      throw new Error(`#${id} not rendered`);
    }
    return element;
  }

  beforeEach(async () => {
    appDefaults.set({
      rangeSlider: {
        label: { align: 'end' },
        strings: { endHandle: 'Up to {label}' },
        tooltip: true,
      },
    });
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults(appDefaults)] });
    fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
  });

  it('resolves configuration through app and local levels', () => {
    const { host, start, end } = parts({
      root: fixture.nativeElement as HTMLElement,
      selector: '#plain',
    });
    const label = host.querySelector<HTMLElement>('.label');
    expect(label?.style.textAlign).toBe('end'); // app level, component key
    expect(label?.classList).not.toContain('kawai-label-truncate'); // local level
    expect(host.classList).toContain('end-labels-beside'); // local level
    expect(start.getAttribute('aria-label')).toBe('Minimum Ranks'); // library default
    expect(end.getAttribute('aria-label')).toBe('Up to Ranks'); // app level
    expect(host.querySelectorAll('.bubble')).toHaveLength(2); // app level
    expect(
      Array.from(host.querySelectorAll('.readout-text')).map((text) => text.textContent),
    ).toEqual(['3', '6']);
    expect(host.querySelector('.end-label-max')?.textContent).toBe('8');
  });

  it('lets instance inputs win, and turns a null default back on', () => {
    const own = parts({ root: fixture.nativeElement as HTMLElement, selector: '#own' });
    expect(own.host.classList).toContain('label-start');
    expect(own.host.classList).toContain('vertical');
    expect(own.host.querySelector('.end-label')).toBeNull();
    expect(own.start.getAttribute('aria-label')).toBe('From Price');
    const fields = own.host.querySelectorAll<HTMLInputElement>('input.field');
    expect(Array.from(fields).map((field) => field.getAttribute('aria-label'))).toEqual([
      'From Price',
      'Up to Price',
    ]);
    expect(own.host.querySelectorAll('.tick')).toHaveLength(6); // 0..100 by 20
    expect(own.host.querySelectorAll('.tick-reached')).toHaveLength(3); // 20, 40, 60
  });

  it('names the group with the label, and each handle says its formatted value', () => {
    const { host, start, end } = parts({
      root: fixture.nativeElement as HTMLElement,
      selector: '#plain',
    });
    const group = host.querySelector('[role="group"]');
    const labelId = group?.getAttribute('aria-labelledby') ?? '';
    expect(host.querySelector(`#${labelId}`)?.textContent).toBe('Ranks');
    expect(start.getAttribute('aria-valuetext')).toBe('3');
    expect(end.getAttribute('aria-valuetext')).toBe('6');
    // `block`: each handle's limits are the other's value.
    expect([start.min, start.max, end.min, end.max]).toEqual(['0', '6', '3', '8']);
  });

  it('lets the component key beat the shared label key, even from a farther level', async () => {
    const label = slider('plain').querySelector<HTMLElement>('.label');
    expect(label?.style.textAlign).toBe('end'); // app `rangeSlider.label` over local `label`
    appDefaults.set({});
    await fixture.whenStable();
    expect(label?.style.textAlign).toBe('center'); // the shared key, once nothing beats it
  });

  it('follows a signal default live', async () => {
    appDefaults.set({ rangeSlider: { display: null } });
    await fixture.whenStable();
    expect(slider('plain').querySelector('.display')).toBeNull();
    expect(slider('plain').querySelector('.bubble')).toBeNull();
  });

  it('has no axe violations', async () => {
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });
});

describe('KawaiRangeSliderComponent handles', () => {
  @Component({
    template: `
      <div [attr.dir]="dir()">
        <kawai-range-slider
          label="Ranks"
          [step]="10"
          [minGap]="minGap()"
          [collision]="collision()"
          [orientation]="orientation()"
          [(value)]="value"
          (valueCommit)="commits.push($event)"
        />
      </div>
    `,
    imports: [KawaiRangeSliderComponent],
  })
  class HandlesComponent {
    readonly value = signal<KawaiRangeSliderValue>({ start: 20, end: 60 });
    readonly minGap = signal<number>(0);
    readonly collision = signal<KawaiRangeSliderCollision>('block');
    readonly dir = signal<'ltr' | 'rtl'>('ltr');
    readonly orientation = signal<'horizontal' | 'vertical'>('horizontal');
    readonly commits: KawaiRangeSliderValue[] = [];
  }

  let fixture: ComponentFixture<HandlesComponent>;
  let slider: Parts;

  beforeEach(async () => {
    fixture = TestBed.createComponent(HandlesComponent);
    await fixture.whenStable();
    slider = parts({ root: fixture.nativeElement as HTMLElement });
    layOut({ rail: slider.rail });
  });

  async function press(params: {
    handle: HTMLInputElement;
    name: string;
    shiftKey?: boolean;
  }): Promise<KawaiRangeSliderValue> {
    const { handle, name, shiftKey = false } = params;

    key({ handle: handle, name: name, shiftKey: shiftKey });
    await fixture.whenStable();
    return fixture.componentInstance.value();
  }

  it('moves each handle with its keys, and commits each key', async () => {
    expect(await press({ handle: slider.start, name: 'ArrowRight' })).toEqual({
      start: 30,
      end: 60,
    });
    expect(await press({ handle: slider.end, name: 'PageUp' })).toEqual({ start: 30, end: 70 });
    expect(await press({ handle: slider.end, name: 'ArrowLeft', shiftKey: true })).toEqual({
      start: 30,
      end: 60,
    });
    expect(await press({ handle: slider.end, name: 'End' })).toEqual({ start: 30, end: 100 });
    expect(await press({ handle: slider.start, name: 'Home' })).toEqual({ start: 0, end: 100 });
    expect(fixture.componentInstance.commits).toHaveLength(5);
  });

  it('stops a handle at the other with block, minGap away', async () => {
    expect(await press({ handle: slider.start, name: 'End' })).toEqual({ start: 60, end: 60 });
    fixture.componentInstance.value.set({ start: 20, end: 60 });
    fixture.componentInstance.minGap.set(20);
    await fixture.whenStable();
    expect(await press({ handle: slider.start, name: 'End' })).toEqual({ start: 40, end: 60 });
    expect(await press({ handle: slider.start, name: 'ArrowRight' })).toEqual({
      start: 40,
      end: 60,
    });
    expect(await press({ handle: slider.end, name: 'Home' })).toEqual({ start: 40, end: 60 });
    expect(slider.start.max).toBe('40');
    expect(slider.end.min).toBe('60');
    expect(fixture.componentInstance.commits).toEqual([
      { start: 60, end: 60 },
      { start: 40, end: 60 },
    ]);
  });

  it('pushes the other handle along with push, keeping minGap, until it reaches its end', async () => {
    fixture.componentInstance.collision.set('push');
    fixture.componentInstance.minGap.set(10);
    await fixture.whenStable();
    expect(slider.start.max).toBe('90'); // the bounds, less the gap
    expect(await press({ handle: slider.start, name: 'ArrowRight', shiftKey: true })).toEqual({
      start: 30,
      end: 60,
    });
    expect(await press({ handle: slider.start, name: 'End' })).toEqual({ start: 90, end: 100 });
    expect(await press({ handle: slider.end, name: 'Home' })).toEqual({ start: 0, end: 10 });
  });

  it('pushes the other handle along without a gap too, both ways, while dragging', async () => {
    fixture.componentInstance.collision.set('push');
    await fixture.whenStable();
    pointer({ target: slider.startKnob, type: 'pointerdown', at: { x: 40 } });
    pointer({ target: slider.zone, type: 'pointermove', at: { x: 160 } }); // past the end handle at 60
    pointer({ target: slider.zone, type: 'pointerup', at: { x: 160 } });
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toEqual({ start: 80, end: 80 });
    expect(await press({ handle: slider.end, name: 'ArrowLeft' })).toEqual({ start: 70, end: 70 });
  });

  it('swaps Left and Right in right-to-left text', async () => {
    fixture.componentInstance.dir.set('rtl');
    await fixture.whenStable();
    expect(await press({ handle: slider.start, name: 'ArrowLeft' })).toEqual({
      start: 30,
      end: 60,
    });
  });

  it('moves the nearer handle to a pressed point, and commits on release', async () => {
    pointer({ target: slider.zone, type: 'pointerdown', at: { x: 30 } }); // 15 → 20 is nearer: start
    pointer({ target: slider.zone, type: 'pointerup', at: { x: 30 } });
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toEqual({ start: 20, end: 60 }); // no change
    pointer({ target: slider.zone, type: 'pointerdown', at: { x: 150 } }); // 75: end
    await fixture.whenStable();
    expect(document.activeElement).toBe(slider.end);
    expect(slider.host.classList).toContain('pointer-focus');
    pointer({ target: slider.zone, type: 'pointerup', at: { x: 150 } });
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toEqual({ start: 20, end: 80 });
    expect(fixture.componentInstance.commits).toEqual([{ start: 20, end: 80 }]);
  });

  it('drags a handle live, clamped at the other, and commits once when let go outside', async () => {
    pointer({ target: slider.startKnob, type: 'pointerdown', at: { x: 40 } });
    pointer({ target: slider.zone, type: 'pointermove', at: { x: 100 } });
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toEqual({ start: 50, end: 60 });
    expect(slider.host.querySelector('.handle-start')?.classList).toContain('handle-dragged');
    pointer({ target: slider.zone, type: 'pointermove', at: { x: 500 } });
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toEqual({ start: 60, end: 60 });
    pointer({ target: slider.zone, type: 'pointerup', at: { x: 500 } });
    expect(fixture.componentInstance.commits).toEqual([{ start: 60, end: 60 }]);
  });

  it('taps and drags the nearer handle with a touch, and undoes a swipe that scrolls', () => {
    const { zone, startKnob } = slider;
    const touch = 'touch';
    const app = fixture.componentInstance;
    pointer({ target: zone, type: 'pointerdown', at: { x: 160, pointerType: touch } });
    expect(app.value()).toEqual({ start: 20, end: 60 });
    pointer({ target: zone, type: 'pointerup', at: { x: 160, pointerType: touch } }); // a tap
    expect(app.value()).toEqual({ start: 20, end: 80 });
    pointer({ target: zone, type: 'pointerdown', at: { x: 70, pointerType: touch } });
    pointer({ target: zone, type: 'pointermove', at: { x: 72, y: 30, pointerType: touch } }); // down the page
    pointer({ target: zone, type: 'pointercancel', at: { x: 72, y: 30, pointerType: touch } });
    pointer({ target: startKnob, type: 'pointerdown', at: { x: 40, pointerType: touch } });
    pointer({ target: zone, type: 'pointermove', at: { x: 80, pointerType: touch } });
    expect(app.value()).toEqual({ start: 40, end: 80 });
    pointer({ target: zone, type: 'pointercancel', at: { x: 80, pointerType: touch } });
    expect(app.value()).toEqual({ start: 20, end: 80 });
    expect(app.commits).toEqual([{ start: 20, end: 80 }]);
  });

  it('ignores a second finger on the other handle, so the first drag still commits', () => {
    pointer({ target: slider.startKnob, type: 'pointerdown', at: { x: 40 } });
    pointer({ target: slider.zone, type: 'pointermove', at: { x: 80 } });
    pointer({ target: slider.endKnob, type: 'pointerdown', at: { x: 120, pointerId: 2 } });
    pointer({ target: slider.zone, type: 'pointerup', at: { x: 120, pointerId: 2 } });
    pointer({ target: slider.zone, type: 'pointerup', at: { x: 80 } });
    expect(fixture.componentInstance.commits).toEqual([{ start: 40, end: 60 }]);
  });

  it('keeps a handle where it was grabbed, and takes the nearer of two close ones', async () => {
    pointer({ target: slider.endKnob, type: 'pointerdown', at: { x: 127 } }); // 7px right of its centre
    pointer({ target: slider.zone, type: 'pointermove', at: { x: 136 } }); // 9px on: 64.5 → 60
    expect(fixture.componentInstance.value()).toEqual({ start: 20, end: 60 });
    pointer({ target: slider.zone, type: 'pointerup', at: { x: 136 } });
    fixture.componentInstance.value.set({ start: 50, end: 60 }); // at 100 and 120px
    await fixture.whenStable();
    pointer({ target: slider.endKnob, type: 'pointerdown', at: { x: 105 } });
    pointer({ target: slider.zone, type: 'pointermove', at: { x: 85 } });
    pointer({ target: slider.zone, type: 'pointerup', at: { x: 85 } });
    expect(fixture.componentInstance.value()).toEqual({ start: 40, end: 60 });
  });

  it('commits a drag that puts a value off the scale on it', async () => {
    fixture.componentInstance.value.set({ start: 18, end: 60 }); // shown at 20
    await fixture.whenStable();
    pointer({ target: slider.startKnob, type: 'pointerdown', at: { x: 40 } });
    pointer({ target: slider.zone, type: 'pointermove', at: { x: 41 } });
    pointer({ target: slider.zone, type: 'pointerup', at: { x: 41 } });
    expect(fixture.componentInstance.commits).toEqual([{ start: 20, end: 60 }]);
  });

  it('lets the first move pick the handle when both sit on one value', async () => {
    fixture.componentInstance.value.set({ start: 50, end: 50 });
    await fixture.whenStable();
    pointer({ target: slider.endKnob, type: 'pointerdown', at: { x: 100 } });
    pointer({ target: slider.zone, type: 'pointermove', at: { x: 60 } }); // down: the start handle
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toEqual({ start: 30, end: 50 });
    expect(document.activeElement).toBe(slider.start);
    pointer({ target: slider.zone, type: 'pointerup', at: { x: 60 } });
  });

  it('puts the floor at the bottom when vertical', async () => {
    fixture.componentInstance.orientation.set('vertical');
    await fixture.whenStable();
    layOut({ rail: slider.rail, vertical: true });
    pointer({ target: slider.zone, type: 'pointerdown', at: { y: 40 } }); // 80: end
    pointer({ target: slider.zone, type: 'pointerup', at: { y: 40 } });
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toEqual({ start: 20, end: 80 });
  });

  it('takes a screen reader adjustment of a native handle, and commits on change', async () => {
    slider.end.value = '90';
    slider.end.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toEqual({ start: 20, end: 90 });
    slider.end.dispatchEvent(new Event('change'));
    expect(fixture.componentInstance.commits).toEqual([{ start: 20, end: 90 }]);
  });

  it('shows an unordered value in order, without changing it', async () => {
    fixture.componentInstance.value.set({ start: 70, end: 30 });
    await fixture.whenStable();
    expect([slider.start.value, slider.end.value]).toEqual(['30', '70']);
  });
});

describe('KawaiRangeSliderComponent fields', () => {
  @Component({
    template: `
      <kawai-range-slider
        label="Budget"
        display="field"
        [step]="5"
        [disabled]="disabled()"
        aria-describedby="budget-hint"
        [(value)]="value"
        (valueCommit)="commits.push($event)"
        (touch)="touches = touches + 1"
      /><button id="after">After</button>
    `,
    imports: [KawaiRangeSliderComponent],
  })
  class FieldsComponent {
    readonly value = signal<KawaiRangeSliderValue>({ start: 10, end: 50 });
    readonly disabled = signal<boolean>(false);
    readonly commits: KawaiRangeSliderValue[] = [];
    touches = 0;
  }

  let fixture: ComponentFixture<FieldsComponent>;
  let fields: HTMLInputElement[];

  beforeEach(async () => {
    fixture = TestBed.createComponent(FieldsComponent);
    await fixture.whenStable();
    fields = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLInputElement>('input.field'),
    );
  });

  async function type(params: { field: HTMLInputElement; text: string }): Promise<void> {
    const { field, text } = params;

    field.value = text;
    field.dispatchEvent(new Event('input'));
    field.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
  }

  it('applies a typed number on blur, snapped, pushing the other end also with block', async () => {
    const [start, end] = fields;
    await type({ field: start, text: '22' }); // → 20
    expect(fixture.componentInstance.value()).toEqual({ start: 20, end: 50 });
    await type({ field: start, text: '80' }); // a higher range, its start first
    expect(fixture.componentInstance.value()).toEqual({ start: 80, end: 80 });
    await type({ field: end, text: '90' });
    expect(fixture.componentInstance.value()).toEqual({ start: 80, end: 90 });
    await type({ field: end, text: 'x' }); // a bad entry
    expect(end.value).toBe('90');
    expect([start.max, end.min]).toEqual(['100', '0']); // not the other end
    expect(fixture.componentInstance.commits).toEqual([
      { start: 20, end: 50 },
      { start: 80, end: 80 },
      { start: 80, end: 90 },
    ]);
  });

  it('keeps a value off the scale when a field is only tabbed through', async () => {
    const value = { start: 11, end: 52 };
    fixture.componentInstance.value.set(value);
    await fixture.whenStable();
    for (const field of fields) {
      field.dispatchEvent(new Event('blur'));
    }
    expect(fixture.componentInstance.value()).toBe(value);
    expect(fixture.componentInstance.commits).toEqual([]);
  });

  it('shows the values again in the fields after a native form reset', () => {
    const { host } = parts({ root: fixture.nativeElement as HTMLElement });
    const form = document.createElement('form');
    host.parentElement?.append(form);
    form.append(host);
    form.reset();
    expect(fields.map((field) => field.value)).toEqual(['10', '50']);
  });

  it('changes nothing while disabled, and stays focusable', async () => {
    fixture.componentInstance.disabled.set(true);
    await fixture.whenStable();
    const { start } = parts({ root: fixture.nativeElement as HTMLElement });
    expect(start.getAttribute('aria-disabled')).toBe('true');
    key({ handle: start, name: 'ArrowRight' });
    await type({ field: fields[0], text: '30' });
    expect(fixture.componentInstance.value()).toEqual({ start: 10, end: 50 });
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });

  it('is touched once focus leaves the whole control, and hands on aria-describedby', () => {
    const { host, start, end } = parts({ root: fixture.nativeElement as HTMLElement });
    start.focus();
    end.focus();
    fields[1].focus();
    expect(fixture.componentInstance.touches).toBe(0);
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('#after')?.focus();
    expect(fixture.componentInstance.touches).toBe(1);
    expect(host.hasAttribute('aria-describedby')).toBe(false);
    expect([start, end, ...fields].map((each) => each.getAttribute('aria-describedby'))).toEqual(
      Array<string>(4).fill('budget-hint'),
    );
  });
});

describe('KawaiRangeSliderComponent states and scale', () => {
  @Component({
    template: `
      <fieldset [disabled]="fieldsetDisabled()">
        <kawai-range-slider
          label="Level"
          [floor]="0"
          [ceiling]="ceiling()"
          [step]="step()"
          [minGap]="minGap()"
          [readonly]="readonly()"
          [readonlyStyle]="readonlyStyle()"
          [invalid]="invalid()"
          [touched]="touched()"
          display="field"
          [(value)]="value"
        />
      </fieldset>
    `,
    imports: [KawaiRangeSliderComponent],
  })
  class StatesComponent {
    readonly value = signal<KawaiRangeSliderValue>({ start: 20, end: 60 });
    readonly ceiling = signal<number>(100);
    readonly step = signal<number>(1);
    readonly minGap = signal<number>(0);
    readonly fieldsetDisabled = signal<boolean>(false);
    readonly readonly = signal<boolean>(false);
    readonly readonlyStyle = signal<'locked' | 'hollow' | 'normal' | 'track'>('locked');
    readonly invalid = signal<boolean>(false);
    readonly touched = signal<boolean>(false);
  }

  let fixture: ComponentFixture<StatesComponent>;
  let slider: Parts;

  beforeEach(async () => {
    fixture = TestBed.createComponent(StatesComponent);
    await fixture.whenStable();
    slider = parts({ root: fixture.nativeElement as HTMLElement });
    layOut({ rail: slider.rail });
  });

  function drag(): void {
    pointer({ target: slider.startKnob, type: 'pointerdown', at: { x: 40 } });
    pointer({ target: slider.zone, type: 'pointermove', at: { x: 80 } });
    pointer({ target: slider.zone, type: 'pointerup', at: { x: 80 } });
  }

  it('ignores the pointer inside a disabled fieldset', async () => {
    fixture.componentInstance.fieldsetDisabled.set(true);
    await fixture.whenStable();
    drag();
    expect(fixture.componentInstance.value()).toEqual({ start: 20, end: 60 });
  });

  it('is read-only with readonly, in the look readonlyStyle picks', async () => {
    fixture.componentInstance.readonly.set(true);
    await fixture.whenStable();
    expect(slider.start.getAttribute('aria-readonly')).toBe('true');
    expect(slider.host.classList).toContain('readonly-locked');
    drag();
    expect(fixture.componentInstance.value()).toEqual({ start: 20, end: 60 });
    fixture.componentInstance.readonlyStyle.set('track');
    await fixture.whenStable();
    expect(slider.host.classList).toContain('readonly-track');
    expect(slider.host.classList).not.toContain('readonly-locked');
  });

  it('says "invalid" on each handle only once touched', async () => {
    fixture.componentInstance.invalid.set(true);
    await fixture.whenStable();
    expect(slider.start.hasAttribute('aria-invalid')).toBe(false);
    fixture.componentInstance.touched.set(true);
    await fixture.whenStable();
    expect(slider.start.getAttribute('aria-invalid')).toBe('true');
    expect(slider.end.getAttribute('aria-invalid')).toBe('true');
  });

  it('keeps the native limits on the grid, so each input holds the value shown', async () => {
    const app = fixture.componentInstance;
    const fields = Array.from(slider.host.querySelectorAll<HTMLInputElement>('input.field'));
    app.ceiling.set(1);
    app.step.set(0.1);
    app.minGap.set(0.1);
    app.value.set({ start: 0.2, end: 0.3 });
    await fixture.whenStable();
    expect([slider.start.max, slider.end.min]).toEqual(['0.2', '0.3']); // no float error
    expect([slider.start.value, slider.end.value]).toEqual(['0.2', '0.3']);

    app.ceiling.set(100);
    app.step.set(5);
    app.minGap.set(3); // off the grid
    app.value.set({ start: 0, end: 10 });
    await fixture.whenStable();
    expect([slider.end.min, slider.end.value]).toEqual(['5', '10']);
    expect(fields.every((field) => field.checkValidity())).toBe(true);

    app.minGap.set(50); // the value breaks it: still shown as it is
    await fixture.whenStable();
    expect([slider.start.value, slider.end.value]).toEqual(['0', '10']);
  });

  it('shows the whole scale for a null form value, and tabbing through writes nothing', async () => {
    @Component({
      template: `<kawai-range-slider label="Ranks" display="field" [formControl]="ranks" />`,
      imports: [KawaiRangeSliderComponent, ReactiveFormsModule],
    })
    class NullComponent {
      readonly ranks = new FormControl<KawaiRangeSliderValue | null>(null);
    }
    const nullFixture = TestBed.createComponent(NullComponent);
    await nullFixture.whenStable();
    const { host, start, end } = parts({ root: nullFixture.nativeElement as HTMLElement });
    expect([start.value, end.value]).toEqual(['0', '100']);
    host.querySelector('input.field')?.dispatchEvent(new Event('blur'));
    expect(nullFixture.componentInstance.ranks.value).toBeNull();
  });
});

describe('KawaiRangeSliderComponent in forms', () => {
  it('works with a reactive FormControl', async () => {
    @Component({
      template: `<kawai-range-slider label="Ranks" [ceiling]="8" [formControl]="ranks" />`,
      imports: [KawaiRangeSliderComponent, ReactiveFormsModule],
    })
    class ReactiveComponent {
      readonly ranks = new FormControl<KawaiRangeSliderValue>(
        { start: 2, end: 5 },
        { nonNullable: true },
      );
    }
    const fixture = TestBed.createComponent(ReactiveComponent);
    await fixture.whenStable();
    const { start } = parts({ root: fixture.nativeElement as HTMLElement });
    key({ handle: start, name: 'ArrowRight' });
    expect(fixture.componentInstance.ranks.value).toEqual({ start: 3, end: 5 });
    fixture.componentInstance.ranks.setValue({ start: 1, end: 7 });
    await fixture.whenStable();
    expect(start.value).toBe('1');
    fixture.componentInstance.ranks.disable();
    await fixture.whenStable();
    key({ handle: start, name: 'ArrowRight' });
    expect(fixture.componentInstance.ranks.value).toEqual({ start: 1, end: 7 });
  });

  it('works with ngModel', async () => {
    @Component({
      template: `<kawai-range-slider label="Ranks" [ceiling]="8" [(ngModel)]="ranks" />`,
      imports: [KawaiRangeSliderComponent, FormsModule],
    })
    class NgModelComponent {
      ranks: KawaiRangeSliderValue = { start: 2, end: 5 };
    }
    const fixture = TestBed.createComponent(NgModelComponent);
    await fixture.whenStable();
    const { end } = parts({ root: fixture.nativeElement as HTMLElement });
    key({ handle: end, name: 'End' });
    await fixture.whenStable();
    expect(fixture.componentInstance.ranks).toEqual({ start: 2, end: 8 });
  });

  it('works with Signal Forms [formField], with named paths and readonly / disabled', async () => {
    @Component({
      template: `<kawai-range-slider label="Ranks" [ceiling]="8" [formField]="filter.ranks" />`,
      imports: [KawaiRangeSliderComponent, FormField],
    })
    class SignalFormComponent {
      readonly locked = signal<boolean>(false);
      readonly frozen = signal<boolean>(false);
      readonly model = signal<{ ranks: KawaiRangeSliderValue }>({ ranks: { start: 3, end: 6 } });
      readonly filter = form(this.model, (path) => {
        disabled(path.ranks, { when: () => this.locked() });
        readonly(path.ranks, { when: () => this.frozen() });
      });
    }
    const fixture = TestBed.createComponent(SignalFormComponent);
    await fixture.whenStable();
    const { start, end } = parts({ root: fixture.nativeElement as HTMLElement });
    const app = fixture.componentInstance;
    key({ handle: start, name: 'ArrowLeft' });
    await fixture.whenStable();
    expect(app.model().ranks).toEqual({ start: 2, end: 6 });
    expect(app.filter.ranks.start().value()).toBe(2);

    app.frozen.set(true);
    await fixture.whenStable();
    expect(end.getAttribute('aria-readonly')).toBe('true');
    key({ handle: end, name: 'End' });
    expect(app.model().ranks.end).toBe(6);

    app.frozen.set(false);
    app.locked.set(true);
    await fixture.whenStable();
    key({ handle: end, name: 'End' });
    expect(app.model().ranks.end).toBe(6);

    app.filter.ranks().focusBoundControl();
    expect(document.activeElement).toBe(start);
  });
});

describe('KawaiRangeSliderComponent handle', () => {
  @Component({
    template: `
      <kawai-range-slider id="diamond" label="Diamond" handle="diamond" />
      <kawai-range-slider id="opposite" label="Opposite" handle="pin-opposite" />
      <kawai-range-slider id="custom" label="Custom" [value]="{ start: 20, end: 60 }">
        <ng-template kawaiRangeSliderHandle let-handle="handle" let-text="text">
          <i class="mine">{{ handle }}:{{ text }}</i>
        </ng-template>
      </kawai-range-slider>
    `,
    imports: [KawaiRangeSliderComponent, KawaiRangeSliderHandleDirective],
  })
  class HandleComponent {}

  it('draws the shape, or one template for each handle, told apart by `handle`', async () => {
    const fixture = TestBed.createComponent(HandleComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect(parts({ root: root, selector: '#diamond' }).host.classList).toContain('handle-diamond');
    const opposite = parts({ root: root, selector: '#opposite' }).host;
    expect(opposite.classList).toContain('opposite');
    expect(opposite.querySelectorAll('svg.knob')).toHaveLength(2);
    const custom = parts({ root: root, selector: '#custom' }).host;
    expect(custom.classList).toContain('handle-custom');
    expect(Array.from(custom.querySelectorAll('.mine')).map((each) => each.textContent)).toEqual([
      'start:20',
      'end:60',
    ]);
    await expectNoAxeViolations(root);
  });
});

describe('KawaiRangeSliderComponent looks', () => {
  @Component({
    template: `
      <kawai-range-slider id="glass" look="glass" label="Price" />
      <kawai-range-slider id="plain" label="Price" />
    `,
    imports: [KawaiRangeSliderComponent],
  })
  class LooksHostComponent {}

  let fixture: ComponentFixture<LooksHostComponent>;

  function host(id: string): HTMLElement {
    const found = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${id}`);
    if (!found) {
      throw new Error(`#${id} not rendered`);
    }
    return found;
  }
  function style(params: { id: string; name: string }): string {
    const { id, name } = params;
    return host(id).style.getPropertyValue(name);
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        // The default variant with a look of its own, as an app adds one.
        provideKawaiDefaults({
          looks: {
            plain: {
              rangeSlider: {
                primary: { handle: { shadow: '0 0 4px red', hover: { shadow: '0 0 8px red' } } },
              },
            },
          },
        }),
      ],
    });
    fixture = TestBed.createComponent(LooksHostComponent);
    await fixture.whenStable();
  });

  it('has the built-in glass', () => {
    expect(style({ id: 'glass', name: '--_kawai-range-slider-variant-track-border-color' })).toBe(
      'var(--kawai-sys-color-border-contrast)',
    );
    expect(
      style({ id: 'glass', name: '--_kawai-range-slider-variant-track-backdrop-filter' }),
    ).toBe('var(--kawai-sys-glass-backdrop-filter)');
  });

  it('sets the looks a variant gives on the host, in every state', () => {
    expect(style({ id: 'plain', name: '--_kawai-range-slider-variant-handle-shadow' })).toBe(
      '0 0 4px red',
    );
    expect(style({ id: 'plain', name: '--_kawai-range-slider-variant-handle-shadow-hover' })).toBe(
      '0 0 8px red',
    );
    expect(
      style({ id: 'plain', name: '--_kawai-range-slider-variant-handle-shadow-disabled' }),
    ).toBe('none'); // a distinct state
    expect(
      style({ id: 'plain', name: '--_kawai-range-slider-variant-handle-backdrop-filter' }),
    ).toBe(''); // never set
  });
});

describe('KawaiRangeSliderComponent haptics', () => {
  @Component({
    template: `
      <kawai-range-slider
        label="Ranks"
        display="field"
        [step]="10"
        [collision]="collision()"
        [disabled]="disabled()"
        [(value)]="value"
        (valueCommit)="committed()"
      />
    `,
    imports: [KawaiRangeSliderComponent],
  })
  class HapticsComponent {
    readonly value = signal<KawaiRangeSliderValue>({ start: 20, end: 60 });
    readonly collision = signal<KawaiRangeSliderCollision>('block');
    readonly disabled = signal<boolean>(false);
    committed = (): void => undefined;
  }

  let fixture: ComponentFixture<HapticsComponent>;
  let slider: Parts;
  let played: string[];

  beforeEach(async () => {
    const recorded = recordHaptics();
    played = recorded.played;
    TestBed.configureTestingModule({
      providers: [provideKawaiDefaults({ haptics: recorded.haptics })],
    });
    fixture = TestBed.createComponent(HapticsComponent);
    await fixture.whenStable();
    slider = parts({ root: fixture.nativeElement as HTMLElement });
    layOut({ rail: slider.rail });
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('plays step for either handle, and limit at the ends of the track', () => {
    const { zone, startKnob, start, end } = slider;
    pointer({ target: startKnob, type: 'pointerdown', at: { x: 40 } });
    pointer({ target: zone, type: 'pointermove', at: { x: 60 } }); // 30
    pointer({ target: zone, type: 'pointermove', at: { x: 0 } });
    pointer({ target: zone, type: 'pointerup', at: { x: 0 } });
    key({ handle: end, name: 'ArrowRight' });
    key({ handle: end, name: 'End' });
    key({ handle: start, name: 'ArrowRight' });
    expect(fixture.componentInstance.value()).toEqual({ start: 10, end: 100 });
    expect(played).toEqual(['step', 'limit', 'step', 'limit', 'step']);
  });

  it('plays step where the other handle stops one, and once when both move', async () => {
    const { start } = slider;
    key({ handle: start, name: 'End' });
    expect(fixture.componentInstance.value()).toEqual({ start: 60, end: 60 });
    expect(played).toEqual(['step']);

    fixture.componentInstance.collision.set('push');
    await fixture.whenStable();
    key({ handle: start, name: 'ArrowRight' });
    expect(fixture.componentInstance.value()).toEqual({ start: 70, end: 70 });
    expect(played).toEqual(['step', 'step']);

    key({ handle: start, name: 'End' });
    expect(fixture.componentInstance.value()).toEqual({ start: 100, end: 100 });
    expect(played).toEqual(['step', 'step', 'limit']);
  });

  it('plays limit for a value off the scale that goes to the end it is shown at', async () => {
    fixture.componentInstance.value.set({ start: 3, end: 60 });
    await fixture.whenStable();
    key({ handle: slider.start, name: 'Home' });
    expect(fixture.componentInstance.value()).toEqual({ start: 0, end: 60 });
    expect(played).toEqual(['limit']);
  });

  it('comes after valueCommit for a tap on the track and the keys', () => {
    fixture.componentInstance.committed = (): void => {
      played.push('commit');
    };
    const { zone, end } = slider;
    const at = { x: 160, pointerType: 'touch' };
    pointer({ target: zone, type: 'pointerdown', at: at });
    pointer({ target: zone, type: 'pointerup', at: at });
    key({ handle: end, name: 'End' });
    expect(played).toEqual(['commit', 'step', 'commit', 'limit']);
  });

  it('plays for a tap on the track and a screen reader', () => {
    const { zone, end } = slider;
    const at = { x: 160, pointerType: 'touch' };
    pointer({ target: zone, type: 'pointerdown', at: at });
    pointer({ target: zone, type: 'pointerup', at: at });
    end.value = '100';
    end.dispatchEvent(new Event('input', { bubbles: true }));
    expect(fixture.componentInstance.value()).toEqual({ start: 20, end: 100 });
    expect(played).toEqual(['step', 'limit']);
  });

  it('plays nothing when a drag is cancelled, for a typed value, code, or while disabled', async () => {
    const { zone, start, host } = slider;
    pointer({ target: zone, type: 'pointerdown', at: { x: 160 } });
    pointer({ target: zone, type: 'pointercancel', at: { x: 160 } });
    expect(fixture.componentInstance.value()).toEqual({ start: 20, end: 60 });
    expect(played).toEqual(['step']); // the press itself

    const field = host.querySelector<HTMLInputElement>('input.field');
    if (!field) {
      throw new Error('field not rendered');
    }
    field.value = '40';
    field.dispatchEvent(new Event('blur'));
    expect(fixture.componentInstance.value()).toEqual({ start: 40, end: 60 });
    fixture.componentInstance.value.set({ start: 10, end: 90 });
    fixture.componentInstance.disabled.set(true);
    await fixture.whenStable();
    key({ handle: start, name: 'ArrowRight' });
    expect(fixture.componentInstance.value()).toEqual({ start: 10, end: 90 });
    expect(played).toEqual(['step']);
  });
});
