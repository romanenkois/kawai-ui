import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../../../defaults/kawai-defaults';
import { expectNoAxeViolations } from '../../../testing/axe';
import type { KawaiDeepPartial } from '../../../utils/options/options';
import { KawaiButtonComponent } from '../../components/button/button.component';
import { KawaiCheckboxComponent } from '../../components/checkbox/checkbox.component';
import { KawaiMultiSelectComponent } from '../../components/multi-select/multi-select.component';
import { KawaiNumberStepperComponent } from '../../components/number-stepper/number-stepper.component';
import { KawaiProgressBarComponent } from '../../components/progress-bar/progress-bar.component';
import { KawaiRangeSliderComponent } from '../../components/range-slider/range-slider.component';
import { KawaiSegmentedControlComponent } from '../../components/segmented-control/segmented-control.component';
import { KawaiSelectComponent } from '../../components/select/select.component';
import { KawaiSliderComponent } from '../../components/slider/slider.component';
import { KawaiSwitchComponent } from '../../components/switch/switch.component';
import { KawaiTextFieldComponent } from '../../components/text-field/text-field.component';
import { KAWAI_LABEL_DEFAULTS } from './label.constant';
import { KawaiLabelDirective } from './label.directive';
import type { KawaiLabelOptions } from './label.model';
import { resolveHeadingChain, resolveLabelChain } from './label.util';

/**
 * A local level under the app level. jsdom has no layout, so `data-scroll-width` stands in for
 * a clipped element: its `scrollWidth` is that number while `clientWidth` stays 0.
 */
@Component({
  template: `
    <label id="plain" for="email" data-scroll-width="200" [kawaiLabel]="text()"></label>
    <input id="email" />

    <span id="own" [kawaiLabel]="{ text: 'Range', align: 'center', truncate: true }"></span>
    <span id="fits" kawaiLabel="Short"></span>
    <span id="silent" data-scroll-width="200" [kawaiLabel]="{ text: 'Quiet', tooltip: null }">
    </span>
  `,
  imports: [KawaiLabelDirective],
  providers: [provideKawaiDefaults({ label: { tooltip: { position: 'top' } } })],
})
class HostComponent {
  readonly text = signal<string>('Email address');
}

describe('KawaiLabelDirective', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});
  let fixture: ComponentFixture<HostComponent>;

  function label(id: string): HTMLElement {
    const element = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${id}`);
    if (!element) {
      throw new Error(`#${id} not rendered`);
    }
    return element;
  }
  function tooltip(): HTMLElement | null {
    return document.body.querySelector<HTMLElement>('.kawai-tooltip');
  }
  function hover(target: HTMLElement): void {
    target.dispatchEvent(new MouseEvent('mouseenter'));
  }

  beforeEach(async () => {
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (
      this: Element,
    ): number {
      return Number(this.getAttribute('data-scroll-width') ?? 0);
    });
    appDefaults.set({ label: { align: 'end', truncate: false }, tooltip: { showDelay: 0 } });
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults(appDefaults)] });
    fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
  });

  afterEach(() => {
    label('plain').dispatchEvent(new FocusEvent('focusout'));
    vi.restoreAllMocks();
  });

  it('writes the text and follows it', async () => {
    expect(label('plain').textContent).toBe('Email address');
    fixture.componentInstance.text.set('Email');
    await fixture.whenStable();
    expect(label('plain').textContent).toBe('Email');
  });

  it('takes options from the shared label key at the app level', () => {
    expect(label('plain').style.textAlign).toBe('end');
    expect(label('plain').classList).not.toContain('kawai-label-truncate');
  });

  it('lets instance options win', () => {
    expect(label('own').style.textAlign).toBe('center');
    expect(label('own').classList).toContain('kawai-label-truncate');
  });

  it('follows a signal default live', async () => {
    appDefaults.set({ tooltip: { showDelay: 0 } });
    await fixture.whenStable();
    expect(label('plain').style.textAlign).toBe('start'); // library default
    expect(label('plain').classList).toContain('kawai-label-truncate');
  });

  it('shows the full text in a tooltip only while truncated and clipped', async () => {
    hover(label('plain'));
    expect(tooltip()).toBeNull(); // app level: truncate off

    appDefaults.set({ tooltip: { showDelay: 0 } });
    await fixture.whenStable();
    hover(label('fits'));
    expect(tooltip()).toBeNull(); // not clipped
    hover(label('plain'));
    expect(tooltip()?.textContent).toBe('Email address');
  });

  it('opens the tooltip while the labelled control has keyboard focus', async () => {
    appDefaults.set({});
    await fixture.whenStable();
    const field = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('#email');
    if (!field) {
      throw new Error('#email not rendered');
    }
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    field.focus();
    expect(tooltip()?.textContent).toBe('Email address');
    field.blur();
    expect(tooltip()).toBeNull();
  });

  it('shows no tooltip when the label turns it off', async () => {
    appDefaults.set({ tooltip: { showDelay: 0 } });
    await fixture.whenStable();
    hover(label('silent'));
    expect(tooltip()).toBeNull();
  });

  it('has no axe violations', async () => {
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });
});

