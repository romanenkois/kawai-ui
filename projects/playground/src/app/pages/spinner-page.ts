import { Component } from '@angular/core';
import { SpinnerComponent } from 'kawai-ui';

/** A named spinner on its own, and a decorative one inside text. */
@Component({
  selector: 'app-spinner-page',
  imports: [SpinnerComponent],
  template: `
    <section class="page">
      <h1>Spinner</h1>
      <kawai-spinner aria-label="Loading results" style="--kawai-comp-spinner-size: 2rem" />
      <p class="note"><kawai-spinner /> Fetching the latest numbers…</p>
    </section>
  `,
})
export class SpinnerPage {}
