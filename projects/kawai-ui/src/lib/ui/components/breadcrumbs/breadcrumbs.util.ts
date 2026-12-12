import type { KawaiBreadcrumbsItem } from './breadcrumbs.model';

/** Less than a browser's smallest layout unit (1/64 px), more than a floating point error. */
export const ROUNDING_PX = 0.01;

/**
 * Whether two `items` are the same path: the same texts, links and values in the same order. Apps
 * rebuild the array for other reasons too, and that must not scroll or collapse the path again.
 */
export function samePath(
  a: readonly KawaiBreadcrumbsItem<unknown>[],
  b: readonly KawaiBreadcrumbsItem<unknown>[],
): boolean {
  return (
    a.length === b.length &&
    a.every(
      ({ text, link, value }, index) =>
        text === b[index].text && link === b[index].link && Object.is(value, b[index].value),
    )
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
  if (width <= row + ROUNDING_PX) {
    return 0;
  }

  width += more;
  for (let hidden = 1; hidden <= most; hidden++) {
    width -= crumbs[hidden];
    if (width <= row + ROUNDING_PX) {
      return hidden;
    }
  }

  return most;
}

/**
 * Which of the first and the current crumb to cut off when the two don't fit in `room`: only one
 * that needs more than half of it, so a long crumb never cuts off a short one.
 */
export function crumbsToCut(params: { first: number; current: number; room: number }): {
  first: boolean;
  current: boolean;
} {
  const { first, current, room } = params;
  if (first + current <= room + ROUNDING_PX) {
    return { first: false, current: false };
  }
  return { first: first > room / 2, current: current > room / 2 };
}
