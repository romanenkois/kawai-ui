import { Component, signal } from '@angular/core';
import {
  KawaiButtonComponent,
  KawaiDropdownComponent,
  KawaiDropdownTriggerDirective,
  KawaiPopupPoint,
  KawaiSwitchComponent,
  KawaiTextFieldComponent,
} from 'kawai-ui';

/**
 * A few actions behind a button, a filter with a dropdown inside it, a card opened from code where
 * a map is clicked, and one that stays open. Last, the `glass` look on a busy backdrop.
 */
@Component({
  selector: 'app-dropdown-page',
  imports: [
    KawaiButtonComponent,
    KawaiDropdownComponent,
    KawaiDropdownTriggerDirective,
    KawaiSwitchComponent,
    KawaiTextFieldComponent,
  ],
  template: `
    <section class="page">
      <h1>Dropdown</h1>
      <div class="row">
        <kawai-button [kawaiDropdownTrigger]="actions" aria-label="More actions">⋯</kawai-button>
        <kawai-dropdown #actions>
          <div class="actions">
            <kawai-button variant="tertiary" width="full" (click)="actions.hide(); run('Renamed')">
              Rename
            </kawai-button>
            <kawai-button variant="tertiary" width="full" (click)="actions.hide(); run('Deleted')">
              Delete
            </kawai-button>
          </div>
        </kawai-dropdown>

        <kawai-button [kawaiDropdownTrigger]="filter">Filter</kawai-button>
        <kawai-dropdown #filter size="lg">
          <div class="form">
            <kawai-text-field label="Name" [(value)]="name" />
            <kawai-button [kawaiDropdownTrigger]="biomes">Biomes</kawai-button>
            <kawai-dropdown #biomes position="right">
              <div class="form">
                <kawai-switch label="Ocean" [(value)]="ocean" />
                <kawai-switch label="Desert" [(value)]="desert" />
              </div>
            </kawai-dropdown>
          </div>
        </kawai-dropdown>

        <kawai-button [kawaiDropdownTrigger]="pinned">Stays open</kawai-button>
        <kawai-dropdown #pinned [dismiss]="false"
          >Only Escape or the button closes it.</kawai-dropdown
        >
      </div>
      <p class="note">{{ last() }}</p>

      <h2>At a point</h2>
      <div #map class="map" (click)="tile.show({ anchor: at($event, map) })">Click the map</div>
      <kawai-dropdown #tile position="right">
        <div class="form">
          <strong>Tile {{ spot() }}</strong>
          <kawai-button size="sm" (click)="tile.hide()">Close</kawai-button>
        </div>
      </kawai-dropdown>

      <h2>Glass</h2>
      <div class="glass">
        <kawai-button look="glass" variant="secondary-hollow" [kawaiDropdownTrigger]="glass"
          >Details</kawai-button
        >
        <kawai-dropdown #glass look="glass">Frosted glass</kawai-dropdown>
      </div>
    </section>
  `,
  styles: `
    .row {
      display: flex;
      gap: 0.5rem;
    }
    .actions {
      display: grid;
    }
    .form {
      display: grid;
      gap: 0.75rem;
      justify-items: start;
    }
    .map {
      display: grid;
      place-items: center;
      block-size: 12rem;
      border: 1px dashed currentColor;
      cursor: crosshair;
    }
  `,
})
export class DropdownPage {
  protected readonly name = signal<string>('');
  protected readonly ocean = signal<boolean>(true);
  protected readonly desert = signal<boolean>(false);
  protected readonly last = signal<string>('Nothing done yet.');
  protected readonly spot = signal<string>('');

  protected run(action: string): void {
    this.last.set(`${action}.`);
  }

  /** The point clicked, which moves with the map while the page scrolls. */
  protected at(event: MouseEvent, map: HTMLElement): KawaiPopupPoint {
    const { left, top } = map.getBoundingClientRect();
    this.spot.set(`${Math.round(event.clientX - left)}, ${Math.round(event.clientY - top)}`);
    return { x: event.clientX, y: event.clientY, element: map };
  }
}
