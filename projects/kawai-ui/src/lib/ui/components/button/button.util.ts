import { booleanAttribute } from '@angular/core';

import { resolveOptionsChain } from '../../../utils/options';
import type { ButtonDefaultsConfig, ButtonHaspopup, ButtonSizeOptions } from './button.model';
import { KAWAI_BUTTON_DEFAULTS } from './button.constant';

/**
 * Input transform for a native boolean ARIA attribute such as `aria-expanded`: a static
 * `aria-expanded="false"` becomes `false`, and a value left out stays `undefined`, so the
 * attribute isn't written at all.
 */
export function optionalBooleanAttribute(value: unknown): boolean | undefined {
  return value === undefined || value === null ? undefined : booleanAttribute(value);
}

/** Input transform for `aria-haspopup`: the strings `true` and `false` become booleans. */
export function haspopupAttribute(value: unknown): ButtonHaspopup | undefined {
  if (value === undefined || value === null) return undefined;
  if (value === true || value === 'true' || value === '') return true;
  if (value === false || value === 'false') return false;
  return value as ButtonHaspopup;
}

/**
 * The values of size `name`, merged over every `provideKawaiDefaults()` level (farthest first)
 * field by field. A size no level and no library default knows is `null`.
 */
export function resolveButtonSize(
  levels: readonly (ButtonDefaultsConfig | undefined)[],
  name: string,
): ButtonSizeOptions | null {
  const builtIn = (KAWAI_BUTTON_DEFAULTS.sizes as Partial<Record<string, ButtonSizeOptions>>)[name];
  const values = levels.map((level) => level?.sizes?.[name]);
  if (!builtIn && values.every((value) => value === undefined)) return null;
  return resolveOptionsChain(values, builtIn ?? KAWAI_BUTTON_DEFAULTS.sizes.md, 'minSize');
}
