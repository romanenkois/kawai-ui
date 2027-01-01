import { Component, computed, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormField, disabled, form, readonly, required } from '@angular/forms/signals';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../../../defaults/kawai-defaults';
import { expectNoAxeViolations } from '../../../testing/axe';
import { recordHaptics } from '../../../testing/haptics';
import { KawaiCheckboxMarkDirective } from './checkbox-templates.directive';
import { KawaiCheckboxComponent } from './checkbox.component';

/** The parts of the first checkbox under `root`. */
function parts(params: { root: HTMLElement; selector?: string }): {
  host: HTMLElement;
  input: HTMLInputElement;
  label: HTMLLabelElement;
} {
  const { root, selector = 'kawai-checkbox' } = params;

  const host = root.querySelector<HTMLElement>(selector);
  const input = host?.querySelector<HTMLInputElement>('input');
  const label = host?.querySelector<HTMLLabelElement>('label');
  if (!host || !input || !label) {
    throw new Error(`${selector} not rendered`);
  }
  return { host: host, input: input, label: label };
}

/** The text of every element the checkbox is described by, in order. */
function descriptions(input: HTMLInputElement): string[] {
  const ids = input.getAttribute('aria-describedby')?.split(' ') ?? [];
  return ids.map((id) => document.getElementById(id)?.textContent.trim() ?? `#${id} missing`);
}

function press(params: { input: HTMLInputElement; key: string; repeat?: boolean }): KeyboardEvent {
  const { input, key, repeat = false } = params;

  const event = new KeyboardEvent('keydown', {
    key: key,
    repeat: repeat,
    bubbles: true,
    cancelable: true,
  });
  input.dispatchEvent(event);
  return event;
}

/** A local level under the app level, plus instances with and without options. */
@Component({
  template: `
    <kawai-checkbox id="plain" label="Clouds" [readonly]="readonly()" />
    <kawai-checkbox
      id="own"
      [readonly]="readonly()"
      [label]="{ text: 'Grid', align: 'center', position: 'start' }"
      readonlyStyle="locked"
      [value]="true"
    />
  `,
  imports: [KawaiCheckboxComponent],
  providers: [
    provideKawaiDefaults({
      label: { align: 'center' },
      checkbox: { label: { truncate: false } },
    }),
  ],
})
class HostComponent {
  readonly readonly = signal<boolean>(false);
}

