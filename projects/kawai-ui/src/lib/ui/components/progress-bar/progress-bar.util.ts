/** The scale of a progress bar. */
export interface ProgressBarScale {
  min: number;
  max: number;
}

/** A part of the track, as fractions (0 to 1) of its length. */
export interface ProgressBarSegment {
  start: number;
  end: number;
}

/** Absorbs floating point error: 0.29 of 1 is 28.999999999999996 percent. */
const ROUNDING = 1e-9;

/** `value` within `min`..`max`; `min` when it isn't a number. */
export function clampToScale(params: { value: number; scale: ProgressBarScale }): number {
  const { value, scale } = params;

  const { min, max } = scale;
  return Number.isNaN(value) ? min : Math.max(min, Math.min(value, max));
}

/** Where `value` sits along the scale, 0 to 1. An empty scale (`max` not above `min`) gives 0. */
export function scaleFraction(params: { value: number; scale: ProgressBarScale }): number {
  const { value, scale } = params;

  const { min, max } = scale;
  return max > min ? (clampToScale({ value: value, scale: scale }) - min) / (max - min) : 0;
}

/**
 * The parts `segments` splits the track into: a count of equal parts, or the values where parts
 * end (sorted here; those outside the scale are dropped, and `max` always ends the last part).
 * Left out, or a count below 2: the whole track.
 */
export function trackSegments(params: {
  segments: number | readonly number[] | undefined;
  scale: ProgressBarScale;
}): ProgressBarSegment[] {
  const { segments, scale } = params;

  let inner: number[] = [];
  if (typeof segments === 'number') {
    const count = Number.isFinite(segments) ? Math.max(1, Math.floor(segments)) : 1;
    inner = Array.from({ length: count - 1 }, (_, index) => (index + 1) / count);
  } else if (segments) {
    inner = [...new Set(segments.map((end) => scaleFraction({ value: end, scale: scale })))]
      .filter((end) => end > 0 && end < 1)
      .sort((a, b) => a - b);
  }
  const ends = [...inner, 1];
  return ends.map((end, index) => ({ start: index ? ends[index - 1] : 0, end: end }));
}

/** `template` with each `{name}` replaced by that value; a name without one stays as written. */
export function fillTemplate(params: {
  template: string;
  values: Readonly<Record<string, string | undefined>>;
}): string {
  const { template, values } = params;
  return template.replace(/\{(\w+)\}/g, (placeholder, name: string) => values[name] ?? placeholder);
}

/** Whether going up from one percentage to another crosses a multiple of `every` percent. */
export function crossesMilestone(params: {
  from: number;
  to: number;
  every: number | null;
}): boolean {
  const { from, to, every } = params;
  if (every === null || !(every > 0)) {
    return false;
  }
  return Math.floor(to / every + ROUNDING) > Math.floor(from / every + ROUNDING);
}
