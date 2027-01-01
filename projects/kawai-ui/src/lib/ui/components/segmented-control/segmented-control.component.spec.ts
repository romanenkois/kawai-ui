import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormField, disabled, form } from '@angular/forms/signals';
import { By } from '@angular/platform-browser';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../../../defaults/kawai-defaults';
import { expectNoAxeViolations } from '../../../testing/axe';
import { recordHaptics } from '../../../testing/haptics';
import { KawaiSegmentedControlComponent } from './segmented-control.component';
import { KawaiSegmentedControlOption } from './segmented-control.model';

@Component({
  template: `
    <kawai-segmented-control
      id="plain"
      label="View"
      [options]="options"
      [value]="value()"
      (valueChange)="value.set($event); emitted.push($event)"
    />
    <kawai-segmented-control
      id="own"
      [label]="{ text: 'Mode', truncate: true }"
      [options]="options"
      value="grid"
    />
    <kawai-segmented-control
      id="clear"
      label="Filter"
      deselectable
      [options]="options"
      [value]="filter()"
      (valueChange)="filter.set($event)"
    />
    <div dir="rtl">
      <kawai-segmented-control id="rtl" label="Order" [options]="options" value="list" />
    </div>
    <kawai-segmented-control
      id="long"
      [label]="{ text: 'Clipped', truncate: true }"
      [options]="options"
      value="list"
    />
    <kawai-segmented-control
      id="manual"
      label="Manual"
      arrowKeys="focus"
      [options]="options"
      [value]="value()"
      (valueChange)="value.set($event); emitted.push($event)"
    />
  `,
  imports: [KawaiSegmentedControlComponent],
})
class HostComponent {
  readonly options: KawaiSegmentedControlOption<string>[] = [
    { value: 'list', label: 'List' },
    { value: 'grid', label: 'Grid' },
    { value: 'map', label: 'Map' },
  ];
  readonly value = signal<string | null>('list');
  readonly filter = signal<string | null>('list');
  readonly emitted: (string | null)[] = [];
}

