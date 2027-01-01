import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormField, disabled, form, readonly, required } from '@angular/forms/signals';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../../../defaults/kawai-defaults';
import { expectNoAxeViolations } from '../../../testing/axe';
import { recordHaptics } from '../../../testing/haptics';
import { KawaiSwitchComponent } from './switch.component';

/** The parts of the first switch under `root`. */
function parts(params: { root: HTMLElement; selector?: string }): {
  host: HTMLElement;
  input: HTMLInputElement;
  label: HTMLLabelElement;
} {
  const { root, selector = 'kawai-switch' } = params;

  const host = root.querySelector<HTMLElement>(selector);
  const input = host?.querySelector<HTMLInputElement>('input');
  const label = host?.querySelector<HTMLLabelElement>('label');
  if (!host || !input || !label) {
    throw new Error(`${selector} not rendered`);
  }
  return { host: host, input: input, label: label };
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

/**
 * A local level under the app level, plus instances with and without options. The local level
 * also sets the shared `label` key, which every component key beats.
 */
@Component({
  template: `
    <kawai-switch
      id="plain"
      label="Wireframe"
      [readonly]="readonly()"
      [value]="value()"
      (valueChange)="value.set($event)"
    />
    <kawai-switch
      id="own"
      [label]="{ text: 'Grid', align: 'center', position: 'start' }"
      indicator="both"
      [strings]="{ on: 'An' }"
      readonlyStyle="locked"
      [readonly]="readonly()"
      [value]="true"
    />
  `,
  imports: [KawaiSwitchComponent],
  providers: [
    provideKawaiDefaults({
      label: { align: 'center', truncate: true },
      switch: { label: { truncate: false }, strings: { off: 'Aus' } },
    }),
  ],
})
class HostComponent {
  readonly value = signal<boolean>(false);
  readonly readonly = signal<boolean>(false);
}

describe('KawaiSwitchComponent', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});
  let fixture: ComponentFixture<HostComponent>;

  function host(id: string): HTMLElement {
    return parts({ root: fixture.nativeElement as HTMLElement, selector: `#${id}` }).host;
  }
  function label(id: string): HTMLElement {
    return parts({ root: fixture.nativeElement as HTMLElement, selector: `#${id}` }).label;
  }
  function stateTexts(id: string): string[] {
    return Array.from(host(id).querySelectorAll('.state-space')).map((span) =>
      span.textContent.trim(),
    );
  }

  beforeEach(async () => {
    appDefaults.set({ switch: { label: { align: 'end' }, indicator: 'text' } });
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults(appDefaults)] });
    fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
  });

  it('resolves label options through app and local levels', () => {
    expect(label('plain').textContent.trim()).toBe('Wireframe');
    expect(label('plain').style.textAlign).toBe('end'); // app level
    expect(label('plain').classList).not.toContain('kawai-label-truncate'); // local level
  });

  it('lets the component key beat the shared label key, even from a farther level', async () => {
    expect(label('plain').style.textAlign).toBe('end');
    appDefaults.set({});
    await fixture.whenStable();
    expect(label('plain').style.textAlign).toBe('center'); // shared key, once nothing beats it
  });

  it('lets the instance label options win', () => {
    expect(label('own').style.textAlign).toBe('center');
  });

  it('puts the label on top by default and beside the switch with position start', () => {
    expect(host('plain').classList).not.toContain('label-start');
    expect(host('own').classList).toContain('label-start');
  });

  it('resolves indicator and strings through the chain, field by field', () => {
    // App level `text`; the local level's `off`, the library's `on`.
    expect(stateTexts('plain')).toEqual(['On', 'Aus']);
    expect(host('plain').querySelector('.icon')).toBeNull();
    // The instance's `both` and `on`, the local level's `off`.
    expect(stateTexts('own')).toEqual(['An', 'Aus']);
    expect(host('own').querySelector('.icon')).not.toBeNull();
  });

  it('turns the indicator off with null, and an instance turns it back on', async () => {
    appDefaults.set({ switch: { indicator: null } });
    await fixture.whenStable();
    expect(host('plain').querySelector('.state, .icon')).toBeNull();
    expect(host('own').querySelector('.state')).not.toBeNull();
  });

  it('follows a signal default live', async () => {
    appDefaults.set({});
    await fixture.whenStable();
    // The library's `icons`.
    expect(host('plain').querySelector('.state')).toBeNull();
    expect(host('plain').querySelector('.icon')).not.toBeNull();
  });

  it('resolves readonlyStyle through the chain', async () => {
    fixture.componentInstance.readonly.set(true);
    await fixture.whenStable();
    expect(host('plain').classList).not.toContain('hollow'); // library `locked`
    appDefaults.set({ switch: { readonlyStyle: 'hollow' } });
    await fixture.whenStable();
    expect(host('plain').classList).toContain('hollow'); // app level
    expect(host('own').classList).not.toContain('hollow'); // the instance's `locked`
  });

  it('shows only the current state text, and hides the indicator from screen readers', async () => {
    const shown = (): string | undefined =>
      host('plain').querySelector('.state-text')?.textContent.trim();
    expect(shown()).toBe('Aus');
    parts({ root: fixture.nativeElement as HTMLElement, selector: '#plain' }).input.click();
    await fixture.whenStable();
    expect(shown()).toBe('On');
    expect(host('plain').querySelector('.state')?.getAttribute('aria-hidden')).toBe('true');
    expect(host('own').querySelector('.track')?.getAttribute('aria-hidden')).toBe('true');
  });

  it('is a native checkbox with the switch role, named by its label alone', () => {
    const {
      host: element,
      input,
      label: own,
    } = parts({ root: fixture.nativeElement as HTMLElement, selector: '#plain' });
    expect(input.type).toBe('checkbox');
    expect(input.getAttribute('role')).toBe('switch');
    expect(own.htmlFor).toBe(input.id);
    // The state text is a label too, for its clicks and tooltip, but never part of the name.
    expect(element.querySelector<HTMLLabelElement>('label.state')?.htmlFor).toBe(input.id);
    expect(input.getAttribute('aria-labelledby')).toBe(own.id);
    expect(input.hasAttribute('aria-checked')).toBe(false);
  });

  it('toggles on a click of the state text', async () => {
    const state = host('plain').querySelector<HTMLLabelElement>('label.state');
    if (!state) {
      throw new Error('state text not rendered');
    }
    state.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe(true);
  });

  it('shows cut-off state text in a tooltip, also while the switch has keyboard focus', async () => {
    // jsdom has no layout: the state text is clipped when its scrollWidth beats its clientWidth (0).
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (
      this: Element,
    ): number {
      return this.classList.contains('state-text') ? 200 : 0;
    });
    appDefaults.set({ switch: { indicator: 'text' }, tooltip: { showDelay: 0 } });
    await fixture.whenStable();
    const tooltip = (): Element | null => document.querySelector('.kawai-tooltip');
    const { input } = parts({ root: fixture.nativeElement as HTMLElement, selector: '#plain' });
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    input.focus();
    expect(tooltip()?.textContent).toBe('Aus');
    input.blur();
    expect(tooltip()).toBeNull();
    vi.restoreAllMocks();
  });

  it('has no axe violations', async () => {
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });
});

