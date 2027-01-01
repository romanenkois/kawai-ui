import { Component, computed, signal } from '@angular/core';
import { FormField, form, maxLength, minLength, required } from '@angular/forms/signals';
import {
  KawaiButtonComponent,
  KawaiMultiSelectComponent,
  KawaiMultiSelectValueDirective,
  KawaiSelectFooterDirective,
  KawaiSelectHeaderDirective,
  KawaiSwitchComponent,
  KawaiTextFieldComponent,
} from 'kawai-ui';

interface Layer {
  id: string;
  name: string;
  color: string;
  fixed?: boolean;
}

interface Track {
  id: number;
  title: string;
}

const LAYERS: readonly Layer[] = [
  { id: 'terrain', name: 'Terrain', color: '#4c8c4a', fixed: true },
  { id: 'climate', name: 'Climate', color: '#c79a4b' },
  { id: 'rivers', name: 'Rivers', color: '#2f7fb5' },
  { id: 'borders', name: 'Borders', color: '#b5482f' },
  { id: 'resources', name: 'Resources', color: '#7a5bb0' },
];
const TRACKS = 90;
/** How many the pretended server finds at most. */
const FOUND = 8;
/** How long it takes. */
const DELAY_MS = 400;

/**
 * planetka's map layers with "all" and "none" in the footer and tags in the field, a search on a
 * pretended server whose chosen tracks stay while the list changes, a form that takes one or two, a
 * long list with "select all" and a button outside that does the same, and a field that turns from
 * several to one. Last, the `glass` look on a busy backdrop.
 */
@Component({
  selector: 'app-multi-select-page',
  imports: [
    FormField,
    KawaiButtonComponent,
    KawaiMultiSelectComponent,
    KawaiMultiSelectValueDirective,
    KawaiSelectFooterDirective,
    KawaiSelectHeaderDirective,
    KawaiSwitchComponent,
    KawaiTextFieldComponent,
  ],
  template: `
    <section class="page">
      <h1>Multi-select</h1>
      <kawai-multi-select
        label="Biomes"
        clearButton
        hint="In the order you choose them"
        [options]="biomes"
        [(value)]="chosen"
      />
      <p class="note">Value: {{ chosen().join(', ') || 'none' }}</p>

      <h2>Map layers</h2>
      <kawai-multi-select
        #map
        label="Layers"
        optionValue="id"
        optionLabel="name"
        optionDisabled="fixed"
        [options]="layers"
        [(value)]="shown"
      >
        <ng-template [kawaiMultiSelectValue]="layers" let-layers>
          <span class="tags">
            @for (layer of layers; track layer.id) {
              <span class="tag" [style.border-color]="layer.color">{{ layer.name }}</span>
            }
          </span>
        </ng-template>
        <ng-template kawaiSelectFooter>
          <span class="actions">
            <kawai-button variant="tertiary" size="sm" (click)="map.chooseAll()">All</kawai-button>
            <kawai-button variant="tertiary" size="sm" (click)="map.chooseNone()"
              >None</kawai-button
            >
          </span>
        </ng-template>
      </kawai-multi-select>

      <h2>Searched on a server</h2>
      <kawai-multi-select
        label="Playlist"
        optionValue="id"
        optionLabel="title"
        clearButton
        [options]="found()"
        [knownOptions]="[{ id: 77, title: 'Track 77 (saved)' }]"
        [loading]="loading()"
        [(value)]="playlist"
        (openChange)="opened($event)"
      >
        <ng-template kawaiSelectHeader>
          <kawai-text-field label="Search" [value]="query()" (valueChange)="search($event)" />
        </ng-template>
      </kawai-multi-select>

      <h2>In a form</h2>
      <form novalidate (submit)="save($event)">
        <kawai-text-field label="Planet" [formField]="planet.name" />
        <kawai-multi-select
          label="Biomes"
          hint="One or two"
          [options]="biomes"
          [formField]="planet.biomes"
        />
        <kawai-button type="submit">Save</kawai-button>
      </form>
      <p class="note" aria-live="polite">Valid: {{ planet().valid() }}</p>

      <h2>A long list</h2>
      <kawai-multi-select
        #long
        label="Sectors"
        selectAll
        valueOrder="options"
        clearButton
        [options]="sectors"
        [(value)]="sector"
      />
      <p class="note">{{ sectorText() }}</p>
      <kawai-button variant="primary-hollow" (click)="long.toggleAll()">
        {{ long.allChosen() === true ? 'Leave all sectors' : 'Take all sectors' }}
      </kawai-button>

      <h2>One or several</h2>
      <kawai-switch label="Several targets" [(value)]="several" />
      <kawai-multi-select
        label="Targets"
        motion="expressive"
        selectAll
        deselectable
        [options]="biomes"
        [multiple]="several()"
        [(value)]="targets"
      />
      <p class="note">Value: {{ targets().join(', ') || 'none' }}</p>

      <h2>Glass</h2>
      <div class="glass">
        <kawai-multi-select
          look="glass"
          [label]="{ text: 'Overlays', position: 'border' }"
          [options]="['Grid', 'Names', 'Fog']"
          [value]="['Grid', 'Fog']"
        />
      </div>
    </section>
  `,
  styles: `
    .tags {
      display: flex;
      gap: 0.25rem;
      overflow: hidden;
    }
    .tag {
      flex: none;
      padding-inline: 0.375rem;
      border: 1px solid;
      border-radius: 0.25rem;
      font-size: 0.875em;
    }
    .actions {
      display: flex;
      gap: 0.25rem;
    }
    form {
      display: grid;
      gap: 0.75rem;
      justify-items: stretch;
    }
  `,
})
export class MultiSelectPage {
  protected readonly biomes: readonly string[] = ['Ocean', 'Desert', 'Tundra', 'Rainforest'];
  protected readonly chosen = signal<readonly string[]>(['Desert']);

