import type { KawaiDeepPartial } from '../../../utils/options';
import type { KawaiBreadcrumbsStrings } from '../../components/breadcrumbs/breadcrumbs.model';
import type { KawaiButtonStrings } from '../../components/button/button.model';
import type { KawaiNumberStepperStrings } from '../../components/number-stepper/number-stepper.model';
import type { KawaiProgressBarStrings } from '../../components/progress-bar/progress-bar.model';
import type { KawaiRangeSliderStrings } from '../../components/range-slider/range-slider.model';
import type { KawaiSwitchStrings } from '../../components/switch/switch.model';
import type { KawaiTextFieldStrings } from '../../components/text-field/text-field.model';

/**
 * Every text the library writes itself (button names, announcements, status text), by component:
 * what the shared `strings` key in `provideKawaiDefaults()` takes. A translation into another
 * language is one object of this type, so the compiler checks it has every text:
 *
 * ```ts
 * const KAWAI_STRINGS_UK: KawaiStrings = { button: { loading: 'Завантаження', … }, … };
 * provideKawaiDefaults({ strings: KAWAI_STRINGS_UK });
 * ```
 *
 * Placeholders in braces (`{label}`, `{count}`, `{value}`, `{status}`) are filled in by the
 * component, the same in every language. `KAWAI_STRINGS_EN` holds the library's own English.
 */
export interface KawaiStrings {
  breadcrumbs: KawaiBreadcrumbsStrings;
  button: KawaiButtonStrings;
  numberStepper: KawaiNumberStepperStrings;
  progressBar: KawaiProgressBarStrings;
  rangeSlider: KawaiRangeSliderStrings;
  switch: KawaiSwitchStrings;
  textField: KawaiTextFieldStrings;
}

/**
 * The shared `strings` key of `provideKawaiDefaults()`: any of {@link KawaiStrings}, at any depth.
 * Texts left out come from the level above, then the library's English.
 */
export type KawaiStringsDefaultsConfig = KawaiDeepPartial<KawaiStrings>;
