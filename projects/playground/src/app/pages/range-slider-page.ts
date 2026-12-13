import { Component, signal } from '@angular/core';
import { FormField, form } from '@angular/forms/signals';
import { KawaiRangeSliderComponent, type KawaiRangeSliderValue } from 'kawai-ui';

/** A rank filter bound two-way, a price range in a Signal Forms field, and a vertical one. *
 * Last, the `glass` variant on a busy backdrop.
 */
@Component({
  selector: 'app-range-slider-page',
  imports: [KawaiRangeSliderComponent, FormField],
  template: `
    <section class="page">
      <h1>Range slider</h1>
      <kawai-range-slider
        label="Shown ranks"
        [ceiling]="8"
        [ticks]="{ at: 'steps', labels: true }"
        [(value)]="ranks"
        (valueCommit)="committed.set($event)"
      />
      <p class="note" aria-live="polite">
        Ranks {{ ranks().start }} to {{ ranks().end }}; last commit {{ committed().start }}–{{
          committed().end
        }}
      </p>

      <h2>In a form</h2>
      <kawai-range-slider
        label="Price"
        [step]="5"
        [minGap]="10"
        collision="push"
        display="field"
        [formField]="search.price"
      />
      <p class="note" aria-live="polite">
        Price: {{ search.price.start().value() }} to {{ search.price.end().value() }}
      </p>

      <h2>Vertical</h2>
      <kawai-range-slider label="Altitude" orientation="vertical" tooltip [(value)]="altitude" />

      <h2>Glass</h2>
      <div class="glass">
        <kawai-range-slider
          variant="glass"
          [label]="{ text: 'Ranks', position: 'hidden' }"
          tooltip
          [display]="null"
          [(value)]="ranks"
        />
      </div>
    </section>
  `,
})
export class RangeSliderPage {
  protected readonly ranks = signal<KawaiRangeSliderValue>({ start: 3, end: 6 });
  protected readonly committed = signal<KawaiRangeSliderValue>({ start: 3, end: 6 });
  protected readonly altitude = signal<KawaiRangeSliderValue>({ start: 20, end: 70 });

  private readonly searchModel = signal<{ price: KawaiRangeSliderValue }>({
    price: { start: 20, end: 60 },
  });
  protected readonly search = form(this.searchModel);
}