describe('resolveLabelChain', () => {
  it('turns the tooltip and the mark off for a hidden label, but not for a heading', () => {
    const levels = [{ label: { position: 'hidden' as const } }];
    const none = (): undefined => undefined;
    expect(
      resolveLabelChain({ levels: levels, own: none, input: 'A', defaults: KAWAI_LABEL_DEFAULTS })
        .tooltip,
    ).toBeNull();
    expect(
      resolveLabelChain({ levels: levels, own: none, input: 'A', defaults: KAWAI_LABEL_DEFAULTS })
        .requiredMark,
    ).toBeNull();
    expect(
      resolveHeadingChain({ levels: levels, own: none, input: 'A', defaults: KAWAI_LABEL_DEFAULTS })
        .tooltip,
    ).toEqual({});
  });
});

/**
 * Every control with a label beside it, under an app level that hides labels: each binds the
 * hidden class on its own label element, and lays `border` out as `top` (only the text field and
 * the select draw a border label; their own specs cover it).
 */
@Component({
  template: `
    <kawai-button id="button-hidden" label="Hidden">Go</kawai-button>
    <kawai-button id="button-border" [label]="{ text: 'Border', position: 'border' }">
      Go
    </kawai-button>
    <kawai-number-stepper id="number-stepper-hidden" label="Hidden" />
    <kawai-number-stepper
      id="number-stepper-border"
      [label]="{ text: 'Border', position: 'border' }"
    />
    <kawai-progress-bar id="progress-bar-hidden" label="Hidden" [value]="40" />
    <kawai-progress-bar
      id="progress-bar-border"
      [label]="{ text: 'Border', position: 'border' }"
      [value]="40"
    />
    <kawai-range-slider id="range-slider-hidden" label="Hidden" />
    <kawai-range-slider id="range-slider-border" [label]="{ text: 'Border', position: 'border' }" />
    <kawai-segmented-control id="segmented-control-hidden" label="Hidden" [options]="[]" />
    <kawai-segmented-control
      id="segmented-control-border"
      [label]="{ text: 'Border', position: 'border' }"
      [options]="[]"
    />
    <kawai-slider id="slider-hidden" label="Hidden" />
    <kawai-slider id="slider-border" [label]="{ text: 'Border', position: 'border' }" />
    <kawai-switch id="switch-hidden" label="Hidden" />
    <kawai-switch id="switch-border" [label]="{ text: 'Border', position: 'border' }" />
  `,
  imports: [
    KawaiButtonComponent,
    KawaiNumberStepperComponent,
    KawaiProgressBarComponent,
    KawaiRangeSliderComponent,
    KawaiSegmentedControlComponent,
    KawaiSliderComponent,
    KawaiSwitchComponent,
  ],
  providers: [provideKawaiDefaults({ label: { position: 'hidden' } })],
})
class PositionsComponent {}

