import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../../defaults/kawai-defaults';
import { KawaiAccordionBodyDirective } from '../../ui/components/accordion/accordion-templates.directive';
import { KawaiAccordionComponent } from '../../ui/components/accordion/accordion.component';
import { KAWAI_ACCORDION_DEFAULTS } from '../../ui/components/accordion/accordion.constant';
import { KawaiBreadcrumbsComponent } from '../../ui/components/breadcrumbs/breadcrumbs.component';
import { KawaiButtonComponent } from '../../ui/components/button/button.component';
import { KAWAI_BUTTON_DEFAULTS } from '../../ui/components/button/button.constant';
import { KawaiCheckboxComponent } from '../../ui/components/checkbox/checkbox.component';
import { KAWAI_CHECKBOX_DEFAULTS } from '../../ui/components/checkbox/checkbox.constant';
import { KawaiDropdownComponent } from '../../ui/components/dropdown/dropdown.component';
import { KAWAI_DROPDOWN_DEFAULTS } from '../../ui/components/dropdown/dropdown.constant';
import { KawaiInfoPanelComponent } from '../../ui/components/info-panel/info-panel.component';
import { KawaiMenuComponent } from '../../ui/components/menu/menu.component';
import { KAWAI_MENU_DEFAULTS } from '../../ui/components/menu/menu.constant';
import { KawaiMultiSelectComponent } from '../../ui/components/multi-select/multi-select.component';
import { KAWAI_MULTI_SELECT_DEFAULTS } from '../../ui/components/multi-select/multi-select.constant';
import { KawaiNumberStepperComponent } from '../../ui/components/number-stepper/number-stepper.component';
import { KAWAI_NUMBER_STEPPER_DEFAULTS } from '../../ui/components/number-stepper/number-stepper.constant';
import { KawaiProgressBarComponent } from '../../ui/components/progress-bar/progress-bar.component';
import { KAWAI_PROGRESS_BAR_DEFAULTS } from '../../ui/components/progress-bar/progress-bar.constant';
import { KawaiRangeSliderComponent } from '../../ui/components/range-slider/range-slider.component';
import { KAWAI_RANGE_SLIDER_DEFAULTS } from '../../ui/components/range-slider/range-slider.constant';
import { KawaiSegmentedControlComponent } from '../../ui/components/segmented-control/segmented-control.component';
import { KAWAI_SEGMENTED_CONTROL_DEFAULTS } from '../../ui/components/segmented-control/segmented-control.constant';
import { KawaiSelectComponent } from '../../ui/components/select/select.component';
import { KAWAI_SELECT_DEFAULTS } from '../../ui/components/select/select.constant';
import { KawaiSliderComponent } from '../../ui/components/slider/slider.component';
import { KAWAI_SLIDER_DEFAULTS } from '../../ui/components/slider/slider.constant';
import { KawaiSpinnerComponent } from '../../ui/components/spinner/spinner.component';
import { KawaiSwitchComponent } from '../../ui/components/switch/switch.component';
import { KAWAI_SWITCH_DEFAULTS } from '../../ui/components/switch/switch.constant';
import { KawaiTextFieldComponent } from '../../ui/components/text-field/text-field.component';
import { KAWAI_TEXT_FIELD_DEFAULTS } from '../../ui/components/text-field/text-field.constant';
import { KAWAI_TOOLTIP_STYLE_DEFAULTS } from '../../ui/directives/tooltip/tooltip.constant';

