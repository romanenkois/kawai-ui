import { Component, computed, signal } from '@angular/core';
import {
  KawaiAccordionBodyDirective,
  KawaiAccordionComponent,
  KawaiButtonComponent,
  KawaiCheckboxComponent,
  type KawaiDefaultsConfig,
  KawaiDropdownComponent,
  KawaiDropdownTriggerDirective,
  type KawaiHapticKind,
  KawaiMultiSelectComponent,
  KawaiNumberStepperComponent,
  KawaiRangeSliderComponent,
  KawaiSegmentedControlComponent,
  type KawaiSegmentedControlOption,
  KawaiSelectComponent,
  KawaiSliderComponent,
  KawaiSwitchComponent,
  provideKawaiDefaults,
} from 'kawai-ui';

type Mode = 'off' | 'browser' | 'own';

/** What the picker chose, for this page's own `provideKawaiDefaults()` level. */
const pageDefaults = signal<KawaiDefaultsConfig>({});

/**
 * Every control that plays haptics, to feel in Chrome on an Android phone. The picker at the top is
 * an app's setting: off, the browser's vibration, or a function that also says what it was given.
 */
@Component({
  selector: 'app-haptics-page',
  imports: [
    KawaiAccordionBodyDirective,
    KawaiAccordionComponent,
    KawaiButtonComponent,
    KawaiCheckboxComponent,
    KawaiDropdownComponent,
    KawaiDropdownTriggerDirective,
    KawaiMultiSelectComponent,
    KawaiNumberStepperComponent,
    KawaiRangeSliderComponent,
    KawaiSegmentedControlComponent,
    KawaiSelectComponent,
    KawaiSliderComponent,
    KawaiSwitchComponent,
  ],
  providers: [provideKawaiDefaults(pageDefaults)],
  template: `
    <section class="page">
      <h1>Haptics</h1>
      <kawai-segmented-control
        label="Haptics"
        [options]="modes"
        [value]="mode()"
        (valueChange)="setMode($event)"
      />
      <p class="note" aria-live="polite">{{ note() }}</p>

      <h2>Values</h2>
      <kawai-switch label="Switch" />
      <kawai-checkbox label="Checkbox" />
      <kawai-segmented-control label="Segmented control" deselectable [options]="periods" />
      <kawai-number-stepper label="Number stepper, 0 to 5" [min]="0" [max]="5" [value]="2" />
      <kawai-select label="Select" clearButton [options]="biomes" />
      <kawai-multi-select label="Multi-select" selectAll clearButton [options]="biomes" />

      <h2>Sliders</h2>
      <kawai-slider label="Fine, by 1" [value]="40" />
      <kawai-slider label="Coarse, by 10" ticks="steps" [step]="10" [value]="40" />
      <kawai-slider label="Ends only" [haptics]="endsOnly()" [value]="40" />
      <kawai-range-slider label="Range slider" [value]="{ start: 20, end: 70 }" />

      <h2>Open, close and press</h2>
      <kawai-accordion heading="Accordion">
        <ng-template kawaiAccordionBody>The body.</ng-template>
      </kawai-accordion>
      <div>
        <button type="button" [kawaiDropdownTrigger]="menu">Dropdown</button>
        <kawai-dropdown #menu>Any content.</kawai-dropdown>
      </div>
      <kawai-button>Button</kawai-button>
    </section>
  `,
})
export class HapticsPage {
  protected readonly modes: KawaiSegmentedControlOption<Mode>[] = [
    { value: 'off', label: 'Off' },
    { value: 'browser', label: 'Browser' },
    { value: 'own', label: 'Own function' },
  ];
  protected readonly periods: KawaiSegmentedControlOption<string>[] = [
    { value: 'day', label: 'Day' },
    { value: 'week', label: 'Week' },
    { value: 'month', label: 'Month' },
  ];
  protected readonly biomes: string[] = ['Ocean', 'Desert', 'Forest', 'Tundra'];

  protected readonly mode = signal<Mode>('off');
  private readonly last = signal<KawaiHapticKind | null>(null);

  protected readonly note = computed<string>(() => {
    switch (this.mode()) {
      case 'off':
        return 'Nothing plays.';
      case 'browser':
        return 'Chrome on Android vibrates for 24 ms; other browsers do nothing.';
      case 'own':
        return `Last: ${this.last() ?? 'nothing yet'}.`;
    }
  });
  /** An object switches haptics on, so it is left out while the page has them off. */
  protected readonly endsOnly = computed<{ step: number } | undefined>(() =>
    this.mode() === 'off' ? undefined : { step: 0 },
  );

  constructor() {
    this.setMode('browser');
  }

  protected setMode(mode: Mode | null): void {
    if (!mode) {
      return;
    }

    this.mode.set(mode);
    pageDefaults.set({ haptics: mode === 'own' ? this.play : mode === 'browser' });
  }

  /** As an installed app would call its native haptics. */
  private readonly play = (kind: KawaiHapticKind): void => {
    this.last.set(kind);
    if (typeof navigator.vibrate === 'function') {
      navigator.vibrate(kind === 'limit' ? [24, 50, 24] : 24);
    }
  };
}
