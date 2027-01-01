import { Component, DestroyRef, inject, signal } from '@angular/core';
import {
  KawaiButtonComponent,
  KawaiProgressBarCheckpoint,
  KawaiProgressBarComponent,
  KawaiProgressBarStatus,
} from 'kawai-ui';

/** How long the fake generation prepares, and how often it then reports, in milliseconds. */
const PREPARE_TIME = 2000;
const TICK_TIME = 100;
/** Where the failing run stops. */
const FAIL_AT = 60;

/** A fake planet generation: preparing (unknown), 0 to 100 %, then done, or failed on the way. *
 * Last, the `glass` look on a busy backdrop.
 */
@Component({
  selector: 'app-progress-bar-page',
  imports: [KawaiButtonComponent, KawaiProgressBarComponent],
  template: `
    <section class="page">
      <h1>Progress bar</h1>
      <kawai-progress-bar
        label="Generating planet"
        [value]="progress()"
        [indeterminate]="preparing()"
        [status]="status()"
        [segments]="[10, 40, 70, 100]"
        [checkpoints]="checkpoints"
        [aria-describedby]="status() === 'error' ? 'generation-error' : undefined"
      />
      @if (status() === 'error') {
        <p id="generation-error">The worker ran out of memory.</p>
      }
      <p>
        <kawai-button (click)="run(100)">Generate</kawai-button>
        <kawai-button variant="primary-hollow" (click)="run(failAt)"
          >Generate and fail</kawai-button
        >
      </p>

      <h2>Glass</h2>
      <div class="glass">
        <kawai-progress-bar
          look="glass"
          [label]="{ text: 'Generating', position: 'hidden' }"
          [value]="progress()"
          [display]="null"
        />
      </div>
    </section>
  `,
})
export class ProgressBarPage {
  protected readonly failAt = FAIL_AT;
  protected readonly checkpoints: KawaiProgressBarCheckpoint[] = [
    { value: 10, label: 'Faces' },
    { value: 40, label: 'Subdivide' },
    { value: 70, label: 'Meshing' },
  ];
  protected readonly progress = signal<number>(0);
  protected readonly preparing = signal<boolean>(false);
  protected readonly status = signal<KawaiProgressBarStatus>('active');
  private timer?: ReturnType<typeof setTimeout>;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.timer));
  }

  /** Runs until `end`: 100 succeeds, anything less fails there. */
  protected run(end: number): void {
    clearTimeout(this.timer);
    this.status.set('active');
    this.progress.set(0);
    this.preparing.set(true);
    this.timer = setTimeout(() => {
      this.preparing.set(false);
      this.tick(end);
    }, PREPARE_TIME);
  }

  private tick(end: number): void {
    if (this.progress() >= end) {
      this.status.set(end === 100 ? 'success' : 'error');
      return;
    }
    this.progress.update((progress) => progress + 1);
    this.timer = setTimeout(() => this.tick(end), TICK_TIME);
  }
}
