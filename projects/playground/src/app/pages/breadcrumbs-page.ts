import { Component, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
  KawaiBreadcrumbsButtonItem,
  KawaiBreadcrumbsItem,
  KawaiBreadcrumbsLinkClick,
  KawaiBreadcrumbsComponent,
  KawaiBreadcrumbsOverflow,
  KawaiButtonComponent,
  KawaiSegmentedControlComponent,
  KawaiSegmentedControlOption,
} from 'kawai-ui';

/** The id of the deepest tile: every character after the face number is one step down. */
const DEEPEST = '07-mbkqzrtw';

/** The path to a tile: `07`, `07-m`, `07-mb`, … */
function tilePath(id: string): KawaiBreadcrumbsItem<string>[] {
  const [face, steps = ''] = id.split('-');
  const ids = [face, ...Array.from(steps, (_, index) => `${face}-${steps.slice(0, index + 1)}`)];
  return ids.map((each) => ({ text: each, value: each }));
}

/** A tile path that shrinks in place, and a page path through the router. */
@Component({
  selector: 'app-breadcrumbs-page',
  imports: [KawaiBreadcrumbsComponent, KawaiButtonComponent, KawaiSegmentedControlComponent],
  template: `
    <section class="page">
      <h1>Breadcrumbs</h1>
      <kawai-breadcrumbs
        aria-label="Pages"
        [items]="pages"
        [overflow]="overflow()"
        (linkClicked)="open($event)"
      />
      <h2>Tile</h2>
      <kawai-segmented-control
        label="Overflow"
        [options]="overflows"
        [value]="overflow()"
        (valueChange)="overflow.set($event ?? 'scroll')"
      />
      <div style="max-inline-size: 16rem; margin-block: 1rem">
        <kawai-breadcrumbs
          aria-label="Tile"
          [items]="tile()"
          [overflow]="overflow()"
          (itemClicked)="stepTo($event)"
        />
      </div>
      <kawai-button variant="primary-hollow" (click)="tile.set(deepest)">Deepest tile</kawai-button>
    </section>
  `,
})
export class BreadcrumbsPage {
  private readonly router = inject(Router);
  protected readonly deepest = tilePath(DEEPEST);
  protected readonly tile = signal<KawaiBreadcrumbsItem<string>[]>(this.deepest);
  protected readonly pages: KawaiBreadcrumbsItem[] = [
    { text: 'Accordion', link: '/accordion' },
    { text: 'Info panel', link: '/info-panel' },
    { text: 'Breadcrumbs', link: '/breadcrumbs' },
  ];
  protected readonly overflow = signal<KawaiBreadcrumbsOverflow>('scroll');
  protected readonly overflows: KawaiSegmentedControlOption<KawaiBreadcrumbsOverflow>[] = [
    { value: 'scroll', label: 'Scroll' },
    { value: 'wrap', label: 'Wrap' },
    { value: 'expand', label: 'Expand' },
  ];

  protected stepTo(item: KawaiBreadcrumbsButtonItem<string>): void {
    this.tile.set(tilePath(item.value));
  }

  /** The router opens the page instead of the browser, so the app isn't reloaded. */
  protected open({ item, event }: KawaiBreadcrumbsLinkClick): void {
    event.preventDefault();
    void this.router.navigateByUrl(item.link);
  }
}
