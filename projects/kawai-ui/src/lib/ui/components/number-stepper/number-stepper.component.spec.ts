import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormField, disabled, form, max, min, readonly, required } from '@angular/forms/signals';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../../../defaults/kawai-defaults';
import { expectNoAxeViolations } from '../../../testing/axe';
import { recordHaptics } from '../../../testing/haptics';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import { KawaiNumberStepperComponent } from './number-stepper.component';

/**
 * A local level under the app level, plus instances with and without label options. The local
 * level also sets the shared `label` key, which every component key beats.
 */
@Component({
  template: `
    <kawai-number-stepper
      id="plain"
      label="Quantity"
      [value]="value()"
      [min]="0"
      [max]="5"
      (valueChange)="value.set($event)"
    />
    <kawai-number-stepper
      id="own"
      [label]="{ text: 'Count', align: 'center', position: 'start' }"
      [strings]="{ increase: 'More {label}' }"
      [value]="5"
      [min]="0"
      [max]="5"
    />
  `,
  imports: [KawaiNumberStepperComponent],
  providers: [
    provideKawaiDefaults({
      label: { align: 'center', truncate: true },
      numberStepper: { label: { truncate: false } },
    }),
  ],
})
class HostComponent {
  readonly value = signal<number | null>(2);
}

describe('KawaiNumberStepperComponent', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});
  let fixture: ComponentFixture<HostComponent>;

  function stepper(id: string): HTMLElement {
    const element = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${id}`);
    if (!element) {
      throw new Error(`#${id} not rendered`);
    }
    return element;
  }
  function label(id: string): HTMLElement {
    const element = stepper(id).querySelector<HTMLElement>('.label');
    if (!element) {
      throw new Error(`#${id} .label not rendered`);
    }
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
      numberStepper: { strings: { decrease: '{label} verringern', increase: '{label} erhöhen' } },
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
  template: `
    <kawai-number-stepper
      label="Guests"
      [value]="value"
      [min]="0"
      [max]="9"
      [disabled]="disabled()"
      (valueChange)="value = $event"
    />
  `,
  imports: [KawaiNumberStepperComponent],
})
class DisabledStepperComponent {
  value: number | null = 3;
  readonly disabled = signal<boolean>(true);
}

