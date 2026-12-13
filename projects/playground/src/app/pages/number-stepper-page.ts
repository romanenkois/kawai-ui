import { Component, computed, signal } from '@angular/core';
import { FormField, form, max, min, required } from '@angular/forms/signals';
import { KawaiNumberStepperComponent } from 'kawai-ui';

const UNIT_PRICE = 6;

/**
 * A quantity picker the page binds two-way and derives the total from, and a Signal Forms
 * field: required, so emptying it makes the form invalid.
 *
 * Last, the `glass` variant on a busy backdrop.
 */
@Component({
  selector: 'app-number-stepper-page',
  imports: [KawaiNumberStepperComponent, FormField],
  template: `
    <section class="page">
      <h1>Number stepper</h1>
      <kawai-number-stepper label="Quantity" [min]="1" [max]="10" [(value)]="quantity" />
      <p class="note" aria-live="polite">Total: {{ total() }} (1 to 10 per order)</p>

      <h2>In a form</h2>
      <kawai-number-stepper label="Guests" [formField]="booking.guests" />
      <p class="note" aria-live="polite">
        Guests: {{ booking.guests().value() ?? 'none' }}; touched: {{ booking.guests().touched() }};
        valid: {{ booking.guests().valid() }}
      </p>

      <h2>Glass</h2>
      <div class="glass">
        <kawai-number-stepper
          variant="glass"
          [label]="{ text: 'Seats', position: 'hidden' }"
          [value]="2"
        />
      </div>
    </section>
  `,
})
export class NumberStepperPage {
  protected readonly quantity = signal<number | null>(2);
  protected readonly total = computed<string>(
    () => `€${((this.quantity() ?? 0) * UNIT_PRICE).toFixed(2)}`,
  );

  private readonly bookingModel = signal<{ guests: number | null }>({ guests: null });
  protected readonly booking = form(this.bookingModel, (path) => {
    required(path.guests);
    min(path.guests, 0);
    max(path.guests, 8);
  });
}
