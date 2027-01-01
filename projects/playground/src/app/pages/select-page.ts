import { Component, computed, signal } from '@angular/core';
import { FormField, form, required } from '@angular/forms/signals';
import {
  KawaiButtonComponent,
  KawaiDropdownComponent,
  KawaiDropdownTriggerDirective,
  KawaiSelectComponent,
  KawaiSelectFooterDirective,
  KawaiSelectOptionDirective,
  KawaiTextFieldComponent,
} from 'kawai-ui';

interface Preset {
  id: string;
  name: string;
  detail: string;
  color: string;
}

interface Track {
  id: number;
  title: string;
}

const PRESETS: readonly Preset[] = [
  { id: 'archipelago', name: 'Archipelago', detail: 'Many small islands', color: '#2f7fb5' },
  { id: 'pangaea', name: 'Pangaea', detail: 'One continent', color: '#4c8c4a' },
  { id: 'dunes', name: 'Dunes', detail: 'No sea at all', color: '#c79a4b' },
  { id: 'frozen', name: 'Frozen', detail: 'Ice down to the tropics', color: '#9fc4d6' },
];
const PAGE = 20;
const TRACKS = 90;
/** How long the pretended server takes. */
const DELAY_MS = 600;

/**
 * planetka's generator presets with their own rows and a footer, a dense debug panel, a list loaded
 * page by page from a pretended server, a form, and a select inside a dropdown. Last, the `glass`
 * look on a busy backdrop.
 */
@Component({
  selector: 'app-select-page',
  imports: [
    FormField,
    KawaiButtonComponent,
    KawaiDropdownComponent,
    KawaiDropdownTriggerDirective,
    KawaiSelectComponent,
    KawaiSelectFooterDirective,
    KawaiSelectOptionDirective,
    KawaiTextFieldComponent,
  ],
  template: `
    <section class="page">
      <h1>Select</h1>
      <kawai-select
        #generator
        label="Generator"
        optionValue="id"
        optionLabel="name"
        clearButton
        [options]="presets"
        [(value)]="preset"
      >
        <ng-template [kawaiSelectOption]="presets" let-preset>
          <span class="preset">
            <span class="swatch" [style.background]="preset.color"></span>
            <span
              >{{ preset.name }}<br /><small>{{ preset.detail }}</small></span
            >
          </span>
        </ng-template>
        <ng-template kawaiSelectFooter>
          <kawai-button variant="tertiary" width="full" size="sm" (click)="generator.hide()">
            Manage presets…
          </kawai-button>
        </ng-template>
      </kawai-select>
      <p class="note">Preset: {{ preset() ?? 'none' }}</p>

      <h2>In a debug panel</h2>
      <div class="panel">
        <kawai-select
          size="sm"
          [label]="{ text: 'LOD', position: 'start' }"
          [options]="['Auto', 'Low', 'Medium', 'High', 'Ultra']"
          [(value)]="lod"
        />
      </div>

      <h2>From a server</h2>
      <kawai-select
        label="Track"
        optionValue="id"
        optionLabel="title"
        hint="Loads on first open, then page by page"
        [options]="tracks()"
        [knownOptions]="[{ id: 77, title: 'Track 77 (saved)' }]"
        [loading]="loading()"
        [hasMore]="tracks().length < ${TRACKS}"
        [(value)]="track"
        (openChange)="opened($event)"
        (loadMore)="load()"
      />

      <h2>In a form</h2>
      <form novalidate (submit)="save($event)">
        <kawai-text-field label="Planet" [formField]="planet.name" />
        <kawai-select label="Biome" [options]="biomes" [formField]="planet.biome" />
        <kawai-button type="submit">Save</kawai-button>
      </form>
      <p class="note" aria-live="polite">Valid: {{ planet().valid() }}</p>

      <h2>In a dropdown</h2>
      <kawai-button variant="primary-hollow" [kawaiDropdownTrigger]="filter"
        >Filter: {{ filterText() }}</kawai-button
      >
      <kawai-dropdown #filter>
        <kawai-select label="Biome" clearButton [options]="biomes" [(value)]="filterBiome" />
      </kawai-dropdown>

      <h2>Glass</h2>
      <div class="glass">
        <kawai-select
          look="glass"
          [label]="{ text: 'Map mode', position: 'border' }"
          [options]="['Terrain', 'Climate', 'Political']"
          value="Terrain"
        />
      </div>
    </section>
  `,
  styles: `
    .preset {
      display: flex;
      gap: 0.5rem;
      align-items: center;
    }
    .swatch {
      inline-size: 1.5rem;
      block-size: 1.5rem;
      border-radius: 50%;
    }
    .panel {
      max-inline-size: 14rem;
    }
    form {
      display: grid;
      gap: 0.75rem;
      justify-items: stretch;
    }
  `,
})
export class SelectPage {
  protected readonly presets = PRESETS;
  protected readonly preset = signal<string | null>('pangaea');
  protected readonly lod = signal<string | null>('Auto');

  protected readonly tracks = signal<readonly Track[]>([]);
  protected readonly loading = signal<boolean>(false);
  protected readonly track = signal<number | null>(77);

  protected readonly biomes: readonly string[] = ['Ocean', 'Desert', 'Tundra', 'Rainforest'];
  private readonly planetModel = signal<{ name: string; biome: string | null }>({
    name: 'Kepler',
    biome: null,
  });
  protected readonly planet = form(this.planetModel, (path) => {
    required(path.biome, { message: 'Choose a biome' });
  });
  protected readonly filterBiome = signal<string | null>(null);
  protected readonly filterText = computed<string>(() => this.filterBiome() ?? 'all');

  protected opened(open: boolean): void {
    if (open && this.tracks().length === 0) {
      this.load();
    }
  }

  protected load(): void {
    if (this.loading()) {
      return;
    }
    this.loading.set(true);
    setTimeout(() => {
      this.tracks.update((tracks) => [
        ...tracks,
        ...Array.from({ length: Math.min(PAGE, TRACKS - tracks.length) }, (_, index) => ({
          id: tracks.length + index + 1,
          title: `Track ${tracks.length + index + 1}`,
        })),
      ]);
      this.loading.set(false);
    }, DELAY_MS);
  }

  protected save(event: Event): void {
    event.preventDefault();
    this.planet().markAsTouched();
  }
}
