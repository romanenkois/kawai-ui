import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../../../defaults/kawai-defaults';
import { KAWAI_BREADCRUMBS_DEFAULTS } from '../../components/breadcrumbs/breadcrumbs.constant';
import { KAWAI_BUTTON_DEFAULTS } from '../../components/button/button.constant';
import { KAWAI_MULTI_SELECT_DEFAULTS } from '../../components/multi-select/multi-select.constant';
import { KawaiNumberStepperComponent } from '../../components/number-stepper/number-stepper.component';
import { KAWAI_NUMBER_STEPPER_DEFAULTS } from '../../components/number-stepper/number-stepper.constant';
import { KAWAI_PROGRESS_BAR_DEFAULTS } from '../../components/progress-bar/progress-bar.constant';
import { KAWAI_RANGE_SLIDER_DEFAULTS } from '../../components/range-slider/range-slider.constant';
import { KAWAI_SELECT_DEFAULTS } from '../../components/select/select.constant';
import { KAWAI_SWITCH_DEFAULTS } from '../../components/switch/switch.constant';
import { KAWAI_TEXT_FIELD_DEFAULTS } from '../../components/text-field/text-field.constant';
import { KAWAI_STRINGS_EN } from './strings.constant';

/** Under the app level: a local level that sets only the shared key. */
@Component({
  template: `
    <kawai-number-stepper id="plain" label="Speed" [value]="1" />
    <kawai-number-stepper id="own" label="Speed" [value]="1" [strings]="{ decrease: 'Own −' }" />
  `,
  imports: [KawaiNumberStepperComponent],
  providers: [
    provideKawaiDefaults({ strings: { numberStepper: { increase: 'Local + {label}' } } }),
  ],
})
class HostComponent {}

describe('strings', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});
  let fixture: ComponentFixture<HostComponent>;

  function buttonName(params: { id: string; index: number }): string | null {
    const { id, index } = params;

    const stepper = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${id}`);
    if (!stepper) {
      throw new Error(`#${id} not rendered`);
    }
    const button = stepper.querySelectorAll('button').item(index);
    return button.getAttribute('aria-label');
  }

  async function render(config: KawaiDefaultsConfig): Promise<void> {
    appDefaults.set(config);
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults(appDefaults)] });
    fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
  }

  it('applies the shared key at any level, nearest first', async () => {
    await render({
      strings: { numberStepper: { decrease: 'App − {label}', increase: 'App + {label}' } },
    });

    expect(buttonName({ id: 'plain', index: 0 })).toBe('App − Speed');
    expect(buttonName({ id: 'plain', index: 1 })).toBe('Local + Speed');
  });

  it("lets the component's own key beat the shared key, even one set nearer", async () => {
    await render({ numberStepper: { strings: { increase: 'Own key + {label}' } } });

    // The local level's shared `strings` is nearer, but the app level's own key still wins.
    expect(buttonName({ id: 'plain', index: 1 })).toBe('Own key + Speed');
    expect(buttonName({ id: 'plain', index: 0 })).toBe('Decrease Speed');
  });

  it('lets the instance input win, text by text', async () => {
    await render({ numberStepper: { strings: { decrease: 'App −' } } });

    expect(buttonName({ id: 'own', index: 0 })).toBe('Own −');
    expect(buttonName({ id: 'own', index: 1 })).toBe('Local + Speed');
  });

  it('follows a signal default live', async () => {
    await render({});
    expect(buttonName({ id: 'plain', index: 0 })).toBe('Decrease Speed');

    appDefaults.set({ strings: { numberStepper: { decrease: 'Weniger {label}' } } });
    await fixture.whenStable();
    expect(buttonName({ id: 'plain', index: 0 })).toBe('Weniger Speed');
  });

  it('is the English of every component', () => {
    expect(KAWAI_BREADCRUMBS_DEFAULTS.strings).toBe(KAWAI_STRINGS_EN.breadcrumbs);
    expect(KAWAI_BUTTON_DEFAULTS.strings).toBe(KAWAI_STRINGS_EN.button);
    expect(KAWAI_MULTI_SELECT_DEFAULTS.strings).toBe(KAWAI_STRINGS_EN.multiSelect);
    expect(KAWAI_NUMBER_STEPPER_DEFAULTS.strings).toBe(KAWAI_STRINGS_EN.numberStepper);
    expect(KAWAI_PROGRESS_BAR_DEFAULTS.strings).toBe(KAWAI_STRINGS_EN.progressBar);
    expect(KAWAI_RANGE_SLIDER_DEFAULTS.strings).toBe(KAWAI_STRINGS_EN.rangeSlider);
    expect(KAWAI_SELECT_DEFAULTS.strings).toBe(KAWAI_STRINGS_EN.select);
    expect(KAWAI_SWITCH_DEFAULTS.strings).toBe(KAWAI_STRINGS_EN.switch);
    expect(KAWAI_TEXT_FIELD_DEFAULTS.strings).toBe(KAWAI_STRINGS_EN.textField);
  });
});
