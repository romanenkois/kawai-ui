/**
 * Reads one thing off an app's item: by the name of one of its keys, or with a function. Library
 * internal.
 */
export function readKey<T>(params: { item: T; key: keyof T | ((item: T) => unknown) }): unknown {
  const { item, key } = params;
  return typeof key === 'function' ? key(item) : Reflect.get(Object(item) as object, key);
}

/** A plain value as text; empty for an object, `null` and `undefined`. */
export function plainText(value: unknown): string {
  switch (typeof value) {
    case 'string':
      return value;
    case 'number':
    case 'bigint':
    case 'boolean':
      return String(value);
    default:
      return '';
  }
}
