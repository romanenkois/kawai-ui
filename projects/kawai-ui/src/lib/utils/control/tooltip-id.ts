/** Start of every tooltip's id, so code that reads `aria-describedby` can tell them apart. */
export const TOOLTIP_ID_PREFIX = 'kawai-tooltip-';

/** Whether every id in `aria-describedby` is a `kawaiTooltip` describing the host while open. */
export function isTooltipDescription(value: string): boolean {
  return value
    .split(/\s+/)
    .filter(Boolean)
    .every((id) => id.startsWith(TOOLTIP_ID_PREFIX));
}
