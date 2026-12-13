import { Component, signal } from '@angular/core';
import { KawaiSwitchComponent } from 'kawai-ui';

/** How long the fake slow apply takes, in milliseconds. */
const APPLY_TIME = 3000;

/**
 * A debug flag the page binds two-way, and a setting whose change takes a while to apply: the
 * page sets `loading` until its fake rebuild is done.
 *
 * Last, the `glass` variant on a busy backdrop.
 */
@Component({
  selector: 'app-switch-page',
  imports: [KawaiSwitchComponent],
  template: `
    <section class="page">
      <h1>Switch</h1>
      <kawai-switch label="Wireframe" [(value)]="wireframe" />
      <p class="note" aria-live="polite">Wireframe is {{ wireframe() ? 'on' : 'off' }}.</p>

      <h2>Slow apply</h2>
      <kawai-switch
        label="Chunk bounds"
        indicator="both"
        [value]="bounds()"
        [loading]="applying()"
        (valueChange)="apply($event)"
      />
      <p class="note" aria-live="polite">
        {{ applying() ? 'Rebuilding chunks…' : 'Chunk bounds are ' + (bounds() ? 'on.' : 'off.') }}
      </p>

      <h2>Glass</h2>
      <div class="glass">
        <kawai-switch
          variant="glass"
          [label]="{ text: 'Wireframe', position: 'hidden' }"
          [(value)]="wireframe"
        />
      </div>
    </section>
  `,
})
export class SwitchPage {
  protected readonly wireframe = signal<boolean>(false);
  protected readonly bounds = signal<boolean>(false);
  protected readonly applying = signal<boolean>(false);

  protected apply(next: boolean): void {
    this.bounds.set(next);
    this.applying.set(true);
    setTimeout(() => this.applying.set(false), APPLY_TIME);
  }
}