describe('KawaiSegmentedControlComponent', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});
  let fixture: ComponentFixture<HostComponent>;

  function control(id: string): HTMLElement {
    const element = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${id}`);
    if (!element) {
      throw new Error(`#${id} not rendered`);
    }
    return element;
  }
  function label(id: string): HTMLElement {
    const element = control(id).querySelector<HTMLElement>('.label');
    if (!element) {
      throw new Error(`#${id} .label not rendered`);
    }
    return element;
  }
  function buttons(id: string): HTMLButtonElement[] {
    return Array.from(control(id).querySelectorAll('button'));
  }
  function button(params: { id: string; index: number }): HTMLButtonElement {
    const { id, index } = params;

    const element = buttons(id).at(index);
    if (!element) {
      throw new Error(`#${id} button ${index} not rendered`);
    }
    return element;
  }
  function pressed(id: string): (string | null)[] {
    return buttons(id).map((button) => button.getAttribute('aria-pressed'));
  }
  function press(params: { target: HTMLButtonElement; key: string }): void {
    const { target, key } = params;
    target.dispatchEvent(new KeyboardEvent('keydown', { key: key, bubbles: true }));
  }

  beforeEach(async () => {
    // jsdom has no layout: only the `long` control's label counts as clipped.
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (
      this: Element,
    ): number {
      return this.classList.contains('label') && this.closest('#long') ? 200 : 0;
    });
    // Toggle buttons from the app level: radio, the library default, has its own suite below.
    appDefaults.set({
      segmentedControl: { semantics: 'toggle', label: { truncate: false, align: 'center' } },
    });
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults(appDefaults)] });
    fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('resolves label options from the app level', () => {
    expect(label('plain').classList).not.toContain('kawai-label-truncate');
    expect(label('plain').style.textAlign).toBe('center');
  });

  it('lets instance options win field by field', () => {
    expect(label('own').classList).toContain('kawai-label-truncate'); // instance
    expect(label('own').style.textAlign).toBe('center'); // still the app level
  });

  it('follows a signal default live', async () => {
    appDefaults.set({});
    await fixture.whenStable();
    expect(label('plain').classList).toContain('kawai-label-truncate'); // library default
  });

  it('names the group with the label', () => {
    const group = control('plain').querySelector('[role="group"]');
    expect(group?.getAttribute('aria-labelledby')).toBe(label('plain').id);
  });

  it('makes every option a button and a tab stop, pressed when it is the value', () => {
    for (const button of buttons('plain')) {
      expect(button.type).toBe('button');
      expect(button.tabIndex).toBe(0);
    }
    expect(pressed('plain')).toEqual(['true', 'false', 'false']);
  });

  it('emits the chosen option', async () => {
    button({ id: 'plain', index: 1 }).click();
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe('grid');
    expect(pressed('plain')).toEqual(['false', 'true', 'false']);
  });

  it('updates its own value on a press, also when the parent binds `[value]` one way', async () => {
    // `own` has a fixed value and no handler: `value` is a model, so the press still shows.
    button({ id: 'own', index: 0 }).click();
    await fixture.whenStable();
    expect(pressed('own')).toEqual(['true', 'false', 'false']);
  });

  it('emits nothing when the selected option is pressed again', async () => {
    button({ id: 'plain', index: 0 }).click();
    await fixture.whenStable();
    expect(fixture.componentInstance.emitted).toEqual([]);
    expect(pressed('plain')).toEqual(['true', 'false', 'false']);
  });

  it('clears the value when `deselectable` and the selected option is pressed again', async () => {
    button({ id: 'clear', index: 0 }).click();
    await fixture.whenStable();
    expect(fixture.componentInstance.filter()).toBeNull();
    expect(pressed('clear')).toEqual(['false', 'false', 'false']);

    button({ id: 'clear', index: 2 }).click();
    await fixture.whenStable();
    expect(fixture.componentInstance.filter()).toBe('map');
  });

  it('selects with Left, Right, Home and End by default, stopping at the ends', async () => {
    const [list, grid, map] = [0, 1, 2].map((index) => button({ id: 'plain', index: index }));
    list.focus();
    press({ target: list, key: 'ArrowRight' });
    await fixture.whenStable();
    expect(document.activeElement).toBe(grid);
    expect(pressed('plain')).toEqual(['false', 'true', 'false']);
    press({ target: grid, key: 'End' });
    press({ target: map, key: 'ArrowRight' }); // stays at the end, selects nothing new
    press({ target: map, key: 'Home' });
    await fixture.whenStable();
    expect(document.activeElement).toBe(list);
    expect(fixture.componentInstance.emitted).toEqual(['grid', 'map', 'list']);
  });

  it('only moves focus with arrowKeys focus, stopping at the ends', () => {
    const [list, grid, map] = [0, 1, 2].map((index) => button({ id: 'manual', index: index }));
    list.focus();
    press({ target: list, key: 'ArrowRight' });
    expect(document.activeElement).toBe(grid);
    press({ target: grid, key: 'ArrowRight' });
    press({ target: map, key: 'ArrowRight' });
    expect(document.activeElement).toBe(map); // stays at the end
    press({ target: map, key: 'Home' });
    expect(document.activeElement).toBe(list);
    press({ target: list, key: 'ArrowLeft' });
    expect(document.activeElement).toBe(list); // stays at the start
    press({ target: list, key: 'End' });
    expect(document.activeElement).toBe(map);
    press({ target: map, key: 'ArrowLeft' });
    expect(document.activeElement).toBe(grid);
    expect(fixture.componentInstance.emitted).toEqual([]);
  });

  it('swaps Left and Right in a right-to-left layout', () => {
    const [list, grid] = [0, 1].map((index) => button({ id: 'rtl', index: index }));
    list.focus();
    press({ target: list, key: 'ArrowLeft' });
    expect(document.activeElement).toBe(grid);
    press({ target: grid, key: 'ArrowRight' });
    expect(document.activeElement).toBe(list);
  });

  it('leaves arrows with a modifier and Up/Down to the browser', () => {
    const list = button({ id: 'plain', index: 0 });
    list.focus();
    const back = new KeyboardEvent('keydown', {
      key: 'ArrowRight',
      altKey: true,
      cancelable: true,
    });
    list.dispatchEvent(back);
    press({ target: list, key: 'ArrowDown' });
    expect(document.activeElement).toBe(list);
    expect(back.defaultPrevented).toBe(false);
  });

  it('hands aria-describedby to the group, and focus() to the selected option', async () => {
    @Component({
      template: `<kawai-segmented-control
          label="Size"
          aria-describedby="size-hint"
          [options]="options"
          value="grid"
        />
        <p id="size-hint">Grid shows more</p>`,
      imports: [KawaiSegmentedControlComponent],
    })
    class DescribedComponent {
      readonly options: KawaiSegmentedControlOption<string>[] = [
        { value: 'list', label: 'List' },
        { value: 'grid', label: 'Grid' },
      ];
    }
    const described = TestBed.createComponent(DescribedComponent);
    await described.whenStable();
    const root = described.nativeElement as HTMLElement;
    expect(root.querySelector('kawai-segmented-control')?.hasAttribute('aria-describedby')).toBe(
      false,
    );
    expect(root.querySelector('[role="group"]')?.getAttribute('aria-describedby')).toBe(
      'size-hint',
    );
    const instance = described.debugElement.query(By.directive(KawaiSegmentedControlComponent))
      .componentInstance as KawaiSegmentedControlComponent<string>;
    instance.focus();
    expect(document.activeElement?.textContent.trim()).toBe('Grid');
  });

  it('makes a clipped label its own tab stop, since a group is no control it can open from', () => {
    expect(label('long').getAttribute('tabindex')).toBe('0');
    expect(label('own').hasAttribute('tabindex')).toBe(false); // may truncate, but fits
  });

  it('has no axe violations', async () => {
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });
});