  protected readonly layers = LAYERS;
  protected readonly shown = signal<readonly string[]>(['terrain', 'rivers']);

  protected readonly found = signal<readonly Track[]>([]);
  protected readonly query = signal<string>('');
  protected readonly loading = signal<boolean>(false);
  protected readonly playlist = signal<readonly number[]>([77]);
  private request = 0;

  private readonly planetModel = signal<{ name: string; biomes: readonly string[] }>({
    name: 'Kepler',
    biomes: [],
  });
  protected readonly planet = form(this.planetModel, (path) => {
    required(path.biomes);
    minLength(path.biomes, 1, { message: 'Choose at least one biome' });
    maxLength(path.biomes, 2);
  });

  protected readonly sectors = Array.from({ length: 1000 }, (_, index) => `Sector ${index + 1}`);
  protected readonly sector = signal<readonly string[]>([]);
  protected readonly sectorText = computed<string>(() => `${this.sector().length} chosen`);

  protected readonly several = signal<boolean>(true);
  protected readonly targets = signal<readonly string[]>(['Ocean', 'Tundra']);

  protected opened(open: boolean): void {
    if (open && this.found().length === 0) {
      this.search('');
    }
  }

  protected search(query: string): void {
    this.query.set(query);
    this.loading.set(true);
    const request = ++this.request;
    setTimeout(() => {
      if (request !== this.request) {
        return;
      }
      this.found.set(
        Array.from({ length: TRACKS }, (_, index) => ({
          id: index + 1,
          title: `Track ${index + 1}`,
        }))
          .filter(({ title }) => title.toLowerCase().includes(query.trim().toLowerCase()))
          .slice(0, FOUND),
      );
      this.loading.set(false);
    }, DELAY_MS);
  }

  protected save(event: Event): void {
    event.preventDefault();
    this.planet().markAsTouched();
  }
}
