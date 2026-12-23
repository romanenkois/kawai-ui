import { Component, computed, signal } from '@angular/core';
import { FormField, form, required } from '@angular/forms/signals';
import { KawaiButtonComponent, KawaiCheckboxComponent, KawaiSwitchComponent } from 'kawai-ui';

interface Biome {
  name: string;
  chosen: boolean;
}

/**
 * Accepting terms in a Signal Form, a settings column beside a switch, and a list under a box
 * that chooses all of it.
 *
 * Last, the `glass` variant on a busy backdrop.
 */
@Component({
  selector: 'app-checkbox-page',
  imports: [FormField, KawaiButtonComponent, KawaiCheckboxComponent, KawaiSwitchComponent],
  template: `
    <section class="page">
      <h1>Checkbox</h1>
      <form novalidate (submit)="submit($event)">
        <kawai-checkbox
          [label]="{ text: 'I accept the terms of use of this playground', truncate: false }"
          hint="You can withdraw this later"
          [formField]="signUp.terms"
        />
        <p><a href="https://github.com/romanenkois/kawai-ui">Read the terms of use</a></p>
        <kawai-button type="submit">Create account</kawai-button>
      </form>
      <p class="note" aria-live="polite">{{ created() ? 'Account created.' : '' }}</p>

      <h2>Settings</h2>
      <kawai-checkbox label="Show clouds" [(value)]="clouds" />
      <kawai-checkbox label="Show grid" [(value)]="grid" />
      <kawai-switch [label]="{ text: 'Wireframe', position: 'start' }" [(value)]="wireframe" />

      <h2>Choose all</h2>
      <kawai-checkbox
        label="All biomes"
        [value]="all()"
        [indeterminate]="some()"
        (valueChange)="chooseAll($event)"
      />
      @for (biome of biomes(); track biome.name) {
        <kawai-checkbox
          size="sm"
          [label]="biome.name"
          [value]="biome.chosen"
          (valueChange)="choose({ name: biome.name, chosen: $event })"
        />
      }

      <h2>Glass</h2>
      <div class="glass">
        <kawai-checkbox
          variant="glass"
          [label]="{ text: 'Show clouds', position: 'hidden' }"
          [(value)]="clouds"
        />
      </div>
    </section>
  `,
})
export class CheckboxPage {
  private readonly model = signal<{ terms: boolean }>({ terms: false });
  protected readonly signUp = form(this.model, (path) => {
    required(path.terms, { message: 'Accept the terms of use to create your account' });
  });
  protected readonly created = signal<boolean>(false);

  protected readonly clouds = signal<boolean>(true);
  protected readonly grid = signal<boolean>(false);
  protected readonly wireframe = signal<boolean>(false);

  protected readonly biomes = signal<Biome[]>([
    { name: 'Ocean', chosen: true },
    { name: 'Desert', chosen: false },
    { name: 'Forest', chosen: false },
  ]);
  protected readonly all = computed<boolean>(
    () => this.biomes().length > 0 && this.biomes().every((biome) => biome.chosen),
  );
  protected readonly some = computed<boolean>(
    () => !this.all() && this.biomes().some((biome) => biome.chosen),
  );

  protected submit(event: Event): void {
    event.preventDefault();
    this.created.set(this.signUp().valid());
    if (!this.created()) {
      this.signUp.terms().markAsTouched();
      this.signUp.terms().focusBoundControl();
    }
  }

  protected chooseAll(chosen: boolean): void {
    this.biomes.update((biomes) => biomes.map((biome) => ({ ...biome, chosen: chosen })));
  }

  protected choose(change: Biome): void {
    this.biomes.update((biomes) =>
      biomes.map((biome) => (biome.name === change.name ? change : biome)),
    );
  }
}