@Component({
  template: `
    <kawai-segmented-control
      label="Plan"
      [options]="options"
      [value]="value"
      [disabled]="disabled()"
      [arrowKeys]="arrowKeys()"
      (valueChange)="value = $event"
    />
  `,
  imports: [KawaiSegmentedControlComponent],
})
class DisabledSegmentedComponent {
  readonly arrowKeys = signal<'select' | 'focus'>('select');
  readonly options: KawaiSegmentedControlOption<'free' | 'pro' | 'team'>[] = [
    { value: 'free', label: 'Free' },
    { value: 'pro', label: 'Pro', disabled: true },
    { value: 'team', label: 'Team' },
  ];
  value: 'free' | 'pro' | 'team' | null = 'free';
  readonly disabled = signal<boolean>(false);
}

describe('KawaiSegmentedControlComponent disabled', () => {
  let fixture: ComponentFixture<DisabledSegmentedComponent>;
  function option(index: number): HTMLButtonElement {
    const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>(
      'button',
    );
    const button = buttons.item(index) as HTMLButtonElement | null;
    if (!button) {
      throw new Error(`option ${index} not rendered`);
    }
    return button;
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(DisabledSegmentedComponent);
    await fixture.whenStable();
  });

  it('keeps a disabled option focusable, but not pressable; selecting arrows skip it', async () => {
    expect(option(1).getAttribute('aria-disabled')).toBe('true');
    expect(option(0).hasAttribute('aria-disabled')).toBe(false);
    option(1).click();
    await fixture.whenStable();
    expect(fixture.componentInstance.value).toBe('free');

    option(0).focus();
    option(0).dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await fixture.whenStable();
    expect(document.activeElement).toBe(option(2));
    expect(fixture.componentInstance.value).toBe('team');
  });

  it('keeps a disabled option in the order of arrows that only move focus', async () => {
    fixture.componentInstance.arrowKeys.set('focus');
    await fixture.whenStable();
    option(0).focus();
    option(0).dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.activeElement).toBe(option(1));
    expect(fixture.componentInstance.value).toBe('free');
  });

  it('disables every option, keeping the pressed one pressed', async () => {
    fixture.componentInstance.disabled.set(true);
    await fixture.whenStable();
    for (const index of [0, 1, 2]) {
      expect(option(index).getAttribute('aria-disabled')).toBe('true');
    }
    option(2).click();
    option(0).focus();
    option(0).dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    await fixture.whenStable();
    expect(document.activeElement).toBe(option(1)); // arrows only move focus while disabled
    expect(fixture.componentInstance.value).toBe('free');
    expect(option(0).getAttribute('aria-checked')).toBe('true');
    expect(
      (fixture.nativeElement as HTMLElement).querySelector('kawai-segmented-control')?.classList,
    ).toContain('disabled');
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });
});

