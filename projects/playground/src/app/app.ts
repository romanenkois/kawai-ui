import { DOCUMENT } from '@angular/common';
import { Component, effect, inject, signal } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import {
  KAWAI_THEME_ATTRIBUTE,
  KawaiBuiltInTheme,
  KawaiSegmentedControlComponent,
  KawaiSegmentedControlOption,
} from 'kawai-ui';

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
    { path: 'info-panel', label: 'Info panel' },
    { path: 'label', label: 'Label' },
    { path: 'number-stepper', label: 'Number stepper' },
    { path: 'progress-bar', label: 'Progress bar' },
    { path: 'range-slider', label: 'Range slider' },
    { path: 'segmented-control', label: 'Segmented control' },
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

  /** The switcher isn't `deselectable`, so it never emits `null`; the type still allows it. */
  protected setTheme(theme: KawaiBuiltInTheme | null): void {
    if (theme) this.theme.set(theme);
  }

  constructor() {
    const root = inject(DOCUMENT).documentElement;
    effect(() => {
      root.setAttribute(KAWAI_THEME_ATTRIBUTE, this.theme());
    });
  }
}
