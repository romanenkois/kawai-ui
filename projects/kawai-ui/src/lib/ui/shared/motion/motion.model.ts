/**
 * How much a component moves, for every component and `kawaiTooltip` (`motion` input,
 * `<component>.motion` and the shared `motion` key in `provideKawaiDefaults()`):
 *
 * - `subtle` (the default): the motion components always had, such as the accordion opening, the
 *   switch's thumb and the button's color fades.
 * - `expressive`: adds press feedback, entrances (the tooltip, the text field's messages, the
 *   breadcrumbs' hidden crumbs), the segmented control's sliding highlight and the status marks
 *   (the button's check drawing itself, a shake on error, the number stepper's rolling value).
 * - `none`: nothing moves, the spinner and the progress bar's running stripe included. What they
 *   say is still said in text to screen readers.
 *
 * Under `prefers-reduced-motion: reduce` the library's animations are off whatever this says;
 * the spinner and the running stripe keep their calmer reduced form there.
 */
export type KawaiMotion = 'none' | 'subtle' | 'expressive';
