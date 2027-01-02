import { Signal, computed, effect, isDevMode } from '@angular/core';

import { injectKawaiDefaults } from '../../defaults/kawai-defaults';
import type { KawaiDisabledStyle } from '../../ui/shared/disabled/disabled.model';
import type { KawaiLook, KawaiLookComponent } from '../../ui/shared/look/look.model';
import type { KawaiMotion } from '../../ui/shared/motion/motion.model';
import { isPlainObject, merge } from '../options/options';
import { fillVariant, hasLooks } from './fill-variant';
import {
  BUILT_IN_LOOKS,
  LookChain,
  PLAIN_LOOK,
  Registry,
  isLook,
  registryEntry,
  resolveLookChain,
  resolveVariantEntry,
} from './registry';
import { styleProperties } from './style-properties';

/**
 * The host classes of each motion level. `subtle` has none: it is the look every stylesheet
 * starts from.
 */
const MOTION_CLASSES: Readonly<Record<KawaiMotion, string | null>> = {
  none: 'kawai-motion-none',
  subtle: null,
  expressive: 'kawai-motion-expressive',
};

/** The host class of `disabledStyle: 'all'`. */
const DISABLED_ALL_CLASS = 'kawai-disabled-all';

/**
 * The part of a component's `provideKawaiDefaults()` key that picks its look, variant and size,
 * defines its sizes and says how much it moves and what fades while it is disabled.
 */
export interface KawaiStylingLevel {
  look?: string;
  variant?: string;
  size?: string;
  sizes?: Registry;
  motion?: KawaiMotion;
  disabledStyle?: KawaiDisabledStyle;
}

/** What {@link injectKawaiStyling} gives a component: the resolved looks, ready for the host. */
export interface KawaiStyling {
  /** The look in use: the nearest name asked for that some level defines. For inner components. */
  readonly look: Signal<KawaiLook>;
  /** The variant in use: the nearest name asked for that the look, or `plain`, has. */
  readonly variantName: Signal<string>;
  /** The size in use: the nearest name asked for that some level defines. */
  readonly sizeName: Signal<string>;
  /**
   * Every value of the variant and the size as private properties, for `[style]` on the host:
   * `--_kawai-<component>-variant-<part>-<property>[-<state>]` and
   * `--_kawai-<component>-size-<field>`.
   */
  readonly style: Signal<Readonly<Record<string, string>>>;
  /** The variant's `class`, or `null`. */
  readonly variantClass: Signal<string | null>;
  /** How much the component moves: the nearest level asked for. */
  readonly motion: Signal<KawaiMotion>;
  /**
   * Whether the variant draws any looks (`backdropFilter`, `shadow` or `borderGradient` other
   * than `none`, in any part or state), for a stylesheet that sets up the `.looks` layer only
   * then.
   */
  readonly drawsLooks: Signal<boolean>;
  /**
   * Every class the styling adds, for `[class]` on the host, or `null`: the variant's `class`,
   * `kawai-motion-none` or `kawai-motion-expressive`, and `kawai-disabled-all`, which the
   * stylesheets read.
   */
  readonly hostClass: Signal<string | null>;
}

/**
 * Resolves a component's `look`, `variant`, `size` and `motion` through the defaults chain and its
 * registries (`looks`, `sizes`), for every component the same way. Call it in a field
 * initializer.
 *
 * - Look name: the input, else the nearest level's own `look`, else the nearest level's shared
 *   `look` (a component's own key beats the shared one at any level, as with labels), else
 *   `defaults.look`.
 * - Variant name: the input, else the nearest level's `variant`, else `defaults.variant`.
 * - Size, motion and `disabledStyle`: the same way as the look, with the shared keys of those names.
 *   Only a component with a label has a `disabledStyle`.
 * - A variant's entry is looked up in the look and in the ones that look `extends`, farthest first,
 *   each the library's built-in entry (if any) merged with every level's, nearest last; the
 *   variant then follows its own `extends`. A name none of them has is `plain`'s.
 * - A name nothing defines warns in dev mode and falls back to the next name in the order above (a
 *   farther level's, then the default). An `extends` that loops or names nothing warns too, and
 *   the chain stops there.
 */
