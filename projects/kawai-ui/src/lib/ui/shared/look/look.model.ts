import type {
  KawaiAccordionVariantConfig,
  KawaiAccordionVariantRegistry,
} from '../../components/accordion/accordion.model';
import type {
  KawaiBreadcrumbsVariantConfig,
  KawaiBreadcrumbsVariantRegistry,
} from '../../components/breadcrumbs/breadcrumbs.model';
import type {
  KawaiButtonVariantConfig,
  KawaiButtonVariantRegistry,
} from '../../components/button/button.model';
import type {
  KawaiCheckboxVariantConfig,
  KawaiCheckboxVariantRegistry,
} from '../../components/checkbox/checkbox.model';
import type {
  KawaiDropdownVariantConfig,
  KawaiDropdownVariantRegistry,
} from '../../components/dropdown/dropdown.model';
import type {
  KawaiInfoPanelVariantConfig,
  KawaiInfoPanelVariantRegistry,
} from '../../components/info-panel/info-panel.model';
import type {
  KawaiMenuVariantConfig,
  KawaiMenuVariantRegistry,
} from '../../components/menu/menu.model';
import type {
  KawaiMultiSelectVariantConfig,
  KawaiMultiSelectVariantRegistry,
} from '../../components/multi-select/multi-select.model';
import type {
  KawaiNumberStepperVariantConfig,
  KawaiNumberStepperVariantRegistry,
} from '../../components/number-stepper/number-stepper.model';
import type {
  KawaiProgressBarVariantConfig,
  KawaiProgressBarVariantRegistry,
} from '../../components/progress-bar/progress-bar.model';
import type {
  KawaiRangeSliderVariantConfig,
  KawaiRangeSliderVariantRegistry,
} from '../../components/range-slider/range-slider.model';
import type {
  KawaiSegmentedControlVariantConfig,
  KawaiSegmentedControlVariantRegistry,
} from '../../components/segmented-control/segmented-control.model';
import type {
  KawaiSelectVariantConfig,
  KawaiSelectVariantRegistry,
} from '../../components/select/select.model';
import type {
  KawaiSliderVariantConfig,
  KawaiSliderVariantRegistry,
} from '../../components/slider/slider.model';
import type {
  KawaiSpinnerVariantConfig,
  KawaiSpinnerVariantRegistry,
} from '../../components/spinner/spinner.model';
import type {
  KawaiSwitchVariantConfig,
  KawaiSwitchVariantRegistry,
} from '../../components/switch/switch.model';
import type {
  KawaiTextFieldVariantConfig,
  KawaiTextFieldVariantRegistry,
} from '../../components/text-field/text-field.model';
import type {
  KawaiTooltipVariantConfig,
  KawaiTooltipVariantRegistry,
} from '../../directives/tooltip/tooltip.model';

/**
 * The variants of every built-in look, by component. An app adds a variant of its own to all of
 * them through the component's registry (`KawaiButtonVariantRegistry`), or to a look of its own
 * only, in {@link KawaiLookRegistry}.
 */
export interface KawaiLookBuiltInVariants {
  accordion: KawaiAccordionVariantRegistry;
  breadcrumbs: KawaiBreadcrumbsVariantRegistry;
  button: KawaiButtonVariantRegistry;
  checkbox: KawaiCheckboxVariantRegistry;
  dropdown: KawaiDropdownVariantRegistry;
  infoPanel: KawaiInfoPanelVariantRegistry;
  menu: KawaiMenuVariantRegistry;
  multiSelect: KawaiMultiSelectVariantRegistry;
  numberStepper: KawaiNumberStepperVariantRegistry;
  progressBar: KawaiProgressBarVariantRegistry;
  rangeSlider: KawaiRangeSliderVariantRegistry;
  segmentedControl: KawaiSegmentedControlVariantRegistry;
  select: KawaiSelectVariantRegistry;
  slider: KawaiSliderVariantRegistry;
  spinner: KawaiSpinnerVariantRegistry;
  switch: KawaiSwitchVariantRegistry;
  textField: KawaiTextFieldVariantRegistry;
  tooltip: KawaiTooltipVariantRegistry;
}

/** The variant values each component takes in a look, by component. */
export interface KawaiLookVariantConfigs {
  accordion: KawaiAccordionVariantConfig;
  breadcrumbs: KawaiBreadcrumbsVariantConfig;
  button: KawaiButtonVariantConfig;
  checkbox: KawaiCheckboxVariantConfig;
  dropdown: KawaiDropdownVariantConfig;
  infoPanel: KawaiInfoPanelVariantConfig;
  menu: KawaiMenuVariantConfig;
  multiSelect: KawaiMultiSelectVariantConfig;
  numberStepper: KawaiNumberStepperVariantConfig;
  progressBar: KawaiProgressBarVariantConfig;
  rangeSlider: KawaiRangeSliderVariantConfig;
  segmentedControl: KawaiSegmentedControlVariantConfig;
  select: KawaiSelectVariantConfig;
  slider: KawaiSliderVariantConfig;
  spinner: KawaiSpinnerVariantConfig;
  switch: KawaiSwitchVariantConfig;
  textField: KawaiTextFieldVariantConfig;
  tooltip: KawaiTooltipVariantConfig;
}

/** The components (and the tooltip) a look can define variants for, by their `KawaiDefaultsConfig` key. */
export type KawaiLookComponent = keyof KawaiLookBuiltInVariants;