describe('KawaiNumberStepperComponent disabled', () => {
  it('keeps the field and buttons focusable, but nothing changes the value', async () => {
    const fixture = TestBed.createComponent(DisabledStepperComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const field = root.querySelector<HTMLInputElement>('input');
    const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('button'));
    if (!field || buttons.length !== 2) {
      throw new Error('stepper not rendered');
    }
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

describe('KawaiNumberStepperComponent in forms', () => {
  function parts(root: HTMLElement): {
    field: HTMLInputElement;
    decrease: HTMLButtonElement;
    increase: HTMLButtonElement;
  } {
    const field = root.querySelector<HTMLInputElement>('kawai-number-stepper input');
    const buttons = Array.from(
      root.querySelectorAll<HTMLButtonElement>('kawai-number-stepper button'),
    );
    if (!field || buttons.length !== 2) {
      throw new Error('stepper not rendered');
    }
    const [decrease, increase] = buttons;
    return { field: field, decrease: decrease, increase: increase };
  }
  function type(params: { field: HTMLInputElement; text: string }): void {
    const { field, text } = params;

    field.value = text;
    field.dispatchEvent(new Event('input'));
  }

  it('starts empty without a value; − and + start at 0 within the limits; clearing sets null', async () => {
    @Component({
      template: `<kawai-number-stepper label="Rooms" [min]="1" [max]="4" [(value)]="rooms" />`,
      imports: [KawaiNumberStepperComponent],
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

    type({ field: field, text: '' });
    await fixture.whenStable();
    expect(fixture.componentInstance.rooms()).toBeNull();
    decrease.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.rooms()).toBe(1);
  });

  it('works with a reactive FormControl: value, changes, disabled and touched', async () => {
    @Component({
      template: `<kawai-number-stepper
          label="Seats"
          [min]="0"
          [max]="9"
          [formControl]="seats"
          (valueChange)="changes.push($event)"
        /><button id="after">After</button>`,
      imports: [KawaiNumberStepperComponent, ReactiveFormsModule],
    })
    class ReactiveComponent {
      readonly seats = new FormControl<number | null>(4);
      readonly changes: (number | null)[] = [];
    }
    const fixture = TestBed.createComponent(ReactiveComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const { field, increase } = parts(root);
    const control = fixture.componentInstance.seats;
    expect(field.value).toBe('4');

    expect(control.touched).toBe(false);
    field.focus();
    increase.focus(); // inside the control: not touched yet
    expect(control.touched).toBe(false);
    root.querySelector<HTMLButtonElement>('#after')?.focus();
    expect(control.touched).toBe(true);

    increase.click();
    expect(control.value).toBe(5);
    control.setValue(7);
    await fixture.whenStable();
    expect(field.value).toBe('7');
    control.setValue(null);
    await fixture.whenStable();
    expect(field.value).toBe('');
    // Only the user's change emits; the form's own writes don't.
    expect(fixture.componentInstance.changes).toEqual([5]);

    control.disable();
    await fixture.whenStable();
    expect(field.readOnly).toBe(true);
    increase.click();
    expect(control.value).toBeNull();
  });

  it('works with ngModel', async () => {
    @Component({
      template: `<kawai-number-stepper label="Nights" [min]="1" [max]="14" [(ngModel)]="nights" />`,
      imports: [KawaiNumberStepperComponent, FormsModule],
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
      template: `<kawai-number-stepper label="Guests" [formField]="booking.guests" /><button
          id="after"
        >
          After
        </button>`,
      imports: [KawaiNumberStepperComponent, FormField],
    })
    class SignalFormComponent {
      readonly locked = signal<boolean>(false);
      readonly model = signal<{ guests: number | null }>({ guests: 2 });
      readonly booking = form(this.model, (path) => {
        required(path.guests);
        min(path.guests, 0);
        max(path.guests, 8);
        disabled(path.guests, { when: () => this.locked() });
      });
    }
    const fixture = TestBed.createComponent(SignalFormComponent);
    await fixture.whenStable();
    const { field, increase } = parts(fixture.nativeElement as HTMLElement);
    const app = fixture.componentInstance;
    expect(field.value).toBe('2');

    type({ field: field, text: '' });
    await fixture.whenStable();
    expect(app.model().guests).toBeNull();
    expect(app.booking.guests().valid()).toBe(false);
    // The schema's state reaches the field; "invalid" only once touched.
    expect(field.required).toBe(true);
    expect(field.hasAttribute('aria-invalid')).toBe(false);
    expect(field.getAttribute('min')).toBe('0');
    expect(field.getAttribute('max')).toBe('8');

    expect(app.booking.guests().touched()).toBe(false);
    field.focus();
    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('#after')?.focus();
    expect(app.booking.guests().touched()).toBe(true);
    await fixture.whenStable();
    expect(field.getAttribute('aria-invalid')).toBe('true');

    increase.click();
    await fixture.whenStable();
    expect(app.model().guests).toBe(0);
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

describe('KawaiNumberStepperComponent limits and state', () => {
  function parts(root: HTMLElement): {
    field: HTMLInputElement;
    decrease: HTMLButtonElement;
    increase: HTMLButtonElement;
  } {
    const field = root.querySelector<HTMLInputElement>('kawai-number-stepper input');
    const buttons = Array.from(
      root.querySelectorAll<HTMLButtonElement>('kawai-number-stepper button'),
    );
    if (!field || buttons.length !== 2) {
      throw new Error('stepper not rendered');
    }
    const [decrease, increase] = buttons;
    return { field: field, decrease: decrease, increase: increase };
  }

  @Component({
    template: `<kawai-number-stepper
      label="Offset"
      [min]="lower()"
      [max]="upper()"
      [readonly]="locked()"
      [(value)]="offset"
    />`,
    imports: [KawaiNumberStepperComponent],
  })
  class LimitsComponent {
    readonly lower = signal<number | undefined>(undefined);
    readonly upper = signal<number | undefined>(undefined);
    readonly locked = signal<boolean>(false);
    readonly offset = signal<number | null>(null);
  }

  it('is unbounded without limits, and starts at 0', async () => {
    const fixture = TestBed.createComponent(LimitsComponent);
    await fixture.whenStable();
    const { field, decrease } = parts(fixture.nativeElement as HTMLElement);
    expect(field.hasAttribute('min')).toBe(false);
    decrease.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.offset()).toBe(0);
    decrease.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.offset()).toBe(-1);
  });

  it('steps a value outside the limits, or not whole, to the nearest one inside', async () => {
    const fixture = TestBed.createComponent(LimitsComponent);
    const app = fixture.componentInstance;
    app.lower.set(0);
    app.upper.set(9);
    app.offset.set(50); // a form wrote it
    await fixture.whenStable();
    const { decrease, increase } = parts(fixture.nativeElement as HTMLElement);
    expect(increase.getAttribute('aria-disabled')).toBe('true');
    increase.click();
    await fixture.whenStable();
    expect(app.offset()).toBe(50); // + does nothing at the top
    decrease.click();
    await fixture.whenStable();
    expect(app.offset()).toBe(9);

    app.offset.set(2.5);
    await fixture.whenStable();
    increase.click();
    await fixture.whenStable();
    expect(app.offset()).toBe(3);

    // With no value, − and + start at 0, or the nearest limit when 0 is outside them.
    app.lower.set(5);
    app.offset.set(null);
    await fixture.whenStable();
    decrease.click();
    await fixture.whenStable();
    expect(app.offset()).toBe(5);
  });

  it('shows value again after a native form reset', async () => {
    @Component({
      template: `<form><kawai-number-stepper label="Guests" [(value)]="guests" /></form>`,
      imports: [KawaiNumberStepperComponent],
    })
    class ResetComponent {
      readonly guests = signal<number | null>(4);
    }
    const fixture = TestBed.createComponent(ResetComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const form = root.querySelector('form');
    if (!form) {
      throw new Error('form not rendered');
    }
    const { field } = parts(root);
    field.value = '7'; // shown, but not committed
    form.reset();
    expect(field.value).toBe('4');
  });

  it('is read-only with readonly, without looking disabled', async () => {
    const fixture = TestBed.createComponent(LimitsComponent);
    const app = fixture.componentInstance;
    app.locked.set(true);
    app.offset.set(4);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const { field, increase } = parts(root);
    expect(field.readOnly).toBe(true);
    expect(field.hasAttribute('aria-disabled')).toBe(false);
    expect(root.querySelector('kawai-number-stepper')?.classList).not.toContain('disabled');
    expect(increase.getAttribute('aria-disabled')).toBe('true');
    increase.click();
    await fixture.whenStable();
    expect(app.offset()).toBe(4);
    await expectNoAxeViolations(root);
  });

  it('hands aria-describedby to the field, and warns about ARIA left on the host', async () => {
    @Component({
      template: `
        <kawai-number-stepper id="input" label="Seats" aria-describedby="seats-hint" [value]="1" />
        <kawai-number-stepper id="attr" label="Rooms" [attr.aria-describedby]="'rooms-hint'" />
        <p id="seats-hint">Up to 9</p>
        <p id="rooms-hint">Up to 4</p>
      `,
      imports: [KawaiNumberStepperComponent],
    })
    class DescribedComponent {}
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(DescribedComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const host = root.querySelector('#input');
    expect(host?.hasAttribute('aria-describedby')).toBe(false);
    expect(host?.querySelector('input')?.getAttribute('aria-describedby')).toBe('seats-hint');
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('`[aria-describedby]`'));
    warn.mockRestore();
  });

  it('says "invalid" from a reactive form once touched, and at once when bound by hand', async () => {
    @Component({
      template: `<kawai-number-stepper id="form" label="Seats" [formControl]="seats" />
        <kawai-number-stepper id="hand" label="Rooms" invalid />
        <button id="after">After</button>`,
      imports: [KawaiNumberStepperComponent, ReactiveFormsModule],
    })
    class InvalidComponent {
      // eslint-disable-next-line @typescript-eslint/unbound-method
      readonly seats = new FormControl<number | null>(null, Validators.required);
    }
    const fixture = TestBed.createComponent(InvalidComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const form = root.querySelector<HTMLInputElement>('#form input');
    const hand = root.querySelector<HTMLInputElement>('#hand input');
    if (!form || !hand) {
      throw new Error('steppers not rendered');
    }
    expect(form.required).toBe(true);
    expect(form.hasAttribute('aria-invalid')).toBe(false);
    expect(hand.getAttribute('aria-invalid')).toBe('true'); // `touched` left out: heard at once

    form.focus();
    root.querySelector<HTMLButtonElement>('#after')?.focus();
    await fixture.whenStable();
    expect(form.getAttribute('aria-invalid')).toBe('true');
  });

  it('is touched by a click of − or + while focus is outside, as on macOS Safari', async () => {
    @Component({
      template: `<kawai-number-stepper label="Seats" (touch)="touches = touches + 1" />`,
      imports: [KawaiNumberStepperComponent],
    })
    class ClickComponent {
      touches = 0;
    }
    const fixture = TestBed.createComponent(ClickComponent);
    await fixture.whenStable();
    const { field, increase } = parts(fixture.nativeElement as HTMLElement);
    increase.click(); // jsdom, like Safari, doesn't focus a clicked button
    expect(fixture.componentInstance.touches).toBe(1);
    field.focus();
    increase.click(); // focus is inside: touched only once it leaves
    expect(fixture.componentInstance.touches).toBe(1);
  });

  it('focuses its field from Signal Forms focusBoundControl()', async () => {
    @Component({
      template: `<kawai-number-stepper label="Guests" [formField]="booking.guests" />`,
      imports: [KawaiNumberStepperComponent, FormField],
    })
    class FocusComponent {
      readonly model = signal<{ guests: number | null }>({ guests: null });
      readonly booking = form(this.model, (path) => {
        readonly(path.guests);
      });
    }
    const fixture = TestBed.createComponent(FocusComponent);
    await fixture.whenStable();
    const { field } = parts(fixture.nativeElement as HTMLElement);
    expect(field.readOnly).toBe(true); // the schema's readonly()
    fixture.componentInstance.booking.guests().focusBoundControl();
    expect(document.activeElement).toBe(field);
  });
});

@Component({
  template: `
    <kawai-number-stepper label="Seats" [motion]="motion()" [(value)]="value" />
    <kawai-number-stepper id="subtle" label="Rooms" [value]="1" />
  `,
  imports: [KawaiNumberStepperComponent],
})
class RollHostComponent {
  readonly value = signal<number | null>(2);
  readonly motion = signal<KawaiMotion>('expressive');
}

describe("KawaiNumberStepperComponent with motion 'expressive'", () => {
  let fixture: ComponentFixture<RollHostComponent>;
  let reducedMotion: boolean;

  function roll(root: ParentNode = fixture.nativeElement as HTMLElement): HTMLElement | null {
    return root.querySelector<HTMLElement>('.roll');
  }
  /** The numbers a roll shows: the old one, then the new one. */
  function rolled(): string[] {
    return Array.from(roll()?.children ?? [], (part) => part.textContent.trim());
  }

  beforeEach(async () => {
    reducedMotion = false;
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: (query: string): { matches: boolean } => ({
        matches: query.includes('reduce') && reducedMotion,
      }),
    });
    fixture = TestBed.createComponent(RollHostComponent);
    await fixture.whenStable();
  });

  afterEach(() => {
    Reflect.deleteProperty(window, 'matchMedia');
  });

  it('rolls the old value out and the new one in after − and +, as a picture only', async () => {
    const root = fixture.nativeElement as HTMLElement;
    const [decrease, increase] = Array.from(root.querySelectorAll('button'));

    increase.click();
    await fixture.whenStable();
    expect(roll()?.classList).toContain('up');
    expect(roll()?.getAttribute('aria-hidden')).toBe('true');
    expect(rolled()).toEqual(['2', '3']);
    expect(root.querySelector('kawai-number-stepper')?.classList).toContain('rolling');

    decrease.click();
    await fixture.whenStable();
    expect(roll()?.classList).not.toContain('up');

    roll()?.dispatchEvent(new Event('animationend', { bubbles: true }));
    await fixture.whenStable();
    expect(roll()).toBeNull();
    expect(root.querySelector('kawai-number-stepper')?.classList).not.toContain('rolling');
  });

  it('rolls after an arrow key, but not while the user types', async () => {
    const field = (fixture.nativeElement as HTMLElement).querySelector('input');
    if (!field) {
      throw new Error('input not rendered');
    }

    field.value = '7';
    field.dispatchEvent(new KeyboardEvent('keydown', { key: '7' }));
    field.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe(7);
    expect(roll()).toBeNull();

    field.value = '8';
    field.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp' }));
    field.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(rolled()).toEqual(['7', '8']);
  });

  it('ends the roll when it is cancelled, or the value or motion changes from outside', async () => {
    const increase = (fixture.nativeElement as HTMLElement).querySelectorAll('button')[1];

    increase.click();
    await fixture.whenStable();
    roll()?.dispatchEvent(new Event('animationcancel', { bubbles: true }));
    await fixture.whenStable();
    expect(roll()).toBeNull();

    // A form reset mid-roll shows the new value, not the roll's.
    increase.click();
    await fixture.whenStable();
    fixture.componentInstance.value.set(0);
    await fixture.whenStable();
    expect(roll()).toBeNull();

    // A roll that stops showing doesn't come back with `expressive`.
    increase.click();
    await fixture.whenStable();
    fixture.componentInstance.motion.set('subtle');
    await fixture.whenStable();
    fixture.componentInstance.motion.set('expressive');
    await fixture.whenStable();
    expect(roll()).toBeNull();
  });

  it('ends the roll at once when app CSS turns its animation off', async () => {
    // jsdom has no Web Animations API: here the overlay has it, with nothing running.
    Object.defineProperty(Element.prototype, 'getAnimations', {
      configurable: true,
      value: (): Animation[] => [],
    });
    try {
      (fixture.nativeElement as HTMLElement).querySelectorAll('button')[1].click();
      await fixture.whenStable();
      expect(roll()).toBeNull();
      expect(fixture.componentInstance.value()).toBe(3);
    } finally {
      Reflect.deleteProperty(Element.prototype, 'getAnimations');
    }
  });

  it("doesn't roll under reduced motion, nor with another motion level", async () => {
    reducedMotion = true;
    const root = fixture.nativeElement as HTMLElement;
    root.querySelectorAll('button')[1].click();
    await fixture.whenStable();
    expect(roll()).toBeNull();

    reducedMotion = false;
    const subtle = root.querySelector('#subtle');
    subtle?.querySelectorAll('button')[1].click();
    await fixture.whenStable();
    expect(subtle ? roll(subtle) : null).toBeNull();
  });
});

describe('KawaiNumberStepperComponent looks', () => {
  @Component({
    template: `
      <kawai-number-stepper id="glass" look="glass" label="Guests" />
      <kawai-number-stepper id="plain" label="Guests" />
    `,
    imports: [KawaiNumberStepperComponent],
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
              numberStepper: {
                primary: {
                  button: { shadow: '0 0 4px red', hover: { shadow: '0 0 8px red' } },
                },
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
    expect(style({ id: 'glass', name: '--_kawai-number-stepper-variant-background' })).toBe(
      'var(--kawai-sys-color-glass)',
    );
    expect(style({ id: 'glass', name: '--_kawai-number-stepper-variant-backdrop-filter' })).toBe(
      'var(--kawai-sys-glass-backdrop-filter)',
    );
  });

  it('sets the looks a variant gives on the host, in every state', () => {
    expect(style({ id: 'plain', name: '--_kawai-number-stepper-variant-button-shadow' })).toBe(
      '0 0 4px red',
    );
    expect(
      style({ id: 'plain', name: '--_kawai-number-stepper-variant-button-shadow-hover' }),
    ).toBe('0 0 8px red');
    expect(
      style({ id: 'plain', name: '--_kawai-number-stepper-variant-button-shadow-disabled' }),
    ).toBe('none'); // a distinct state
    expect(
      style({ id: 'plain', name: '--_kawai-number-stepper-variant-button-backdrop-filter' }),
    ).toBe(''); // never set
  });
});

describe('KawaiNumberStepperComponent haptics', () => {
  @Component({
    template: `<kawai-number-stepper
      label="Rooms"
      [min]="1"
      [max]="4"
      [readonly]="readonly()"
      [(value)]="rooms"
      (touch)="touched()"
    />`,
    imports: [KawaiNumberStepperComponent],
  })
  class HapticsComponent {
    readonly rooms = signal<number | null>(2);
    readonly readonly = signal<boolean>(false);
    touched = (): void => undefined;
  }

  let fixture: ComponentFixture<HapticsComponent>;
  let played: string[];

  function button(name: 'decrease' | 'increase'): HTMLButtonElement {
    const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll('button');
    return buttons[name === 'decrease' ? 0 : 1];
  }
  /** What the browser does to the field: an arrow key steps it, typing writes it. */
  async function edit(params: { text: string; arrowKey?: string }): Promise<void> {
    const { text, arrowKey } = params;

    const field = (fixture.nativeElement as HTMLElement).querySelector('input');
    if (!field) {
      throw new Error('field not rendered');
    }
    if (arrowKey) {
      field.dispatchEvent(new KeyboardEvent('keydown', { key: arrowKey, bubbles: true }));
    }
    field.value = text;
    field.dispatchEvent(new Event('input'));
    await fixture.whenStable();
  }

  beforeEach(async () => {
    const recorded = recordHaptics();
    played = recorded.played;
    TestBed.configureTestingModule({
      providers: [provideKawaiDefaults({ haptics: recorded.haptics })],
    });
    fixture = TestBed.createComponent(HapticsComponent);
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('plays step for − and +, limit for the one that lands on min or max, nothing past it', async () => {
    for (const name of ['increase', 'increase', 'increase'] as const) {
      button(name).click();
      await fixture.whenStable();
    }
    expect(played).toEqual(['step', 'limit']); // 3, 4, and no further

    fixture.componentInstance.rooms.set(2);
    await fixture.whenStable();
    button('decrease').click();
    expect(played).toEqual(['step', 'limit', 'limit']);
  });

  it('comes after touch, which a click that focuses nothing emits', () => {
    fixture.componentInstance.touched = (): void => {
      played.push('touch');
    };
    button('increase').click();
    expect(played).toEqual(['touch', 'step']);
  });

  it('plays for the arrow keys, never for typing, code or while read-only', async () => {
    await edit({ text: '3', arrowKey: 'ArrowUp' });
    await edit({ text: '4', arrowKey: 'ArrowUp' });
    expect(played).toEqual(['step', 'limit']);

    await edit({ text: '2' });
    await edit({ text: '1' });
    await edit({ text: '' });
    fixture.componentInstance.rooms.set(3);
    fixture.componentInstance.readonly.set(true);
    await fixture.whenStable();
    button('increase').click();
    expect(fixture.componentInstance.rooms()).toBe(3);
    expect(played).toEqual(['step', 'limit']);
  });
});