@Component({
  template: `
    <form (submit)="submits = submits + 1; $event.preventDefault()">
      <kawai-switch
        label="Wireframe"
        [disabled]="disabled()"
        [readonly]="locked()"
        [loading]="loading()"
        [(value)]="on"
        (valueChange)="changes.push($event)"
      />
    </form>
  `,
  imports: [KawaiSwitchComponent],
})
class ToggleComponent {
  readonly on = signal<boolean>(false);
  readonly disabled = signal<boolean>(false);
  readonly locked = signal<boolean>(false);
  readonly loading = signal<boolean>(false);
  readonly changes: boolean[] = [];
  submits = 0;
}

describe('KawaiSwitchComponent toggling', () => {
  let fixture: ComponentFixture<ToggleComponent>;
  let app: ToggleComponent;

  beforeEach(async () => {
    fixture = TestBed.createComponent(ToggleComponent);
    app = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('toggles on a click of the switch or its label, and emits', async () => {
    const { host, input, label } = parts({ root: fixture.nativeElement as HTMLElement });
    input.click();
    await fixture.whenStable();
    expect(app.on()).toBe(true);
    expect(input.checked).toBe(true);
    expect(host.classList).toContain('checked');
    label.click();
    await fixture.whenStable();
    expect(app.on()).toBe(false);
    expect(app.changes).toEqual([true, false]);
  });

  it('toggles on Enter without submitting the form, and ignores held-down repeats', async () => {
    const { input } = parts({ root: fixture.nativeElement as HTMLElement });
    const enter = press({ input: input, key: 'Enter' });
    await fixture.whenStable();
    expect(enter.defaultPrevented).toBe(true);
    expect(app.on()).toBe(true);
    press({ input: input, key: 'Enter', repeat: true });
    await fixture.whenStable();
    expect(app.on()).toBe(true);
    expect(app.submits).toBe(0);
  });

  it('shows a value set from outside without emitting', async () => {
    const { input } = parts({ root: fixture.nativeElement as HTMLElement });
    app.on.set(true);
    await fixture.whenStable();
    expect(input.checked).toBe(true);
    expect(app.changes).toEqual([]);
  });

  for (const state of ['disabled', 'locked', 'loading'] as const) {
    it(`doesn't change while ${state}, and stays focusable`, async () => {
      const { input, label } = parts({ root: fixture.nativeElement as HTMLElement });
      app[state].set(true);
      await fixture.whenStable();
      input.click();
      label.click();
      press({ input: input, key: 'Enter' });
      await fixture.whenStable();
      expect(app.on()).toBe(false);
      expect(input.checked).toBe(false);
      expect(input.disabled).toBe(false);
      input.focus();
      expect(document.activeElement).toBe(input);
      await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
    });
  }

  it('says disabled only when disabled, and read only when read-only', async () => {
    const { host, input } = parts({ root: fixture.nativeElement as HTMLElement });
    app.disabled.set(true);
    await fixture.whenStable();
    expect(input.getAttribute('aria-disabled')).toBe('true');
    expect(host.classList).toContain('disabled');

    app.disabled.set(false);
    app.locked.set(true);
    await fixture.whenStable();
    expect(input.hasAttribute('aria-disabled')).toBe(false);
    expect(input.getAttribute('aria-readonly')).toBe('true');
    expect(host.classList).toContain('readonly');

    app.locked.set(false);
    app.loading.set(true);
    await fixture.whenStable();
    expect(input.hasAttribute('aria-disabled')).toBe(false);
    expect(input.hasAttribute('aria-readonly')).toBe(false);
    expect(host.querySelector('kawai-spinner')).not.toBeNull();
    expect(host.querySelector('.icon')).toBeNull();
  });

  it('shows value again after a native form reset', async () => {
    const root = fixture.nativeElement as HTMLElement;
    const { input } = parts({ root: root });
    app.on.set(true);
    await fixture.whenStable();
    input.checked = false; // shown, but not committed
    root.querySelector('form')?.reset();
    expect(input.checked).toBe(true);
  });
});

@Component({
  template: `<kawai-switch
    label="Rebuild chunks"
    [loading]="loading()"
    [statusAnnounceDelay]="delay()"
  />`,
  imports: [KawaiSwitchComponent],
})
class LoadingComponent {
  readonly loading = signal<boolean>(false);
  readonly delay = signal<number | undefined>(undefined);
}

describe('KawaiSwitchComponent loading announcement', () => {
  let fixture: ComponentFixture<LoadingComponent>;

  function message(): string {
    const region = (fixture.nativeElement as HTMLElement).querySelector('[role="status"]');
    if (!region) {
      throw new Error('status region not rendered');
    }
    return region.textContent.trim();
  }

  beforeEach(async () => {
    vi.useFakeTimers();
    fixture = TestBed.createComponent(LoadingComponent);
    fixture.detectChanges();
    await vi.runAllTimersAsync();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  async function settle(ms = 0): Promise<void> {
    fixture.detectChanges();
    await vi.advanceTimersByTimeAsync(ms);
    fixture.detectChanges();
  }

  it('announces strings.status.loading once loading has lasted the delay', async () => {
    fixture.componentInstance.loading.set(true);
    await settle(1999);
    expect(message()).toBe('');
    await settle(1);
    expect(message()).toBe('Applying Rebuild chunks');

    fixture.componentInstance.loading.set(false);
    await settle();
    expect(message()).toBe('');
  });

  it('says nothing when loading ends before the delay', async () => {
    fixture.componentInstance.loading.set(true);
    await settle(1500);
    fixture.componentInstance.loading.set(false);
    await settle(1000);
    expect(message()).toBe('');
  });

  it('with a delay of 0, fills the region only after the first render', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideKawaiDefaults({ switch: { strings: { status: { loading: '{label} läuft' } } } }),
      ],
    });
    fixture = TestBed.createComponent(LoadingComponent);
    fixture.componentInstance.delay.set(0);
    fixture.componentInstance.loading.set(true);
    fixture.detectChanges();
    expect(message()).toBe(''); // rendered empty, so the change is announced
    await settle();
    expect(message()).toBe('Rebuild chunks läuft');
  });

  it("keeps the thumb spinner's color and size, whatever the spinner defaults say", async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideKawaiDefaults({ size: 'lg', spinner: { variant: 'primary', size: 'lg' } }),
      ],
    });
    fixture = TestBed.createComponent(LoadingComponent);
    fixture.componentInstance.loading.set(true);
    await settle();
    const spinner = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
      'kawai-spinner',
    );
    if (!spinner) {
      throw new Error('kawai-spinner not rendered');
    }
    expect(spinner.style.getPropertyValue('--_kawai-spinner-variant-color')).toBe('currentColor');
    expect(spinner.style.getPropertyValue('--_kawai-spinner-size-size')).toBe('1em');
  });

  it('takes statusAnnounceDelay from the defaults chain', async () => {
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [provideKawaiDefaults({ switch: { statusAnnounceDelay: 500 } })],
    });
    fixture = TestBed.createComponent(LoadingComponent);
    fixture.componentInstance.loading.set(true);
    await settle(499);
    expect(message()).toBe('');
    await settle(1);
    expect(message()).toBe('Applying Rebuild chunks');
  });
});