describe('label positions in every control', () => {
  const controls = [
    'button',
    'number-stepper',
    'progress-bar',
    'range-slider',
    'segmented-control',
    'slider',
    'switch',
  ];

  it('hides the label but keeps its name, and treats border as top', async () => {
    const fixture = TestBed.createComponent(PositionsComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;

    for (const control of controls) {
      const hidden = root.querySelector(`#${control}-hidden .label`);
      expect(hidden?.classList, control).toContain('kawai-label-hidden');
      expect(hidden?.textContent, control).toBe('Hidden');

      const border = root.querySelector(`#${control}-border .label`);
      expect(border?.classList, control).not.toContain('kawai-label-hidden');

      for (const id of [`${control}-hidden`, `${control}-border`]) {
        expect(root.querySelector(`#${id}`)?.classList, id).not.toContain('label-start');
      }
    }
    await expectNoAxeViolations(root);
  });
});

/** An app's own label; `data-scroll-width` stands in for clipped text, as above. */
@Component({
  template: `
    <label id="bare" for="email" [kawaiLabel]="options()" [required]="required()"></label>
    <input id="email" [required]="required()" />
    <label id="static" for="name" kawaiLabel="Name" required></label>
    <input id="name" required />
    <span id="loose" kawaiLabel="Delivery notes" [required]="required()"></span>
  `,
  imports: [KawaiLabelDirective],
})
class RequiredLabelComponent {
  readonly options = signal<KawaiDeepPartial<KawaiLabelOptions>>({ text: 'Email' });
  readonly required = signal<boolean>(true);
}

describe('the required mark of kawaiLabel', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});
  let fixture: ComponentFixture<RequiredLabelComponent>;

  function label(id: string): HTMLElement {
    const element = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${id}`);
    if (!element) {
      throw new Error(`#${id} not rendered`);
    }
    return element;
  }
  function mark(id: string): string | null {
    return label(id).getAttribute('data-kawai-required-mark');
  }

  beforeEach(async () => {
    appDefaults.set({});
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults(appDefaults)] });
    fixture = TestBed.createComponent(RequiredLabelComponent);
    await fixture.whenStable();
  });

  it('shows while required, and leaves the text alone', async () => {
    expect(mark('bare')).toBe('*');
    expect(mark('static')).toBe('*');
    expect(label('bare').textContent).toBe('Email');

    fixture.componentInstance.required.set(false);
    await fixture.whenStable();
    expect(mark('bare')).toBeNull();
    expect(label('bare').textContent).toBe('Email');
    expect(label('bare').children).toHaveLength(0);
  });

  it('leaves a static `required` to the field', () => {
    expect(mark('static')).toBe('*');
    expect(label('static').hasAttribute('required')).toBe(false);
    expect(label('name').hasAttribute('required')).toBe(true);
  });

  it('takes its text from the defaults, and null turns it off', async () => {
    appDefaults.set({ label: { requiredMark: '(required)' } });
    await fixture.whenStable();
    expect(mark('bare')).toBe('(required)');

    fixture.componentInstance.options.set({ text: 'Email', requiredMark: null });
    await fixture.whenStable();
    expect(mark('bare')).toBeNull();
    expect(mark('static')).toBe('(required)');
  });

  it('follows the text and aligns it with the mark while it can be cut off', async () => {
    fixture.componentInstance.options.set({ text: 'Your email', align: 'end' });
    await fixture.whenStable();
    expect(label('bare').querySelector('.kawai-label-text')?.textContent).toBe('Your email');
    expect(label('bare').style.justifyContent).toBe('end');

    fixture.componentInstance.options.set({ text: 'Your email', truncate: false });
    await fixture.whenStable();
    expect(label('bare').children).toHaveLength(0);
    expect(label('bare').textContent).toBe('Your email');
    expect(mark('bare')).toBe('*');
  });

  it('has no mark without a text', async () => {
    fixture.componentInstance.options.set({ text: '' });
    await fixture.whenStable();
    expect(mark('bare')).toBeNull();
  });

  it('opens the tooltip when the text beside the mark is cut off', async () => {
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (
      this: Element,
    ): number {
      return this.classList.contains('kawai-label-text') ? 200 : 0;
    });
    appDefaults.set({ tooltip: { showDelay: 0 } });
    await fixture.whenStable();

    label('bare').dispatchEvent(new MouseEvent('mouseenter'));
    expect(document.body.querySelector('.kawai-tooltip')?.textContent).toBe('Email');
    label('bare').dispatchEvent(new FocusEvent('focusout'));
    vi.restoreAllMocks();
  });

  it('is a tab stop while the text beside the mark is cut off and no control is named', async () => {
    expect(label('loose').hasAttribute('tabindex')).toBe(false);

    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (
      this: Element,
    ): number {
      return this.classList.contains('kawai-label-text') ? 200 : 0;
    });
    fixture.componentInstance.required.set(false);
    await fixture.whenStable();
    expect(label('loose').hasAttribute('tabindex')).toBe(false);

    fixture.componentInstance.required.set(true);
    await fixture.whenStable();
    expect(label('loose').getAttribute('tabindex')).toBe('0');
    expect(label('bare').hasAttribute('tabindex')).toBe(false); // its field opens the tooltip
    vi.restoreAllMocks();
  });

  it('has no axe violations', async () => {
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });
});

