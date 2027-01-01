import { DOCUMENT } from '@angular/common';
import { Component, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import {
  KAWAI_THEME_ATTRIBUTE,
  KawaiBuiltInTheme,
  KawaiContrast,
  KawaiLook,
  KawaiMotion,
  KawaiSegmentedControlComponent,
  KawaiSegmentedControlOption,
  injectKawaiContrast,
  injectKawaiTheme,
} from 'kawai-ui';
import { playgroundDefaults } from './playground-defaults';

interface NavLink {
  path: string;
  label: string;
}

@Component({
  selector: 'app-root',
  imports: [RouterOutlet, RouterLink, RouterLinkActive, KawaiSegmentedControlComponent],
  templateUrl: './app.html',
  styleUrl: './app.scss',
})
export class App {
  /** Which kawai-ui this build runs against: source, built or packed. */
  protected readonly mode = KAWAI_UI_MODE;
  protected readonly links: NavLink[] = [
    { path: 'accordion', label: 'Accordion' },
    { path: 'breadcrumbs', label: 'Breadcrumbs' },
    { path: 'button', label: 'Button' },
    { path: 'checkbox', label: 'Checkbox' },
    { path: 'dropdown', label: 'Dropdown' },
    { path: 'haptics', label: 'Haptics' },
    { path: 'info-panel', label: 'Info panel' },
    { path: 'label', label: 'Label' },
    { path: 'menu', label: 'Menu' },
    { path: 'multi-select', label: 'Multi-select' },
    { path: 'number-stepper', label: 'Number stepper' },
    { path: 'progress-bar', label: 'Progress bar' },
    { path: 'range-slider', label: 'Range slider' },
    { path: 'segmented-control', label: 'Segmented control' },
    { path: 'select', label: 'Select' },
    { path: 'slider', label: 'Slider' },
    { path: 'spinner', label: 'Spinner' },
    { path: 'switch', label: 'Switch' },
    { path: 'text-field', label: 'Text field' },
    { path: 'tooltip', label: 'Tooltip' },
  ];
  protected readonly themes: KawaiSegmentedControlOption<KawaiBuiltInTheme>[] = [
    { value: 'light', label: 'Light' },
    { value: 'dark', label: 'Dark' },
    { value: 'auto', label: 'Auto' },
  ];
  protected readonly theme = signal<KawaiBuiltInTheme>('auto');
  protected readonly contrasts: KawaiSegmentedControlOption<KawaiContrast>[] = [
    { value: 'auto', label: 'Auto' },
    { value: 'normal', label: 'Normal' },
    { value: 'strong', label: 'Strong' },
  ];
  protected readonly contrast = signal<KawaiContrast>('auto');
  protected readonly looks: KawaiSegmentedControlOption<KawaiLook>[] = [
    { value: 'plain', label: 'Plain' },
    { value: 'raised', label: 'Raised' },
    { value: 'glass', label: 'Glass' },
  ];
  protected readonly look = signal<KawaiLook>('plain');
  protected readonly motions: KawaiSegmentedControlOption<KawaiMotion>[] = [
    { value: 'none', label: 'None' },
    { value: 'subtle', label: 'Subtle' },
    { value: 'expressive', label: 'Expressive' },
  ];
  protected readonly motion = signal<KawaiMotion>('subtle');

  /** Crossfades the page, unless motion is `none` or reduced. */
  private readonly themeSwitch = injectKawaiTheme();
  private readonly contrastSwitch = injectKawaiContrast();

  /** The switchers aren't `deselectable`, so they never emit `null`; the type still allows it. */
  protected setTheme(theme: KawaiBuiltInTheme | null): void {
    if (!theme) return;
    this.theme.set(theme);
    void this.themeSwitch.set(theme);
  }

  protected setContrast(contrast: KawaiContrast | null): void {
    if (!contrast) return;
    this.contrast.set(contrast);
    void this.contrastSwitch.set(contrast);
  }

  protected setLook(look: KawaiLook | null): void {
    if (!look) return;
    this.look.set(look);
    playgroundDefaults.update((defaults) => ({ ...defaults, look: look }));
  }

  protected setMotion(motion: KawaiMotion | null): void {
    if (!motion) return;
    this.motion.set(motion);
    playgroundDefaults.update((defaults) => ({ ...defaults, motion: motion }));
  }

  constructor() {
    inject(DOCUMENT).documentElement.setAttribute(KAWAI_THEME_ATTRIBUTE, this.theme());
  }
}
