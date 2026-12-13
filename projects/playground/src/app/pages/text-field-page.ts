import { Component, signal } from '@angular/core';
import { FormField, form, maxLength, required } from '@angular/forms/signals';
import {
  KawaiButtonComponent,
  KawaiTextFieldComponent,
  KawaiTextFieldPrefixDirective,
} from 'kawai-ui';

const TILES: ReadonlySet<string> = new Set<string>(['07-mb', '12-ka', '31-zz']);

/**
 * "Go to tile" in a plain form (Enter submits, an unknown tile is an error), and Signal Forms
 * fields: a save name that grows, a password and notes.
 *
 * Last, the `glass` variant on a busy backdrop.
 */
@Component({
  selector: 'app-text-field-page',
  imports: [
    KawaiButtonComponent,
    FormField,
    KawaiTextFieldComponent,
    KawaiTextFieldPrefixDirective,
  ],
  template: `
    <section class="page">
      <h1>Text field</h1>
      <form (submit)="goToTile($event)">
        <kawai-text-field
          label="Go to tile"
          hint="For example 07-mb"
          clearButton
          [error]="tileError()"
          [value]="tile()"
          (valueChange)="tile.set($event); tileError.set('')"
        >
          <ng-template kawaiTextFieldPrefix><span aria-hidden="true">⌖</span></ng-template>
        </kawai-text-field>
      </form>
      <p class="note" aria-live="polite">Camera on: {{ camera() || 'nothing yet' }}</p>

      <h2>In a form</h2>
      <form novalidate (submit)="save($event)">
        <kawai-text-field label="Save name" overflow="grow" [formField]="game.name" />
        <kawai-text-field
          label="Password"
          type="password"
          autocomplete="new-password"
          [formField]="game.password"
        />
        <kawai-text-field
          label="Notes"
          lineBreaks
          [overflow]="{ minLines: 3, maxLines: 8 }"
          [formField]="game.notes"
        />
        <kawai-button type="submit">Save</kawai-button>
      </form>
      <p class="note" aria-live="polite">
        Saved: {{ saved() || 'nothing yet' }}; valid: {{ game().valid() }}
      </p>

      <h2>Glass</h2>
      <div class="glass">
        <kawai-text-field
          variant="glass"
          [label]="{ text: 'Seed', position: 'border' }"
          hint="Any text"
        />
      </div>
    </section>
  `,
})
export class TextFieldPage {
  protected readonly tile = signal<string>('');
  protected readonly tileError = signal<string>('');
  protected readonly camera = signal<string>('');

  private readonly gameModel = signal<{ name: string; password: string; notes: string }>({
    name: '',
    password: '',
    notes: '',
  });
  protected readonly game = form(this.gameModel, (path) => {
    required(path.name, { message: 'Give the save a name' });
    maxLength(path.name, 60, { message: 'This name is too long' });
    required(path.password, { message: 'Choose a password' });
    maxLength(path.notes, 500, { message: 'These notes are too long' });
  });
  protected readonly saved = signal<string>('');

  protected goToTile(event: Event): void {
    event.preventDefault();
    if (TILES.has(this.tile())) this.camera.set(this.tile());
    else this.tileError.set(`There is no tile ${this.tile() || 'without a name'}`);
  }

  protected save(event: Event): void {
    event.preventDefault();
    this.game().markAsTouched();
    if (this.game().valid()) this.saved.set(this.gameModel().name);
  }
}