describe('KawaiSegmentedControlComponent in forms', () => {
  type Size = 's' | 'm' | 'l';
  const SIZES: KawaiSegmentedControlOption<Size>[] = [
    { value: 's', label: 'Small' },
    { value: 'm', label: 'Medium' },
    { value: 'l', label: 'Large' },
  ];
  function options(root: HTMLElement): HTMLButtonElement[] {
    const buttons = Array.from(
      root.querySelectorAll<HTMLButtonElement>('kawai-segmented-control button'),
    );
    if (buttons.length !== 3) {
      throw new Error('options not rendered');
    }
    return buttons;
  }
  function pressed(root: HTMLElement): string[] {
    return options(root)
      .filter((button) => button.getAttribute('aria-checked') === 'true')
      .map((button) => button.textContent.trim());
  }

  it('works with a reactive FormControl: value, changes, disabled and touched', async () => {
    @Component({
      template: `<kawai-segmented-control
          label="Size"
          [options]="sizes"
          [formControl]="size"
          (valueChange)="changes.push($event)"
        /><button id="after">After</button>`,
      imports: [KawaiSegmentedControlComponent, ReactiveFormsModule],
    })
    class ReactiveComponent {
      readonly sizes = SIZES;
      readonly size = new FormControl<Size | null>('m');
      readonly changes: (Size | null)[] = [];
    }
    const fixture = TestBed.createComponent(ReactiveComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const control = fixture.componentInstance.size;
    expect(pressed(root)).toEqual(['Medium']);

    options(root)[0]?.focus();
    options(root)[1]?.focus(); // still inside: not touched
    expect(control.touched).toBe(false);
    root.querySelector<HTMLButtonElement>('#after')?.focus();
    expect(control.touched).toBe(true);

    options(root)[2]?.click();
    await fixture.whenStable();
    expect(control.value).toBe('l');
    expect(pressed(root)).toEqual(['Large']);

    control.setValue(null);
    await fixture.whenStable();
    expect(pressed(root)).toEqual([]);
    // Only the user's press emits; the form's own writes don't.
    expect(fixture.componentInstance.changes).toEqual(['l']);

    control.disable();
    await fixture.whenStable();
    expect(options(root)[0]?.getAttribute('aria-disabled')).toBe('true');
    options(root)[0]?.click();
    expect(control.value).toBeNull();
  });

  it('works with ngModel', async () => {
    @Component({
      template: `<kawai-segmented-control label="Size" [options]="sizes" [(ngModel)]="size" />`,
      imports: [KawaiSegmentedControlComponent, FormsModule],
    })
    class NgModelComponent {
      readonly sizes = SIZES;
      size: Size | null = 's';
    }
    const fixture = TestBed.createComponent(NgModelComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    expect(pressed(root)).toEqual(['Small']);
    options(root)[1]?.click();
    await fixture.whenStable();
    expect(fixture.componentInstance.size).toBe('m');
  });

  it('works with Signal Forms [formField], which also sets disabled from the schema', async () => {
    @Component({
      template: `<kawai-segmented-control
          label="Size"
          [options]="sizes"
          [formField]="order.size"
        /><button id="after">After</button>`,
      imports: [KawaiSegmentedControlComponent, FormField],
    })
    class SignalFormComponent {
      readonly sizes = SIZES;
      readonly locked = signal<boolean>(false);
      readonly model = signal<{ size: Size | null }>({ size: 'l' });
      readonly order = form(this.model, (path) => {
        disabled(path.size, { when: () => this.locked() });
      });
    }
    const fixture = TestBed.createComponent(SignalFormComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const app = fixture.componentInstance;
    expect(pressed(root)).toEqual(['Large']);

    expect(app.order.size().touched()).toBe(false);
    options(root)[0]?.focus();
    root.querySelector<HTMLButtonElement>('#after')?.focus();
    expect(app.order.size().touched()).toBe(true);

    options(root)[0]?.click();
    await fixture.whenStable();
    expect(app.model().size).toBe('s');

    app.model.set({ size: 'm' });
    await fixture.whenStable();
    expect(pressed(root)).toEqual(['Medium']);

    app.locked.set(true);
    await fixture.whenStable();
    options(root)[2]?.click();
    await fixture.whenStable();
    expect(app.model().size).toBe('m');
  });
});

describe('KawaiSegmentedControlComponent touched, required and invalid', () => {
  type Size = 's' | 'm' | 'l';
  const SIZES: KawaiSegmentedControlOption<Size>[] = [
    { value: 's', label: 'Small' },
    { value: 'm', label: 'Medium' },
    { value: 'l', label: 'Large' },
  ];

  it('says "required" on a radio group, and "invalid" once touched, from a form', async () => {
    @Component({
      template: `<kawai-segmented-control label="Size" [options]="sizes" [formControl]="size" />
        <button id="after">After</button>`,
      imports: [KawaiSegmentedControlComponent, ReactiveFormsModule],
    })
    class RequiredComponent {
      readonly sizes = SIZES;
      // eslint-disable-next-line @typescript-eslint/unbound-method
      readonly size = new FormControl<Size | null>(null, Validators.required);
    }
    const fixture = TestBed.createComponent(RequiredComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const group = root.querySelector('[role="radiogroup"]');
    if (!group) {
      throw new Error('radio group not rendered');
    }
    expect(group.getAttribute('aria-required')).toBe('true');
    expect(fixture.componentInstance.size.invalid).toBe(true);
    expect(group.hasAttribute('aria-invalid')).toBe(false); // not touched yet

    root.querySelector<HTMLButtonElement>('kawai-segmented-control button')?.focus();
    root.querySelector<HTMLButtonElement>('#after')?.focus();
    await fixture.whenStable();
    expect(group.getAttribute('aria-invalid')).toBe('true');
    await expectNoAxeViolations(root);
  });

  it('says "invalid" at once when an app binds it without touched; never "required" as toggles', async () => {
    @Component({
      template: `<kawai-segmented-control
        label="Size"
        semantics="toggle"
        required
        invalid
        [options]="sizes"
      />`,
      imports: [KawaiSegmentedControlComponent],
    })
    class HandWiredComponent {
      readonly sizes = SIZES;
    }
    const fixture = TestBed.createComponent(HandWiredComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const group = root.querySelector('[role="group"]');
    expect(group?.getAttribute('aria-invalid')).toBe('true');
    expect(group?.hasAttribute('aria-required')).toBe(false);
    await expectNoAxeViolations(root);
  });

  it('is touched by a click while focus is outside, as on macOS Safari, not while inside', async () => {
    @Component({
      template: `<kawai-segmented-control
        label="Size"
        [options]="sizes"
        (touch)="touches = touches + 1"
      />`,
      imports: [KawaiSegmentedControlComponent],
    })
    class ClickComponent {
      readonly sizes = SIZES;
      touches = 0;
    }
    const fixture = TestBed.createComponent(ClickComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('button'));
    const small = buttons.at(0);
    const medium = buttons.at(1);
    if (!small || !medium) {
      throw new Error('options not rendered');
    }
    small.click(); // jsdom, like Safari, doesn't focus a clicked button
    expect(fixture.componentInstance.touches).toBe(1);
    small.focus();
    medium.click(); // focus is inside: touched only once it leaves
    expect(fixture.componentInstance.touches).toBe(1);
  });
});

describe('KawaiSegmentedControlComponent default semantics', () => {
  @Component({
    template: `
      <kawai-segmented-control id="single" label="Size" [options]="options" value="s" />
      <kawai-segmented-control id="filter" label="Filter" deselectable [options]="options" />
    `,
    imports: [KawaiSegmentedControlComponent],
  })
  class DefaultsComponent {
    readonly options: KawaiSegmentedControlOption<string>[] = [
      { value: 's', label: 'Small' },
      { value: 'm', label: 'Medium' },
    ];
  }
  function role(params: {
    fixture: ComponentFixture<DefaultsComponent>;
    id: string;
  }): string | null {
    const { fixture, id } = params;

    const root = fixture.nativeElement as HTMLElement;
    return root.querySelector(`#${id} .options`)?.getAttribute('role') ?? null;
  }

  it('is a radio group, or toggle buttons when deselectable', async () => {
    const fixture = TestBed.createComponent(DefaultsComponent);
    await fixture.whenStable();
    expect(role({ fixture: fixture, id: 'single' })).toBe('radiogroup');
    expect(role({ fixture: fixture, id: 'filter' })).toBe('group');
  });

  it('lets a defaults level beat the deselectable default', async () => {
    TestBed.configureTestingModule({
      providers: [provideKawaiDefaults({ segmentedControl: { semantics: 'radio' } })],
    });
    const fixture = TestBed.createComponent(DefaultsComponent);
    await fixture.whenStable();
    expect(role({ fixture: fixture, id: 'filter' })).toBe('radiogroup');
  });
});

/** Radio semantics from a local level, under an app level that sets the shared label key. */
@Component({
  template: `
    <kawai-segmented-control
      id="radio"
      [label]="{ text: 'Clipped size', truncate: true, position: 'start' }"
      [options]="options"
      [(value)]="value"
    />
    <kawai-segmented-control
      id="toggle"
      label="Toggle"
      semantics="toggle"
      [options]="options"
      value="s"
    />
  `,
  imports: [KawaiSegmentedControlComponent],
  providers: [provideKawaiDefaults({ segmentedControl: { semantics: 'radio' } })],
})
class RadioComponent {
  readonly options: KawaiSegmentedControlOption<string>[] = [
    { value: 's', label: 'Small' },
    { value: 'm', label: 'Medium' },
    { value: 'l', label: 'Large' },
  ];
  readonly value = signal<string | null>(null);
}

describe('KawaiSegmentedControlComponent radio semantics', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});
  let fixture: ComponentFixture<RadioComponent>;
  function find(selector: string): HTMLElement {
    const element = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(selector);
    if (!element) {
      throw new Error(`${selector} not rendered`);
    }
    return element;
  }
  function radios(): HTMLButtonElement[] {
    return Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>(
        '#radio [role="radio"]',
      ),
    );
  }

  beforeEach(async () => {
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (
      this: Element,
    ): number {
      return this.classList.contains('label') ? 200 : 0;
    });
    appDefaults.set({ label: { align: 'end' } });
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults(appDefaults)] });
    fixture = TestBed.createComponent(RadioComponent);
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('renders a radio group with one tab stop: the selected option, else the first', async () => {
    expect(find('#radio .options').getAttribute('role')).toBe('radiogroup');
    expect(radios().map((radio) => radio.getAttribute('aria-checked'))).toEqual([
      'false',
      'false',
      'false',
    ]);
    expect(radios().map((radio) => radio.getAttribute('tabindex'))).toEqual(['0', '-1', '-1']);
    expect(radios()[0]?.hasAttribute('aria-pressed')).toBe(false);

    fixture.componentInstance.value.set('m');
    await fixture.whenStable();
    expect(radios().map((radio) => radio.getAttribute('tabindex'))).toEqual(['-1', '0', '-1']);
    expect(radios()[1]?.getAttribute('aria-checked')).toBe('true');
  });

  it('selects with Up and Down as well as Left and Right', async () => {
    const small = radios().at(0);
    const medium = radios().at(1);
    if (!small || !medium) {
      throw new Error('radios not rendered');
    }
    small.focus();
    small.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    await fixture.whenStable();
    expect(document.activeElement).toBe(medium);
    expect(fixture.componentInstance.value()).toBe('m');
    medium.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowUp', bubbles: true }));
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe('s');
  });

  it('lets an instance semantics beat the level, and opens a clipped label from the group', () => {
    expect(find('#toggle .options').getAttribute('role')).toBe('group');
    // A radio group is a control the label's tooltip opens from: no extra tab stop.
    expect(find('#radio .label').hasAttribute('tabindex')).toBe(false);
  });

  it('applies the shared label key and lays the label out at the start', () => {
    expect(find('#toggle .label').style.textAlign).toBe('end'); // shared key
    expect(find('#radio').classList).toContain('label-start');
    expect(find('#toggle').classList).not.toContain('label-start');
  });

  it('has no axe violations', async () => {
    fixture.componentInstance.value.set('l');
    await fixture.whenStable();
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });
});