describe('the built-in looks', () => {
  const surfaces = {
    accordion: KAWAI_ACCORDION_DEFAULTS.looks,
    button: KAWAI_BUTTON_DEFAULTS.looks,
    checkbox: KAWAI_CHECKBOX_DEFAULTS.looks,
    dropdown: KAWAI_DROPDOWN_DEFAULTS.looks,
    menu: KAWAI_MENU_DEFAULTS.looks,
    multiSelect: KAWAI_MULTI_SELECT_DEFAULTS.looks,
    numberStepper: KAWAI_NUMBER_STEPPER_DEFAULTS.looks,
    progressBar: KAWAI_PROGRESS_BAR_DEFAULTS.looks,
    rangeSlider: KAWAI_RANGE_SLIDER_DEFAULTS.looks,
    segmentedControl: KAWAI_SEGMENTED_CONTROL_DEFAULTS.looks,
    select: KAWAI_SELECT_DEFAULTS.looks,
    slider: KAWAI_SLIDER_DEFAULTS.looks,
    switch: KAWAI_SWITCH_DEFAULTS.looks,
    textField: KAWAI_TEXT_FIELD_DEFAULTS.looks,
    tooltip: KAWAI_TOOLTIP_STYLE_DEFAULTS.looks,
  };

  it('have the same variants', () => {
    for (const [component, looks] of Object.entries(surfaces)) {
      const variants = Object.keys(looks.plain);
      expect(Object.keys(looks.raised), `${component}, raised`).toEqual(variants);
      expect(Object.keys(looks.glass), `${component}, glass`).toEqual(variants);
    }
  });

  it('leave a text button flat, whatever the default variant has', async () => {
    @Component({
      template: `
        @for (look of looks; track look) {
          <kawai-button [look]="look" variant="tertiary">Cancel</kawai-button>
          <kawai-button [look]="look" variant="bare">Skip</kawai-button>
        }
      `,
      imports: [KawaiButtonComponent],
    })
    class ButtonsComponent {
      protected readonly looks = ['raised', 'glass'] as const;
    }
    const fixture = TestBed.createComponent(ButtonsComponent);
    await fixture.whenStable();

    const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>(
      'kawai-button',
    );
    expect(buttons).toHaveLength(4);
    for (const { style } of buttons) {
      for (const state of ['', '-hover', '-loading', '-success', '-error', '-disabled']) {
        expect(style.getPropertyValue(`--_kawai-button-variant-shadow${state}`), state).toBe(
          'none',
        );
        expect(
          style.getPropertyValue(`--_kawai-button-variant-backdrop-filter${state}`),
          state,
        ).toMatch(/^(none)?$/);
      }
    }
  });
});

/** Every component, so each one's variant and size are seen to reach its host. */
@Component({
  template: `
    <kawai-accordion heading="Details" [expanded]="false"
      ><ng-template kawaiAccordionBody>Body</ng-template></kawai-accordion
    >
    <kawai-breadcrumbs
      [items]="[
        { text: 'Home', value: 'home' },
        { text: 'Here', value: 'here' },
      ]"
    />
    <kawai-button>Save</kawai-button>
    <kawai-checkbox label="Terms" [value]="false" />
    <kawai-dropdown>Card</kawai-dropdown>
    <kawai-info-panel [items]="[{ type: 'title', text: 'Tile' }]" />
    <kawai-menu [items]="['Edit']" />
    <kawai-multi-select label="Biomes" [options]="['Ocean']" />
    <kawai-number-stepper label="Count" [value]="1" />
    <kawai-progress-bar label="Upload" [value]="40" />
    <kawai-range-slider label="Range" [value]="{ start: 10, end: 20 }" />
    <kawai-segmented-control label="Mode" [options]="[{ value: 'a', label: 'A' }]" value="a" />
    <kawai-select label="Biome" [options]="['Ocean']" />
    <kawai-slider label="Level" [value]="5" />
    <kawai-spinner />
    <kawai-switch label="Wireframe" [value]="false" />
    <kawai-text-field label="Name" value="" />
  `,
  imports: [
    KawaiAccordionBodyDirective,
    KawaiAccordionComponent,
    KawaiBreadcrumbsComponent,
    KawaiButtonComponent,
    KawaiCheckboxComponent,
    KawaiDropdownComponent,
    KawaiInfoPanelComponent,
    KawaiMenuComponent,
    KawaiMultiSelectComponent,
    KawaiNumberStepperComponent,
    KawaiProgressBarComponent,
    KawaiRangeSliderComponent,
    KawaiSegmentedControlComponent,
    KawaiSelectComponent,
    KawaiSliderComponent,
    KawaiSpinnerComponent,
    KawaiSwitchComponent,
    KawaiTextFieldComponent,
  ],
})
class EveryComponent {}

