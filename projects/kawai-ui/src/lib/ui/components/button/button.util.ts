import type { KawaiButtonHaspopup, KawaiButtonOverflow, KawaiButtonWidth } from './button.model';

/** Input transform for `aria-haspopup`: the strings `true` and `false` become booleans. */
export function haspopupAttribute(value: unknown): KawaiButtonHaspopup | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }
  if (value === true || value === 'true' || value === '') {
    return true;
  }
  if (value === false || value === 'false') {
    return false;
  }
  return value as KawaiButtonHaspopup;
}

/**
 * How many lines an `overflow` value lets the content take: `null` for `wrap` (and for a
 * `lines` that isn't a whole number of 1 or more), 1 for `truncate`.
 */
export function buttonOverflowLines(overflow: KawaiButtonOverflow): number | null {
  if (overflow === 'wrap') {
    return null;
  }
  if (overflow === 'truncate') {
    return 1;
  }
  const { lines } = overflow;
  return Number.isInteger(lines) && lines >= 1 ? lines : null;
}

/**
 * The CSS width for a `width` value: `null` for `content` (the button sizes to its content),
 * `100%` for `full`, the value itself otherwise.
 */
export function buttonWidthValue(width: KawaiButtonWidth): string | null {
  if (width === 'content') {
    return null;
  }
  return width === 'full' ? '100%' : width;
}

/**
 * Whether CSS accepts `width` as a width. Where the browser can't tell (on the server), every
 * value passes.
 */
export function isValidButtonWidth(width: KawaiButtonWidth): boolean {
  if (width === 'content' || width === 'full') {
    return true;
  }
  if (typeof CSS === 'undefined' || typeof CSS.supports !== 'function') {
    return true;
  }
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
  if (element.textContent.trim()) {
    return true;
  }
  return element.matches(SELF_NAMED) || element.querySelector(SELF_NAMED) !== null;
}