/** Vertical controls in both semantics, and option text alignment from a local level. */
@Component({
  template: `
    <kawai-segmented-control
      id="column"
      label="Map mode"
      orientation="vertical"
      semantics="toggle"
      [options]="options"
      [(value)]="value"
    />
    <kawai-segmented-control
      id="radio-column"
      [label]="{ text: 'Radio column', position: 'start' }"
      orientation="vertical"
      [options]="options"
      [(value)]="radioValue"
    />
    <kawai-segmented-control id="row" label="Row" [options]="options" value="terrain" />
    <kawai-segmented-control
      id="own-align"
      label="Own"
      orientation="vertical"
      optionAlign="center"
      [options]="options"
      value="terrain"
    />
  `,
  imports: [KawaiSegmentedControlComponent],
})
class VerticalComponent {
  readonly options: KawaiSegmentedControlOption<string>[] = [
    { value: 'terrain', label: 'Terrain' },
    { value: 'latitude', label: 'Latitude' },
    { value: 'biome', label: 'Biome' },
  ];
  readonly value = signal<string | null>('terrain');
  readonly radioValue = signal<string | null>('terrain');
}

describe('KawaiSegmentedControlComponent vertical', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});
  let fixture: ComponentFixture<VerticalComponent>;
  function find(selector: string): HTMLElement {
    const element = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(selector);
    if (!element) {
      throw new Error(`${selector} not rendered`);
    }
    return element;
  }
  function options(id: string): HTMLButtonElement[] {
    return Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>(`#${id} button`),
    );
  }
  function option(params: { id: string; index: number }): HTMLButtonElement {
    const { id, index } = params;

    const element = options(id).at(index);
    if (!element) {
      throw new Error(`#${id} button ${index} not rendered`);
    }
    return element;
  }
  function aligns(id: string): string[] {
    return options(id).map((button) => button.querySelector('span')?.style.textAlign ?? '');
  }
  function press(params: { target: HTMLButtonElement; key: string }): KeyboardEvent {
    const { target, key } = params;

    const event = new KeyboardEvent('keydown', { key: key, bubbles: true, cancelable: true });
    target.dispatchEvent(event);
    return event;
  }

  beforeEach(async () => {
    appDefaults.set({});
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults(appDefaults)] });
    fixture = TestBed.createComponent(VerticalComponent);
    await fixture.whenStable();
  });

  it('lays the options out in a column and says so on a radio group only', () => {
    expect(find('#column').classList).toContain('vertical');
    expect(find('#row').classList).not.toContain('vertical');
    expect(find('#radio-column .options').getAttribute('aria-orientation')).toBe('vertical');
    expect(find('#row .options').getAttribute('aria-orientation')).toBe('horizontal');
    // A group of toggle buttons has no orientation to say.
    expect(find('#column .options').hasAttribute('aria-orientation')).toBe(false);
    expect(find('#radio-column').classList).toContain('label-start');
  });

  it('tells the CSS how many rows a column spans beside a start label, none in a row', () => {
    const count = '--_kawai-segmented-control-option-count';
    expect(find('#radio-column').style.getPropertyValue(count)).toBe('3');
    expect(find('#column').style.getPropertyValue(count)).toBe('3');
    expect(find('#row').style.getPropertyValue(count)).toBe('');
  });

  it('moves with Up and Down as toggle buttons, and leaves Left and Right to the browser', async () => {
    const [terrain, latitude, biome] = [0, 1, 2].map((index) =>
      option({ id: 'column', index: index }),
    );
    terrain.focus();
    press({ target: terrain, key: 'ArrowDown' });
    await fixture.whenStable();
    expect(document.activeElement).toBe(latitude);
    expect(fixture.componentInstance.value()).toBe('latitude');
    const right = press({ target: latitude, key: 'ArrowRight' });
    const left = press({ target: latitude, key: 'ArrowLeft' });
    expect(document.activeElement).toBe(latitude);
    expect(right.defaultPrevented || left.defaultPrevented).toBe(false);
    press({ target: latitude, key: 'End' });
    press({ target: biome, key: 'ArrowUp' });
    await fixture.whenStable();
    expect(document.activeElement).toBe(latitude);
    expect(fixture.componentInstance.value()).toBe('latitude');
  });

  it('moves with all four arrows as a radio group', async () => {
    const [terrain, latitude] = [0, 1].map((index) => option({ id: 'radio-column', index: index }));
    terrain.focus();
    press({ target: terrain, key: 'ArrowRight' });
    await fixture.whenStable();
    expect(document.activeElement).toBe(latitude);
    press({ target: latitude, key: 'ArrowUp' });
    await fixture.whenStable();
    expect(document.activeElement).toBe(terrain);
    expect(fixture.componentInstance.radioValue()).toBe('terrain');
  });

  it('aligns option text centred in a row and at the start in a column, unless set', async () => {
    expect(aligns('row')).toEqual(['center', 'center', 'center']);
    expect(aligns('column')).toEqual(['start', 'start', 'start']);
    expect(aligns('own-align')).toEqual(['center', 'center', 'center']); // instance

    appDefaults.set({ segmentedControl: { optionAlign: 'end' } });
    await fixture.whenStable();
    expect(aligns('row')).toEqual(['end', 'end', 'end']); // a level beats both defaults
    expect(aligns('column')).toEqual(['end', 'end', 'end']);
    expect(aligns('own-align')).toEqual(['center', 'center', 'center']); // instance still wins
  });

  it('takes its orientation from the defaults chain, the instance winning', async () => {
    appDefaults.set({ segmentedControl: { orientation: 'vertical' } });
    await fixture.whenStable();
    expect(find('#row').classList).toContain('vertical'); // app level
    expect(find('#row .options').getAttribute('aria-orientation')).toBe('vertical');
    expect(aligns('row')).toEqual(['start', 'start', 'start']); // a column's text alignment

    appDefaults.set({ segmentedControl: { orientation: 'horizontal' } });
    await fixture.whenStable();
    expect(find('#row').classList).not.toContain('vertical');
    expect(find('#column').classList).toContain('vertical'); // instance
  });

  it('has no axe violations', async () => {
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });
});