describe('every component', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});
  let fixture: ComponentFixture<EveryComponent>;
  const selectors = [
    'kawai-accordion',
    'kawai-breadcrumbs',
    'kawai-button',
    'kawai-checkbox',
    'kawai-dropdown',
    'kawai-info-panel',
    'kawai-menu',
    'kawai-multi-select',
    'kawai-number-stepper',
    'kawai-progress-bar',
    'kawai-range-slider',
    'kawai-segmented-control',
    'kawai-select',
    'kawai-slider',
    'kawai-spinner',
    'kawai-switch',
    'kawai-text-field',
  ];

  function hostOf(selector: string): HTMLElement {
    const element = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(selector);
    if (!element) {
      throw new Error(`${selector} not rendered`);
    }
    return element;
  }
  /** The host's private properties of one kind (`variant` or `size`). */
  function properties(params: {
    selector: string;
    kind: 'variant' | 'size';
  }): Record<string, string> {
    const { selector, kind } = params;

    const host = hostOf(selector);
    const prefix = `--_${selector}-${kind}-`;
    const found: Record<string, string> = {};
    for (let i = 0; i < host.style.length; i++) {
      const name = host.style.item(i);
      if (name.startsWith(prefix)) {
        found[name] = host.style.getPropertyValue(name);
      }
    }
    return found;
  }

  beforeEach(async () => {
    vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    appDefaults.set({});
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults(appDefaults)] });
    fixture = TestBed.createComponent(EveryComponent);
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('puts its default variant and md size on its host', () => {
    for (const selector of selectors) {
      expect(
        Object.keys(properties({ selector: selector, kind: 'variant' })).length,
        selector,
      ).toBeGreaterThan(0);
      expect(
        Object.keys(properties({ selector: selector, kind: 'size' })).length,
        selector,
      ).toBeGreaterThan(0);
    }
  });

  it('follows the shared size key, live', async () => {
    const medium = selectors.map((selector) => properties({ selector: selector, kind: 'size' }));
    appDefaults.set({ size: 'sm' });
    await fixture.whenStable();
    selectors.forEach((selector, i) => {
      expect(properties({ selector: selector, kind: 'size' }), selector).not.toEqual(medium[i]);
    });
  });

  it('takes a shared size only one component has, the others keeping theirs', async () => {
    const medium = properties({ selector: 'kawai-dropdown', kind: 'size' });
    appDefaults.set({ size: 'xl', switch: { sizes: { xl: { trackSize: '5rem' } } } });
    await fixture.whenStable();

    const { '--_kawai-switch-size-track-size': trackSize } = properties({
      selector: 'kawai-switch',
      kind: 'size',
    });
    expect(trackSize).toBe('5rem');
    expect(properties({ selector: 'kawai-dropdown', kind: 'size' })).toEqual(medium);
    expect(console.warn).toHaveBeenCalledWith(
      expect.stringContaining('kawai-dropdown: size `xl` has no values'),
    );
  });

  it('has no motion class by default, and follows the shared motion key, live', async () => {
    for (const selector of selectors) {
      expect(hostOf(selector).className, selector).not.toMatch(/kawai-motion-/);
    }

    appDefaults.set({ motion: 'expressive' });
    await fixture.whenStable();
    for (const selector of selectors) {
      expect(hostOf(selector).classList, selector).toContain('kawai-motion-expressive');
    }

    appDefaults.set({ motion: 'none' });
    await fixture.whenStable();
    for (const selector of selectors) {
      expect(hostOf(selector).classList, selector).toContain('kawai-motion-none');
      expect(hostOf(selector).classList, selector).not.toContain('kawai-motion-expressive');
    }
  });

  it('fades only the control by default, and the label too with the shared key, live', async () => {
    const withLabel = [
      'kawai-button',
      'kawai-checkbox',
      'kawai-multi-select',
      'kawai-number-stepper',
      'kawai-range-slider',
      'kawai-segmented-control',
      'kawai-select',
      'kawai-slider',
      'kawai-switch',
      'kawai-text-field',
    ];
    for (const selector of withLabel) {
      expect(hostOf(selector).classList, selector).not.toContain('kawai-disabled-all');
    }

    appDefaults.set({ disabledStyle: 'all' });
    await fixture.whenStable();
    for (const selector of withLabel) {
      expect(hostOf(selector).classList, selector).toContain('kawai-disabled-all');
    }

    appDefaults.set({ disabledStyle: 'all', textField: { disabledStyle: 'control' } });
    await fixture.whenStable();
    expect(hostOf('kawai-text-field').classList).not.toContain('kawai-disabled-all');
    expect(hostOf('kawai-select').classList).toContain('kawai-disabled-all');
  });

  it("lets a component's own motion key beat the shared one", async () => {
    appDefaults.set({ motion: 'none', button: { motion: 'expressive' } });
    await fixture.whenStable();
    expect(hostOf('kawai-button').classList).toContain('kawai-motion-expressive');
    expect(hostOf('kawai-switch').classList).toContain('kawai-motion-none');
  });

  it("adds a variant's class from the app level", async () => {
    appDefaults.set({
      switch: { variant: 'quiet' },
      looks: { plain: { switch: { quiet: { extends: 'primary', class: 'quiet' } } } },
    });
    await fixture.whenStable();
    expect(hostOf('kawai-switch').classList).toContain('quiet');
  });
});