export function injectKawaiStyling<V extends object, S extends object>(params: {
  /** The component's kebab-case name: the private properties' prefix and the warnings' tag. */
  component: string;
  /** The component's key in a defaults level, and in a look. */
  key: KawaiLookComponent;
  look: Signal<string | undefined>;
  variant: Signal<string | undefined>;
  size: Signal<string | undefined>;
  motion: Signal<KawaiMotion | undefined>;
  disabledStyle?: Signal<KawaiDisabledStyle | undefined>;
  defaults: {
    look: string;
    variant: string;
    /** The built-in values by look, then by variant. */
    looks: Readonly<Record<string, Readonly<Partial<Record<string, V>>>>>;
    size: string;
    sizes: Readonly<Record<string, S>>;
    motion: KawaiMotion;
  };
}): KawaiStyling {
  const { component, key, defaults } = params;
  const levels = injectKawaiDefaults();
  const own = computed<readonly (KawaiStylingLevel | undefined)[]>(() =>
    levels().map((level) => level[key]),
  );

  /** Every look name asked for, nearest first: the input, each level's own, each shared one. */
  const lookNames = computed<readonly string[]>(() =>
    [
      params.look(),
      ...[...own()].reverse().map((level) => level?.look),
      ...[...levels()].reverse().map((level) => level.look),
      defaults.look,
    ].filter((name): name is string => name !== undefined),
  );
  /** The nearest look name something defines, and the looks it extends. */
  const look = computed<PickedLook>(() => {
    const looks = levels().map((level): Registry | undefined => level.looks);
    const names = lookNames();
    const name = names.find((name) => isLook({ name: name, levels: looks })) ?? PLAIN_LOOK;
    return { missing: names[0], ...resolveLookChain({ name: name, levels: looks }) };
  });
  /** The component's variants in some looks, one registry per look and level, farthest first. */
  const registriesOf = (looks: readonly string[]): readonly Registry[] =>
    [...looks].reverse().flatMap((name) =>
      [
        defaults.looks[name],
        ...levels().map((level) => {
          const definitions: Registry | undefined = level.looks;
          const definition = definitions?.[name];
          return isPlainObject(definition) ? definition[key] : undefined;
        }),
      ].filter(isPlainObject),
    );
  const lookRegistries = computed<readonly Registry[]>(() => registriesOf(look().chain));
  const plainRegistries = computed<readonly Registry[]>(() => registriesOf([PLAIN_LOOK]));
  /** A variant's entry in the look, else in `plain`. */
  const findVariant = (name: string): Record<string, unknown> | null =>
    registryEntry({ name: name, builtIns: {}, levels: lookRegistries() }) ??
    registryEntry({ name: name, builtIns: {}, levels: plainRegistries() });

  /** Every variant name asked for, nearest first: the input, each level's, the default. */
  const variantNames = computed<readonly string[]>(() =>
    [
      params.variant(),
      ...[...own()].reverse().map((level) => level?.variant),
      defaults.variant,
    ].filter((name): name is string => name !== undefined),
  );
  /**
   * Every size name asked for, nearest first: the input, each level's own, each level's shared
   * one, the default. A component's own key beats the shared one at any level.
   */
  const sizeNames = computed<readonly string[]>(() =>
    [
      params.size(),
      ...[...own()].reverse().map((level) => level?.size),
      ...[...levels()].reverse().map((level) => level.size),
      defaults.size,
    ].filter((name): name is string => name !== undefined),
  );

  /** The input, else each level's own key, else each level's shared one, nearest first. */
  const motion = computed<KawaiMotion>(
    () =>
      [
        params.motion(),
        ...[...own()].reverse().map((level) => level?.motion),
        ...[...levels()].reverse().map((level) => level.motion),
      ].find((value): value is KawaiMotion => value !== undefined) ?? defaults.motion,
  );

  const fadesLabel = computed<boolean>(
    () =>
      [
        params.disabledStyle?.(),
        ...[...own()].reverse().map((level) => level?.disabledStyle),
        ...[...levels()].reverse().map((level) => level.disabledStyle),
      ].find((value): value is KawaiDisabledStyle => value !== undefined) === 'all',
  );

  /** The nearest variant name the look or `plain` has, with its values. */
  const variant = computed<PickedVariant>(() => {
    const names = variantNames();
    const problems: string[] = [];

    for (const name of names) {
      const entry = resolveVariantEntry({ name: name, find: findVariant });
      problems.push(...entry.problems);
      if (entry.values) {
        return { name: name, values: entry.values, missing: names[0], problems: problems };
      }
    }

    return { name: defaults.variant, values: null, missing: names[0], problems: problems };
  });
  /**
   * The default variant's values, for what another variant leaves out: the look's own, and what
   * that one lacks from `plain`'s.
   */
  const defaultVariant = computed<Record<string, unknown>>(() => {
    const valuesFrom = (
      find: (name: string) => Record<string, unknown> | null,
    ): Record<string, unknown> =>
      resolveVariantEntry({ name: defaults.variant, find: find }).values ?? {};

    const plain = valuesFrom((name) =>
      registryEntry({ name: name, builtIns: {}, levels: plainRegistries() }),
    );
    return look().name === PLAIN_LOOK
      ? plain
      : fillVariant({ values: valuesFrom(findVariant), schema: plain });
  });
  /** The nearest size name some level defines, with its values. */
  const size = computed<{ name: string; values: Record<string, unknown> | null }>(() => {
    const sizes = own().map((level) => level?.sizes);
    for (const name of sizeNames()) {
      const values = registryEntry({ name: name, builtIns: defaults.sizes, levels: sizes });
      if (values) {
        return { name: name, values: values };
      }
    }
    return { name: defaults.size, values: null };
  });
  const defaultSize = computed<Record<string, unknown>>(
    () =>
      registryEntry({
        name: defaults.size,
        builtIns: defaults.sizes,
        levels: own().map((level) => level?.sizes),
      }) ?? {},
  );

  const variantValues = computed<Record<string, unknown>>(() =>
    fillVariant({ values: variant().values ?? defaultVariant(), schema: defaultVariant() }),
  );
  const sizeValues = computed<Record<string, unknown>>(() =>
    merge({ base: defaultSize(), override: size().values ?? {} }),
  );

  if (isDevMode()) {
    effect(() => {
      const { name, missing, problems } = look();
      for (const problem of problems) {
        console.warn(`kawai-${component}: ${problem}`);
      }
      if (name !== missing) {
        console.warn(
          `kawai-${component}: look \`${missing}\` is not defined at any level; using ` +
            `\`${name}\`. Define it in \`provideKawaiDefaults()\`, under \`looks\`.`,
        );
      }
    });
    // A look of the app's own that has some variants of this component, but not the one asked for.
    effect(() => {
      const { name: lookName } = look();
      const { name, missing } = variant();
      if (
        name === missing &&
        !BUILT_IN_LOOKS.has(lookName) &&
        lookRegistries().length &&
        !registryEntry({ name: name, builtIns: {}, levels: lookRegistries() })
      ) {
        console.warn(
          `kawai-${component}: look \`${lookName}\` has no variant \`${name}\`; using the one of ` +
            `\`${PLAIN_LOOK}\`.`,
        );
      }
    });
    effect(() => {
      const { name, missing, problems } = variant();
      for (const problem of problems) {
        console.warn(`kawai-${component}: ${problem}`);
      }
      if (name === missing) {
        return;
      }
      console.warn(
        `kawai-${component}: look \`${look().name}\` has no variant \`${missing}\`; using ` +
          `\`${name}\`. Define it in \`provideKawaiDefaults()\`, under \`looks\`.`,
      );
    });
    effect(() => {
      const [missing] = sizeNames();
      const { name } = size();
      if (name === missing) {
        return;
      }
      console.warn(
        `kawai-${component}: size \`${missing}\` has no values at any level; using ` +
          `\`${name}\`. Define it in \`provideKawaiDefaults()\`, under \`sizes\`.`,
      );
    });
  }

  const variantClass = computed<string | null>(() => {
    const value = variant().values?.['class'];
    return typeof value === 'string' && value.trim() ? value.trim() : null;
  });

  return {
    // Every name a level defines is one an app has registered, or a built-in one.
    look: computed<KawaiLook>(() => look().name as KawaiLook),
    variantName: computed<string>(() => variant().name),
    sizeName: computed<string>(() => size().name),
    style: computed<Readonly<Record<string, string>>>(() => ({
      ...styleProperties({ prefix: `--_kawai-${component}-variant`, values: variantValues() }),
      ...styleProperties({ prefix: `--_kawai-${component}-size`, values: sizeValues() }),
    })),
    variantClass: variantClass,
    motion: motion,
    drawsLooks: computed<boolean>(() => hasLooks(variantValues())),
    hostClass: computed<string | null>(() => {
      const classes = [
        variantClass(),
        MOTION_CLASSES[motion()],
        fadesLabel() ? DISABLED_ALL_CLASS : null,
      ].filter((value): value is string => value !== null);
      return classes.length ? classes.join(' ') : null;
    }),
  };
}

/** The look a component uses: the nearest name asked for that some level defines. */
interface PickedLook extends LookChain {
  /** The name asked for first; differs from `name` when no level defines it. */
  missing: string;
}

/** The variant a component uses: the nearest name asked for that some level defines. */
interface PickedVariant {
  name: string;
  /** Its values, `extends` followed; `null` only if not even the default has any. */
  values: Record<string, unknown> | null;
  /** The name asked for first; differs from `name` when no level defines it. */
  missing: string;
  /** Dev-mode warnings from following `extends`. */
  problems: readonly string[];
}
