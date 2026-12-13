import { Component, signal } from '@angular/core';
import { KawaiSegmentedControlComponent, KawaiSegmentedControlOption } from 'kawai-ui';

type Range = 'day' | 'week' | 'month';
type Size = 'small' | 'medium' | 'large';
type Layer = 'terrain' | 'latitude' | 'biome' | 'temperature';

/**
 * A range switch and a size filter. The page owns both values. The range is a radio group, one
 * Tab stop, whose arrow keys select the neighbouring option. The filter is `deselectable`:
 * pressing the selected size again clears it, so its options are toggle buttons, each a Tab stop,
 * which Enter or Space selects. The map layer is a vertical column, which Up and Down move
 * through.
 *
 * Last, the `glass` variant on a busy backdrop.
 */
@Component({
  selector: 'app-segmented-control-page',
  imports: [KawaiSegmentedControlComponent],
  template: `
    <section class="page">
      <h1>Segmented control</h1>
      <kawai-segmented-control
        label="Range"
        [options]="ranges"
        [value]="range()"
        (valueChange)="range.set($event)"
      />
      <p class="note" aria-live="polite">Showing data for the last {{ range() }}.</p>

      <kawai-segmented-control
        label="Size"
        deselectable
        [options]="sizes"
        [value]="size()"
        (valueChange)="size.set($event)"
      />
      <p class="note" aria-live="polite">
        {{ size() ? 'Only ' + size() + ' items.' : 'All sizes.' }}
      </p>

      <kawai-segmented-control
        label="Map layer"
        orientation="vertical"
        [options]="layers"
        [(value)]="layer"
      />
      <p class="note" aria-live="polite">Showing the {{ layer() }} layer.</p>

      <h2>Glass</h2>
      <div class="glass">
        <kawai-segmented-control
          variant="glass"
          [label]="{ text: 'Layer', position: 'hidden' }"
          [options]="layers"
          [(value)]="layer"
        />
      </div>
    </section>
  `,
})
export class SegmentedControlPage {
  protected readonly ranges: KawaiSegmentedControlOption<Range>[] = [
    { value: 'day', label: 'Day' },
    { value: 'week', label: 'Week' },
    { value: 'month', label: 'Month' },
  ];
  protected readonly range = signal<Range | null>('week');

  protected readonly sizes: KawaiSegmentedControlOption<Size>[] = [
    { value: 'small', label: 'Small' },
    { value: 'medium', label: 'Medium' },
    { value: 'large', label: 'Large' },
  ];
  protected readonly size = signal<Size | null>(null);

  protected readonly layers: KawaiSegmentedControlOption<Layer>[] = [
    { value: 'terrain', label: 'Terrain' },
    { value: 'latitude', label: 'Latitude' },
    { value: 'biome', label: 'Biome' },
    { value: 'temperature', label: 'Temperature' },
  ];
  protected readonly layer = signal<Layer | null>('terrain');
}
