import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormField, disabled, form, readonly } from '@angular/forms/signals';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../../../defaults/kawai-defaults';
import { expectNoAxeViolations } from '../../../testing/axe';
import { RangeSliderHandleDirective } from './range-slider-templates.directive';
import { RangeSliderComponent } from './range-slider.component';
import { RangeSliderCollision, SliderRange } from './range-slider.model';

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

function parts(root: HTMLElement, selector = 'kawai-range-slider'): Parts {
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
  return { host, start, end, zone, rail, startKnob, endKnob };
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
  at: { x?: number; y?: number; pointerType?: string } = {},
): void {
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      cancelable: true,
      clientX: at.x ?? 0,
      clientY: at.y ?? 0,
      pointerId: 1,
      pointerType: at.pointerType ?? 'mouse',
      button: 0,
    }),
  );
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

/** A local level under the app level, plus instances with and without their own configuration. */
@Component({
  imports: [RangeSliderComponent],
  providers: [
    provideKawaiDefaults({
      label: { align: 'center' },
      rangeSlider: { label: { truncate: false }, endLabels: 'beside' },
    }),
  ],
  template: `
    <kawai-range-slider id="plain" label="Ranks" [ceiling]="8" [(value)]="ranks" />
    <kawai-range-slider
      id="own"
      [label]="{ text: 'Price', position: 'start' }"
      startLabel="From {label}"
      [value]="{ start: 20, end: 60 }"
      display="field"
      [endLabels]="null"
      ticks="steps"
      orientation="vertical"
      [step]="20"
    />
  `,
})
class HostComponent {
  readonly ranks = signal<SliderRange>({ start: 3, end: 6 });
}

