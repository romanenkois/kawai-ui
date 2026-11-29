import { booleanAttribute } from '@angular/core';

/**
 * Input transform for an optional boolean: a static `region="false"` or `aria-expanded="false"`
 * becomes `false`, an empty attribute `true`, and a value left out stays `undefined`. For
 * configuration inputs, where `undefined` means "not set here" and the defaults chain continues,
 * and for native ARIA attributes that shouldn't be written at all when left out.
 */
export function optionalBooleanAttribute(value: unknown): boolean | undefined {
  return value === undefined || value === null ? undefined : booleanAttribute(value);
}
