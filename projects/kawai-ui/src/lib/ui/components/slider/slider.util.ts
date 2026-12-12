import type { KawaiSliderFormat, KawaiSliderTickOptions } from '../../shared/slider/slider.model';

/** The slider's bounds and step, as resolved from its inputs. */
export interface SliderScale {
  min: number;
  max: number;
  step: number;
}

/** A tick mark: its value and where it sits along the track, 0 (min) to 1 (max). */
export interface SliderTick {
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

/** The decimals every value on the scale can have: those of `min` and `step`. */
function scaleDecimals(scale: SliderScale): number {
  return Math.max(decimalsOf(scale.min), decimalsOf(scale.step));
}

/**
 * The value on the scale nearest to `value`: on the grid of steps from `min`, within
 * `min`..`max`, rounded to the scale's decimals so `0.1 + 0.2` stays `0.3`. The top of the grid is
 * the last step that fits, so `max` itself is reached only when it is on the grid (as with a
 * native range). Anything not a finite number counts as `min`.
 */
export function snapToScale(params: { value: number; scale: SliderScale }): number {
  const { value, scale } = params;

  const { min, step } = scale;
  const decimals = scaleDecimals(scale);
  const top = gridTop(scale);
  const finite = Number.isFinite(value) ? value : min;
  const clamped = Math.min(Math.max(finite, min), top);
  const snapped = min + Math.round((clamped - min) / step) * step;

  return round({ value: Math.min(snapped, top), decimals: decimals });
}

/** The largest value on the grid of steps from `min`. */
export function gridTop(scale: SliderScale): number {
  const { min, max, step } = scale;
  // A small allowance, so `max` counts as on the grid despite float error (0.1 * 3).
  const steps = Math.floor((max - min) / step + 1e-9);
  return round({ value: min + steps * step, decimals: scaleDecimals(scale) });
}

/** Where `value` sits along the track: 0 at `min`, 1 at `max`. */
export function fractionOf(params: { value: number; scale: SliderScale }): number {
  const { value, scale } = params;

  const { min, max } = scale;
  return max > min ? Math.min(Math.max((value - min) / (max - min), 0), 1) : 0;
}

/** The value at `fraction` of the track (0 at `min`), snapped to the scale. */
export function valueAt(params: { fraction: number; scale: SliderScale }): number {
  const { fraction, scale } = params;

  const { min, max } = scale;
  return snapToScale({ value: min + fraction * (max - min), scale: scale });
}

/** The default large step: a tenth of the range, as a whole number of steps (at least one). */
export function defaultLargeStep(scale: SliderScale): number {
  const { min, max, step } = scale;
  const steps = Math.max(1, Math.round((max - min) / 10 / step));
  return round({ value: steps * step, decimals: decimalsOf(step) });
}

/** The default `format`: the number with as many decimals as the scale has (`1.10` for step `0.05`). */
export function decimalFormat(scale: SliderScale): KawaiSliderFormat {
  const decimals = scaleDecimals(scale);
  return (value) => value.toFixed(decimals);
}

/**
 * The tick marks of `options` on the scale. `at: 'steps'` marks every step, thinned to every
 * n-th step so there are at most `max` marks, the ends always kept (and none close to the top
 * one); a list marks its values
 * within `min`..`max`.
 */
export function ticksOf(params: {
  options: KawaiSliderTickOptions;
  scale: SliderScale;
}): SliderTick[] {
  const { options, scale } = params;

  const { min, step } = scale;
  const top = gridTop(scale);

  let values: number[];
  if (options.at === 'steps') {
    const steps = Math.round((top - min) / step);
    const every = Math.max(1, Math.ceil(steps / Math.max(1, options.max - 1)));

    values = [];
    for (let index = 0; index < steps; index += every) {
      values.push(min + index * step);
    }

    // Thinned marks rarely end at the top: one that would crowd it makes way.
    const rest = steps % every;
    if (rest > 0 && rest < every / 2) {
      values.pop();
    }

    values.push(top);
    values = values.map((value) => round({ value: value, decimals: scaleDecimals(scale) }));
  } else {
    values = options.at.filter((value) => value >= scale.min && value <= scale.max);
  }

  return values.map((value) => ({ value: value, at: fractionOf({ value: value, scale: scale }) }));
}

function round(params: { value: number; decimals: number }): number {
  const { value, decimals } = params;
  return Number(value.toFixed(Math.min(decimals, 100)));
}
