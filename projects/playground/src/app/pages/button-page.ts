import { Component, computed, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import {
  KawaiButtonComponent,
  KawaiButtonStatus,
  KawaiLookOptions,
  provideKawaiDefaults,
} from 'kawai-ui';

/** A look of the app's own: `glass`, with one more button. */
const NEON = {
  extends: 'glass',
  button: {
    laser: {
      background: '#b6ff00',
      color: '#111',
      hover: { background: '#cbff4d' },
    },
  },
} as const satisfies KawaiLookOptions;

// Written exactly as the library README tells apps to: this compiles only if declaration merging
// reaches the registries through the package, in every build mode (source, built, packed).
declare module 'kawai-ui' {
  interface KawaiButtonVariantRegistry {
    brand: true;
  }
  interface KawaiButtonSizeRegistry {
    xl: true;
  }
  interface KawaiLookRegistry {
    neon: typeof NEON;
  }
}

/**
 * The main variants, the danger ones, the bare one, a custom variant and size registered by the
 * app, a labelled button, a full-width one, a link, the sizes, and a save button the page
 * drives through a full cycle: loading for two seconds, then success or (every other time) an
 * error.
 *
 * Last, the `glass` look on a busy backdrop, and a look of the app's own that extends it.
 */
@Component({
  selector: 'app-button-page',
  imports: [KawaiButtonComponent, RouterLink],
  providers: [
    provideKawaiDefaults({
      looks: {
        neon: NEON,
        plain: {
          button: {
            brand: {
              color: 'var(--on-brand)',
              background: 'var(--brand)',
              borderColor: 'transparent',
              hover: { background: 'var(--brand-dark)' },
            },
          },
        },
      },
      button: { sizes: { xl: { minSize: '3rem', paddingX: '1.5rem' } } },
    }),
  ],
  template: `
    <section class="page">
      <h1>Button</h1>

      <div class="row">
        <kawai-button variant="primary" (clicked)="count.set(count() + 1)">Primary</kawai-button>
        <kawai-button (clicked)="count.set(count() + 1)">Primary hollow</kawai-button>
        <kawai-button variant="secondary" (clicked)="count.set(count() + 1)"
          >Secondary</kawai-button
        >
        <kawai-button variant="tertiary" (clicked)="count.set(count() + 1)">Tertiary</kawai-button>
        <a kawai-button variant="tertiary" routerLink="/accordion">Go to accordion</a>
      </div>
      <p class="note" aria-live="polite">Clicked {{ count() }} times.</p>

      <div class="row">
        <kawai-button variant="danger" (clicked)="count.set(count() + 1)">
          Delete account
        </kawai-button>
        <kawai-button variant="danger-hollow" (clicked)="count.set(count() + 1)"
          >Remove</kawai-button
        >
      </div>

      <p class="note">
        Draft saved.
        <kawai-button variant="bare" size="none" (clicked)="count.set(count() + 1)"
          >Undo</kawai-button
        >
      </p>

      <div class="row">
        <kawai-button variant="brand" size="xl" (clicked)="count.set(count() + 1)"
          >Brand, extra large</kawai-button
        >
      </div>

      <div class="row">
        <kawai-button size="sm" (clicked)="count.set(count() + 1)">Small</kawai-button>
        <kawai-button size="md" (clicked)="count.set(count() + 1)">Medium</kawai-button>
        <kawai-button size="lg" (clicked)="count.set(count() + 1)">Large</kawai-button>
      </div>

      <kawai-button label="Avatar" (clicked)="count.set(count() + 1)">Upload file</kawai-button>
      <kawai-button width="full" (clicked)="count.set(count() + 1)">Full width</kawai-button>

      <div class="row">
        <kawai-button
          variant="primary"
          [status]="status()"
          [aria-describedby]="failed() ? 'save-error' : undefined"
          (clicked)="save()"
        >
          Save
        </kawai-button>
        <span id="save-error" class="note" [hidden]="!failed()">Saving failed, try again.</span>
      </div>

      <h2>Glass</h2>
      <div class="glass">
        <kawai-button look="glass" variant="secondary-hollow" (clicked)="count.set(count() + 1)"
          >Save</kawai-button
        >
        <a kawai-button look="glass" variant="secondary-hollow" routerLink="/accordion"
          >Go to accordion</a
        >
        <kawai-button look="neon" variant="laser" (clicked)="count.set(count() + 1)">
          Neon laser
        </kawai-button>
        <kawai-button look="neon" variant="secondary-hollow" (clicked)="count.set(count() + 1)">
          Neon, from glass
        </kawai-button>
      </div>
    </section>
  `,
  styles: `
    :host {
      --brand: #6d28d9;
      --on-brand: #ffffff;
      --brand-dark: #5b21b6;
    }

    .row {
      display: flex;
      flex-wrap: wrap;
      gap: 0.5rem;
      align-items: center;
    }
  `,
})
export class ButtonPage {
  protected readonly count = signal<number>(0);
  protected readonly status = signal<KawaiButtonStatus>('idle');
  protected readonly failed = computed<boolean>(() => this.status() === 'error');
  private failNext = false;
  /** The pending reset after a success: a new save during it must not be cut short. */
  private reset?: ReturnType<typeof setTimeout>;

  protected save(): void {
    clearTimeout(this.reset);
    this.status.set('loading');
    setTimeout(() => {
      const fail = this.failNext;
      this.failNext = !fail;
      this.status.set(fail ? 'error' : 'success');
      if (!fail) this.reset = setTimeout(() => this.status.set('idle'), 2000);
    }, 2000);
  }
}
