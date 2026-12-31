import { type KawaiThemeSwitchOptions, injectAttributeSwitch } from './theme-transition';
import { KAWAI_CONTRAST_ATTRIBUTE, type KawaiContrast } from './tokens';

/** What {@link injectKawaiContrast} returns. */
export interface KawaiContrastSwitch {
  /**
   * Sets `kawai-contrast` to `contrast`, fading the page from the old look to the new one, as
   * `KawaiThemeSwitch.set()` does for the theme: on the same terms, and with the same options.
   * Resolves once the change is done and shown.
   */
  set(contrast: KawaiContrast, options?: KawaiThemeSwitchOptions): Promise<void>;
}

/**
 * Switches the contrast, for a setting the app gives its users: `strong` draws a clear line around
 * every control and makes glass nearly opaque, `auto` follows the system's own setting, as does
 * leaving it all alone. Call it in an injection context (a field initializer). Which one,
 * and remembering it, stays the app's job, as with `injectKawaiTheme()`.
 *
 * ```ts
 * private readonly _contrast = injectKawaiContrast();
 *
 * protected setStrong(strong: boolean): void {
 *   void this._contrast.set(strong ? 'strong' : 'auto');
 * }
 * ```
 */
export function injectKawaiContrast(): KawaiContrastSwitch {
  const switchContrast = injectAttributeSwitch(KAWAI_CONTRAST_ATTRIBUTE);

  return {
    set: (contrast, options): Promise<void> =>
      switchContrast({ value: contrast, options: options }),
  };
}
