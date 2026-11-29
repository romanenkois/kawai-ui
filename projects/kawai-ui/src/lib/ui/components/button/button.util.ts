import { booleanAttribute } from '@angular/core';

import { resolveOptionsChain } from '../../../utils/options';
import type {
  ButtonDefaultsConfig,
  ButtonHaspopup,
  ButtonSizeOptions,
  ButtonWidth,
} from './button.model';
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
 * The CSS width for a `width` value: `null` for `content` (the button sizes to its content),
 * `100%` for `full`, the value itself otherwise.
 */
export function buttonWidthValue(width: ButtonWidth): string | null {
  if (width === 'content') return null;
  return width === 'full' ? '100%' : width;
}

/**
 * Whether CSS accepts `width` as a width. Where the browser can't tell (on the server), every
 * value passes.
 */
export function isValidButtonWidth(width: ButtonWidth): boolean {
  if (width === 'content' || width === 'full') return true;
  if (typeof CSS === 'undefined' || typeof CSS.supports !== 'function') return true;
  return CSS.supports('inline-size', width);
}

/** Elements that name themselves without text. */
const SELF_NAMED = [
  '[alt]:not([alt=""])',
  '[aria-label]:not([aria-label=""])',
  '[aria-labelledby]:not([aria-labelledby=""])',
].join(', ');

/**
 * Whether `element` likely has an accessible name from its content: text, or an element (it or
 * inside it) named by `alt`, `aria-label` or `aria-labelledby`, such as an icon. An
 * approximation for the dev-mode warning, not the browser's naming rules.
 */
export function hasNamingContent(element: HTMLElement): boolean {
  if (element.textContent.trim()) return true;
  return element.matches(SELF_NAMED) || element.querySelector(SELF_NAMED) !== null;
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
