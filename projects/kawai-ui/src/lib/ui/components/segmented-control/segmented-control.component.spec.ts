import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormControl, FormsModule, ReactiveFormsModule } from '@angular/forms';
import { FormField, disabled, form } from '@angular/forms/signals';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../../../defaults/kawai-defaults';
import { expectNoAxeViolations } from '../../../testing/axe';
import { SegmentedControlComponent } from './segmented-control.component';
import { SegmentedOption } from './segmented-control.model';

@Component({
  imports: [SegmentedControlComponent],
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
  `,
})
class HostComponent {
  readonly options: SegmentedOption<string>[] = [
    { value: 'list', label: 'List' },
    { value: 'grid', label: 'Grid' },
    { value: 'map', label: 'Map' },
  ];
  readonly value = signal<string | null>('list');
  readonly filter = signal<string | null>('list');
  readonly emitted: (string | null)[] = [];
}

describe('SegmentedControlComponent', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});
  let fixture: ComponentFixture<HostComponent>;

  function control(id: string): HTMLElement {
    const element = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${id}`);
    if (!element) throw new Error(`#${id} not rendered`);
    return element;
  }
  function label(id: string): HTMLElement {
    const element = control(id).querySelector<HTMLElement>('.label');
    if (!element) throw new Error(`#${id} .label not rendered`);
    return element;
  }
  function buttons(id: string): HTMLButtonElement[] {
    return Array.from(control(id).querySelectorAll('button'));
  }
  function button(id: string, index: number): HTMLButtonElement {
    const element = buttons(id).at(index);
    if (!element) throw new Error(`#${id} button ${index} not rendered`);
    return element;
  }
  function pressed(id: string): (string | null)[] {
    return buttons(id).map((button) => button.getAttribute('aria-pressed'));
  }
  function press(target: HTMLButtonElement, key: string): void {
    target.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
  }

  beforeEach(async () => {
    // jsdom has no layout: only the `long` control's label counts as clipped.
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (
      this: Element,
    ): number {
      return this.classList.contains('label') && this.closest('#long') ? 200 : 0;
    });
    appDefaults.set({ segmentedControl: { label: { truncate: false, align: 'center' } } });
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
    button('plain', 1).click();
    await fixture.whenStable();
    expect(fixture.componentInstance.value()).toBe('grid');
    expect(pressed('plain')).toEqual(['false', 'true', 'false']);
  });

  it('updates its own value on a press, also when the parent binds `[value]` one way', async () => {
    // `own` has a fixed value and no handler: `value` is a model, so the press still shows.
    button('own', 0).click();
    await fixture.whenStable();
    expect(pressed('own')).toEqual(['true', 'false', 'false']);
  });

  it('emits nothing when the selected option is pressed again', async () => {
    button('plain', 0).click();
    await fixture.whenStable();
    expect(fixture.componentInstance.emitted).toEqual([]);
    expect(pressed('plain')).toEqual(['true', 'false', 'false']);
  });

  it('clears the value when `deselectable` and the selected option is pressed again', async () => {
    button('clear', 0).click();
    await fixture.whenStable();
    expect(fixture.componentInstance.filter()).toBeNull();
    expect(pressed('clear')).toEqual(['false', 'false', 'false']);

    button('clear', 2).click();
    await fixture.whenStable();
    expect(fixture.componentInstance.filter()).toBe('map');
  });

  it('moves focus with Left, Right, Home and End without selecting, stopping at the ends', () => {
    const [list, grid, map] = [0, 1, 2].map((index) => button('plain', index));
    list.focus();
    press(list, 'ArrowRight');
    expect(document.activeElement).toBe(grid);
    press(grid, 'ArrowRight');
    press(map, 'ArrowRight');
    expect(document.activeElement).toBe(map); // stays at the end
    press(map, 'Home');
    expect(document.activeElement).toBe(list);
    press(list, 'ArrowLeft');
    expect(document.activeElement).toBe(list); // stays at the start
    press(list, 'End');
    expect(document.activeElement).toBe(map);
    press(map, 'ArrowLeft');
    expect(document.activeElement).toBe(grid);
    expect(fixture.componentInstance.emitted).toEqual([]);
  });

  it('swaps Left and Right in a right-to-left layout', () => {
    const [list, grid] = [0, 1].map((index) => button('rtl', index));
    list.focus();
    press(list, 'ArrowLeft');
    expect(document.activeElement).toBe(grid);
    press(grid, 'ArrowRight');
    expect(document.activeElement).toBe(list);
  });

  it('leaves arrows with a modifier and Up/Down to the browser', () => {
    const list = button('plain', 0);
    list.focus();
    const back = new KeyboardEvent('keydown', {
      key: 'ArrowRight',
      altKey: true,
      cancelable: true,
    });
    list.dispatchEvent(back);
    press(list, 'ArrowDown');
    expect(document.activeElement).toBe(list);
    expect(back.defaultPrevented).toBe(false);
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
  imports: [SegmentedControlComponent],
  template: `
    <kawai-segmented-control
      label="Plan"
      [options]="options"
      [value]="value"
      [disabled]="disabled()"
      (valueChange)="value = $event"
    />
  `,
})
class DisabledSegmentedComponent {
  readonly options: SegmentedOption<'free' | 'pro' | 'team'>[] = [
    { value: 'free', label: 'Free' },
    { value: 'pro', label: 'Pro', disabled: true },
    { value: 'team', label: 'Team' },
  ];
  value: 'free' | 'pro' | 'team' | null = 'free';
  readonly disabled = signal<boolean>(false);
}

