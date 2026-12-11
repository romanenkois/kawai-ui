import {
  InjectionToken,
  Provider,
  Signal,
  computed,
  inject,
  isSignal,
  signal,
} from '@angular/core';

import type {
  AccordionDefaultsConfig,
  AccordionSize,
} from '../ui/components/accordion/accordion.model';
import type {
  BreadcrumbsDefaultsConfig,
  BreadcrumbsSize,
} from '../ui/components/breadcrumbs/breadcrumbs.model';
import type { ButtonDefaultsConfig, ButtonSize } from '../ui/components/button/button.model';
import type {
  InfoPanelDefaultsConfig,
  InfoPanelSize,
} from '../ui/components/info-panel/info-panel.model';
import type {
  NumberStepperDefaultsConfig,
  NumberStepperSize,
} from '../ui/components/number-stepper/number-stepper.model';
import type {
  ProgressBarDefaultsConfig,
  ProgressBarSize,
} from '../ui/components/progress-bar/progress-bar.model';
import type {
  RangeSliderDefaultsConfig,
  RangeSliderSize,
} from '../ui/components/range-slider/range-slider.model';
import type {
  SegmentedControlDefaultsConfig,
  SegmentedControlSize,
} from '../ui/components/segmented-control/segmented-control.model';
import type { SliderDefaultsConfig, SliderSize } from '../ui/components/slider/slider.model';
import type { SpinnerDefaultsConfig, SpinnerSize } from '../ui/components/spinner/spinner.model';
import type { SwitchDefaultsConfig, SwitchSize } from '../ui/components/switch/switch.model';
import type {
  TextFieldDefaultsConfig,
  TextFieldSize,
} from '../ui/components/text-field/text-field.model';
import type { KawaiLabelDefaultsConfig } from '../ui/directives/label/label.model';
import type { TooltipDefaultsConfig, TooltipSize } from '../ui/directives/tooltip/tooltip.model';

/**
 * A size name every component and the tooltip have: what the shared `size` key in
 * {@link KawaiDefaultsConfig} takes. Built in: `sm`, `md` and `lg`. A name an app adds counts
 * once it is registered in every component's sizes interface (`KawaiButtonSizes`, …).
 */
export type KawaiSharedSize = AccordionSize &
  BreadcrumbsSize &
  ButtonSize &
  InfoPanelSize &
  NumberStepperSize &
  ProgressBarSize &
  RangeSliderSize &
  SegmentedControlSize &
  SliderSize &
  SpinnerSize &
  SwitchSize &
  TextFieldSize &
  TooltipSize;

/**
 * Defaults for kawai-ui components, given to {@link provideKawaiDefaults}. Every field is
 * optional; a field left out comes from the level above, and finally from the library.
 */
export interface KawaiDefaultsConfig {
  accordion?: AccordionDefaultsConfig;
  breadcrumbs?: BreadcrumbsDefaultsConfig;
  button?: ButtonDefaultsConfig;
  infoPanel?: InfoPanelDefaultsConfig;
  /**
   * Every label and heading: `kawaiLabel`, component labels and the accordion heading. A
   * component's own key (`numberStepper.label`, `accordion.heading`) beats this one, whichever
   * level either is set at.
   */
  label?: KawaiLabelDefaultsConfig;
  numberStepper?: NumberStepperDefaultsConfig;
  progressBar?: ProgressBarDefaultsConfig;
  rangeSlider?: RangeSliderDefaultsConfig;
  segmentedControl?: SegmentedControlDefaultsConfig;
  /**
   * The size of every component below this level (`sm`, `md` or `lg` built in): a dense section
   * sets `size: 'sm'` once. A component's own key (`button.size`) beats this one, whichever level
   * either is set at. Only names every component has are allowed: an app's own size name has to be
   * registered (and defined) for each of them.
   */
  size?: KawaiSharedSize;
  slider?: SliderDefaultsConfig;
  /**
   * Every `kawai-spinner`. The ones in a loading `kawai-button` and `kawai-switch` follow `shape`
   * and `ghost` too, but always use the `current` variant and the `md` size, so they take their
   * host's text color and font size.
   */
  spinner?: SpinnerDefaultsConfig;
  switch?: SwitchDefaultsConfig;
  textField?: TextFieldDefaultsConfig;
  tooltip?: TooltipDefaultsConfig;
}

/** Every `provideKawaiDefaults()` level visible to an injector, farthest (app) first. */
const KAWAI_DEFAULTS = new InjectionToken<Signal<readonly KawaiDefaultsConfig[]>>('KAWAI_DEFAULTS');

/**
 * The configs of the `provideKawaiDefaults()` calls in one injector, in `providers` order. A
 * multi token, so two calls in the same array both count instead of the second replacing the
 * first.
 */
const KAWAI_DEFAULTS_CONFIGS = new InjectionToken<readonly Signal<KawaiDefaultsConfig>[]>(
  'KAWAI_DEFAULTS_CONFIGS',
);

const NO_DEFAULTS: Signal<readonly KawaiDefaultsConfig[]> = signal<readonly KawaiDefaultsConfig[]>(
  [],
).asReadonly();

/**
 * Sets kawai-ui defaults for everything below the injector it's provided in: the app
 * (`app.config.ts`), a route, or a component's `providers`. Levels stack: each one only states
 * what it changes, and a component resolves
 * its inputs → nearest level → … → app level → library defaults.
 *
 * Several calls in the same `providers` array stack too, as if each were one level nearer than
 * the call before it: a later call wins field by field, e.g. a shared base config followed by a
 * feature's additions.
 *
 * Pass a signal to change defaults at runtime; components below update live.
 *
 * ```ts
 * providers: [provideKawaiDefaults({ accordion: { layout: 'separated', indicator: 'start' } })]
 * ```
 */
export function provideKawaiDefaults(
  config: KawaiDefaultsConfig | Signal<KawaiDefaultsConfig>,
): Provider {
  const own: Signal<KawaiDefaultsConfig> = isSignal(config)
    ? config
    : signal<KawaiDefaultsConfig>(config).asReadonly();
  return [
    { provide: KAWAI_DEFAULTS_CONFIGS, multi: true, useValue: own },
    // Every call in an injector provides this same factory; whichever Angular keeps reads all
    // of the injector's configs.
    {
      provide: KAWAI_DEFAULTS,
      useFactory: (): Signal<readonly KawaiDefaultsConfig[]> => {
        const parent = inject(KAWAI_DEFAULTS, { optional: true, skipSelf: true }) ?? NO_DEFAULTS;
        const configs = inject(KAWAI_DEFAULTS_CONFIGS, { self: true });
        return computed<readonly KawaiDefaultsConfig[]>(() => [
          ...parent(),
          ...configs.map((level) => level()),
        ]);
      },
    },
  ];
}

/** The defaults levels for the current injection context, farthest first. Library internal. */
export function injectKawaiDefaults(): Signal<readonly KawaiDefaultsConfig[]> {
  return inject(KAWAI_DEFAULTS, { optional: true }) ?? NO_DEFAULTS;
}
