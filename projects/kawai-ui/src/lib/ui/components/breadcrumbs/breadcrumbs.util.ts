import type { BreadcrumbItem } from './breadcrumbs.model';

/** Less than a browser's smallest layout unit (1/64 px), more than a floating point error. */
const ROUNDING_PX = 0.01;

/**
 * Whether two `items` are the same path: the same texts and values in the same order. Apps rebuild
 * the array for other reasons too, and that must not scroll or collapse the path again.
 */
export function samePath(
  a: readonly BreadcrumbItem<unknown>[],
  b: readonly BreadcrumbItem<unknown>[],
): boolean {
  return (
    a.length === b.length &&
    a.every(({ text, value }, index) => text === b[index].text && Object.is(value, b[index].value))
  );
}

/**
 * How many crumbs after the first to hide so the path fits its row: none when all of it fits,
 * else as few as possible, so the nearest parents stay longest. The first and the current crumb
 * always stay, even when those two and the `…` are still too wide.
 */
export function crumbsToHide(params: {
  /** Width of every crumb, its separator included. */
  crumbs: readonly number[];
  /** Width of the `…`, its separator included. */
  more: number;
  row: number;
}): number {
  const { crumbs, more, row } = params;
  const most = Math.max(0, crumbs.length - 2);
  let width = crumbs.reduce((sum, crumb) => sum + crumb, 0);
  if (width <= row + ROUNDING_PX) return 0;
  width += more;
  for (let hidden = 1; hidden <= most; hidden++) {
    width -= crumbs[hidden];
    if (width <= row + ROUNDING_PX) return hidden;
  }
  return most;
}
