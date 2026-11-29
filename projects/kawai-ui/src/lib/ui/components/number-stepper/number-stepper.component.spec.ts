import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormField, disabled, form, required } from '@angular/forms/signals';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../../../defaults/kawai-defaults';
import { expectNoAxeViolations } from '../../../testing/axe';
import { NumberStepperComponent } from './number-stepper.component';

/**
 * A local level under the app level, plus instances with and without label options. The local
 * level also sets the shared `label` key, which every component key beats.
 */
@Component({
  imports: [NumberStepperComponent],
  providers: [
    provideKawaiDefaults({
      label: { align: 'center', truncate: true },
      numberStepper: { label: { truncate: false } },
    }),
  ],
  template: `
    <kawai-number-stepper
      id="plain"
      label="Quantity"
      [value]="value()"
      [minValue]="0"
      [maxValue]="5"
      (valueChange)="value.set($event)"
    />
    <kawai-number-stepper
      id="own"
      [label]="{ text: 'Count', align: 'center', position: 'start' }"
      increaseLabel="More {label}"
      [value]="5"
      [minValue]="0"
      [maxValue]="5"
    />
  `,
})
class HostComponent {
  readonly value = signal<number | null>(2);
}

describe('NumberStepperComponent', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});
  let fixture: ComponentFixture<HostComponent>;

  function stepper(id: string): HTMLElement {
    const element = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${id}`);
    if (!element) throw new Error(`#${id} not rendered`);
    return element;
  }
  function label(id: string): HTMLElement {
    const element = stepper(id).querySelector<HTMLElement>('.label');
    if (!element) throw new Error(`#${id} .label not rendered`);
    return element;
  }

  beforeEach(async () => {
    appDefaults.set({ numberStepper: { label: { align: 'end' } } });
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults(appDefaults)] });
    fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
  });

  it('resolves label options through app and local levels', () => {
    expect(label('plain').textContent.trim()).toBe('Quantity');
    expect(label('plain').style.textAlign).toBe('end'); // app level
    expect(label('plain').classList).not.toContain('kawai-label-truncate'); // local level
  });

  it('lets the component key beat the shared label key, even from a farther level', async () => {
    // App-level `numberStepper.label` wins over the local level's shared `label`.
    expect(label('plain').style.textAlign).toBe('end');
    appDefaults.set({});
    await fixture.whenStable();
    expect(label('plain').style.textAlign).toBe('center'); // shared key, once nothing beats it
  });

  it('lets the instance label options win', () => {
    expect(label('own').style.textAlign).toBe('center');
  });

  it('puts the label on top by default and beside the field with position start', () => {
    expect(stepper('plain').classList).not.toContain('label-start');
    expect(stepper('own').classList).toContain('label-start');
  });

  it('follows a signal default live', async () => {
    appDefaults.set({});
    await fixture.whenStable();
    expect(label('plain').style.textAlign).toBe('center'); // next in the chain: the shared key
  });

  it('names the buttons from the label text and steps the value', async () => {
    const [decrease, increase] = Array.from(stepper('plain').querySelectorAll('button'));
    expect(decrease.getAttribute('aria-label')).toBe('Decrease Quantity');
    increase.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe(3);
  });

  it('names the buttons from translated templates, nearest level first', async () => {
    appDefaults.set({
      numberStepper: { decreaseLabel: '{label} verringern', increaseLabel: '{label} erhöhen' },
    });
    await fixture.whenStable();
    const names = (id: string): (string | null)[] =>
      Array.from(stepper(id).querySelectorAll('button')).map((button) =>
        button.getAttribute('aria-label'),
      );
    expect(names('plain')).toEqual(['Quantity verringern', 'Quantity erhöhen']); // app level
    expect(names('own')).toEqual(['Count verringern', 'More Count']); // instance wins
  });

  it('has no axe violations', async () => {
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });

  it('marks the button at a bound aria-disabled', () => {
    const increase = stepper('own').querySelectorAll('button')[1];
    expect(increase.getAttribute('aria-disabled')).toBe('true');
  });
});

@Component({
  imports: [NumberStepperComponent],
  template: `
    <kawai-number-stepper
      label="Guests"
      [value]="value"
      [minValue]="0"
      [maxValue]="9"
      [disabled]="disabled()"
      (valueChange)="value = $event"
    />
  `,
})
class DisabledStepperComponent {
  value: number | null = 3;
  readonly disabled = signal<boolean>(true);
}

describe('NumberStepperComponent disabled', () => {
  it('keeps the field and buttons focusable, but nothing changes the value', async () => {
    const fixture = TestBed.createComponent(DisabledStepperComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const field = root.querySelector<HTMLInputElement>('input');
    const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('button'));
    if (!field || buttons.length !== 2) throw new Error('stepper not rendered');
    const [decrease, increase] = buttons;

    expect(field.readOnly).toBe(true);
    expect(field.disabled).toBe(false);
    expect(field.getAttribute('aria-disabled')).toBe('true');
    expect(decrease.getAttribute('aria-disabled')).toBe('true');
    expect(increase.getAttribute('aria-disabled')).toBe('true');

    increase.click();
    field.value = '5';
    field.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(fixture.componentInstance.value).toBe(3);
    await expectNoAxeViolations(root);

    fixture.componentInstance.disabled.set(false);
    await fixture.whenStable();
    increase.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.value).toBe(4);
    expect(field.readOnly).toBe(false);
    expect(field.hasAttribute('aria-disabled')).toBe(false);
  });
});

