import { Component, ElementRef, inject, signal } from '@angular/core';

import {
  KawaiButtonComponent,
  KawaiNumberStepperComponent,
  KawaiSwitchComponent,
  injectKawaiContrast,
  injectKawaiTheme,
} from '../../src/public-api';

/**
 * A panel with a theme and a contrast of its own, switched by `injectKawaiTheme()` and
 * `injectKawaiContrast()`: the toggle crossfades it, the second button reveals the new theme in a
 * circle from itself, the third turns strong contrast on and off.
 */
@Component({
  selector: 'kawai-sb-theme-switch',
  styles: `
    :host {
      display: block;
      padding: 1.5rem;
      font-family: system-ui, sans-serif;
      background: var(--kawai-sys-color-surface);
      color: var(--kawai-sys-color-text);
    }

    .controls {
      display: flex;
      flex-wrap: wrap;
      gap: 0.75rem;
      margin-block-end: 1.5rem;
    }

    .sample {
      display: grid;
      gap: 1rem;
      max-inline-size: 18rem;
    }
  `,
  template: `
    <div class="controls">
      <kawai-button id="crossfade" (click)="toggle()">Crossfade to {{ next() }}</kawai-button>
      <kawai-button id="reveal" variant="secondary" (click)="toggle($event)">
        Reveal {{ next() }} from here
      </kawai-button>
      <kawai-button id="contrast" variant="tertiary" (click)="toggleContrast()">
        {{ strong() ? 'Normal' : 'Strong' }} contrast
      </kawai-button>
    </div>
    <div class="sample">
      <kawai-switch label="Wireframe" [value]="true" />
      <kawai-number-stepper label="Detail" [value]="3" />
    </div>
  `,
  imports: [KawaiButtonComponent, KawaiNumberStepperComponent, KawaiSwitchComponent],
  host: {
    '[attr.kawai-theme]': 'theme()',
    '[attr.kawai-contrast]': "strong() ? 'strong' : 'normal'",
  },
})
export class ThemeSwitchDemoComponent {
  private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly _theme = injectKawaiTheme();
  private readonly _contrast = injectKawaiContrast();

  protected readonly theme = signal<'light' | 'dark'>('light');
  protected readonly strong = signal<boolean>(false);

  protected next(): 'light' | 'dark' {
    return this.theme() === 'light' ? 'dark' : 'light';
  }

  /** The attribute is set by `injectKawaiTheme()`; the signal follows, so the binding agrees. */
  protected toggle(event?: MouseEvent): void {
    const next = this.next();
    const from = event?.currentTarget instanceof Element ? event.currentTarget : undefined;

    void this._theme.set(next, { target: this._elementRef.nativeElement, from: from }).then(() => {
      this.theme.set(next);
    });
  }

  protected toggleContrast(): void {
    const strong = !this.strong();

    void this._contrast
      .set(strong ? 'strong' : 'normal', { target: this._elementRef.nativeElement })
      .then(() => {
        this.strong.set(strong);
      });
  }
}