describe('KawaiCheckboxComponent', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});
  let fixture: ComponentFixture<HostComponent>;

  function find(id: string): ReturnType<typeof parts> {
    return parts({ root: fixture.nativeElement as HTMLElement, selector: `#${id}` });
  }

  beforeEach(async () => {
    appDefaults.set({ checkbox: { label: { align: 'end' }, readonlyStyle: 'hollow' } });
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults(appDefaults)] });
    fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
  });

  it('resolves label options through app and local levels, and lets the instance win', () => {
    const { label } = find('plain');
    expect(label.textContent.trim()).toBe('Clouds');
    expect(label.style.textAlign).toBe('end'); // app level
    expect(label.classList).not.toContain('kawai-label-truncate'); // local level
    expect(find('own').label.style.textAlign).toBe('center');
  });

  it('lets the component key beat the shared label key, even from a farther level', async () => {
    expect(find('plain').label.style.textAlign).toBe('end');
    appDefaults.set({});
    await fixture.whenStable();
    expect(find('plain').label.style.textAlign).toBe('center'); // shared key, once nothing beats it
  });

  it('puts the label after the box by default, and follows a shared position', async () => {
    expect(find('plain').host.classList).toContain('label-end');
    expect(find('own').host.classList).toContain('label-start');
    expect(find('own').host.classList).not.toContain('label-end');

    appDefaults.set({ label: { position: 'start' } });
    await fixture.whenStable();
    expect(find('plain').host.classList).toContain('label-start');

    // Its own key beats the shared one.
    appDefaults.set({ label: { position: 'start' }, checkbox: { label: { position: 'end' } } });
    await fixture.whenStable();
    expect(find('plain').host.classList).toContain('label-end');

    // No box border to put it in: on top.
    appDefaults.set({ label: { position: 'border' } });
    await fixture.whenStable();
    expect(find('plain').host.className).not.toMatch(/label-(start|end)/);

    appDefaults.set({ label: { position: 'hidden' } });
    await fixture.whenStable();
    expect(find('plain').label.classList).toContain('kawai-label-hidden');
  });

  it('resolves readonlyStyle through the chain, live', async () => {
    fixture.componentInstance.readonly.set(true);
    await fixture.whenStable();
    expect(find('plain').host.classList).toContain('hollow'); // app level
    expect(find('own').host.classList).not.toContain('hollow'); // the instance's `locked`
    appDefaults.set({});
    await fixture.whenStable();
    expect(find('plain').host.classList).not.toContain('hollow'); // library `locked`
  });

  it('is a native checkbox named by its label, its drawing hidden from screen readers', () => {
    const { host, input, label } = find('plain');
    expect(input.type).toBe('checkbox');
    expect(input.hasAttribute('role')).toBe(false);
    expect(input.hasAttribute('aria-checked')).toBe(false);
    expect(label.htmlFor).toBe(input.id);
    expect(host.querySelector('.box')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('has no axe violations', async () => {
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });
});

@Component({
  template: `
    <form (submit)="submits = submits + 1; $event.preventDefault()">
      <kawai-checkbox
        label="Clouds"
        [disabled]="disabled()"
        [readonly]="locked()"
        [(value)]="on"
        [(indeterminate)]="mixed"
        (valueChange)="changes.push($event)"
      />
    </form>
  `,
  imports: [KawaiCheckboxComponent],
})
class ToggleComponent {
  readonly on = signal<boolean>(false);
  readonly mixed = signal<boolean>(false);
  readonly disabled = signal<boolean>(false);
  readonly locked = signal<boolean>(false);
  readonly changes: boolean[] = [];
  submits = 0;
}

describe('KawaiCheckboxComponent toggling', () => {
  let fixture: ComponentFixture<ToggleComponent>;
  let app: ToggleComponent;

  function find(): ReturnType<typeof parts> {
    return parts({ root: fixture.nativeElement as HTMLElement });
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(ToggleComponent);
    app = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('toggles on a click of the checkbox or its label, and emits', async () => {
    const { host, input, label } = find();
    expect(host.querySelector('.mark')).toBeNull();
    input.click();
    await fixture.whenStable();
    expect(app.on()).toBe(true);
    expect(input.checked).toBe(true);
    expect(host.classList).toContain('marked');
    expect(host.querySelector('.mark')).not.toBeNull();
    label.click();
    await fixture.whenStable();
    expect(app.on()).toBe(false);
    expect(app.changes).toEqual([true, false]);
  });

  it('toggles on Enter without submitting the form, and ignores held-down repeats', async () => {
    const { input } = find();
    const enter = press({ input: input, key: 'Enter' });
    press({ input: input, key: 'Enter', repeat: true });
    await fixture.whenStable();
    expect(enter.defaultPrevented).toBe(true);
    expect(app.on()).toBe(true);
    expect(app.submits).toBe(0);
  });

  it('shows a value set from outside without emitting', async () => {
    app.on.set(true);
    await fixture.whenStable();
    expect(find().input.checked).toBe(true);
    expect(app.changes).toEqual([]);
  });

  it('shows "some chosen" over the value, through the native property', async () => {
    const { host, input } = find();
    const path = (): string | null | undefined =>
      host.querySelector('.mark path')?.getAttribute('d');
    app.on.set(true);
    await fixture.whenStable();
    const check = path();
    app.mixed.set(true);
    await fixture.whenStable();
    expect(input.indeterminate).toBe(true);
    expect(input.checked).toBe(true);
    expect(input.hasAttribute('aria-checked')).toBe(false);
    expect(path()).not.toBe(check);
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });

  for (const under of [false, true]) {
    it(`clears a two-way "some chosen" on a click, and toggles the ${under} under it`, async () => {
      app.on.set(under);
      app.mixed.set(true);
      await fixture.whenStable();
      const { input } = find();
      input.click();
      await fixture.whenStable();
      expect(app.mixed()).toBe(false);
      expect(input.indeterminate).toBe(false);
      expect(app.on()).toBe(!under);
      expect(app.changes).toEqual([!under]);
    });
  }

  for (const state of ['disabled', 'locked'] as const) {
    it(`doesn't change while ${state}, and stays focusable`, async () => {
      const { input, label } = find();
      app.mixed.set(true);
      app[state].set(true);
      await fixture.whenStable();
      input.click();
      label.click();
      press({ input: input, key: 'Enter' });
      await fixture.whenStable();
      expect(app.on()).toBe(false);
      expect(app.mixed()).toBe(true);
      expect(input.checked).toBe(false);
      expect(input.indeterminate).toBe(true);
      expect(input.disabled).toBe(false);
      expect(input.getAttribute('aria-disabled')).toBe(state === 'disabled' ? 'true' : null);
      expect(input.getAttribute('aria-readonly')).toBe(state === 'locked' ? 'true' : null);
      input.focus();
      expect(document.activeElement).toBe(input);
      await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
    });
  }

  it('shows value again after a native form reset', async () => {
    const { input } = find();
    app.on.set(true);
    await fixture.whenStable();
    input.checked = false; // shown, but not committed
    (fixture.nativeElement as HTMLElement).querySelector('form')?.reset();
    expect(input.checked).toBe(true);
  });

  it('marks the mark as changed only after the first render', async () => {
    const { host } = find();
    expect(host.classList).not.toContain('mark-changed');
    app.on.set(true);
    await fixture.whenStable();
    expect(host.classList).toContain('mark-changed');
  });
});

interface Row {
  name: string;
  chosen: boolean;
  disabled: boolean;
}

/** The recipe of the docs: a box over a list, bound one way. */
@Component({
  template: `
    <kawai-checkbox
      label="All"
      [value]="all()"
      [indeterminate]="some()"
      (indeterminateChange)="cleared.push($event)"
      (valueChange)="chooseAll($event)"
    />
  `,
  imports: [KawaiCheckboxComponent],
})
class ListComponent {
  readonly rows = signal<Row[]>([
    { name: 'Ocean', chosen: true, disabled: false },
    { name: 'Desert', chosen: false, disabled: false },
    { name: 'Forest', chosen: false, disabled: true },
  ]);
  readonly choosable = computed<Row[]>(() => this.rows().filter((row) => !row.disabled));
  readonly all = computed<boolean>(
    () => this.choosable().length > 0 && this.choosable().every((row) => row.chosen),
  );
  readonly some = computed<boolean>(
    () => this.rows().some((row) => row.chosen) && !this.rows().every((row) => row.chosen),
  );
  readonly calls: boolean[] = [];
  readonly cleared: boolean[] = [];

  chooseAll(chosen: boolean): void {
    this.calls.push(chosen);
    this.rows.update((rows) =>
      rows.map((row) => (row.disabled ? row : { ...row, chosen: chosen })),
    );
  }
}

describe('KawaiCheckboxComponent over a list', () => {
  it('brings the dash back while a disabled row keeps the list at "some"', async () => {
    const fixture = TestBed.createComponent(ListComponent);
    const app = fixture.componentInstance;
    await fixture.whenStable();
    const { input } = parts({ root: fixture.nativeElement as HTMLElement });
    expect(input.indeterminate).toBe(true);

    input.click();
    await fixture.whenStable();
    expect(app.rows().map((row) => row.chosen)).toEqual([true, true, false]);
    expect(input.indeterminate).toBe(true);
    expect(app.calls).toEqual([true]);
    expect(app.cleared).toEqual([false]); // the dash coming back emits nothing

    input.click();
    await fixture.whenStable();
    expect(app.rows().map((row) => row.chosen)).toEqual([false, false, false]);
    expect(input.indeterminate).toBe(false);
    expect(input.checked).toBe(false);
    expect(app.calls).toEqual([true, false]);
    expect(app.cleared).toEqual([false, false]); // each click that clears a dash emits
  });

  it('shows a new "some chosen" bound while a click has cleared the last one', async () => {
    const fixture = TestBed.createComponent(ToggleComponent);
    const app = fixture.componentInstance;
    app.mixed.set(true);
    await fixture.whenStable();
    const { input } = parts({ root: fixture.nativeElement as HTMLElement });
    input.click();
    app.mixed.set(true); // before the next render
    await fixture.whenStable();
    expect(input.indeterminate).toBe(true);
    input.click();
    await fixture.whenStable();
    expect(input.indeterminate).toBe(false);
    app.mixed.set(true); // after it
    await fixture.whenStable();
    expect(input.indeterminate).toBe(true);
  });

  it('shows all once every row is chosen', async () => {
    const fixture = TestBed.createComponent(ListComponent);
    const app = fixture.componentInstance;
    app.rows.update((rows) => rows.map((row) => ({ ...row, disabled: false })));
    await fixture.whenStable();
    const { input } = parts({ root: fixture.nativeElement as HTMLElement });
    input.click();
    await fixture.whenStable();
    expect(input.indeterminate).toBe(false);
    expect(input.checked).toBe(true);
  });
});

@Component({
  template: `
    <kawai-checkbox
      label="I accept the terms"
      [hint]="hint()"
      [error]="error()"
      [invalid]="invalid()"
      [touched]="touched()"
      aria-describedby="more"
    />
    <p id="more">Ask your team</p>
  `,
  imports: [KawaiCheckboxComponent],
})
class MessagesComponent {
  readonly hint = signal<string | undefined>('You can withdraw this');
  readonly error = signal<string | undefined>(undefined);
  readonly invalid = signal<boolean>(false);
  readonly touched = signal<boolean>(true);
}

describe('KawaiCheckboxComponent hint and error', () => {
  it('shows them and describes the checkbox with them, the error once touched', async () => {
    const fixture = TestBed.createComponent(MessagesComponent);
    const app = fixture.componentInstance;
    await fixture.whenStable();
    const { host, input } = parts({ root: fixture.nativeElement as HTMLElement });
    expect(descriptions(input)).toEqual(['You can withdraw this', 'Ask your team']);
    expect(input.hasAttribute('aria-invalid')).toBe(false);

    app.error.set('Accept the terms to go on');
    app.touched.set(false);
    await fixture.whenStable();
    expect(host.querySelector('.error')).toBeNull();
    expect(host.classList).not.toContain('invalid');

    app.touched.set(true);
    await fixture.whenStable();
    expect(host.classList).toContain('invalid');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(descriptions(input)).toEqual([
      'Accept the terms to go on',
      'You can withdraw this',
      'Ask your team',
    ]);
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });

  it('renders no space for texts that are not there', async () => {
    const fixture = TestBed.createComponent(MessagesComponent);
    fixture.componentInstance.hint.set(undefined);
    fixture.componentInstance.invalid.set(true); // invalid with no text: only the box shows it
    await fixture.whenStable();
    const { host } = parts({ root: fixture.nativeElement as HTMLElement });
    expect(host.classList).toContain('invalid');
    expect(host.querySelector('.messages')).toBeNull();
  });
});

describe('KawaiCheckboxComponent in forms', () => {
  it('works with a reactive FormControl: value, changes, invalid, touched, disabled and reset', async () => {
    @Component({
      template: `<kawai-checkbox
          label="I accept"
          error="Accept to go on"
          [indeterminate]="false"
          [formControl]="accept"
          (valueChange)="changes.push($event)"
        /><button id="after">After</button>`,
      imports: [KawaiCheckboxComponent, ReactiveFormsModule],
    })
    class ReactiveComponent {
      // Reactive forms fill `required` only from `Validators.required`, never `requiredTrue`.
      // Not `nonNullable`: a reset writes `null`.
      readonly accept = new FormControl<boolean | null>(false, {
        // eslint-disable-next-line @typescript-eslint/unbound-method
        validators: Validators.requiredTrue,
      });
      readonly changes: boolean[] = [];
    }
    const fixture = TestBed.createComponent(ReactiveComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const { host, input } = parts({ root: root });
    const control = fixture.componentInstance.accept;
    expect(input.hasAttribute('aria-invalid')).toBe(false); // not touched yet

    input.focus();
    root.querySelector<HTMLButtonElement>('#after')?.focus();
    expect(control.touched).toBe(true);
    await fixture.whenStable();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(host.querySelector('.error')?.textContent.trim()).toBe('Accept to go on');

    input.click();
    await fixture.whenStable();
    expect(control.value).toBe(true);
    expect(input.checked).toBe(true); // the form keeps the click
    control.reset();
    await fixture.whenStable();
    expect(control.value).toBeNull();
    expect(input.checked).toBe(false);
    expect(host.classList).not.toContain('marked');
    input.click();
    await fixture.whenStable();
    expect(control.value).toBe(true);
    // Only the user's changes emit; the form's own writes don't.
    expect(fixture.componentInstance.changes).toEqual([true, true]);

    control.disable();
    await fixture.whenStable();
    expect(input.getAttribute('aria-disabled')).toBe('true');
    input.click();
    expect(control.value).toBe(true);
  });

  it('is required with `Validators.required` beside `requiredTrue`, which does not say so itself', async () => {
    @Component({
      template: `<kawai-checkbox label="I accept" [formControl]="accept" />`,
      imports: [KawaiCheckboxComponent, ReactiveFormsModule],
    })
    class RequiredComponent {
      readonly accept = new FormControl<boolean>(false, {
        nonNullable: true,
        // eslint-disable-next-line @typescript-eslint/unbound-method
        validators: [Validators.required, Validators.requiredTrue],
      });
    }
    const fixture = TestBed.createComponent(RequiredComponent);
    await fixture.whenStable();
    const { host, input } = parts({ root: fixture.nativeElement as HTMLElement });
    expect(input.required).toBe(true);
    expect(host.querySelector('[data-kawai-required-mark]')).not.toBeNull();
    expect(fixture.componentInstance.accept.invalid).toBe(true);

    input.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.accept.valid).toBe(true);
    expect(input.required).toBe(true);
  });

  it('shows the form value again when the form takes a toggle back at once', async () => {
    @Component({
      template: `<kawai-checkbox label="Clouds" [formControl]="clouds" />`,
      imports: [KawaiCheckboxComponent, ReactiveFormsModule],
    })
    class RefusingComponent {
      readonly clouds = new FormControl<boolean>(false, { nonNullable: true });

      constructor() {
        this.clouds.valueChanges.subscribe((value) => {
          if (value) {
            this.clouds.setValue(false);
          }
        });
      }
    }
    const fixture = TestBed.createComponent(RefusingComponent);
    await fixture.whenStable();
    const { host, input } = parts({ root: fixture.nativeElement as HTMLElement });
    input.click();
    await fixture.whenStable();
    expect(input.checked).toBe(false);
    expect(host.classList).not.toContain('marked');
  });

  it('works with ngModel', async () => {
    @Component({
      template: `<kawai-checkbox label="Show grid" [(ngModel)]="grid" />`,
      imports: [KawaiCheckboxComponent, FormsModule],
    })
    class NgModelComponent {
      grid = true;
    }
    const fixture = TestBed.createComponent(NgModelComponent);
    await fixture.whenStable();
    const { input } = parts({ root: fixture.nativeElement as HTMLElement });
    expect(input.checked).toBe(true);
    input.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.grid).toBe(false);
    expect(input.checked).toBe(false);
  });

  it('works with Signal Forms [formField], with its message, disabled and readonly', async () => {
    @Component({
      template: `<kawai-checkbox label="I accept" [formField]="terms.accept" /><button id="after">
          After
        </button>`,
      imports: [KawaiCheckboxComponent, FormField],
    })
    class SignalFormComponent {
      readonly fixed = signal<boolean>(false);
      readonly locked = signal<boolean>(false);
      readonly model = signal<{ accept: boolean }>({ accept: false });
      readonly terms = form(this.model, (path) => {
        required(path.accept, { message: 'Accept to go on' });
        disabled(path.accept, { when: () => this.fixed() });
        readonly(path.accept, { when: () => this.locked() });
      });
    }
    const fixture = TestBed.createComponent(SignalFormComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const { host, input } = parts({ root: root });
    const app = fixture.componentInstance;
    // `required()` counts `false` as empty: the checkbox must be on.
    expect(input.required).toBe(true);
    expect(host.querySelector('.error')).toBeNull();

    input.focus();
    root.querySelector<HTMLButtonElement>('#after')?.focus();
    await fixture.whenStable();
    expect(app.terms.accept().touched()).toBe(true);
    expect(descriptions(input)).toEqual(['Accept to go on']);

    input.click();
    await fixture.whenStable();
    expect(app.model().accept).toBe(true);
    expect(input.checked).toBe(true);
    expect(host.querySelector('.error')).toBeNull();
    app.model.set({ accept: false });
    await fixture.whenStable();
    expect(input.checked).toBe(false);

    app.fixed.set(true);
    await fixture.whenStable();
    expect(input.getAttribute('aria-disabled')).toBe('true');
    input.click();
    app.fixed.set(false);
    app.locked.set(true);
    await fixture.whenStable();
    expect(input.getAttribute('aria-readonly')).toBe('true');
    input.click();
    await fixture.whenStable();
    expect(app.model().accept).toBe(false);

    app.terms.accept().focusBoundControl();
    expect(document.activeElement).toBe(input);
  });

  it('is touched by a click while focus is outside, as on macOS Safari', async () => {
    @Component({
      template: `<kawai-checkbox label="Clouds" (touch)="touches = touches + 1" />`,
      imports: [KawaiCheckboxComponent],
    })
    class ClickComponent {
      touches = 0;
    }
    const fixture = TestBed.createComponent(ClickComponent);
    await fixture.whenStable();
    const { input } = parts({ root: fixture.nativeElement as HTMLElement });
    input.click(); // jsdom, like Safari, doesn't focus a clicked checkbox
    expect(fixture.componentInstance.touches).toBe(1);
    input.focus();
    input.click(); // focus is on it: touched only once it leaves
    expect(fixture.componentInstance.touches).toBe(1);
  });
});

describe('KawaiCheckboxComponent label presses', () => {
  // jsdom doesn't move focus on a press, so this checks what keeps it there in a browser.
  it('keeps focus while its label is pressed, only when it already has it', async () => {
    const fixture = TestBed.createComponent(ToggleComponent);
    await fixture.whenStable();
    const { input, label } = parts({ root: fixture.nativeElement as HTMLElement });
    const pressed = (): boolean => {
      const event = new MouseEvent('mousedown', { bubbles: true, cancelable: true });
      label.dispatchEvent(event);
      return event.defaultPrevented;
    };
    expect(pressed()).toBe(false);
    input.focus();
    expect(pressed()).toBe(true);
  });
});

describe('KawaiCheckboxComponent mark, names and looks', () => {
  it("draws the app's own mark while on or at some chosen, told which", async () => {
    @Component({
      template: `
        <kawai-checkbox label="Favourite" [(value)]="on" [(indeterminate)]="mixed">
          <ng-template kawaiCheckboxMark let-state let-named="state"
            >{{ state }}/{{ named }}</ng-template
          >
        </kawai-checkbox>
      `,
      imports: [KawaiCheckboxComponent, KawaiCheckboxMarkDirective],
    })
    class MarkComponent {
      readonly on = signal<boolean>(false);
      readonly mixed = signal<boolean>(false);
    }
    const fixture = TestBed.createComponent(MarkComponent);
    await fixture.whenStable();
    const { host } = parts({ root: fixture.nativeElement as HTMLElement });
    const mark = (): string | undefined => host.querySelector('.mark')?.textContent.trim();
    expect(mark()).toBeUndefined();
    fixture.componentInstance.on.set(true);
    await fixture.whenStable();
    expect(mark()).toBe('checked/checked');
    expect(host.querySelector('.mark svg')).toBeNull();
    fixture.componentInstance.mixed.set(true);
    await fixture.whenStable();
    expect(mark()).toBe('indeterminate/indeterminate');
  });

  it('warns about a label with no text, and about ARIA left on the host', async () => {
    @Component({
      template: `<kawai-checkbox label="" [attr.aria-describedby]="'terms-hint'" />`,
      imports: [KawaiCheckboxComponent],
    })
    class WarningComponent {}
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(WarningComponent);
    await fixture.whenStable();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('`label` has no text'));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('`[aria-describedby]`'));
    warn.mockRestore();
  });

  // What an invalid box draws of it is a row in `test-styles.mjs`.
  it('sets the built-in glass for every state', async () => {
    @Component({
      template: `<kawai-checkbox label="Clouds" look="glass" />`,
      imports: [KawaiCheckboxComponent],
    })
    class GlassComponent {}
    const fixture = TestBed.createComponent(GlassComponent);
    await fixture.whenStable();
    const { host } = parts({ root: fixture.nativeElement as HTMLElement });
    const blur = (state: string): string =>
      host.style.getPropertyValue(`--_kawai-checkbox-variant-box-backdrop-filter${state}`);
    for (const state of ['', '-error', '-readonly', '-hollow', '-disabled']) {
      expect(blur(state), state).toBe('var(--kawai-sys-glass-backdrop-filter)');
    }
  });
});

