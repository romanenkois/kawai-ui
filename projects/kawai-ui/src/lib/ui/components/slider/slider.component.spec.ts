import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormField, disabled, form, max, min, readonly } from '@angular/forms/signals';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../../../defaults/kawai-defaults';
import { expectNoAxeViolations } from '../../../testing/axe';
import { recordHaptics } from '../../../testing/haptics';
import { KawaiSliderFormat } from '../../shared/slider/slider.model';
import { KawaiSliderHandleDirective } from './slider-templates.directive';
import { KawaiSliderComponent } from './slider.component';
import { ticksOf } from './slider.util';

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

function parts(params: { root: HTMLElement; selector?: string }): Parts {
  const { root, selector = 'kawai-slider' } = params;

  const host = root.querySelector<HTMLElement>(selector);
  const handle = host?.querySelector<HTMLInputElement>('input[type="range"]');
  const zone = host?.querySelector<HTMLElement>('.zone');
  const rail = host?.querySelector<HTMLElement>('.rail');
  const knob = host?.querySelector<HTMLElement>('.knob');
  if (!host || !handle || !zone || !rail || !knob) {
    throw new Error(`${selector} not rendered`);
  }
  return { host: host, handle: handle, zone: zone, rail: rail, knob: knob };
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
}): PointerEvent {
  const { target, type, at = {} } = params;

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

/**
 * A local level under the app level, plus instances with and without their own configuration.
 * The local level also sets the shared `label` key, which every component key beats.
 */
@Component({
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
  imports: [KawaiSliderComponent],
  providers: [
    provideKawaiDefaults({
      label: { align: 'center', truncate: true },
      slider: { label: { truncate: false }, endLabels: 'below' },
    }),
  ],
})
class HostComponent {
  readonly volume = signal<number>(30);
}

describe('KawaiSliderComponent', () => {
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
    const { handle } = parts({ root: fixture.nativeElement as HTMLElement, selector: '#plain' });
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

describe('KawaiSliderComponent keys', () => {
  @Component({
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
    imports: [KawaiSliderComponent],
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
    ({ handle } = parts({ root: fixture.nativeElement as HTMLElement }));
  });

  async function press(params: { name: string; shiftKey?: boolean }): Promise<number> {
    const { name, shiftKey = false } = params;

    key({ handle: handle, name: name, shiftKey: shiftKey });
    await fixture.whenStable();
    return fixture.componentInstance.value();
  }

  it('steps by step with the arrows, without float noise, and commits each key', async () => {
    expect(await press({ name: 'ArrowRight' })).toBe(1.55);
    expect(await press({ name: 'ArrowUp' })).toBe(1.6);
    expect(await press({ name: 'ArrowLeft' })).toBe(1.55);
    expect(await press({ name: 'ArrowDown' })).toBe(1.5);
    expect(fixture.componentInstance.commits).toEqual([1.55, 1.6, 1.55, 1.5]);
    expect(handle.getAttribute('aria-valuetext')).toBe('1.50'); // step's decimals
  });

  it('moves by a large step with Page keys and Shift+arrow, and to the ends with Home and End', async () => {
    // A tenth of 1..3, in steps: 0.2.
    expect(await press({ name: 'PageUp' })).toBe(1.7);
    expect(await press({ name: 'ArrowLeft', shiftKey: true })).toBe(1.5);
    fixture.componentInstance.largeStep.set(0.5);
    await fixture.whenStable();
    expect(await press({ name: 'PageDown' })).toBe(1);
    expect(await press({ name: 'PageDown' })).toBe(1); // stays at the end, no commit
    expect(await press({ name: 'End' })).toBe(3);
    expect(await press({ name: 'Home' })).toBe(1);
    expect(fixture.componentInstance.commits).toEqual([1.7, 1.5, 1, 3, 1]);
  });

  it('swaps Left and Right in right-to-left text, but not Up and Down', async () => {
    fixture.componentInstance.dir.set('rtl');
    await fixture.whenStable();
    expect(await press({ name: 'ArrowLeft' })).toBe(1.55);
    expect(await press({ name: 'ArrowRight' })).toBe(1.5);
    expect(await press({ name: 'ArrowUp' })).toBe(1.55);
  });

  it('increases with Up and Right when vertical, also in right-to-left text', async () => {
    fixture.componentInstance.orientation.set('vertical');
    fixture.componentInstance.dir.set('rtl');
    await fixture.whenStable();
    expect(await press({ name: 'ArrowRight' })).toBe(1.55);
    expect(await press({ name: 'ArrowUp' })).toBe(1.6);
    expect(await press({ name: 'ArrowLeft' })).toBe(1.55);
    expect(await press({ name: 'ArrowDown' })).toBe(1.5);
  });

  it('keeps the page from scrolling at the ends, and leaves keys with modifiers alone', async () => {
    await press({ name: 'End' });
    expect(key({ handle: handle, name: 'ArrowRight' }).defaultPrevented).toBe(true);
    expect(key({ handle: handle, name: 'Tab' }).defaultPrevented).toBe(false);
    const alt = new KeyboardEvent('keydown', { key: 'ArrowLeft', altKey: true, cancelable: true });
    handle.dispatchEvent(alt);
    expect(alt.defaultPrevented).toBe(false);
  });
});

describe('KawaiSliderComponent pointer', () => {
  @Component({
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
    imports: [KawaiSliderComponent],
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
    slider = parts({ root: fixture.nativeElement as HTMLElement });
    layOut({ rail: slider.rail });
  });

  it('sends the handle to a pressed point, snapped, and commits on release', async () => {
    const { zone, handle, host } = slider;
    pointer({ target: zone, type: 'pointerdown', at: { x: 105 } }); // 52.5 → 50
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe(50);
    expect(document.activeElement).toBe(handle);
    expect(host.classList).toContain('jumping');
    expect(fixture.componentInstance.commits).toEqual([]);
    pointer({ target: zone, type: 'pointerup', at: { x: 105 } });
    expect(fixture.componentInstance.commits).toEqual([50]);
  });

  it('shows no focus ring or tooltip after a press, until a key', async () => {
    const { zone, handle, host } = slider;
    pointer({ target: zone, type: 'pointerdown', at: { x: 105 } });
    pointer({ target: zone, type: 'pointerup', at: { x: 105 } });
    await fixture.whenStable();
    expect(host.classList).toContain('pointer-focus');
    key({ handle: handle, name: 'ArrowLeft' });
    await fixture.whenStable();
    expect(host.classList).not.toContain('pointer-focus');
  });

  it('updates the value live while dragging, and commits once, also when let go outside', async () => {
    const { zone, knob, host } = slider;
    pointer({ target: knob, type: 'pointerdown', at: { x: 40 } }); // on the handle: no jump
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe(20);
    expect(host.classList).toContain('dragging');
    pointer({ target: zone, type: 'pointermove', at: { x: 80 } });
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe(40);
    expect(host.classList).not.toContain('jumping');
    pointer({ target: zone, type: 'pointermove', at: { x: 400 } }); // past the end (pointer capture)
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe(100);
    pointer({ target: zone, type: 'pointerup', at: { x: 400 } });
    await fixture.whenStable();
    expect(host.classList).not.toContain('dragging');
    expect(fixture.componentInstance.commits).toEqual([100]);
  });

  it('commits nothing when a drag ends where it started', () => {
    const { zone, knob } = slider;
    pointer({ target: knob, type: 'pointerdown', at: { x: 40 } });
    pointer({ target: zone, type: 'pointermove', at: { x: 90 } });
    pointer({ target: zone, type: 'pointermove', at: { x: 40 } });
    pointer({ target: zone, type: 'pointerup', at: { x: 40 } });
    expect(fixture.componentInstance.commits).toEqual([]);
  });

  it('waits for a touch on the track to end, so a swipe that scrolls changes nothing', async () => {
    const { zone } = slider;
    pointer({ target: zone, type: 'pointerdown', at: { x: 150, pointerType: 'touch' } });
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe(20);
    pointer({ target: zone, type: 'pointercancel', at: { x: 150, pointerType: 'touch' } }); // the page scrolled
    expect(fixture.componentInstance.value()).toBe(20);

    pointer({ target: zone, type: 'pointerdown', at: { x: 150, pointerType: 'touch' } });
    pointer({ target: zone, type: 'pointerup', at: { x: 150, pointerType: 'touch' } }); // a tap
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe(80);
    expect(fixture.componentInstance.commits).toEqual([80]);
  });

  it('puts the value back when a scroll takes the touch after it moved, and commits nothing', () => {
    const { zone, knob } = slider;
    const touch = 'touch';
    // Down the page, from the track: moves come before the cancel.
    pointer({ target: zone, type: 'pointerdown', at: { x: 150, y: 0, pointerType: touch } });
    pointer({ target: zone, type: 'pointermove', at: { x: 153, y: 20, pointerType: touch } });
    expect(fixture.componentInstance.value()).toBe(20);
    pointer({ target: zone, type: 'pointercancel', at: { x: 153, y: 20, pointerType: touch } });
    // From the handle, and sideways enough to drag before the browser scrolls.
    pointer({ target: knob, type: 'pointerdown', at: { x: 40, pointerType: touch } });
    pointer({ target: zone, type: 'pointermove', at: { x: 80, pointerType: touch } });
    expect(fixture.componentInstance.value()).toBe(40);
    pointer({ target: zone, type: 'pointercancel', at: { x: 80, pointerType: touch } });
    pointer({ target: zone, type: 'lostpointercapture', at: { x: 80, pointerType: touch } });
    expect(fixture.componentInstance.value()).toBe(20);
    expect(fixture.componentInstance.commits).toEqual([]);
  });

  it('drags with a touch along the track, and ignores one that ends across it', () => {
    const { zone } = slider;
    const touch = 'touch';
    pointer({ target: zone, type: 'pointerdown', at: { x: 150, pointerType: touch } });
    pointer({ target: zone, type: 'pointermove', at: { x: 160, y: 3, pointerType: touch } });
    pointer({ target: zone, type: 'pointerup', at: { x: 160, y: 3, pointerType: touch } });
    expect(fixture.componentInstance.commits).toEqual([80]);
    pointer({ target: zone, type: 'pointerdown', at: { x: 60, pointerType: touch } });
    pointer({ target: zone, type: 'pointermove', at: { x: 60, y: 40, pointerType: touch } });
    pointer({ target: zone, type: 'pointerup', at: { x: 60, y: 40, pointerType: touch } });
    expect(fixture.componentInstance.commits).toEqual([80]);
  });

  it('commits what was dragged when capture is lost', () => {
    pointer({ target: slider.knob, type: 'pointerdown', at: { x: 40 } });
    pointer({ target: slider.zone, type: 'pointermove', at: { x: 80 } });
    pointer({ target: slider.zone, type: 'lostpointercapture', at: { x: 80 } });
    expect(fixture.componentInstance.commits).toEqual([40]);
  });

  it('keeps the handle where it was grabbed, and takes a near miss for the handle', () => {
    const { zone, knob } = slider;
    pointer({ target: knob, type: 'pointerdown', at: { x: 47 } }); // 7px right of its centre
    pointer({ target: zone, type: 'pointermove', at: { x: 56 } }); // 9px on: 24.5 → 20; the pointer itself is at 28
    expect(fixture.componentInstance.value()).toBe(20);
    pointer({ target: zone, type: 'pointermove', at: { x: 67 } }); // 20px on
    expect(fixture.componentInstance.value()).toBe(30);
    pointer({ target: zone, type: 'pointerup', at: { x: 67 } });
    pointer({ target: zone, type: 'pointerdown', at: { x: 71 } }); // 11px from its centre, at 60
    pointer({ target: zone, type: 'pointerup', at: { x: 71 } });
    expect(fixture.componentInstance.value()).toBe(30);
    expect(fixture.componentInstance.commits).toEqual([30]);
  });

  it('ignores a second finger during a drag', () => {
    const { zone, knob } = slider;
    pointer({ target: knob, type: 'pointerdown', at: { x: 40 } });
    pointer({ target: zone, type: 'pointermove', at: { x: 80 } });
    pointer({ target: zone, type: 'pointerdown', at: { x: 180, pointerId: 2 } });
    pointer({ target: zone, type: 'pointerup', at: { x: 180, pointerId: 2 } });
    expect(fixture.componentInstance.value()).toBe(40);
    pointer({ target: zone, type: 'pointerup', at: { x: 80 } });
    expect(fixture.componentInstance.commits).toEqual([40]);
  });

  it('commits a press that puts a value off the scale on it', async () => {
    fixture.componentInstance.value.set(97); // shown at 100
    await fixture.whenStable();
    pointer({ target: slider.knob, type: 'pointerdown', at: { x: 200 } });
    pointer({ target: slider.zone, type: 'pointermove', at: { x: 201 } });
    pointer({ target: slider.zone, type: 'pointerup', at: { x: 201 } });
    expect(fixture.componentInstance.value()).toBe(100);
    expect(fixture.componentInstance.commits).toEqual([100]);
  });

  it('mirrors the track in right-to-left text', async () => {
    fixture.componentInstance.dir.set('rtl');
    await fixture.whenStable();
    pointer({ target: slider.zone, type: 'pointerdown', at: { x: 40 } });
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe(80);
  });

  it('puts min at the bottom when vertical', async () => {
    fixture.componentInstance.orientation.set('vertical');
    await fixture.whenStable();
    layOut({ rail: slider.rail, vertical: true });
    pointer({ target: slider.zone, type: 'pointerdown', at: { y: 40 } });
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

describe('KawaiSliderComponent display', () => {
  @Component({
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
    imports: [KawaiSliderComponent],
  })
  class DisplayComponent {
    readonly value = signal<number>(64);
    readonly display = signal<'text' | 'field'>('text');
    readonly ticks = signal<'steps' | { at: 'steps'; max: number }>('steps');
    readonly commits: number[] = [];
    readonly format: KawaiSliderFormat = (value) => `${value} MB`;
  }

  let fixture: ComponentFixture<DisplayComponent>;
  let host: HTMLElement;

  beforeEach(async () => {
    fixture = TestBed.createComponent(DisplayComponent);
    await fixture.whenStable();
    host = parts({ root: fixture.nativeElement as HTMLElement }).host;
  });

  function field(): HTMLInputElement {
    const element = host.querySelector<HTMLInputElement>('input.field');
    if (!element) {
      throw new Error('field not rendered');
    }
    return element;
  }
  async function type(params: { text: string; commit: 'blur' | 'enter' }): Promise<void> {
    const { text, commit } = params;

    const input = field();
    input.value = text;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    if (commit === 'blur') {
      input.dispatchEvent(new Event('blur'));
    } else {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    }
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

  it('leaves out a thinned mark that would crowd the last one', () => {
    const marks = ticksOf({
      options: { at: 'steps', labels: true, max: 25 },
      scale: { min: 0, max: 255, step: 1 },
    });
    expect(marks.slice(-2).map((mark) => mark.value)).toEqual([242, 255]); // not 253
  });

  it('changes nothing while typing; a number snaps and commits on blur or Enter', async () => {
    fixture.componentInstance.display.set('field');
    await fixture.whenStable();
    expect(field().value).toBe('64');
    field().value = '100';
    field().dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe(64);

    await type({ text: '100', commit: 'blur' }); // 100 → 96, the nearest step
    expect(fixture.componentInstance.value()).toBe(96);
    expect(field().value).toBe('96');
    await type({ text: '999', commit: 'enter' }); // clamped
    expect(fixture.componentInstance.value()).toBe(256);
    expect(fixture.componentInstance.commits).toEqual([96, 256]);
  });

  it('shows the value again after an empty entry, and commits nothing unchanged', async () => {
    fixture.componentInstance.display.set('field');
    await fixture.whenStable();
    await type({ text: '', commit: 'blur' });
    expect(field().value).toBe('64');
    await type({ text: '70', commit: 'blur' }); // snaps back to 64
    expect(field().value).toBe('64');
    expect(fixture.componentInstance.commits).toEqual([]);
  });

  it('keeps a value off the scale when the field is only tabbed through', async () => {
    fixture.componentInstance.display.set('field');
    fixture.componentInstance.value.set(70); // shown at 64
    await fixture.whenStable();
    field().dispatchEvent(new Event('blur'));
    expect(fixture.componentInstance.value()).toBe(70);
    expect(fixture.componentInstance.commits).toEqual([]);
  });

  it('shows the value again in the field after a native form reset', async () => {
    fixture.componentInstance.display.set('field');
    await fixture.whenStable();
    const form = document.createElement('form');
    host.parentElement?.append(form);
    form.append(host);
    await type({ text: '96', commit: 'blur' });
    form.reset();
    expect(field().value).toBe('96');
  });

  it('leaves Escape alone while no tooltip shows, and shows it again once focus left', async () => {
    const { handle, zone, rail } = parts({ root: fixture.nativeElement as HTMLElement });
    layOut({ rail: rail });
    pointer({ target: zone, type: 'pointerdown', at: { x: 150 } });
    expect(key({ handle: handle, name: 'Escape' }).defaultPrevented).toBe(true); // dragging
    pointer({ target: zone, type: 'pointerup', at: { x: 150 } });
    pointer({ target: zone, type: 'pointerdown', at: { x: 150 } });
    pointer({ target: zone, type: 'pointerup', at: { x: 150 } });
    expect(key({ handle: handle, name: 'Escape' }).defaultPrevented).toBe(false); // focused by a press
    handle.blur();
    handle.focus();
    key({ handle: handle, name: 'Escape' });
    await fixture.whenStable();
    expect(host.classList).toContain('tooltip-dismissed');
    handle.blur();
    await fixture.whenStable();
    expect(host.classList).not.toContain('tooltip-dismissed');
  });

  it('hides the tooltip on Escape until the next key', async () => {
    const { handle } = parts({ root: fixture.nativeElement as HTMLElement });
    key({ handle: handle, name: 'Escape' });
    await fixture.whenStable();
    expect(host.classList).toContain('tooltip-dismissed');
    key({ handle: handle, name: 'ArrowRight' });
    await fixture.whenStable();
    expect(host.classList).not.toContain('tooltip-dismissed');
  });
});

describe('KawaiSliderComponent states', () => {
  @Component({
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
    imports: [KawaiSliderComponent],
  })
  class StatesComponent {
    readonly value = signal<number>(40);
    readonly disabled = signal<boolean>(false);
    readonly readonly = signal<boolean>(false);
    readonly readonlyStyle = signal<'locked' | 'hollow' | 'normal' | 'track'>('locked');
    readonly invalid = signal<boolean>(false);
    readonly touched = signal<boolean>(false);
    touches = 0;
  }

  let fixture: ComponentFixture<StatesComponent>;
  let slider: Parts;

  beforeEach(async () => {
    fixture = TestBed.createComponent(StatesComponent);
    await fixture.whenStable();
    slider = parts({ root: fixture.nativeElement as HTMLElement });
    layOut({ rail: slider.rail });
  });

  async function tryEverything(): Promise<void> {
    key({ handle: slider.handle, name: 'ArrowRight' });
    pointer({ target: slider.zone, type: 'pointerdown', at: { x: 180 } });
    pointer({ target: slider.zone, type: 'pointerup', at: { x: 180 } });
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
    expect(slider.host.classList).toContain('readonly-locked');
    await tryEverything();
    expect(fixture.componentInstance.value()).toBe(40);

    fixture.componentInstance.readonlyStyle.set('track');
    await fixture.whenStable();
    expect(slider.host.classList).toContain('readonly-track');
    expect(slider.host.classList).not.toContain('readonly-locked');
    fixture.componentInstance.readonlyStyle.set('normal');
    await fixture.whenStable();
    expect(slider.host.classList).not.toContain('readonly-track');
    expect(slider.host.classList).not.toContain('readonly-locked');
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

describe('KawaiSliderComponent value and scale', () => {
  it('ignores the pointer inside a disabled fieldset', async () => {
    @Component({
      template: ` <fieldset disabled><kawai-slider label="Volume" [(value)]="value" /></fieldset> `,
      imports: [KawaiSliderComponent],
    })
    class FieldsetComponent {
      readonly value = signal<number>(40);
    }
    const fixture = TestBed.createComponent(FieldsetComponent);
    await fixture.whenStable();
    const { zone, rail } = parts({ root: fixture.nativeElement as HTMLElement });
    layOut({ rail: rail });
    pointer({ target: zone, type: 'pointerdown', at: { x: 180 } });
    pointer({ target: zone, type: 'pointermove', at: { x: 190 } });
    pointer({ target: zone, type: 'pointerup', at: { x: 190 } });
    expect(fixture.componentInstance.value()).toBe(40);
  });

  it('shows a value off the scale at the nearest step, without changing it', async () => {
    @Component({
      template: `
        <kawai-slider label="Rank" [min]="2" [max]="9" [step]="3" [value]="value()" />
        <kawai-slider id="unbound" label="Unbound" [min]="10" [max]="20" />
      `,
      imports: [KawaiSliderComponent],
    })
    class ScaleComponent {
      readonly value = signal<number>(100);
    }
    const fixture = TestBed.createComponent(ScaleComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const { handle } = parts({ root: root });
    expect(handle.value).toBe('8'); // the top of 2, 5, 8: 9 is off the grid
    fixture.componentInstance.value.set(4);
    await fixture.whenStable();
    expect(handle.value).toBe('5');
    expect(parts({ root: root, selector: '#unbound' }).handle.value).toBe('10'); // `min` when none is bound
  });

  it('warns when the label has no text', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    @Component({
      template: `<kawai-slider label="" />`,
      imports: [KawaiSliderComponent],
    })
    class EmptyLabelComponent {}
    const fixture = TestBed.createComponent(EmptyLabelComponent);
    await fixture.whenStable();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('no accessible name'));
  });
});

describe('KawaiSliderComponent in forms', () => {
  it('works with a reactive FormControl: value, changes, disabled and touched', async () => {
    @Component({
      template: `<kawai-slider
          label="Volume"
          [formControl]="volume"
          (valueChange)="changes.push($event)"
        /><button id="after">After</button>`,
      imports: [KawaiSliderComponent, ReactiveFormsModule],
    })
    class ReactiveComponent {
      readonly volume = new FormControl<number>(40, { nonNullable: true });
      readonly changes: number[] = [];
    }
    const fixture = TestBed.createComponent(ReactiveComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const { handle } = parts({ root: root });
    const control = fixture.componentInstance.volume;
    expect(handle.value).toBe('40');

    key({ handle: handle, name: 'ArrowRight' });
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
    key({ handle: handle, name: 'ArrowRight' });
    expect(control.value).toBe(70);
  });

  it('works with ngModel', async () => {
    @Component({
      template: `<kawai-slider label="Rank" [max]="8" [(ngModel)]="rank" />`,
      imports: [KawaiSliderComponent, FormsModule],
    })
    class NgModelComponent {
      rank = 3;
    }
    const fixture = TestBed.createComponent(NgModelComponent);
    await fixture.whenStable();
    const { handle } = parts({ root: fixture.nativeElement as HTMLElement });
    expect(handle.value).toBe('3');
    key({ handle: handle, name: 'End' });
    await fixture.whenStable();
    expect(fixture.componentInstance.rank).toBe(8);
  });

  it('works with Signal Forms [formField], which sets min, max, readonly and disabled', async () => {
    @Component({
      template: `<kawai-slider label="Factor" [step]="0.25" [formField]="tuning.factor" />`,
      imports: [KawaiSliderComponent, FormField],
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
    const { handle } = parts({ root: fixture.nativeElement as HTMLElement });
    const app = fixture.componentInstance;
    expect(handle.min).toBe('1');
    expect(handle.max).toBe('3');
    expect(handle.getAttribute('aria-valuetext')).toBe('1.50');

    key({ handle: handle, name: 'End' });
    await fixture.whenStable();
    expect(app.model().factor).toBe(3);

    app.frozen.set(true);
    await fixture.whenStable();
    expect(handle.getAttribute('aria-readonly')).toBe('true');
    key({ handle: handle, name: 'Home' });
    expect(app.model().factor).toBe(3);

    app.frozen.set(false);
    app.locked.set(true);
    await fixture.whenStable();
    expect(handle.getAttribute('aria-disabled')).toBe('true');
    key({ handle: handle, name: 'Home' });
    expect(app.model().factor).toBe(3);

    app.tuning.factor().focusBoundControl();
    expect(document.activeElement).toBe(handle);
  });
});

describe('KawaiSliderComponent handle', () => {
  @Component({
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
    imports: [KawaiSliderComponent, KawaiSliderHandleDirective],
    providers: [provideKawaiDefaults({ slider: { handle: 'pin' } })],
  })
  class HandleComponent {
    readonly value = signal<number>(30);
  }

  let fixture: ComponentFixture<HandleComponent>;
  function host(id: string): HTMLElement {
    return parts({ root: fixture.nativeElement as HTMLElement, selector: `#${id}` }).host;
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

    const { zone, knob, rail } = parts({
      root: fixture.nativeElement as HTMLElement,
      selector: '#custom',
    });
    layOut({ rail: rail });
    pointer({ target: knob, type: 'pointerdown', at: { x: 60 } });
    pointer({ target: zone, type: 'pointermove', at: { x: 100 } });
    await fixture.whenStable();
    expect(custom.querySelector('.mine')?.textContent).toBe('50|50|true');
    pointer({ target: zone, type: 'pointerup', at: { x: 100 } });
  });

  it('has no axe violations', async () => {
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });
});

describe('KawaiSliderComponent looks', () => {
  @Component({
    template: `
      <kawai-slider id="glass" look="glass" label="Volume" />
      <kawai-slider id="plain" label="Volume" />
    `,
    imports: [KawaiSliderComponent],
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
              slider: {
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
    expect(style({ id: 'glass', name: '--_kawai-slider-variant-track-border-color' })).toBe(
      'var(--kawai-sys-color-border-contrast)',
    );
    expect(style({ id: 'glass', name: '--_kawai-slider-variant-track-backdrop-filter' })).toBe(
      'var(--kawai-sys-glass-backdrop-filter)',
    );
  });

  it('sets the looks a variant gives on the host, in every state', () => {
    expect(style({ id: 'plain', name: '--_kawai-slider-variant-handle-shadow' })).toBe(
      '0 0 4px red',
    );
    expect(style({ id: 'plain', name: '--_kawai-slider-variant-handle-shadow-hover' })).toBe(
      '0 0 8px red',
    );
    expect(style({ id: 'plain', name: '--_kawai-slider-variant-handle-shadow-disabled' })).toBe(
      'none',
    ); // a distinct state
    expect(style({ id: 'plain', name: '--_kawai-slider-variant-handle-backdrop-filter' })).toBe(''); // never set
  });
});

describe('KawaiSliderComponent haptics', () => {
  @Component({
    template: `
      <kawai-slider
        label="Cache"
        display="field"
        [max]="95"
        [step]="10"
        [readonly]="readonly()"
        [(value)]="value"
        (valueCommit)="committed()"
      />
    `,
    imports: [KawaiSliderComponent],
  })
  class HapticsComponent {
    readonly value = signal<number>(20);
    readonly readonly = signal<boolean>(false);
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

  it('plays once per step while dragging, and limit at the last step that fits', () => {
    const { zone } = slider;
    pointer({ target: zone, type: 'pointerdown', at: { x: 84 } }); // 40
    pointer({ target: zone, type: 'pointermove', at: { x: 86 } }); // still 40
    pointer({ target: zone, type: 'pointermove', at: { x: 106 } }); // 50
    pointer({ target: zone, type: 'pointermove', at: { x: 200 } }); // 90, below max
    pointer({ target: zone, type: 'pointermove', at: { x: 300 } });
    pointer({ target: zone, type: 'pointerup', at: { x: 300 } });
    expect(fixture.componentInstance.value()).toBe(90);
    expect(played).toEqual(['step', 'step', 'limit']);
  });

  it('plays for a tap on the track, the keys and a screen reader', async () => {
    const { zone, handle } = slider;
    const at = { x: 106, pointerType: 'touch' };
    pointer({ target: zone, type: 'pointerdown', at: at });
    expect(played).toEqual([]);
    pointer({ target: zone, type: 'pointerup', at: at });
    expect(played).toEqual(['step']);

    key({ handle: handle, name: 'ArrowRight' });
    key({ handle: handle, name: 'Home' });
    key({ handle: handle, name: 'ArrowLeft' }); // already there
    await fixture.whenStable();
    expect(played).toEqual(['step', 'step', 'limit']);

    handle.value = '10';
    handle.dispatchEvent(new Event('input', { bubbles: true }));
    expect(fixture.componentInstance.value()).toBe(10);
    expect(played).toEqual(['step', 'step', 'limit', 'step']);
  });

  it('comes after valueCommit for a tap on the track and the keys', () => {
    fixture.componentInstance.committed = (): void => {
      played.push('commit');
    };
    const { zone, handle } = slider;
    const at = { x: 106, pointerType: 'touch' };
    pointer({ target: zone, type: 'pointerdown', at: at });
    pointer({ target: zone, type: 'pointerup', at: at });
    key({ handle: handle, name: 'Home' });
    expect(played).toEqual(['commit', 'step', 'commit', 'limit']);
  });

  it('plays nothing when a drag is cancelled, for a typed value, code, or while read-only', async () => {
    const { zone, handle, host } = slider;
    pointer({ target: zone, type: 'pointerdown', at: { x: 106 } });
    pointer({ target: zone, type: 'pointercancel', at: { x: 106 } });
    expect(fixture.componentInstance.value()).toBe(20);
    expect(played).toEqual(['step']); // the press itself

    const field = host.querySelector<HTMLInputElement>('input.field');
    if (!field) {
      throw new Error('field not rendered');
    }
    field.value = '70';
    field.dispatchEvent(new Event('blur'));
    expect(fixture.componentInstance.value()).toBe(70);
    fixture.componentInstance.value.set(30);
    fixture.componentInstance.readonly.set(true);
    await fixture.whenStable();
    key({ handle: handle, name: 'ArrowRight' });
    expect(fixture.componentInstance.value()).toBe(30);
    expect(played).toEqual(['step']);
  });
});