@Component({
  template: `
    <kawai-segmented-control
      id="lively"
      label="Mode"
      motion="expressive"
      value="a"
      [options]="[
        { value: 'a', label: 'A' },
        { value: 'b', label: 'B' },
      ]"
    />
    <kawai-segmented-control
      id="calm"
      label="Mode"
      value="a"
      [options]="[
        { value: 'a', label: 'A' },
        { value: 'b', label: 'B' },
      ]"
    />
  `,
  imports: [KawaiSegmentedControlComponent],
})
class MotionHostComponent {}

describe("KawaiSegmentedControlComponent with motion 'expressive'", () => {
  it('draws the checked look as one hidden highlight, anchored by a name of its own', async () => {
    const fixture = TestBed.createComponent(MotionHostComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const lively = root.querySelector<HTMLElement>('#lively');
    const calm = root.querySelector<HTMLElement>('#calm');

    const highlight = lively?.querySelector('.options > .highlight');
    expect(highlight?.getAttribute('aria-hidden')).toBe('true');
    expect(calm?.querySelector('.highlight')).toBeNull();

    const anchors = [lively, calm].map((host) =>
      host?.style.getPropertyValue('--_kawai-segmented-control-anchor'),
    );
    expect(anchors[0]).toMatch(/^--kawai-segmented-control-\d+-checked$/);
    expect(anchors[1]).not.toBe(anchors[0]);

    await expectNoAxeViolations(root);
  });
});

describe('KawaiSegmentedControlComponent looks', () => {
  @Component({
    template: `
      <kawai-segmented-control
        id="glass"
        look="glass"
        label="View"
        [options]="options"
        value="map"
      />
      <kawai-segmented-control id="plain" label="View" [options]="options" value="map" />
    `,
    imports: [KawaiSegmentedControlComponent],
  })
  class LooksHostComponent {
    readonly options: KawaiSegmentedControlOption<string>[] = [
      { value: 'map', label: 'Map' },
      { value: 'list', label: 'List' },
    ];
  }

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
              segmentedControl: {
                primary: { option: { shadow: '0 0 4px red', hover: { shadow: '0 0 8px red' } } },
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
    expect(
      style({ id: 'glass', name: '--_kawai-segmented-control-variant-option-background-checked' }),
    ).toBe('var(--kawai-sys-color-glass-thumb)');
    expect(style({ id: 'glass', name: '--_kawai-segmented-control-variant-backdrop-filter' })).toBe(
      'var(--kawai-sys-glass-backdrop-filter)',
    );
  });

  it('sets the looks a variant gives on the host, in every state', () => {
    expect(style({ id: 'plain', name: '--_kawai-segmented-control-variant-option-shadow' })).toBe(
      '0 0 4px red',
    );
    expect(
      style({ id: 'plain', name: '--_kawai-segmented-control-variant-option-shadow-hover' }),
    ).toBe('0 0 8px red');
    expect(
      style({ id: 'plain', name: '--_kawai-segmented-control-variant-option-shadow-disabled' }),
    ).toBe('none'); // a distinct state
    expect(
      style({ id: 'plain', name: '--_kawai-segmented-control-variant-option-backdrop-filter' }),
    ).toBe(''); // never set
  });
});

