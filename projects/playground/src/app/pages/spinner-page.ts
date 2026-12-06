import { Component } from '@angular/core';
import { SpinnerBuiltInVariant, SpinnerComponent } from 'kawai-ui';

/** An app's own spinner drawing: a square that turns and pulses. */
@Component({
  selector: 'app-square-spinner',
  template: `<span></span>`,
  styles: `
    :host {
      display: grid;
      place-items: center;
    }
    span {
      inline-size: 60%;
      aspect-ratio: 1;
      border-radius: 20%;
      background: currentColor;
      animation: square-spin 1.2s ease-in-out infinite;
    }
    @media (prefers-reduced-motion: reduce) {
      span {
        animation-duration: 3.6s;
      }
    }
    @keyframes square-spin {
      50% {
        rotate: 180deg;
        scale: 0.6;
      }
      100% {
        rotate: 360deg;
      }
    }
  `,
})
class SquareSpinner {}

/** A named spinner on its own, every built-in style, an app component, and one inside text. */
@Component({
  selector: 'app-spinner-page',
  imports: [SpinnerComponent],
  template: `
    <section class="page">
      <h1>Spinner</h1>
      <kawai-spinner aria-label="Loading results" style="--kawai-comp-spinner-size: 2rem" />
      <p class="note" style="display: flex; gap: 1.5rem; font-size: 2rem">
        @for (variant of variants; track variant) {
          <kawai-spinner [variant]="variant" />
        }
        <kawai-spinner [variant]="square" />
      </p>
      <p class="note" style="display: flex; gap: 1.5rem; font-size: 2rem">
        @for (variant of variants; track variant) {
          <kawai-spinner [variant]="variant" ghost />
        }
      </p>
      <p class="note"><kawai-spinner variant="breathing" /> Fetching the latest numbers…</p>
    </section>
  `,
})
export class SpinnerPage {
  protected readonly square = SquareSpinner;
  protected readonly variants: SpinnerBuiltInVariant[] = [
    'arc',
    'breathing',
    'comet',
    'dual',
    'orbit',
    'pulse',
    'ripple',
    'segments',
    'dots',
    'bars',
    'grid',
  ];
}
