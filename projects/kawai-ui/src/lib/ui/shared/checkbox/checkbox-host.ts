import { InjectionToken, Signal } from '@angular/core';

/** Private properties for `[style]` on a host, as `injectKawaiStyling()` gives them. */
export type CheckboxHostStyle = Readonly<Record<string, string>>;

/** The variant values a component with a checkbox of its own replaces: the box and its mark. */
const REPLACED = /^--_kawai-checkbox-variant-(box|mark)-/;

/**
 * The colors a component gives the `kawai-checkbox` in its own template, so its box looks like the
 * ones the component draws itself: the multi-select's "select all", over boxes its variant colors.
 * A view provider, like `HOST_STYLING`, so it never reaches a checkbox the app projects. Lengths go
 * through the checkbox's comp tokens, in the component's stylesheet. Library internal.
 */
export const HOST_CHECKBOX_STYLE = new InjectionToken<Signal<CheckboxHostStyle>>(
  'HOST_CHECKBOX_STYLE',
);

/** A checkbox's own style, with the box, the mark and whatever else `host` gives in its place. */
export function withHostStyle(params: {
  own: CheckboxHostStyle;
  host: CheckboxHostStyle;
}): CheckboxHostStyle {
  const { own, host } = params;

  const kept = Object.entries(own).filter(([name]) => !REPLACED.test(name));
  return { ...Object.fromEntries(kept), ...host };
}

/**
 * The checkbox style a component's variant gives, from its own `box`, `mark` and `option` values.
 * `component` is its kebab-case name.
 */
export function checkboxStyleFrom(params: {
  component: string;
  style: CheckboxHostStyle;
}): CheckboxHostStyle {
  const { component, style } = params;
  const from = `--_kawai-${component}-variant-`;
  const to = '--_kawai-checkbox-variant-';

  const boxes = Object.entries(style)
    .map(([name, value]): [string, string] => [name.replace(from, to), value])
    .filter(([name]) => REPLACED.test(name));
  return {
    ...Object.fromEntries(boxes),
    [`${to}label-color`]: style[`${from}option-color`],
    [`${to}label-color-disabled`]: style[`${from}option-color-disabled`],
    [`${to}focus-ring-color`]: style[`${from}focus-ring-color`],
  };
}
