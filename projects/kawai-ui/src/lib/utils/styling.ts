import { Signal, computed, effect, isDevMode } from '@angular/core';

import { KawaiDefaultsConfig, injectKawaiDefaults } from '../defaults/kawai-defaults';
import { isPlainObject, merge } from './options';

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
  'disabled',
  'loading',
  'success',
  'error',
]);

/** Fields of a variant entry that aren't values. */
const ENTRY_KEYS: ReadonlySet<string> = new Set<string>(['extends', 'class']);

/** The part of a component's `provideKawaiDefaults()` key that picks and defines its looks. */
export interface KawaiStylingLevel {
  variant?: string;
  variants?: Readonly<Partial<Record<string, unknown>>>;
  size?: string;
  sizes?: Readonly<Partial<Record<string, unknown>>>;
}

/** What {@link injectKawaiStyling} gives a component: the resolved looks, ready for the host. */
export interface KawaiStyling {
  /** The variant in use: the resolved name, or the default when no level defines it. */
  readonly variantName: Signal<string>;
  /** The size in use: the resolved name, or the default when no level defines it. */
  readonly sizeName: Signal<string>;
  /**
   * Every value of the variant and the size as private properties, for `[style]` on the host:
   * `--_kawai-<component>-variant-<part>-<property>[-<state>]` and
   * `--_kawai-<component>-size-<field>`.
   */
  readonly style: Signal<Readonly<Record<string, string>>>;
  /** The variant's `class`, for `[class]` on the host, or `null`. */
  readonly variantClass: Signal<string | null>;
}

/**
 * Resolves a component's `variant` and `size` through the defaults chain and its registries
 * (`variants`, `sizes`), for every component the same way. Call it in a field initializer.
 *
 * - Variant name: the input, else the nearest level's `variant`, else `defaults.variant`.
 * - Size name: the input, else the nearest level's own `size`, else the nearest level's shared
 *   `size` (a component's own key beats the shared one at any level, as with labels), else
 *   `defaults.size`.
 * - An entry merges the library's built-in one (if any) with every level's, nearest last; a
 *   variant then follows `extends`. A name no level defines warns in dev mode and falls back to
 *   the default; so does an `extends` that loops or names nothing (the chain stops there).
 */
export function injectKawaiStyling<V extends object, S extends object>(params: {
  /** The component's kebab-case name: the private properties' prefix and the warnings' tag. */
  component: string;
  /** The component's key in a defaults level. */
  key: (level: KawaiDefaultsConfig) => KawaiStylingLevel | undefined;
  variant: Signal<string | undefined>;
  size: Signal<string | undefined>;
  defaults: {
    variant: string;
    variants: Readonly<Record<string, V>>;
    size: string;
    sizes: Readonly<Record<string, S>>;
  };
}): KawaiStyling {
  const { component, key, defaults } = params;
  const levels = injectKawaiDefaults();
  const own = computed<readonly (KawaiStylingLevel | undefined)[]>(() => levels().map(key));

  const requestedVariant = computed<string>(() => {
    const input = params.variant();
    if (input !== undefined) return input;
    const nearest = [...own()].reverse().find((level) => level?.variant !== undefined);
    return nearest?.variant ?? defaults.variant;
  });
  const requestedSize = computed<string>(() => {
    const input = params.size();
    if (input !== undefined) return input;
    const nearestOwn = [...own()].reverse().find((level) => level?.size !== undefined);
    if (nearestOwn?.size !== undefined) return nearestOwn.size;
    const nearestShared = [...levels()].reverse().find((level) => level.size !== undefined);
    return nearestShared?.size ?? defaults.size;
  });

  const resolvedVariant = computed<ResolvedEntry>(() =>
    resolveVariantEntry({
      name: requestedVariant(),
      builtIns: defaults.variants,
      levels: own().map((level) => level?.variants),
    }),
  );
  const defaultVariant = computed<Record<string, unknown>>(
    () =>
      resolveVariantEntry({
        name: defaults.variant,
        builtIns: defaults.variants,
        levels: own().map((level) => level?.variants),
      }).values ?? {},
  );
  const knownSize = computed<Record<string, unknown> | null>(() =>
    registryEntry({
      name: requestedSize(),
      builtIns: defaults.sizes,
      levels: own().map((level) => level?.sizes),
    }),
  );
  const defaultSize = computed<Record<string, unknown>>(
    () =>
      registryEntry({
        name: defaults.size,
        builtIns: defaults.sizes,
        levels: own().map((level) => level?.sizes),
      }) ?? {},
  );

  const variantValues = computed<Record<string, unknown>>(() =>
    fillVariant(resolvedVariant().values ?? defaultVariant(), defaultVariant()),
  );
  const sizeValues = computed<Record<string, unknown>>(() =>
    merge(defaultSize(), knownSize() ?? {}),
  );

  if (isDevMode()) {
    effect(() => {
      const name = requestedVariant();
      const { values, problems } = resolvedVariant();
      for (const problem of problems) console.warn(`kawai-${component}: ${problem}`);
      if (values) return;
      console.warn(
        `kawai-${component}: variant \`${name}\` has no values at any level; using ` +
          `\`${defaults.variant}\`. Define it in \`provideKawaiDefaults()\`, under \`variants\`.`,
      );
    });
    effect(() => {
      const name = requestedSize();
      if (knownSize()) return;
      console.warn(
        `kawai-${component}: size \`${name}\` has no values at any level; using ` +
          `\`${defaults.size}\`. Define it in \`provideKawaiDefaults()\`, under \`sizes\`.`,
      );
    });
  }

  return {
    variantName: computed<string>(() =>
      resolvedVariant().values ? requestedVariant() : defaults.variant,
    ),
    sizeName: computed<string>(() => (knownSize() ? requestedSize() : defaults.size)),
    style: computed<Readonly<Record<string, string>>>(() => ({
      ...styleProperties(`--_kawai-${component}-variant`, variantValues()),
      ...styleProperties(`--_kawai-${component}-size`, sizeValues()),
    })),
    variantClass: computed<string | null>(() => {
      const value = resolvedVariant().values?.['class'];
      return typeof value === 'string' && value.trim() ? value.trim() : null;
    }),
  };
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
  if (!builtIn && !values.length) return null;
  return values.reduce<Record<string, unknown>>(
    (combined, value) => merge(combined, value),
    builtIn ? merge({}, builtIn) : {},
  );
}

