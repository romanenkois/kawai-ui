import { isPlainObject, merge } from '../options/options';

/** The look every other one falls back to. */
export const PLAIN_LOOK = 'plain';

/** The looks the library defines. A component without a surface has values only for `plain`. */
export const BUILT_IN_LOOKS: ReadonlySet<string> = new Set<string>([PLAIN_LOOK, 'raised', 'glass']);

/** Named entries: variants, sizes or looks. */
export type Registry = Readonly<Partial<Record<string, unknown>>>;

/** A look and the ones it extends. */
export interface LookChain {
  name: string;
  /** The look, then each one it extends. */
  chain: readonly string[];
  /** Dev-mode warnings: a loop or an unknown name in `extends`. */
  problems: readonly string[];
}

/** Whether `name` is a built-in look or one some level defines. */
export function isLook(params: {
  name: string;
  levels: readonly (Registry | undefined)[];
}): boolean {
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
