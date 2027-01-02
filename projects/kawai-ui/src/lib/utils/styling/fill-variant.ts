import { isPlainObject } from '../options/options';
import { DISTINCT_STATES, ENTRY_KEYS, LOOK_FIELDS, STATES } from './variant-fields';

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
export function hasLooks(node: Record<string, unknown>): boolean {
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
