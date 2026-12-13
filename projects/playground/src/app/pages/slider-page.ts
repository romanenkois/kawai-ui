import { Component, signal } from '@angular/core';
import { FormField, form, max, min } from '@angular/forms/signals';
import { KawaiSliderComponent, type KawaiSliderFormat } from 'kawai-ui';

/**
 * A float tuned with a typed field that rebuilds only on commit, a whole-number rank with
 * labelled ticks in a Signal Forms field, and a vertical slider.
 *
 * Last, the `glass` variant on a busy backdrop.
 */
@Component({
  selector: 'app-slider-page',
  imports: [KawaiSliderComponent, FormField],
  template: `
    <section class="page">
      <h1>Slider</h1>
      <kawai-slider
        label="Hysteresis"
        [min]="1"
        [max]="3"
        [step]="0.05"
        [format]="times"
        display="field"
        tooltip
        [(value)]="hysteresis"
        (valueCommit)="rebuilds.set(rebuilds() + 1)"
      />
      <p class="note" aria-live="polite">
        Hysteresis {{ hysteresis() }}; rebuilt {{ rebuilds() }} times (only once let go).
      </p>

      <h2>In a form</h2>
      <kawai-slider
        label="Generator rank"
        [ticks]="{ at: 'steps', labels: true }"
        [display]="null"
        [formField]="generator.rank"
      />
      <p class="note" aria-live="polite">Rank: {{ generator.rank().value() }}</p>

      <h2>Vertical</h2>
      <kawai-slider label="Volume" orientation="vertical" endLabels="beside" [(value)]="volume" />

      <h2>Glass</h2>
      <div class="glass">
        <kawai-slider
          variant="glass"
          [label]="{ text: 'Volume', position: 'hidden' }"
          tooltip
          [display]="null"
          [(value)]="volume"
        />
      </div>
    </section>
  `,
})
export class SliderPage {
  protected readonly hysteresis = signal<number>(1.5);
  protected readonly rebuilds = signal<number>(0);
  protected readonly volume = signal<number>(40);
  protected readonly times: KawaiSliderFormat = (value) => `${value.toFixed(2)}×`;

  private readonly generatorModel = signal<{ rank: number }>({ rank: 4 });
  protected readonly generator = form(this.generatorModel, (path) => {
    min(path.rank, 0);
    max(path.rank, 8);
  });
}