describe('KawaiSegmentedControlComponent haptics', () => {
  @Component({
    template: `
      <kawai-segmented-control
        label="View"
        [options]="options"
        [deselectable]="deselectable()"
        [disabled]="disabled()"
        [arrowKeys]="arrowKeys()"
        [(value)]="value"
      />
    `,
    imports: [KawaiSegmentedControlComponent],
  })
  class HapticsComponent {
    readonly options: KawaiSegmentedControlOption<string>[] = [
      { value: 'list', label: 'List' },
      { value: 'grid', label: 'Grid' },
      { value: 'map', label: 'Map', disabled: true },
    ];
    readonly value = signal<string | null>('list');
    readonly deselectable = signal<boolean>(false);
    readonly disabled = signal<boolean>(false);
    readonly arrowKeys = signal<'select' | 'focus'>('select');
  }

  let fixture: ComponentFixture<HapticsComponent>;
  let played: string[];

  function option(index: number): HTMLButtonElement {
    const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll('button');
    return buttons[index];
  }
  function press(params: { index: number; key: string }): void {
    const { index, key } = params;
    option(index).dispatchEvent(new KeyboardEvent('keydown', { key: key, bubbles: true }));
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

  it('plays select for a press and for arrow keys that select', async () => {
    option(1).click();
    await fixture.whenStable();
    press({ index: 1, key: 'ArrowLeft' });
    expect(fixture.componentInstance.value()).toBe('list');
    expect(played).toEqual(['select', 'select']);
  });

  it('plays deselect when a deselectable choice is cleared', async () => {
    fixture.componentInstance.deselectable.set(true);
    await fixture.whenStable();
    option(0).click();
    expect(fixture.componentInstance.value()).toBeNull();
    expect(played).toEqual(['deselect']);
  });

  it('plays nothing for the option chosen, a disabled one, moving focus, or code', async () => {
    const app = fixture.componentInstance;
    option(0).click();
    option(2).click();
    app.arrowKeys.set('focus');
    await fixture.whenStable();
    press({ index: 0, key: 'ArrowRight' });
    app.value.set('grid');
    app.disabled.set(true);
    await fixture.whenStable();
    option(0).click();
    expect(app.value()).toBe('grid');
    expect(played).toEqual([]);
  });
});
