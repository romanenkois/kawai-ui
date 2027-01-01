/**
 * What fades while a component is disabled (`disabledStyle` input, `<component>.disabledStyle` and
 * the shared `disabledStyle` key in `provideKawaiDefaults()`), by `--kawai-sys-opacity-disabled`:
 *
 * - `control` (the default): the control and what is in it. Its label stays as it is, so it can
 *   still be read.
 * - `all`: the label too.
 *
 * Hints and error messages never fade: they may say why it is disabled.
 */
export type KawaiDisabledStyle = 'control' | 'all';