describe('SegmentedControlComponent disabled', () => {
  let fixture: ComponentFixture<DisabledSegmentedComponent>;
  function option(index: number): HTMLButtonElement {
    const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>(
      'button',
    );
    const button = buttons.item(index) as HTMLButtonElement | null;
    if (!button) throw new Error(`option ${index} not rendered`);
    return button;
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(DisabledSegmentedComponent);
    await fixture.whenStable();
  });

  it('keeps a disabled option focusable and in the arrow order, but not pressable', async () => {
    expect(option(1).getAttribute('aria-disabled')).toBe('true');
    expect(option(0).hasAttribute('aria-disabled')).toBe(false);
    option(1).click();
    await fixture.whenStable();
    expect(fixture.componentInstance.value).toBe('free');

    option(0).focus();
    option(0).dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
    expect(document.activeElement).toBe(option(1));
  });

  it('disables every option, keeping the pressed one pressed', async () => {
    fixture.componentInstance.disabled.set(true);
    await fixture.whenStable();
    for (const index of [0, 1, 2]) {
      expect(option(index).getAttribute('aria-disabled')).toBe('true');
    }
    option(2).click();
    await fixture.whenStable();
    expect(fixture.componentInstance.value).toBe('free');
    expect(option(0).getAttribute('aria-pressed')).toBe('true');
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });
});

describe('SegmentedControlComponent in forms', () => {
  type Size = 's' | 'm' | 'l';
  const SIZES: SegmentedOption<Size>[] = [
    { value: 's', label: 'Small' },
    { value: 'm', label: 'Medium' },
    { value: 'l', label: 'Large' },
  ];
  function options(root: HTMLElement): HTMLButtonElement[] {
    const buttons = Array.from(
      root.querySelectorAll<HTMLButtonElement>('kawai-segmented-control button'),
    );
    if (buttons.length !== 3) throw new Error('options not rendered');
    return buttons;
  }
  function pressed(root: HTMLElement): string[] {
    return options(root)
      .filter((button) => button.getAttribute('aria-pressed') === 'true')
      .map((button) => button.textContent.trim());
  }

  it('works with a reactive FormControl: value, changes, disabled and touched', async () => {
    @Component({
      imports: [SegmentedControlComponent, ReactiveFormsModule],
      template: `<kawai-segmented-control
          label="Size"
          [options]="sizes"
          [formControl]="size"
        /><button id="after">After</button>`,
    })
    class ReactiveComponent {
      readonly sizes = SIZES;
      readonly size = new FormControl<Size | null>('m');
    }
    const fixture = TestBed.createComponent(ReactiveComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const control = fixture.componentInstance.size;
    expect(pressed(root)).toEqual(['Medium']);

    options(root)[2]?.click();
    await fixture.whenStable();
    expect(control.value).toBe('l');
    expect(pressed(root)).toEqual(['Large']);

    control.setValue(null);
    await fixture.whenStable();
    expect(pressed(root)).toEqual([]);

    options(root)[0]?.focus();
    options(root)[1]?.focus(); // still inside: not touched
    expect(control.touched).toBe(false);
    root.querySelector<HTMLButtonElement>('#after')?.focus();
    expect(control.touched).toBe(true);

    control.disable();
    await fixture.whenStable();
    expect(options(root)[0]?.getAttribute('aria-disabled')).toBe('true');
    options(root)[0]?.click();
    expect(control.value).toBeNull();
  });

  it('works with ngModel', async () => {
    @Component({
      imports: [SegmentedControlComponent, FormsModule],
      template: `<kawai-segmented-control label="Size" [options]="sizes" [(ngModel)]="size" />`,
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
      imports: [SegmentedControlComponent, FormField],
      template: `<kawai-segmented-control
        label="Size"
        [options]="sizes"
        [formField]="order.size"
      />`,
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