/** Follows a variant's `extends` chain and merges it, farthest ancestor first. */
export function resolveVariantEntry(params: {
  name: string;
  builtIns: Readonly<Record<string, object>>;
  levels: readonly (Readonly<Partial<Record<string, unknown>>> | undefined)[];
}): ResolvedEntry {
  const { builtIns, levels } = params;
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
    const entry = registryEntry({ name: current, builtIns, levels });
    if (!entry) {
      if (!chain.length) return { values: null, problems };
      problems.push(
        `variant \`${chain[chain.length - 1]}\` extends \`${current}\`, which no level defines; ` +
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
    .reduce<Record<string, unknown>>((combined, entry) => merge(combined, entry), {});
  delete values['extends'];
  return { values, problems };
}

/**
 * Fills every value the component's default variant has and `values` lacks: a state takes the
 * same value without the state (a missing `hover.background` is the `background`), anything else
 * the default variant's value.
 */
export function fillVariant(
  values: Record<string, unknown>,
  schema: Record<string, unknown>,
): Record<string, unknown> {
  const filled: Record<string, unknown> = {};
  const fill = (path: readonly string[], node: Record<string, unknown>): void => {
    for (const [field, fallback] of Object.entries(node)) {
      if (ENTRY_KEYS.has(field)) continue;
      const at = [...path, field];
      if (isPlainObject(fallback)) {
        fill(at, fallback);
        continue;
      }
      const value =
        stringAt(values, at) ??
        stringAt(
          values,
          at.filter((segment) => !STATES.has(segment)),
        ) ??
        (typeof fallback === 'string' ? fallback : undefined);
      if (value !== undefined) setAt(filled, at, value);
    }
  };
  fill([], schema);
  const kept = values['class'];
  if (typeof kept === 'string') filled['class'] = kept;
  return filled;
}

/**
 * Turns resolved values into private properties: a path of parts, states and a value name
 * becomes `<prefix>-<parts>-<name>[-<state>]` in kebab case (`track.checked.background` →
 * `<prefix>-track-background-checked`).
 */
export function styleProperties(
  prefix: string,
  values: Record<string, unknown>,
): Record<string, string> {
  const properties: Record<string, string> = {};
  const walk = (path: readonly string[], node: Record<string, unknown>): void => {
    for (const [field, value] of Object.entries(node)) {
      if (ENTRY_KEYS.has(field)) continue;
      const at = [...path, field];
      if (isPlainObject(value)) walk(at, value);
      else if (typeof value === 'string') properties[propertyName(prefix, at)] = value;
    }
  };
  walk([], values);
  return properties;
}

function propertyName(prefix: string, path: readonly string[]): string {
  const states = path.filter((segment) => STATES.has(segment));
  const rest = path.filter((segment) => !STATES.has(segment));
  return [prefix, ...rest.map(kebabCase), ...states].join('-');
}

function kebabCase(name: string): string {
  return name.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
}

function stringAt(node: Record<string, unknown>, path: readonly string[]): string | undefined {
  let current: unknown = node;
  for (const segment of path) {
    if (!isPlainObject(current) || !Object.hasOwn(current, segment)) return undefined;
    current = current[segment];
  }
  return typeof current === 'string' ? current : undefined;
}

function setAt(node: Record<string, unknown>, path: readonly string[], value: string): void {
  let current = node;
  for (const segment of path.slice(0, -1)) {
    const next = current[segment];
    if (isPlainObject(next)) current = next;
    else {
      const created: Record<string, unknown> = {};
      current[segment] = created;
      current = created;
    }
  }
  current[path[path.length - 1]] = value;
}
