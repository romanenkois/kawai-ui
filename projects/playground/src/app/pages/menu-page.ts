import { Component, signal } from '@angular/core';
import {
  KawaiButtonComponent,
  KawaiMenuComponent,
  KawaiMenuContextTriggerDirective,
  KawaiMenuItem,
  KawaiMenuItemDirective,
  KawaiMenuRequest,
  KawaiMenuTriggerDirective,
} from 'kawai-ui';

type TileAction = 'inspect' | 'copy-id' | 'parent' | 'delete';

interface TileMenuItem extends KawaiMenuItem<TileAction> {
  icon: string;
}

/**
 * A plain menu of strings, one of objects with a template that a "⋯" button and a right-click on a
 * map share, one for the app's own objects, and last the `glass` look on a busy backdrop.
 */
@Component({
  selector: 'app-menu-page',
  imports: [
    KawaiButtonComponent,
    KawaiMenuComponent,
    KawaiMenuContextTriggerDirective,
    KawaiMenuItemDirective,
    KawaiMenuTriggerDirective,
  ],
  template: `
    <section class="page">
      <h1>Menu</h1>
      <div class="row">
        <kawai-button [kawaiMenuTrigger]="actions" aria-label="More actions">⋯</kawai-button>
        <kawai-menu #actions [items]="['Edit', 'Copy', 'Delete']" (action)="last.set($event)" />

        <kawai-button [kawaiMenuTrigger]="exports">Export</kawai-button>
        <kawai-menu
          #exports
          [items]="formats"
          [itemKeys]="{ actionId: 'extension', label: 'name' }"
          (action)="last.set($event)"
        />
      </div>
      <p class="note">{{ last() || 'Nothing done yet.' }}</p>

      <h2>A button and a right-click</h2>
      <div
        class="map"
        [kawaiMenuContextTrigger]="isLocked() ? null : tile"
        (menuRequested)="asked($event)"
      >
        Right-click the map
        <kawai-button [kawaiMenuTrigger]="tile" aria-label="Tile actions">⋯</kawai-button>
      </div>
      <kawai-menu #tile aria-label="Tile actions" [items]="tileActions" (action)="run($event)">
        <ng-template [kawaiMenuItem]="tileActions" let-item>
          <span aria-hidden="true">{{ item.icon }}</span> {{ item.label }}
        </ng-template>
      </kawai-menu>
      <p class="note">{{ place() || 'Not asked yet.' }}</p>
      <label>
        <input type="checkbox" [checked]="isLocked()" (change)="isLocked.set(!isLocked())" />
        Keep the browser's menu
      </label>

      <h2>Glass</h2>
      <div class="glass">
        <kawai-button look="glass" variant="secondary-hollow" [kawaiMenuTrigger]="glass"
          >Actions</kawai-button
        >
        <kawai-menu #glass look="glass" [items]="tileActions" />
      </div>
    </section>
  `,
  styles: `
    .row {
      display: flex;
      gap: 0.5rem;
    }
    .map {
      display: flex;
      gap: 1rem;
      align-items: center;
      justify-content: center;
      block-size: 12rem;
      border: 1px dashed currentColor;
    }
  `,
})
export class MenuPage {
  protected readonly last = signal<string>('');
  protected readonly place = signal<string>('');
  protected readonly isLocked = signal<boolean>(false);

  protected readonly formats = [
    { extension: 'png', name: 'Image' },
    { extension: 'csv', name: 'Table' },
  ];
  protected readonly tileActions: TileMenuItem[] = [
    { actionId: 'inspect', label: 'Inspect', icon: '◎' },
    { actionId: 'copy-id', label: 'Copy id', icon: '⧉' },
    { actionId: 'parent', label: 'Go to parent', icon: '↑', disabled: true },
    { actionId: 'delete', label: 'Delete', icon: '✕', danger: true },
  ];

  protected asked({ point }: KawaiMenuRequest): void {
    this.place.set(point ? `By the mouse at ${point.x}, ${point.y}.` : 'By the keyboard.');
  }

  protected run(action: TileAction): void {
    this.last.set(action);
  }
}