/** A pessimistic apply: `value` one way, set only once the apply succeeds. */
@Component({
  template: `
    <kawai-switch
      id="one-way"
      label="Chunk bounds"
      [value]="bounds()"
      [loading]="saving()"
      (valueChange)="changes.push($event)"
    />
    <kawai-switch
      id="two-way"
      label="Wireframe"
      [(value)]="wireframe"
      [loading]="saving()"
      (valueChange)="wireframeChanges.push($event)"
    />
    <kawai-switch
      id="unbound"
      label="Grid"
      [loading]="saving()"
      (valueChange)="gridChanges.push($event)"
    />
  `,
  imports: [KawaiSwitchComponent],
})
class ApplyComponent {
  readonly bounds = signal<boolean>(false);
  readonly wireframe = signal<boolean>(false);
  readonly saving = signal<boolean>(false);
  readonly changes: boolean[] = [];
  readonly wireframeChanges: boolean[] = [];
  readonly gridChanges: boolean[] = [];
}

describe('KawaiSwitchComponent after loading', () => {
  let fixture: ComponentFixture<ApplyComponent>;
  let app: ApplyComponent;

  function field(id: string): HTMLInputElement {
    return parts({ root: fixture.nativeElement as HTMLElement, selector: `#${id}` }).input;
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(ApplyComponent);
    app = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('goes back to the bound value when a one-way apply fails, and emits it', async () => {
    field('one-way').click();
    app.saving.set(true);
    await fixture.whenStable();
    expect(field('one-way').checked).toBe(true);

    app.saving.set(false); // failed: `bounds` stays false
    await fixture.whenStable();
    expect(field('one-way').checked).toBe(false);
    expect(app.changes).toEqual([true, false]);
  });

  it('keeps the toggle when a one-way apply succeeds', async () => {
    field('one-way').click();
    app.saving.set(true);
    await fixture.whenStable();
    app.bounds.set(true);
    app.saving.set(false);
    await fixture.whenStable();
    expect(field('one-way').checked).toBe(true);
    expect(app.changes).toEqual([true]);
  });

  it('changes nothing for a two-way or an unbound value', async () => {
    field('two-way').click();
    field('unbound').click();
    app.saving.set(true);
    await fixture.whenStable();
    app.saving.set(false);
    await fixture.whenStable();
    expect(field('two-way').checked).toBe(true);
    expect(field('unbound').checked).toBe(true);
    expect(app.wireframeChanges).toEqual([true]);
    expect(app.gridChanges).toEqual([true]);
  });
});

describe('KawaiSwitchComponent in forms', () => {
  it('works with a reactive FormControl: value, changes, disabled, invalid and touched', async () => {
    @Component({
      template: `<kawai-switch
          label="I accept"
          [formControl]="accept"
          (valueChange)="changes.push($event)"
        /><button id="after">After</button>`,
      imports: [KawaiSwitchComponent, ReactiveFormsModule],
    })
    class ReactiveComponent {
      // Reactive forms fill `required` only from `Validators.required`, never `requiredTrue`.
      readonly accept = new FormControl<boolean>(false, {
        nonNullable: true,
        // eslint-disable-next-line @typescript-eslint/unbound-method
        validators: Validators.requiredTrue,
      });
      readonly changes: boolean[] = [];
    }
    const fixture = TestBed.createComponent(ReactiveComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const { input } = parts({ root: root });
    const control = fixture.componentInstance.accept;
    expect(input.required).toBe(false);
    expect(input.hasAttribute('aria-invalid')).toBe(false); // not touched yet

    input.focus();
    root.querySelector<HTMLButtonElement>('#after')?.focus();
    expect(control.touched).toBe(true);
    await fixture.whenStable();
    expect(input.getAttribute('aria-invalid')).toBe('true');

    input.click();
    expect(control.value).toBe(true);
    await fixture.whenStable();
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    control.setValue(false);
    await fixture.whenStable();
    expect(input.checked).toBe(false);
    // Only the user's change emits; the form's own writes don't.
    expect(fixture.componentInstance.changes).toEqual([true]);

    control.disable();
    await fixture.whenStable();
    expect(input.getAttribute('aria-disabled')).toBe('true');
    input.click();
    expect(control.value).toBe(false);
  });

  it('works with ngModel', async () => {
    @Component({
      template: `<kawai-switch label="Show grid" [(ngModel)]="grid" />`,
      imports: [KawaiSwitchComponent, FormsModule],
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
  });

  it('works with Signal Forms [formField], which also sets disabled and readonly', async () => {
    @Component({
      template: `<kawai-switch label="Freeze LOD" [formField]="debug.freeze" /><button id="after">
          After
        </button>`,
      imports: [KawaiSwitchComponent, FormField],
    })
    class SignalFormComponent {
      readonly fixed = signal<boolean>(false);
      readonly locked = signal<boolean>(false);
      readonly model = signal<{ freeze: boolean }>({ freeze: false });
      readonly debug = form(this.model, (path) => {
        required(path.freeze);
        disabled(path.freeze, { when: () => this.fixed() });
        readonly(path.freeze, { when: () => this.locked() });
      });
    }
    const fixture = TestBed.createComponent(SignalFormComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const { input } = parts({ root: root });
    const app = fixture.componentInstance;
    // `required()` counts `false` as empty: the switch must be on.
    expect(input.required).toBe(true);
    expect(app.debug.freeze().valid()).toBe(false);

    input.focus();
    root.querySelector<HTMLButtonElement>('#after')?.focus();
    expect(app.debug.freeze().touched()).toBe(true);

    input.click();
    await fixture.whenStable();
    expect(app.model().freeze).toBe(true);
    app.model.set({ freeze: false });
    await fixture.whenStable();
    expect(input.checked).toBe(false);

    app.fixed.set(true);
    await fixture.whenStable();
    expect(input.getAttribute('aria-disabled')).toBe('true');
    input.click();
    await fixture.whenStable();
    expect(app.model().freeze).toBe(false);

    app.fixed.set(false);
    app.locked.set(true);
    await fixture.whenStable();
    expect(input.getAttribute('aria-readonly')).toBe('true');
    input.click();
    await fixture.whenStable();
    expect(app.model().freeze).toBe(false);

    app.debug.freeze().focusBoundControl();
    expect(document.activeElement).toBe(input);
  });

  it('is touched by a click while focus is outside, as on macOS Safari', async () => {
    @Component({
      template: `<kawai-switch label="Wireframe" (touch)="touches = touches + 1" />`,
      imports: [KawaiSwitchComponent],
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

  it('hands aria-describedby to the switch, and warns about ARIA left on the host', async () => {
    @Component({
      template: `
        <kawai-switch id="input" label="Grid" aria-describedby="grid-hint" />
        <kawai-switch id="attr" label="Bounds" [attr.aria-describedby]="'bounds-hint'" />
        <p id="grid-hint">Shows tile edges</p>
        <p id="bounds-hint">Shows chunk bounds</p>
      `,
      imports: [KawaiSwitchComponent],
    })
    class DescribedComponent {}
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(DescribedComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const { host, input } = parts({ root: root, selector: '#input' });
    expect(host.hasAttribute('aria-describedby')).toBe(false);
    expect(input.getAttribute('aria-describedby')).toBe('grid-hint');
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('`[aria-describedby]`'));
    warn.mockRestore();
  });

  it('warns in dev mode when the label has no text', async () => {
    @Component({
      template: `<kawai-switch label="" />`,
      imports: [KawaiSwitchComponent],
    })
    class EmptyLabelComponent {}
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    const fixture = TestBed.createComponent(EmptyLabelComponent);
    await fixture.whenStable();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('no accessible name'));
    warn.mockRestore();
  });
});

describe('KawaiSwitchComponent looks', () => {
  @Component({
    template: `
      <kawai-switch id="glass" look="glass" label="Grid" />
      <kawai-switch id="plain" label="Grid" />
    `,
    imports: [KawaiSwitchComponent],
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
              switch: {
                primary: { track: { shadow: '0 0 4px red', hover: { shadow: '0 0 8px red' } } },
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
    expect(style({ id: 'glass', name: '--_kawai-switch-variant-track-border-color' })).toBe(
      'var(--kawai-sys-color-border-contrast)',
    );
    expect(style({ id: 'glass', name: '--_kawai-switch-variant-track-backdrop-filter' })).toBe(
      'var(--kawai-sys-glass-backdrop-filter)',
    );
  });

  it('sets the looks a variant gives on the host, in every state', () => {
    expect(style({ id: 'plain', name: '--_kawai-switch-variant-track-shadow' })).toBe(
      '0 0 4px red',
    );
    expect(style({ id: 'plain', name: '--_kawai-switch-variant-track-shadow-hover' })).toBe(
      '0 0 8px red',
    );
    expect(style({ id: 'plain', name: '--_kawai-switch-variant-track-shadow-disabled' })).toBe(
      'none',
    ); // a distinct state
    expect(style({ id: 'plain', name: '--_kawai-switch-variant-track-backdrop-filter' })).toBe(''); // never set
  });
});

describe('KawaiSwitchComponent haptics', () => {
  let fixture: ComponentFixture<ToggleComponent>;
  let played: string[];

  beforeEach(async () => {
    const recorded = recordHaptics();
    played = recorded.played;
    TestBed.configureTestingModule({
      providers: [provideKawaiDefaults({ haptics: recorded.haptics })],
    });
    fixture = TestBed.createComponent(ToggleComponent);
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('plays on and off for a click of the switch or its label, and Enter', () => {
    const { input, label } = parts({ root: fixture.nativeElement as HTMLElement });
    input.click();
    label.click();
    press({ input: input, key: 'Enter' });
    expect(played).toEqual(['on', 'off', 'on']);
  });

  it('plays nothing for a change from code, or while blocked', async () => {
    const app = fixture.componentInstance;
    const { input } = parts({ root: fixture.nativeElement as HTMLElement });
    app.on.set(true);
    await fixture.whenStable();
    for (const blocked of [app.disabled, app.locked, app.loading]) {
      blocked.set(true);
      await fixture.whenStable();
      input.click();
      blocked.set(false);
      await fixture.whenStable();
    }
    expect(app.on()).toBe(true);
    expect(played).toEqual([]);
  });
});