/** Every control that can be required, in every state that matters for the mark. */
@Component({
  template: `
    <kawai-checkbox
      id="checkbox"
      label="Label"
      [required]="required()"
      [disabled]="disabled()"
      [readonly]="readonly()"
    />
    <kawai-multi-select
      id="multi-select"
      label="Label"
      [options]="options"
      [required]="required()"
      [disabled]="disabled()"
      [readonly]="readonly()"
    />
    <kawai-number-stepper
      id="number-stepper"
      label="Label"
      [required]="required()"
      [disabled]="disabled()"
      [readonly]="readonly()"
    />
    <kawai-segmented-control
      id="segmented-control"
      label="Label"
      [options]="[]"
      [required]="required()"
      [disabled]="disabled()"
    />
    <kawai-select
      id="select"
      label="Label"
      [options]="options"
      [required]="required()"
      [disabled]="disabled()"
      [readonly]="readonly()"
    />
    <kawai-switch
      id="switch"
      label="Label"
      [required]="required()"
      [disabled]="disabled()"
      [readonly]="readonly()"
    />
    <kawai-text-field
      id="text-field"
      label="Label"
      [required]="required()"
      [disabled]="disabled()"
      [readonly]="readonly()"
    />
  `,
  imports: [
    KawaiCheckboxComponent,
    KawaiMultiSelectComponent,
    KawaiNumberStepperComponent,
    KawaiSegmentedControlComponent,
    KawaiSelectComponent,
    KawaiSwitchComponent,
    KawaiTextFieldComponent,
  ],
})
class RequiredControlsComponent {
  readonly options = ['Ocean', 'Desert'];
  readonly required = signal<boolean>(true);
  readonly disabled = signal<boolean>(false);
  readonly readonly = signal<boolean>(false);
}

describe('the required mark in every control', () => {
  const controls = [
    'checkbox',
    'multi-select',
    'number-stepper',
    'segmented-control',
    'select',
    'switch',
    'text-field',
  ];
  const appDefaults = signal<KawaiDefaultsConfig>({});
  let fixture: ComponentFixture<RequiredControlsComponent>;

  /** The controls whose label shows `*`. */
  function marked(): string[] {
    const root = fixture.nativeElement as HTMLElement;
    return controls.filter((control) =>
      root.querySelector(`#${control} .label[data-kawai-required-mark='*']`),
    );
  }

  beforeEach(async () => {
    appDefaults.set({});
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults(appDefaults)] });
    fixture = TestBed.createComponent(RequiredControlsComponent);
    await fixture.whenStable();
  });

  it('shows by default while required', async () => {
    expect(marked()).toEqual(controls);
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);

    fixture.componentInstance.required.set(false);
    await fixture.whenStable();
    expect(marked()).toEqual([]);
  });

  it('shows in the border too', async () => {
    appDefaults.set({ label: { position: 'border' }, checkbox: { label: { position: 'border' } } });
    await fixture.whenStable();
    expect(marked()).toEqual(controls);
  });

  it('stays while disabled or read-only, unless it is only for editable controls', async () => {
    fixture.componentInstance.disabled.set(true);
    await fixture.whenStable();
    expect(marked()).toEqual(controls);

    appDefaults.set({ label: { requiredMarkWhen: 'editable' } });
    await fixture.whenStable();
    expect(marked()).toEqual([]);

    fixture.componentInstance.disabled.set(false);
    await fixture.whenStable();
    expect(marked()).toEqual(controls);

    fixture.componentInstance.readonly.set(true);
    await fixture.whenStable();
    expect(marked()).toEqual(['segmented-control']); // it has no read-only state
  });

  it('can be off for one component', async () => {
    appDefaults.set({ switch: { label: { requiredMark: null } } });
    await fixture.whenStable();
    expect(marked()).toEqual(controls.filter((control) => control !== 'switch'));
  });

  it("takes its color from the variant, and the label's own without one", async () => {
    const field = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('#text-field');
    const color = '--_kawai-text-field-variant-label-required-mark-color';
    expect(field?.style.getPropertyValue(color)).toBe('');

    appDefaults.set({
      looks: { plain: { textField: { primary: { label: { requiredMarkColor: 'red' } } } } },
    });
    await fixture.whenStable();
    expect(field?.style.getPropertyValue(color)).toBe('red');
  });
});

/** A group of toggles can't say that it is required, so its label doesn't either. */
@Component({
  template: `<kawai-segmented-control label="Label" [options]="[]" semantics="toggle" required />`,
  imports: [KawaiSegmentedControlComponent],
})
class RequiredTogglesComponent {}

it('a segmented control of toggles has no required mark', async () => {
  const fixture = TestBed.createComponent(RequiredTogglesComponent);
  await fixture.whenStable();
  const root = fixture.nativeElement as HTMLElement;
  expect(root.querySelector('.label')?.textContent).toBe('Label');
  expect(root.querySelector('[data-kawai-required-mark]')).toBeNull();
});
