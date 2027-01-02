import type { KawaiDeepPartial } from '../../../utils/options/options';
import type { KawaiBreadcrumbsStrings } from '../../components/breadcrumbs/breadcrumbs.model';
import type { KawaiButtonStrings } from '../../components/button/button.model';
import type { KawaiMultiSelectStrings } from '../../components/multi-select/multi-select.model';
import type { KawaiNumberStepperStrings } from '../../components/number-stepper/number-stepper.model';
import type { KawaiProgressBarStrings } from '../../components/progress-bar/progress-bar.model';
import type { KawaiRangeSliderStrings } from '../../components/range-slider/range-slider.model';
import type { KawaiSelectStrings } from '../../components/select/select.model';
import type { KawaiSwitchStrings } from '../../components/switch/switch.model';
import type { KawaiTextFieldStrings } from '../../components/text-field/text-field.model';

/**
 * Every text the library writes itself (button names, announcements, status text), by component,
 * with every text filled in: the shape of `KAWAI_STRINGS_EN`, the library's own English. Apps
 * write a translation as {@link KawaiStringsDefaultsConfig} (only the texts they translate) or
 * {@link KawaiStringsFor} (complete for the components they name), never as this type: the
 * library adds texts in any release.
 *
 * Placeholders in braces (`{label}`, `{count}`, `{value}`, `{status}`) are filled in by the
 * component, the same in every language.
 */
export interface KawaiStrings {
  breadcrumbs: KawaiBreadcrumbsStrings;
  button: KawaiButtonStrings;
  multiSelect: KawaiMultiSelectStrings;
  numberStepper: KawaiNumberStepperStrings;
  progressBar: KawaiProgressBarStrings;
  rangeSlider: KawaiRangeSliderStrings;
  select: KawaiSelectStrings;
  switch: KawaiSwitchStrings;
  textField: KawaiTextFieldStrings;
}

/**
 * The shared `strings` key of `provideKawaiDefaults()`: any of {@link KawaiStrings}, at any depth.
 * Texts left out come from the level above, then the library's English. Write a translation with
 * `satisfies`, so a misspelt key is still caught but nothing is required:
 *
 * ```ts
 * const STRINGS_UK = {
 *   button: { status: { loading: 'Завантаження' } },
 * } satisfies KawaiStringsDefaultsConfig;
 * provideKawaiDefaults({ strings: STRINGS_UK });
 * ```
 */
export type KawaiStringsDefaultsConfig = KawaiDeepPartial<KawaiStrings>;

/**
 * Every text of the components named, and nothing of the others: a translation the compiler checks
 * is complete for the components an app uses. A text the library adds to one of them later shows
 * up as a compile error, so the app translates it; new components never do.
 *
 * ```ts
 * const STRINGS_UK = {
 *   button: { status: { loading: 'Завантаження', success: 'Готово', error: 'Помилка' } },
 *   switch: { on: 'Увімк.', off: 'Вимк.', status: { loading: 'Застосування: {label}' } },
 * } satisfies KawaiStringsFor<'button' | 'switch'>;
 * ```
 */
export type KawaiStringsFor<K extends keyof KawaiStrings> = Pick<KawaiStrings, K>;
