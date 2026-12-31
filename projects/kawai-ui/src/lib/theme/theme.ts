import { type KawaiThemeSwitchOptions, injectAttributeSwitch } from './theme-transition';
import { KAWAI_THEME_ATTRIBUTE, type KawaiBuiltInTheme } from './tokens';

export type { KawaiThemeSwitchOptions } from './theme-transition';

/** What {@link injectKawaiTheme} returns. */
export interface KawaiThemeSwitch {
  /**
   * Sets `kawai-theme` to `theme` (a built-in one, or an app's own value), so the page fades from
   * the old look to the new one instead of snapping. Resolves once the change is done and shown.
   *
   * The fade is the browser's view transition of the whole page, so it works whichever element
   * is the target, and only what changed visibly fades. The page takes no input for those few
   * hundred milliseconds. There is no fade, and the attribute changes at once, on the server, in
   * browsers without view transitions, under `prefers-reduced-motion: reduce` and with the shared
   * `motion` key set to `none`.
   */
  set(
    theme: KawaiBuiltInTheme | (string & Record<never, never>),
    options?: KawaiThemeSwitchOptions,
  ): Promise<void>;
}

/**
 * Switches the theme with a crossfade, or a circular reveal from the control that was pressed.
 * Call it in an injection context (a field initializer); it reads the shared `motion` key of the
 * `provideKawaiDefaults()` levels there. It only sets the theme the app asks for: which one,
 * and remembering it, stays the app's job.
 *
 * ```ts
 * private readonly _theme = injectKawaiTheme();
 *
 * protected toggle(event: MouseEvent): void {
 *   void this._theme.set(this.dark() ? 'light' : 'dark', { from: event.currentTarget as Element });
 * }
 * ```
 */
export function injectKawaiTheme(): KawaiThemeSwitch {
  const switchTheme = injectAttributeSwitch(KAWAI_THEME_ATTRIBUTE);

  return {
    set: (theme, options): Promise<void> => switchTheme({ value: theme, options: options }),
  };
}
