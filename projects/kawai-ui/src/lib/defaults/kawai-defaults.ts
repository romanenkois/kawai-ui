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
  KawaiAccordionDefaultsConfig,
  KawaiAccordionSize,
} from '../ui/components/accordion/accordion.model';
import type {
  KawaiBreadcrumbsDefaultsConfig,
  KawaiBreadcrumbsSize,
} from '../ui/components/breadcrumbs/breadcrumbs.model';
import type {
  KawaiButtonDefaultsConfig,
  KawaiButtonSize,
} from '../ui/components/button/button.model';
import type {
  KawaiCheckboxDefaultsConfig,
  KawaiCheckboxSize,
} from '../ui/components/checkbox/checkbox.model';
import type {
  KawaiDropdownDefaultsConfig,
  KawaiDropdownSize,
} from '../ui/components/dropdown/dropdown.model';
import type {
  KawaiInfoPanelDefaultsConfig,
  KawaiInfoPanelSize,
} from '../ui/components/info-panel/info-panel.model';
import type { KawaiMenuDefaultsConfig, KawaiMenuSize } from '../ui/components/menu/menu.model';
import type {
  KawaiMultiSelectDefaultsConfig,
  KawaiMultiSelectSize,
} from '../ui/components/multi-select/multi-select.model';
import type {
  KawaiNumberStepperDefaultsConfig,
  KawaiNumberStepperSize,
} from '../ui/components/number-stepper/number-stepper.model';
import type {
  KawaiProgressBarDefaultsConfig,
  KawaiProgressBarSize,
} from '../ui/components/progress-bar/progress-bar.model';
import type {
  KawaiRangeSliderDefaultsConfig,
  KawaiRangeSliderSize,
} from '../ui/components/range-slider/range-slider.model';
import type {
  KawaiSegmentedControlDefaultsConfig,
  KawaiSegmentedControlSize,
} from '../ui/components/segmented-control/segmented-control.model';
import type {
  KawaiSelectDefaultsConfig,
  KawaiSelectSize,
} from '../ui/components/select/select.model';
import type {
  KawaiSliderDefaultsConfig,
  KawaiSliderSize,
} from '../ui/components/slider/slider.model';
import type {
  KawaiSpinnerDefaultsConfig,
  KawaiSpinnerSize,
} from '../ui/components/spinner/spinner.model';
import type {
  KawaiSwitchDefaultsConfig,
  KawaiSwitchSize,
} from '../ui/components/switch/switch.model';
import type {
  KawaiTextFieldDefaultsConfig,
  KawaiTextFieldSize,
} from '../ui/components/text-field/text-field.model';
import type { KawaiLabelDefaultsConfig } from '../ui/directives/label/label.model';
import type {
  KawaiTooltipDefaultsConfig,
  KawaiTooltipSize,
} from '../ui/directives/tooltip/tooltip.model';
import type { KawaiDisabledStyle } from '../ui/shared/disabled/disabled.model';
import type { KawaiHaptics } from '../ui/shared/haptics/haptics.model';
import type { KawaiLook, KawaiLookConfig } from '../ui/shared/look/look.model';
import type { KawaiMotion } from '../ui/shared/motion/motion.model';
import type { KawaiStringsDefaultsConfig } from '../ui/shared/strings/strings.model';

/**
 * What the shared `size` key in {@link KawaiDefaultsConfig} takes: a size name any component or the
 * tooltip has. Built in: `sm`, `md` and `lg`. A name an app adds counts once it is registered in one
 * component's sizes interface (`KawaiButtonSizeRegistry`, …); components without it keep the size a
 * farther level chose, else their default. The button's own `none` is left out.
 */
export type KawaiSharedSize =
  | KawaiAccordionSize
  | KawaiBreadcrumbsSize
  | Exclude<KawaiButtonSize, 'none'>
  | KawaiCheckboxSize
  | KawaiDropdownSize
  | KawaiInfoPanelSize
  | KawaiMenuSize
  | KawaiMultiSelectSize
  | KawaiNumberStepperSize
  | KawaiProgressBarSize
  | KawaiRangeSliderSize
  | KawaiSegmentedControlSize
  | KawaiSelectSize
  | KawaiSliderSize
  | KawaiSpinnerSize
  | KawaiSwitchSize
  | KawaiTextFieldSize
  | KawaiTooltipSize;