describe('NumberStepperComponent in forms', () => {
  function parts(root: HTMLElement): {
    field: HTMLInputElement;
    decrease: HTMLButtonElement;
    increase: HTMLButtonElement;
  } {
    const field = root.querySelector<HTMLInputElement>('kawai-number-stepper input');
    const buttons = Array.from(
      root.querySelectorAll<HTMLButtonElement>('kawai-number-stepper button'),
    );
    if (!field || buttons.length !== 2) throw new Error('stepper not rendered');
    const [decrease, increase] = buttons;
    return { field, decrease, increase };
  }
  function type(field: HTMLInputElement, text: string): void {
    field.value = text;
    field.dispatchEvent(new Event('input'));
  }

  it('starts empty without a value; − and + start at minValue, and clearing sets null', async () => {
    @Component({
      imports: [NumberStepperComponent],
      template: `<kawai-number-stepper
        label="Rooms"
        [minValue]="1"
        [maxValue]="4"
        [(value)]="rooms"
      />`,
    })
    class EmptyComponent {
      readonly rooms = signal<number | null>(null);
    }
    const fixture = TestBed.createComponent(EmptyComponent);
    await fixture.whenStable();
    const { field, decrease, increase } = parts(fixture.nativeElement as HTMLElement);
    expect(field.value).toBe('');
    expect(decrease.getAttribute('aria-disabled')).toBe('false'); // no bound without a value

    increase.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.rooms()).toBe(1);

    type(field, '');
    await fixture.whenStable();
    expect(fixture.componentInstance.rooms()).toBeNull();
    decrease.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.rooms()).toBe(1);
  });

  it('works with a reactive FormControl: value, changes, disabled and touched', async () => {
    @Component({
      imports: [NumberStepperComponent, ReactiveFormsModule],
      template: `<kawai-number-stepper
          label="Seats"
          [minValue]="0"
          [maxValue]="9"
          [formControl]="seats"
        /><button id="after">After</button>`,
    })
    class ReactiveComponent {
      readonly seats = new FormControl<number | null>(4);
    }
    const fixture = TestBed.createComponent(ReactiveComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const { field, increase } = parts(root);
    const control = fixture.componentInstance.seats;
    expect(field.value).toBe('4');

    increase.click();
    expect(control.value).toBe(5);
    control.setValue(7);
    await fixture.whenStable();
    expect(field.value).toBe('7');
    control.setValue(null);
    await fixture.whenStable();
    expect(field.value).toBe('');

    expect(control.touched).toBe(false);
    field.focus();
    increase.focus(); // inside the control: not touched yet
    expect(control.touched).toBe(false);
    root.querySelector<HTMLButtonElement>('#after')?.focus();
    expect(control.touched).toBe(true);

    control.disable();
    await fixture.whenStable();
    expect(field.readOnly).toBe(true);
    increase.click();
    expect(control.value).toBeNull();
  });

  it('works with ngModel', async () => {
    @Component({
      imports: [NumberStepperComponent, FormsModule],
      template: `<kawai-number-stepper
        label="Nights"
        [minValue]="1"
        [maxValue]="14"
        [(ngModel)]="nights"
      />`,
    })
    class NgModelComponent {
      nights: number | null = 3;
    }
    const fixture = TestBed.createComponent(NgModelComponent);
    await fixture.whenStable();
    const { field, increase } = parts(fixture.nativeElement as HTMLElement);
    expect(field.value).toBe('3');
    increase.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.nights).toBe(4);
  });

  it('works with Signal Forms [formField], which also sets disabled from the schema', async () => {
    @Component({
      imports: [NumberStepperComponent, FormField],
      template: `<kawai-number-stepper
        label="Guests"
        [minValue]="0"
        [maxValue]="8"
        [formField]="booking.guests"
      />`,
    })
    class SignalFormComponent {
      readonly locked = signal<boolean>(false);
      readonly model = signal<{ guests: number | null }>({ guests: 2 });
      readonly booking = form(this.model, (path) => {
        required(path.guests);
        disabled(path.guests, { when: () => this.locked() });
      });
    }
    const fixture = TestBed.createComponent(SignalFormComponent);
    await fixture.whenStable();
    const { field, increase } = parts(fixture.nativeElement as HTMLElement);
    const app = fixture.componentInstance;
    expect(field.value).toBe('2');

    increase.click();
    await fixture.whenStable();
    expect(app.model().guests).toBe(3);

    type(field, '');
    await fixture.whenStable();
    expect(app.model().guests).toBeNull();
    expect(app.booking.guests().valid()).toBe(false);

    app.model.set({ guests: 6 });
    await fixture.whenStable();
    expect(field.value).toBe('6');

    app.locked.set(true);
    await fixture.whenStable();
    expect(field.readOnly).toBe(true);
    increase.click();
    await fixture.whenStable();
    expect(app.model().guests).toBe(6);
  });
});