@Component({
  template: `<kawai-switch label="Wireframe" [value]="false" />`,
  imports: [KawaiSwitchComponent],
  providers: [provideKawaiDefaults({ switch: { variant: 'unset', size: 'unset' } })],
})
class UnsetSwitchComponent {}

describe('a name no level defines', () => {
  let warn: ReturnType<typeof vi.spyOn>;

  beforeEach(() => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('falls back to the name a farther level chose, and warns', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideKawaiDefaults({
          switch: { variant: 'quiet', size: 'lg' },
          looks: { plain: { switch: { quiet: { extends: 'primary', class: 'quiet' } } } },
        }),
      ],
    });
    const fixture = TestBed.createComponent(UnsetSwitchComponent);
    await fixture.whenStable();
    const host = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>('kawai-switch');
    if (!host) {
      throw new Error('kawai-switch not rendered');
    }
    expect(host.classList).toContain('quiet');
    expect(host.style.getPropertyValue('--_kawai-switch-size-track-size')).toBe(
      'var(--kawai-sys-size-control-md)',
    ); // lg
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('variant `unset`'));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('using `quiet`'));
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('using `lg`'));
  });
});

declare module '../../ui/components/switch/switch.model' {
  interface KawaiSwitchVariantRegistry {
    quiet: true;
    unset: true;
  }
  interface KawaiSwitchSizeRegistry {
    unset: true;
    xl: true;
  }
}

@Component({
  template: `
    <kawai-switch id="own" label="Own" [value]="false" motion="subtle" />
    <kawai-switch id="local" label="Local" [value]="false" />
  `,
  imports: [KawaiSwitchComponent],
  providers: [provideKawaiDefaults({ switch: { motion: 'expressive' } })],
})
class MotionLevelsComponent {}

describe('motion', () => {
  let fixture: ComponentFixture<MotionLevelsComponent>;

  function host(id: string): HTMLElement {
    const element = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${id}`);
    if (!element) {
      throw new Error(`#${id} not rendered`);
    }
    return element;
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults({ motion: 'none' })] });
    fixture = TestBed.createComponent(MotionLevelsComponent);
    await fixture.whenStable();
  });

  it('lets a nearer component key beat a farther shared one', () => {
    expect(host('local').classList).toContain('kawai-motion-expressive');
  });

  it('lets the instance input win over every level', () => {
    expect(host('own').className).not.toMatch(/kawai-motion-/);
  });
});

@Component({
  template: `<kawai-switch label="Shared" [value]="false" />`,
  imports: [KawaiSwitchComponent],
  providers: [provideKawaiDefaults({ motion: 'expressive' })],
})
class NearerSharedMotionComponent {}

describe('a shared motion key nearer than the component key', () => {
  it("doesn't beat the component's own key", async () => {
    TestBed.configureTestingModule({
      providers: [provideKawaiDefaults({ switch: { motion: 'none' } })],
    });
    const fixture = TestBed.createComponent(NearerSharedMotionComponent);
    await fixture.whenStable();
    const host = (fixture.nativeElement as HTMLElement).querySelector('kawai-switch');
    expect(host?.classList).toContain('kawai-motion-none');
  });
});