describe('RangeSliderComponent', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});
  let fixture: ComponentFixture<HostComponent>;

  function slider(id: string): HTMLElement {
    const element = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${id}`);
    if (!element) throw new Error(`#${id} not rendered`);
    return element;
  }

  beforeEach(async () => {
    appDefaults.set({
      rangeSlider: { label: { align: 'end' }, endLabel: 'Up to {label}', tooltip: true },
    });
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults(appDefaults)] });
    fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
  });

  it('resolves configuration through app and local levels', () => {
    const { host, start, end } = parts(fixture.nativeElement as HTMLElement, '#plain');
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
    const own = parts(fixture.nativeElement as HTMLElement, '#own');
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
    const { host, start, end } = parts(fixture.nativeElement as HTMLElement, '#plain');
    const group = host.querySelector('[role="group"]');
    const labelId = group?.getAttribute('aria-labelledby') ?? '';
    expect(host.querySelector(`#${labelId}`)?.textContent).toBe('Ranks');
    expect(start.getAttribute('aria-valuetext')).toBe('3');
    expect(end.getAttribute('aria-valuetext')).toBe('6');
    // `block`: each handle's limits are the other's value.
    expect([start.min, start.max, end.min, end.max]).toEqual(['0', '6', '3', '8']);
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

describe('RangeSliderComponent handles', () => {
  @Component({
    imports: [RangeSliderComponent],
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
  })
  class HandlesComponent {
    readonly value = signal<SliderRange>({ start: 20, end: 60 });
    readonly minGap = signal<number>(0);
    readonly collision = signal<RangeSliderCollision>('block');
    readonly dir = signal<'ltr' | 'rtl'>('ltr');
    readonly orientation = signal<'horizontal' | 'vertical'>('horizontal');
    readonly commits: SliderRange[] = [];
  }

  let fixture: ComponentFixture<HandlesComponent>;
  let slider: Parts;

  beforeEach(async () => {
    fixture = TestBed.createComponent(HandlesComponent);
    await fixture.whenStable();
    slider = parts(fixture.nativeElement as HTMLElement);
    layOut(slider.rail);
  });

  async function press(
    handle: HTMLInputElement,
    name: string,
    shiftKey = false,
  ): Promise<SliderRange> {
    key(handle, name, shiftKey);
    await fixture.whenStable();
    return fixture.componentInstance.value();
  }

  it('moves each handle with its keys, and commits each key', async () => {
    expect(await press(slider.start, 'ArrowRight')).toEqual({ start: 30, end: 60 });
    expect(await press(slider.end, 'PageUp')).toEqual({ start: 30, end: 70 });
    expect(await press(slider.end, 'ArrowLeft', true)).toEqual({ start: 30, end: 60 });
    expect(await press(slider.end, 'End')).toEqual({ start: 30, end: 100 });
    expect(await press(slider.start, 'Home')).toEqual({ start: 0, end: 100 });
    expect(fixture.componentInstance.commits).toHaveLength(5);
  });

  it('stops a handle at the other with block, minGap away', async () => {
    expect(await press(slider.start, 'End')).toEqual({ start: 60, end: 60 });
    fixture.componentInstance.value.set({ start: 20, end: 60 });
    fixture.componentInstance.minGap.set(20);
    await fixture.whenStable();
    expect(await press(slider.start, 'End')).toEqual({ start: 40, end: 60 });
    expect(await press(slider.start, 'ArrowRight')).toEqual({ start: 40, end: 60 });
    expect(await press(slider.end, 'Home')).toEqual({ start: 40, end: 60 });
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
    expect(await press(slider.start, 'ArrowRight', true)).toEqual({ start: 30, end: 60 });
    expect(await press(slider.start, 'End')).toEqual({ start: 90, end: 100 });
    expect(await press(slider.end, 'Home')).toEqual({ start: 0, end: 10 });
  });

  it('pushes the other handle along without a gap too, both ways, while dragging', async () => {
    fixture.componentInstance.collision.set('push');
    await fixture.whenStable();
    pointer(slider.startKnob, 'pointerdown', { x: 40 });
    pointer(slider.zone, 'pointermove', { x: 160 }); // past the end handle at 60
    pointer(slider.zone, 'pointerup', { x: 160 });
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toEqual({ start: 80, end: 80 });
    expect(await press(slider.end, 'ArrowLeft')).toEqual({ start: 70, end: 70 });
  });

  it('swaps Left and Right in right-to-left text', async () => {
    fixture.componentInstance.dir.set('rtl');
    await fixture.whenStable();
    expect(await press(slider.start, 'ArrowLeft')).toEqual({ start: 30, end: 60 });
  });

  it('moves the nearer handle to a pressed point, and commits on release', async () => {
    pointer(slider.zone, 'pointerdown', { x: 30 }); // 15 → 20 is nearer: start
    pointer(slider.zone, 'pointerup', { x: 30 });
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toEqual({ start: 20, end: 60 }); // no change
    pointer(slider.zone, 'pointerdown', { x: 150 }); // 75: end
    await fixture.whenStable();
    expect(document.activeElement).toBe(slider.end);
    expect(slider.host.classList).toContain('pointer-focus');
    pointer(slider.zone, 'pointerup', { x: 150 });
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toEqual({ start: 20, end: 80 });
    expect(fixture.componentInstance.commits).toEqual([{ start: 20, end: 80 }]);
  });

  it('drags a handle live, clamped at the other, and commits once when let go outside', async () => {
    pointer(slider.startKnob, 'pointerdown', { x: 40 });
    pointer(slider.zone, 'pointermove', { x: 100 });
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toEqual({ start: 50, end: 60 });
    expect(slider.host.querySelector('.handle-start')?.classList).toContain('handle-dragged');
    pointer(slider.zone, 'pointermove', { x: 500 });
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toEqual({ start: 60, end: 60 });
    pointer(slider.zone, 'pointerup', { x: 500 });
    expect(fixture.componentInstance.commits).toEqual([{ start: 60, end: 60 }]);
  });

  it('lets the first move pick the handle when both sit on one value', async () => {
    fixture.componentInstance.value.set({ start: 50, end: 50 });
    await fixture.whenStable();
    pointer(slider.endKnob, 'pointerdown', { x: 100 });
    pointer(slider.zone, 'pointermove', { x: 60 }); // down: the start handle
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toEqual({ start: 30, end: 50 });
    expect(document.activeElement).toBe(slider.start);
    pointer(slider.zone, 'pointerup', { x: 60 });
  });

  it('puts the floor at the bottom when vertical', async () => {
    fixture.componentInstance.orientation.set('vertical');
    await fixture.whenStable();
    layOut(slider.rail, true);
    pointer(slider.zone, 'pointerdown', { y: 40 }); // 80: end
    pointer(slider.zone, 'pointerup', { y: 40 });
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

describe('RangeSliderComponent fields', () => {
  @Component({
    imports: [RangeSliderComponent],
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
  })
  class FieldsComponent {
    readonly value = signal<SliderRange>({ start: 10, end: 50 });
    readonly disabled = signal<boolean>(false);
    readonly commits: SliderRange[] = [];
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

  async function type(field: HTMLInputElement, text: string): Promise<void> {
    field.value = text;
    field.dispatchEvent(new Event('input'));
    field.dispatchEvent(new Event('blur'));
    await fixture.whenStable();
  }

  it('applies a typed number on blur, snapped and kept below the other end', async () => {
    const [start, end] = fields;
    await type(start, '22'); // → 20
    expect(fixture.componentInstance.value()).toEqual({ start: 20, end: 50 });
    await type(start, '80'); // stops at the end handle
    expect(fixture.componentInstance.value()).toEqual({ start: 50, end: 50 });
    expect(start.value).toBe('50');
    await type(end, 'x'); // a bad entry
    expect(end.value).toBe('50');
    expect(fixture.componentInstance.commits).toEqual([
      { start: 20, end: 50 },
      { start: 50, end: 50 },
    ]);
  });

  it('changes nothing while disabled, and stays focusable', async () => {
    fixture.componentInstance.disabled.set(true);
    await fixture.whenStable();
    const { start } = parts(fixture.nativeElement as HTMLElement);
    expect(start.getAttribute('aria-disabled')).toBe('true');
    key(start, 'ArrowRight');
    await type(fields[0], '30');
    expect(fixture.componentInstance.value()).toEqual({ start: 10, end: 50 });
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });

  it('is touched once focus leaves the whole control, and hands on aria-describedby', () => {
    const { host, start, end } = parts(fixture.nativeElement as HTMLElement);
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

describe('RangeSliderComponent in forms', () => {
  it('works with a reactive FormControl', async () => {
    @Component({
      imports: [RangeSliderComponent, ReactiveFormsModule],
      template: `<kawai-range-slider label="Ranks" [ceiling]="8" [formControl]="ranks" />`,
    })
    class ReactiveComponent {
      readonly ranks = new FormControl<SliderRange>({ start: 2, end: 5 }, { nonNullable: true });
    }
    const fixture = TestBed.createComponent(ReactiveComponent);
    await fixture.whenStable();
    const { start } = parts(fixture.nativeElement as HTMLElement);
    key(start, 'ArrowRight');
    expect(fixture.componentInstance.ranks.value).toEqual({ start: 3, end: 5 });
    fixture.componentInstance.ranks.setValue({ start: 1, end: 7 });
    await fixture.whenStable();
    expect(start.value).toBe('1');
    fixture.componentInstance.ranks.disable();
    await fixture.whenStable();
    key(start, 'ArrowRight');
    expect(fixture.componentInstance.ranks.value).toEqual({ start: 1, end: 7 });
  });

  it('works with ngModel', async () => {
    @Component({
      imports: [RangeSliderComponent, FormsModule],
      template: `<kawai-range-slider label="Ranks" [ceiling]="8" [(ngModel)]="ranks" />`,
    })
    class NgModelComponent {
      ranks: SliderRange = { start: 2, end: 5 };
    }
    const fixture = TestBed.createComponent(NgModelComponent);
    await fixture.whenStable();
    const { end } = parts(fixture.nativeElement as HTMLElement);
    key(end, 'End');
    await fixture.whenStable();
    expect(fixture.componentInstance.ranks).toEqual({ start: 2, end: 8 });
  });

  it('works with Signal Forms [formField], with named paths and readonly / disabled', async () => {
    @Component({
      imports: [RangeSliderComponent, FormField],
      template: `<kawai-range-slider label="Ranks" [ceiling]="8" [formField]="filter.ranks" />`,
    })
    class SignalFormComponent {
      readonly locked = signal<boolean>(false);
      readonly frozen = signal<boolean>(false);
      readonly model = signal<{ ranks: SliderRange }>({ ranks: { start: 3, end: 6 } });
      readonly filter = form(this.model, (path) => {
        disabled(path.ranks, { when: () => this.locked() });
        readonly(path.ranks, { when: () => this.frozen() });
      });
    }
    const fixture = TestBed.createComponent(SignalFormComponent);
    await fixture.whenStable();
    const { start, end } = parts(fixture.nativeElement as HTMLElement);
    const app = fixture.componentInstance;
    key(start, 'ArrowLeft');
    await fixture.whenStable();
    expect(app.model().ranks).toEqual({ start: 2, end: 6 });
    expect(app.filter.ranks.start().value()).toBe(2);

    app.frozen.set(true);
    await fixture.whenStable();
    expect(end.getAttribute('aria-readonly')).toBe('true');
    key(end, 'End');
    expect(app.model().ranks.end).toBe(6);

    app.frozen.set(false);
    app.locked.set(true);
    await fixture.whenStable();
    key(end, 'End');
    expect(app.model().ranks.end).toBe(6);

    app.filter.ranks().focusBoundControl();
    expect(document.activeElement).toBe(start);
  });
});

describe('RangeSliderComponent handle', () => {
  @Component({
    imports: [RangeSliderComponent, RangeSliderHandleDirective],
    template: `
      <kawai-range-slider id="diamond" label="Diamond" handle="diamond" />
      <kawai-range-slider id="opposite" label="Opposite" handle="pin-opposite" />
      <kawai-range-slider id="custom" label="Custom" [value]="{ start: 20, end: 60 }">
        <ng-template kawaiRangeSliderHandle let-handle="handle" let-text="text">
          <i class="mine">{{ handle }}:{{ text }}</i>
        </ng-template>
      </kawai-range-slider>
    `,
  })
  class HandleComponent {}

  it('draws the shape, or one template for each handle, told apart by `handle`', async () => {
    const fixture = TestBed.createComponent(HandleComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect(parts(root, '#diamond').host.classList).toContain('handle-diamond');
    const opposite = parts(root, '#opposite').host;
    expect(opposite.classList).toContain('opposite');
    expect(opposite.querySelectorAll('svg.knob')).toHaveLength(2);
    const custom = parts(root, '#custom').host;
    expect(custom.classList).toContain('handle-custom');
    expect(Array.from(custom.querySelectorAll('.mine')).map((each) => each.textContent)).toEqual([
      'start:20',
      'end:60',
    ]);
    await expectNoAxeViolations(root);
  });
});
