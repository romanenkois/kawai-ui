import { Signal, computed, effect, isDevMode } from '@angular/core';

import { injectKawaiDefaults } from '../../defaults/kawai-defaults';
import type { KawaiDisabledStyle } from '../../ui/shared/disabled/disabled.model';
import type { KawaiLook, KawaiLookComponent } from '../../ui/shared/look/look.model';
import type { KawaiMotion } from '../../ui/shared/motion/motion.model';
import { isPlainObject, merge } from '../options/options';

/** The look every other one falls back to. */
const PLAIN_LOOK = 'plain';

/** The looks the library defines. A component without a surface has values only for `plain`. */
const BUILT_IN_LOOKS: ReadonlySet<string> = new Set<string>([PLAIN_LOOK, 'raised', 'glass']);

/**
 * The state names a variant entry groups values under (component guide §7). Any other object
 * key in an entry is a part (`track`, `label`); any string is a value.
 */
const STATES: ReadonlySet<string> = new Set<string>([
  'hover',
  'checked',
  'complete',
  'reached',
  'readonly',
  'hollow',
  'disabled',
  'loading',
  'success',
  'error',
]);

/**
 * States a variant's idle look must not stand in for: a disabled, read-only or failed control has
 * to look different from an idle one. Left out, they take the default variant's value instead.
 */
const DISTINCT_STATES: ReadonlySet<string> = new Set<string>([
  'readonly',
  'hollow',
  'disabled',
  'error',
]);

/** Fields of a variant entry that aren't values. */
const ENTRY_KEYS: ReadonlySet<string> = new Set<string>(['extends', 'class']);

/**
 * The optional looks of a surface part (`KawaiVariantLooks`). Set anywhere on a part, they reach
 * every state its colors have; a missing distinct state is `none` (see `fillVariant`).
 */
const LOOK_FIELDS: ReadonlySet<string> = new Set<string>([
  'backdropFilter',
  'shadow',
  'borderGradient',
]);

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

/** Named entries: variants, sizes or looks. */
type Registry = Readonly<Partial<Record<string, unknown>>>;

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

/** A look and the ones it extends. */
interface LookChain {
  name: string;
  /** The look, then each one it extends. */
  chain: readonly string[];
  /** Dev-mode warnings: a loop or an unknown name in `extends`. */
  problems: readonly string[];
}

/** Whether `name` is a built-in look or one some level defines. */
function isLook(params: { name: string; levels: readonly (Registry | undefined)[] }): boolean {
  const { name, levels } = params;

  return BUILT_IN_LOOKS.has(name) || levels.some((level) => level && Object.hasOwn(level, name));
}

