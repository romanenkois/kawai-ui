import type { KawaiSliderFormat, KawaiSliderTickOptions } from '../../shared/slider/slider.model';

/** The range slider's bounds (`floor`, `ceiling`) and step, as resolved from its inputs. */
export interface RangeSliderScale {
  floor: number;
  ceiling: number;
  step: number;
}

/** A tick mark: its value and where it sits along the track, 0 (floor) to 1 (ceiling). */
export interface RangeSliderTick {
  value: number;
  at: number;
}

/** How many decimals a number is written with: `0.05` → 2, `1e-7` → 7, `3` → 0. */
export function decimalsOf(value: number): number {
  if (!Number.isFinite(value) || Number.isInteger(value)) {
    return 0;
  }
  const [digits, exponent] = value.toExponential().split('e');
  const fraction = digits.split('.')[1]?.length ?? 0;
  return Math.max(0, fraction - Number(exponent));
}

/** The decimals every value on the scale can have: those of `floor` and `step`. */
export function scaleDecimals(scale: RangeSliderScale): number {
  return Math.max(decimalsOf(scale.floor), decimalsOf(scale.step));
}

/** The largest value on the grid of steps from `floor`. */
export function gridTop(scale: RangeSliderScale): number {
  const { floor, ceiling, step } = scale;
  // A small allowance, so `ceiling` counts as on the grid despite float error (0.1 * 3).
  const steps = Math.floor((ceiling - floor) / step + 1e-9);
  return round({ value: floor + steps * step, decimals: scaleDecimals(scale) });
}

/**
 * The value on the scale nearest to `value`: on the grid of steps from `floor`, within
 * `floor`..the top of the grid, rounded to the scale's decimals. Infinities go to the ends;
 * anything else not a number counts as `floor`.
 */
export function snapToScale(params: { value: number; scale: RangeSliderScale }): number {
  const { value, scale } = params;

  const { floor, step } = scale;
  const top = gridTop(scale);
  const known = Number.isNaN(value) ? floor : value;
  const clamped = Math.min(Math.max(known, floor), top);
  const snapped = floor + Math.round((clamped - floor) / step) * step;

  return round({ value: Math.min(snapped, top), decimals: scaleDecimals(scale) });
}

/** The largest grid value at or below `limit` (`floor` at least). */
export function gridAtOrBelow(params: { limit: number; scale: RangeSliderScale }): number {
  const { limit, scale } = params;

  const { floor, step } = scale;
  const steps = Math.floor((limit - floor) / step + 1e-9);
  return snapToScale({ value: floor + Math.max(0, steps) * step, scale: scale });
}

/** The smallest grid value at or above `limit` (the top of the grid at most). */
export function gridAtOrAbove(params: { limit: number; scale: RangeSliderScale }): number {
  const { limit, scale } = params;

  const { floor, step } = scale;
  const steps = Math.ceil((limit - floor) / step - 1e-9);
  return snapToScale({ value: floor + Math.max(0, steps) * step, scale: scale });
}

/** Where `value` sits along the track: 0 at `floor`, 1 at `ceiling`. */
export function fractionOf(params: { value: number; scale: RangeSliderScale }): number {
  const { value, scale } = params;

  const { floor, ceiling } = scale;
  return ceiling > floor ? Math.min(Math.max((value - floor) / (ceiling - floor), 0), 1) : 0;
}

/** The value at `fraction` of the track (0 at `floor`), snapped to the scale. */
export function valueAt(params: { fraction: number; scale: RangeSliderScale }): number {
  const { fraction, scale } = params;

  const { floor, ceiling } = scale;
  return snapToScale({ value: floor + fraction * (ceiling - floor), scale: scale });
}

/** The default large step: a tenth of the range, as a whole number of steps (at least one). */
export function defaultLargeStep(scale: RangeSliderScale): number {
  const { floor, ceiling, step } = scale;
  const steps = Math.max(1, Math.round((ceiling - floor) / 10 / step));
  return round({ value: steps * step, decimals: decimalsOf(step) });
}

/** The default `format`: the number with as many decimals as the scale has. */
export function decimalFormat(scale: RangeSliderScale): KawaiSliderFormat {
  const decimals = scaleDecimals(scale);
  return (value) => value.toFixed(decimals);
}

/**
 * The tick marks of `options` on the scale. `at: 'steps'` marks every step, thinned to every
 * n-th step so there are at most `max` marks, the ends always kept (and none close to the top
 * one); a list marks its values
 * within `floor`..`ceiling`.
 */
export function ticksOf(params: {
  options: KawaiSliderTickOptions;
  scale: RangeSliderScale;
}): RangeSliderTick[] {
  const { options, scale } = params;

  const { floor, ceiling, step } = scale;
  const top = gridTop(scale);

  let values: number[];
  if (options.at === 'steps') {
    const steps = Math.round((top - floor) / step);
    const every = Math.max(1, Math.ceil(steps / Math.max(1, options.max - 1)));

    values = [];
    for (let index = 0; index < steps; index += every) {
      values.push(floor + index * step);
    }

    // Thinned marks rarely end at the top: one that would crowd it makes way.
    const rest = steps % every;
    if (rest > 0 && rest < every / 2) {
      values.pop();
    }

    values.push(top);
    values = values.map((value) => round({ value: value, decimals: scaleDecimals(scale) }));
  } else {
    values = options.at.filter((value) => value >= floor && value <= ceiling);
  }

  return values.map((value) => ({ value: value, at: fractionOf({ value: value, scale: scale }) }));
}

function round(params: { value: number; decimals: number }): number {
  const { value, decimals } = params;
  return Number(value.toFixed(Math.min(decimals, 100)));
}