/**
 * The looks, for declaration merging. A look says what a control is made of; its `variant` says
 * what the control is for. Built in, all with the same variants: `plain` (the default), flat with
 * faint lines; `raised`, soft shadows in place of lines; and `glass`, frosted and see-through, for
 * controls over an image or a colored background.
 *
 * An app writes a look of its own as a constant, registers it here, and defines it under `looks`:
 *
 * ```ts
 * export const NEON = {
 *   extends: 'glass',
 *   button: { laser: { background: '#b6ff00', color: '#111', hover: { background: '#cbff4d' } } },
 * } as const satisfies KawaiLookOptions;
 *
 * declare module 'kawai-ui' {
 *   interface KawaiLookRegistry {
 *     neon: typeof NEON;
 *   }
 *   interface KawaiAppLook {
 *     look: 'neon'; // only if it is the look of the whole app
 *   }
 * }
 *
 * provideKawaiDefaults({ look: 'neon', looks: { neon: NEON } });
 * ```
 *
 * Templates then accept the variants a look has: its own, and those of the look it `extends`, on up
 * the chain. A look that extends none has only its own; a component it leaves out is drawn, and
 * type-checked, as in `plain`.
 *
 * A changed `primary` (or a variant that `extends` one) keeps the other's `hover`, `loading` and
 * `success` colors unless it sets them; a new variant without `extends` follows its own.
 */
export interface KawaiLookRegistry {
  plain: KawaiLookBuiltInVariants;
  raised: KawaiLookBuiltInVariants;
  glass: KawaiLookBuiltInVariants;
}

/** A look's name: a built-in one or one an app registered in {@link KawaiLookRegistry}. */
export type KawaiLook = Extract<keyof KawaiLookRegistry, string>;

/** The looks the library defines. */
export type KawaiLookBuiltIn = 'plain' | 'raised' | 'glass';

/**
 * The look of the whole app, for declaration merging: `look: 'neon'`, the same name as the
 * app-level `look` in `provideKawaiDefaults()`. Templates check a `variant` against it wherever the
 * element has no `look` of its own. Left out, that is `plain`. A look set for a part of the app
 * only, or picked at runtime, can't be checked: an unknown variant warns in dev mode there.
 */
// eslint-disable-next-line @typescript-eslint/no-empty-object-type -- filled by the app
export interface KawaiAppLook {}

/** The name in {@link KawaiAppLook}, else `plain`. */
export type KawaiAppLookName = KawaiAppLook extends { look: infer Look extends KawaiLook }
  ? Look
  : 'plain';

/** The variants a look itself lists for a component. */
type OwnVariant<Name extends KawaiLookComponent, Look extends KawaiLook> =
  KawaiLookRegistry[Look] extends Readonly<Record<Name, infer Variants>>
    ? Extract<keyof Variants, string>
    : never;

/** The look a look extends, or `never`. */
type BaseLook<Look extends KawaiLook> = KawaiLookRegistry[Look] extends {
  readonly extends: infer Base extends KawaiLook;
}
  ? Base
  : never;

/** The variants a look and the ones it extends list for a component. */
type ListedVariant<Name extends KawaiLookComponent, Look extends KawaiLook> =
  | OwnVariant<Name, Look>
  | ([BaseLook<Look>] extends [never] ? never : ListedVariant<Name, BaseLook<Look>>);

/** The same, or those of `plain` for a component the look leaves out. */
type VariantInLook<Name extends KawaiLookComponent, Look extends KawaiLook> = [
  ListedVariant<Name, Look>,
] extends [never]
  ? OwnVariant<Name, 'plain'>
  : ListedVariant<Name, Look>;

/**
 * Without a `look` on the element, a component's type parameter stays at every look (or `any`): the
 * app's look then. A check for `any` alone lets wrong variants through.
 */
type UsedLook<Look> = [KawaiLook] extends [Look] ? KawaiAppLookName : Look;

/** The variants the component `Name` has in `Look`; in the app's look without one. */
export type KawaiLookVariant<
  Name extends KawaiLookComponent,
  Look = KawaiAppLookName,
> = VariantInLook<Name, UsedLook<Look> & KawaiLook>;

/** Every variant the component `Name` has in any look. */
export type KawaiLookAnyVariant<Name extends KawaiLookComponent> = {
  [Look in KawaiLook]: VariantInLook<Name, Look>;
}[KawaiLook];

/**
 * A look as an app writes it, for `satisfies` (see {@link KawaiLookRegistry}): any variants of any
 * components, by name. Every value may be left out: it comes from the same variant of the look it
 * extends, then as in {@link KawaiVariantConfig}.
 */
export type KawaiLookOptions = {
  /**
   * The look everything left out comes from: a built-in one or one registered in
   * {@link KawaiLookRegistry}. Without one, only what is left out whole is `plain`'s.
   */
  readonly extends?: KawaiLook;
} & {
  readonly [Name in KawaiLookComponent]?: Readonly<Record<string, KawaiLookVariantConfigs[Name]>>;
};

/**
 * A look under `looks` in `provideKawaiDefaults()`: its definition, or changes to a built-in one or
 * to a farther level's, merged value by value (a route can change only `primary.hover.background`).
 * It takes the variants registered for the look, and a variant `extends` only one of those.
 */
export type KawaiLookConfig<Look extends KawaiLook> = {
  /** The look everything left out comes from. */
  readonly extends?: KawaiLook;
} & {
  readonly [Name in KawaiLookComponent]?: Readonly<
    Partial<
      Record<
        VariantInLook<Name, Look>,
        KawaiLookVariantConfigs[Name] & { readonly extends?: VariantInLook<Name, Look> }
      >
    >
  >;
};