/** Follows a look's `extends`, the nearest level that sets one winning at each step. */
export function resolveLookChain(params: {
  name: string;
  levels: readonly (Registry | undefined)[];
}): LookChain {
  const { name, levels } = params;

  const chain: string[] = [name];
  const problems: string[] = [];
  for (;;) {
    const current = chain[chain.length - 1];
    const parent = registryEntry({ name: current, builtIns: {}, levels: levels })?.['extends'];
    if (typeof parent !== 'string') {
      break;
    }
    if (chain.includes(parent)) {
      problems.push(
        `look \`${current}\` extends \`${parent}\`, which loops back; the chain stops there.`,
      );
      break;
    }
    if (!isLook({ name: parent, levels: levels })) {
      problems.push(
        `look \`${current}\` extends \`${parent}\`, which no level defines; the chain stops there.`,
      );
      break;
    }
    chain.push(parent);
  }

  return { name: name, chain: chain, problems: problems };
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

/** A variant entry with `extends` followed, or `null` when no level defines the name. */
interface ResolvedEntry {
  values: Record<string, unknown> | null;
  /** Dev-mode warnings: a loop or an unknown name in `extends`. */
  problems: readonly string[];
}

/**
 * The registry entry `name`: the built-in one merged with each level's (nearest last), or `null`
 * when none has it. Own keys only, so a name like `constructor` never finds `Object.prototype`.
 */
export function registryEntry(params: {
  name: string;
  builtIns: Readonly<Record<string, object>>;
  levels: readonly (Readonly<Partial<Record<string, unknown>>> | undefined)[];
}): Record<string, unknown> | null {
  const { name, builtIns, levels } = params;

  const builtIn = Object.hasOwn(builtIns, name) ? builtIns[name] : undefined;
  const values = levels
    .map((level) => (level && Object.hasOwn(level, name) ? level[name] : undefined))
    .filter(isPlainObject);
  if (!builtIn && !values.length) {
    return null;
  }

  return values.reduce<Record<string, unknown>>(
    (combined, value) => merge({ base: combined, override: value }),
    builtIn ? merge({ base: {}, override: builtIn }) : {},
  );
}

/** Follows a variant's `extends` chain and merges it, farthest ancestor first. */
export function resolveVariantEntry(params: {
  name: string;
  /** The entry a name has in the look, or `null`. */
  find: (name: string) => Record<string, unknown> | null;
}): ResolvedEntry {
  const { find } = params;

  const chain: string[] = [];
  const entries: Record<string, unknown>[] = [];
  const problems: string[] = [];
  let current: string | undefined = params.name;

  while (current !== undefined) {
    if (chain.includes(current)) {
      problems.push(
        `variant \`${chain[chain.length - 1]}\` extends \`${current}\`, which loops back; the ` +
          'chain stops there.',
      );
      break;
    }

    const entry = find(current);
    if (!entry) {
      if (!chain.length) {
        return { values: null, problems: problems };
      }

      problems.push(
        `variant \`${chain[chain.length - 1]}\` extends \`${current}\`, which its look does not have; ` +
          'the chain stops there.',
      );
      break;
    }

    chain.push(current);
    entries.push(entry);

    const parent = entry['extends'];
    current = typeof parent === 'string' ? parent : undefined;
  }

  const values = entries
    .reverse()
    .reduce<Record<string, unknown>>(
      (combined, entry) => merge({ base: combined, override: entry }),
      {},
    );

  delete values['extends'];
  return { values: values, problems: problems };
}

/**
 * Fills every value the component's default variant (`schema`) has and `values` lacks. A missing
 * state drops its states one at a time, innermost first, and takes the first value found
 * (`track.checked.hover.background` → `track.checked.background` → `track.background`). It stops
 * before dropping `disabled`, `readonly` or `error`, which must not look idle. Anything still
 * missing is the default variant's value.
 *
 * Looks (`backdropFilter`, `shadow`, `borderGradient`) the schema doesn't have come only from
 * `values`: set anywhere on a part, every state the part has in the schema gets one, the value
 * with one state fewer, or `none` once a distinct state or nothing is left. A state with a
 * `borderGradient` draws no `borderColor`: it becomes `transparent`. Where the schema has a look
 * (the tooltip's `shadow`, and in `raised` and `glass` most parts), it is filled like a color, except
 * that a distinct state is `none` too once `values` sets that look anywhere on the part: a variant
 * that is flat (`shadow: 'none'`) stays flat while disabled.
 *
 * Values the schema doesn't have are kept as they are: optional fields the built-ins leave out,
 * whose stylesheet falls back to another part (the progress bar's `checkpoint.reached.background`
 * follows the fill).
 */
export function fillVariant(params: {
  values: Record<string, unknown>;
  schema: Record<string, unknown>;
}): Record<string, unknown> {
  const { values, schema } = params;

  const looks = looksByPart(values);
  const filled: Record<string, unknown> = {};
  const fill = (params: { path: readonly string[]; node: Record<string, unknown> }): void => {
    const { path, node } = params;

    for (const [field, fallback] of Object.entries(node)) {
      if (ENTRY_KEYS.has(field)) {
        continue;
      }

      const at = [...path, field];
      if (isPlainObject(fallback)) {
        fill({ path: at, node: fallback });
        continue;
      }

      const noLook =
        LOOK_FIELDS.has(field) &&
        path.some((segment) => DISTINCT_STATES.has(segment)) &&
        looks.get(partKey(path))?.has(field);
      const missing = noLook ? 'none' : fallback;
      const value =
        ownValue({ values: values, path: at }) ??
        (typeof missing === 'string' ? missing : undefined);
      if (value !== undefined) {
        setAt({ node: filled, path: at, value: value });
      }
    }
  };
  fill({ path: [], node: schema });

  fillLooks({ values: values, looks: looks, schema: schema, filled: filled });

  const keep = (params: { path: readonly string[]; node: Record<string, unknown> }): void => {
    const { path, node } = params;

    for (const [field, value] of Object.entries(node)) {
      if (ENTRY_KEYS.has(field)) {
        continue;
      }
      const at = [...path, field];
      if (isPlainObject(value)) {
        keep({ path: at, node: value });
      } else if (typeof value === 'string' && isFree({ node: filled, path: at })) {
        setAt({ node: filled, path: at, value: value });
      }
    }
  };
  keep({ path: [], node: values });

  hideGradientBorders(filled);

  const kept = values['class'];
  if (typeof kept === 'string') {
    filled['class'] = kept;
  }

  return filled;
}

/**
 * The looks `values` sets on each part, in any of its states. A part is a path without its states:
 * `track.checked.hover` is the part `track`.
 */
function looksByPart(values: Record<string, unknown>): ReadonlyMap<string, ReadonlySet<string>> {
  const looks = new Map<string, Set<string>>();
  const collect = (params: { path: readonly string[]; node: Record<string, unknown> }): void => {
    const { path, node } = params;

    for (const [field, value] of Object.entries(node)) {
      if (isPlainObject(value)) {
        collect({ path: [...path, field], node: value });
      } else if (LOOK_FIELDS.has(field) && typeof value === 'string') {
        const part = partKey(path);
        looks.set(part, (looks.get(part) ?? new Set<string>()).add(field));
      }
    }
  };
  collect({ path: [], node: values });

  return looks;
}

/**
 * Gives every state of a part the looks `values` sets anywhere on that part (see `fillVariant`),
 * where the schema has none.
 */
function fillLooks(params: {
  values: Record<string, unknown>;
  looks: ReadonlyMap<string, ReadonlySet<string>>;
  schema: Record<string, unknown>;
  filled: Record<string, unknown>;
}): void {
  const { values, looks, schema, filled } = params;

  if (!looks.size) {
    return;
  }

  const spread = (params: { path: readonly string[]; node: Record<string, unknown> }): void => {
    const { path, node } = params;

    const fields = looks.get(partKey(path));
    const hasValues = Object.values(node).some((value) => typeof value === 'string');
    if (fields && hasValues) {
      for (const field of fields) {
        if (typeof node[field] === 'string') {
          continue;
        }
        const at = [...path, field];
        setAt({ node: filled, path: at, value: ownValue({ values: values, path: at }) ?? 'none' });
      }
    }

    for (const [field, value] of Object.entries(node)) {
      if (isPlainObject(value)) {
        spread({ path: [...path, field], node: value });
      }
    }
  };
  spread({ path: [], node: schema });
}

/** Whether `node` sets a look other than `none` at any depth. */
function hasLooks(node: Record<string, unknown>): boolean {
  return Object.entries(node).some(([field, value]) => {
    if (isPlainObject(value)) {
      return hasLooks(value);
    }
    return LOOK_FIELDS.has(field) && typeof value === 'string' && value.trim() !== 'none';
  });
}

/** Makes `borderColor` transparent wherever the same state draws a `borderGradient`. */
function hideGradientBorders(node: Record<string, unknown>): void {
  const gradient = node['borderGradient'];
  if (typeof gradient === 'string' && gradient !== 'none' && 'borderColor' in node) {
    node['borderColor'] = 'transparent';
  }

  for (const value of Object.values(node)) {
    if (isPlainObject(value)) {
      hideGradientBorders(value);
    }
  }
}

/** A part's path without its states, as one key (`track.checked.hover` → `track`). */
function partKey(path: readonly string[]): string {
  return path.filter((segment) => !STATES.has(segment)).join('.');
}

/** The value at `path` in `values`, or the nearest one with fewer states (see `fillVariant`). */
function ownValue(params: {
  values: Record<string, unknown>;
  path: readonly string[];
}): string | undefined {
  const { values, path } = params;

  let candidate = path;
  for (;;) {
    const value = stringAt({ node: values, path: candidate });
    if (value !== undefined) {
      return value;
    }

    let innermost = candidate.length - 1;
    while (innermost >= 0 && !STATES.has(candidate[innermost])) {
      innermost--;
    }

    if (innermost < 0 || DISTINCT_STATES.has(candidate[innermost])) {
      return undefined;
    }

    candidate = candidate.filter((_segment, index) => index !== innermost);
  }
}

/**
 * Turns resolved values into private properties: a path of parts, states and a value name
 * becomes `<prefix>-<parts>-<name>[-<state>]` in kebab case (`track.checked.background` →
 * `<prefix>-track-background-checked`).
 */
export function styleProperties(params: {
  prefix: string;
  values: Record<string, unknown>;
}): Record<string, string> {
  const { prefix, values } = params;

  const properties: Record<string, string> = {};
  const walk = (params: { path: readonly string[]; node: Record<string, unknown> }): void => {
    const { path, node } = params;

    for (const [field, value] of Object.entries(node)) {
      if (ENTRY_KEYS.has(field)) {
        continue;
      }
      const at = [...path, field];
      if (isPlainObject(value)) {
        walk({ path: at, node: value });
      } else if (typeof value === 'string') {
        properties[propertyName({ prefix: prefix, path: at })] = value;
      }
    }
  };
  walk({ path: [], node: values });
  return properties;
}

function propertyName(params: { prefix: string; path: readonly string[] }): string {
  const { prefix, path } = params;

  const states = path.filter((segment) => STATES.has(segment));
  const rest = path.filter((segment) => !STATES.has(segment));
  return [prefix, ...rest.map(kebabCase), ...states].join('-');
}

function kebabCase(name: string): string {
  return name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

function stringAt(params: {
  node: Record<string, unknown>;
  path: readonly string[];
}): string | undefined {
  const { node, path } = params;

  let current: unknown = node;
  for (const segment of path) {
    if (!isPlainObject(current) || !Object.hasOwn(current, segment)) {
      return undefined;
    }
    current = current[segment];
  }
  return typeof current === 'string' ? current : undefined;
}

/** Whether nothing is at `path` yet, and nothing on the way there is a value. */
function isFree(params: { node: Record<string, unknown>; path: readonly string[] }): boolean {
  const { node, path } = params;

  let current: unknown = node;
  for (const segment of path) {
    if (!isPlainObject(current)) {
      return false;
    }
    if (!Object.hasOwn(current, segment)) {
      return true;
    }
    current = current[segment];
  }
  return false;
}

function setAt(params: {
  node: Record<string, unknown>;
  path: readonly string[];
  value: string;
}): void {
  const { node, path, value } = params;

  let current = node;
  for (const segment of path.slice(0, -1)) {
    const next = current[segment];
    if (isPlainObject(next)) {
      current = next;
    } else {
      const created: Record<string, unknown> = {};
      current[segment] = created;
      current = created;
    }
  }
  current[path[path.length - 1]] = value;
}
