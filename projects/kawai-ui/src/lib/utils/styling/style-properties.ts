import { isPlainObject } from '../options/options';
import { ENTRY_KEYS, STATES } from './variant-fields';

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