describe('KawaiCheckboxComponent haptics', () => {
  @Component({
    template: `<kawai-checkbox
      label="Clouds"
      [disabled]="disabled()"
      [readonly]="readonly()"
      [(value)]="value"
    />`,
    imports: [KawaiCheckboxComponent],
  })
  class HapticsComponent {
    readonly value = signal<boolean>(false);
    readonly disabled = signal<boolean>(false);
    readonly readonly = signal<boolean>(false);
  }

  let fixture: ComponentFixture<HapticsComponent>;
  let played: string[];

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

  it('plays on and off for a click of the checkbox or its label, and Enter', () => {
    const { input, label } = parts({ root: fixture.nativeElement as HTMLElement });
    input.click();
    label.click();
    press({ input: input, key: 'Enter' });
    expect(played).toEqual(['on', 'off', 'on']);
  });

  it('plays nothing for a change from code, or while blocked', async () => {
    const app = fixture.componentInstance;
    const { input } = parts({ root: fixture.nativeElement as HTMLElement });
    app.value.set(true);
    app.disabled.set(true);
    await fixture.whenStable();
    input.click();
    app.disabled.set(false);
    app.readonly.set(true);
    await fixture.whenStable();
    input.click();
    expect(app.value()).toBe(true);
    expect(played).toEqual([]);
  });
});