/**
 * Defaults for kawai-ui components, given to {@link provideKawaiDefaults}. Every field is
 * optional; a field left out comes from the level above, and finally from the library.
 */
export interface KawaiDefaultsConfig {
  accordion?: KawaiAccordionDefaultsConfig;
  breadcrumbs?: KawaiBreadcrumbsDefaultsConfig;
  button?: KawaiButtonDefaultsConfig;
  checkbox?: KawaiCheckboxDefaultsConfig;
  /**
   * What fades while a component below this level is disabled: `control` (the default) or `all`, its
   * label too (see {@link KawaiDisabledStyle}). A component's own key (`textField.disabledStyle`)
   * beats this one, whichever level either is set at.
   */
  disabledStyle?: KawaiDisabledStyle;
  dropdown?: KawaiDropdownDefaultsConfig;
  /**
   * What the user feels on a phone when they press or change any control below this level: `false`
   * (the default), `true` for the browser's vibration, or your own (see {@link KawaiHaptics}). A
   * component's own key (`button.haptics`) beats this one, whichever level either is set at. With a
   * signal, your app's settings can switch it live.
   */
  haptics?: KawaiHaptics;
  infoPanel?: KawaiInfoPanelDefaultsConfig;
  /**
   * Every label and heading: `kawaiLabel`, component labels and the accordion heading. A
   * component's own key (`numberStepper.label`, `accordion.heading`) beats this one, whichever
   * level either is set at.
   */
  label?: KawaiLabelDefaultsConfig;
  /**
   * What every component and tooltip below this level is made of: `plain` (the default), `raised`,
   * `glass` or a look of the app's own. A component's own key (`button.look`) beats this one,
   * whichever level either is set at. For the look of the whole app, name it in
   * {@link KawaiAppLook} too, so templates check each `variant` against it.
   */
  look?: KawaiLook;
  /**
   * The app's own looks, and changes to the built-in ones, by name: each holds the variants of any
   * components. Merged value by value per level: a route can change only
   * `plain.button.primary.hover.background`. See {@link KawaiLookRegistry}.
   */
  looks?: { readonly [Look in KawaiLook]?: KawaiLookConfig<Look> };
  menu?: KawaiMenuDefaultsConfig;
  /**
   * How much every component and tooltip below this level moves: `none`, `subtle` (the default)
   * or `expressive` (see {@link KawaiMotion}). A component's own key (`button.motion`) beats this
   * one, whichever level either is set at. `injectKawaiTheme()` reads it too: `none` switches the
   * theme without a fade.
   */
  motion?: KawaiMotion;
  multiSelect?: KawaiMultiSelectDefaultsConfig;
  numberStepper?: KawaiNumberStepperDefaultsConfig;
  progressBar?: KawaiProgressBarDefaultsConfig;
  rangeSlider?: KawaiRangeSliderDefaultsConfig;
  segmentedControl?: KawaiSegmentedControlDefaultsConfig;
  select?: KawaiSelectDefaultsConfig;
  /**
   * The size of every component below this level (`sm`, `md` or `lg` built in): a dense section
   * sets `size: 'sm'` once. A component's own key (`button.size`) beats this one, whichever level
   * either is set at. An app's own size name works once any component has it registered: the ones it
   * isn't defined for keep the size a farther level chose, else their default, and say so in dev mode.
   */
  size?: KawaiSharedSize;
  slider?: KawaiSliderDefaultsConfig;
  /**
   * Every `kawai-spinner`. The ones in a loading `kawai-button` and `kawai-switch` follow `shape`
   * and `ghost` too, but always use the `current` variant and the `md` size, so they take their
   * host's text color and font size, and their host's `look` and `motion`.
   */
  spinner?: KawaiSpinnerDefaultsConfig;
  /**
   * Every text the library writes itself, by component: one place to translate them all
   * (`strings: { button: { status: { loading: '…' } } }`). A component's own key
   * (`button.strings`) beats this one, whichever level either is set at. Texts left out stay in
   * English (`KAWAI_STRINGS_EN`); see `KawaiStringsFor` for a translation checked to be complete.
   */
  strings?: KawaiStringsDefaultsConfig;
  switch?: KawaiSwitchDefaultsConfig;
  textField?: KawaiTextFieldDefaultsConfig;
  tooltip?: KawaiTooltipDefaultsConfig;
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
