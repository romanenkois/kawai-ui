import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../../../defaults/kawai-defaults';
import { expectNoAxeViolations } from '../../../testing/axe';
import { KawaiInfoPanelCellDirective } from './info-panel-templates.directive';
import { KawaiInfoPanelComponent } from './info-panel.component';
import { KawaiInfoPanelItem } from './info-panel.model';

const ITEMS: KawaiInfoPanelItem[] = [
  { type: 'title', text: 'Order' },
  {
    type: 'fields',
    fields: [
      { label: 'Inherits', links: [{ text: 'a', value: 'a' }] },
      { label: 'Own', links: [{ text: 'b', value: 'b' }], linksOverflow: 'wrap' },
      // Repeated labels and several links without a value are valid data.
      {
        label: 'Own',
        links: [
          { text: 'c', value: null },
          { text: 'd', value: null },
        ],
        linksOverflow: 'wrap',
      },
    ],
  },
  { type: 'table', columns: ['Planet', 'Moons'], rows: [{ header: 'Jupiter', cells: ['95'] }] },
];

/**
 * Untyped items: `open` only compiles if `linkClicked` emits `string | null` values, the default
 * of `T`, so 0.1.0 handlers keep compiling.
 */
@Component({
  template: `
    <kawai-info-panel id="plain" [items]="items" (linkClicked)="open($event.value)" />
    <kawai-info-panel
      id="panel"
      [items]="items"
      linksOverflow="wrap"
      [headingLevel]="5"
      truncatedTabStops="false"
    />
    <kawai-info-panel id="own-stops" [items]="items" truncatedTabStops="true" />
  `,
  imports: [KawaiInfoPanelComponent],
})
class HostComponent {
  readonly items = ITEMS;
  opened: string | null | undefined;

  open(value: string | null): void {
    this.opened = value;
  }
}

/** A local level under the app level. */
@Component({
  template: `<kawai-info-panel id="local" [items]="items" />`,
  imports: [KawaiInfoPanelComponent],
  providers: [provideKawaiDefaults({ infoPanel: { truncatedTabStops: true } })],
})
class LocalComponent {
  readonly items = ITEMS;
}

describe('KawaiInfoPanelComponent', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});
  let fixture: ComponentFixture<HostComponent>;

  function scrolls(id: string): boolean[] {
    const panel = (fixture.nativeElement as HTMLElement).querySelector(`#${id}`);
    return Array.from(panel?.querySelectorAll('dd.links') ?? []).map((dd) =>
      dd.classList.contains('scroll'),
    );
  }

  /** Whether the body cell of the table in panel `id` is a tab stop. */
  function cellTabStop(id: string): boolean {
    const cell = (fixture.nativeElement as HTMLElement).querySelector(`#${id} tbody td`);
    if (!cell) {
      throw new Error(`#${id} tbody td not rendered`);
    }
    return cell.getAttribute('tabindex') === '0';
  }

  beforeEach(async () => {
    // jsdom has no layout: every table body cell counts as clipped.
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (
      this: Element,
    ): number {
      return this.tagName === 'TD' ? 200 : 0;
    });
    appDefaults.set({ infoPanel: { linksOverflow: 'scroll' } });
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults(appDefaults)] });
    fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('applies the app default to fields without their own linksOverflow', () => {
    expect(scrolls('plain')).toEqual([true, false, false]);
  });

  it('lets the panel input win over the app default, and the field over both', () => {
    expect(scrolls('panel')).toEqual([false, false, false]);
  });

  it('falls back to the library default', async () => {
    appDefaults.set({});
    await fixture.whenStable();
    expect(scrolls('plain')).toEqual([false, false, false]);
  });

  it('renders every field and link, also with repeated labels and null values', () => {
    const panel = (fixture.nativeElement as HTMLElement).querySelector('#plain');
    expect(panel?.querySelectorAll('dt')).toHaveLength(3);
    expect(panel?.querySelectorAll('dd.links button')).toHaveLength(4);
  });

  it('keeps its buttons as wide as their text, whatever the button width default', async () => {
    appDefaults.set({ button: { width: 'full', overflow: 'wrap' } });
    await fixture.whenStable();
    const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll('#plain kawai-button');
    expect(buttons.length).toBeGreaterThan(0);
    for (const button of Array.from(buttons)) {
      expect(button.classList).not.toContain('kawai-button-full');
      expect(button.classList).toContain('kawai-button-truncate');
    }
  });

  it('draws its buttons outlined (primary-hollow), whatever the button variant default', async () => {
    appDefaults.set({ button: { variant: 'secondary' } });
    await fixture.whenStable();
    const buttons = (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>(
      '#plain kawai-button',
    );
    expect(buttons.length).toBeGreaterThan(0);
    for (const button of Array.from(buttons)) {
      expect(button.style.getPropertyValue('--_kawai-button-variant-background')).toBe(
        'transparent',
      );
      expect(button.style.getPropertyValue('--_kawai-button-variant-color')).toBe(
        'var(--kawai-sys-color-primary-text)',
      );
    }
  });

  it('renders titles at the resolved level', async () => {
    const title = (id: string): string | undefined =>
      (fixture.nativeElement as HTMLElement).querySelector(`#${id} .title`)?.tagName;
    expect(title('plain')).toBe('H3'); // library default
    expect(title('panel')).toBe('H5'); // instance
    appDefaults.set({ infoPanel: { headingLevel: 2 } });
    await fixture.whenStable();
    expect(title('plain')).toBe('H2'); // app level
    expect(title('panel')).toBe('H5');
  });

  it('makes cut-off text a tab stop unless truncatedTabStops turns it off', async () => {
    expect(cellTabStop('plain')).toBe(true); // library default
    expect(cellTabStop('panel')).toBe(false); // instance
    appDefaults.set({ infoPanel: { truncatedTabStops: false } });
    await fixture.whenStable();
    expect(cellTabStop('plain')).toBe(false); // app level, live
    expect(cellTabStop('own-stops')).toBe(true); // an instance turns them back on
  });

  it('lets a local level turn truncatedTabStops back on over the app level', async () => {
    appDefaults.set({ infoPanel: { truncatedTabStops: false } });
    const local = TestBed.createComponent(LocalComponent);
    await local.whenStable();
    const cell = (local.nativeElement as HTMLElement).querySelector('#local tbody td');
    expect(cell?.getAttribute('tabindex')).toBe('0');
  });

  it('emits untyped link values as string | null', () => {
    const link = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(
      '#plain dd.links button',
    );
    link?.click();
    expect(fixture.componentInstance.opened).toBe('a');
  });

  it('has no axe violations', async () => {
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });
});

interface Planet {
  id: number;
}

const TABLE: KawaiInfoPanelItem<Planet | null>[] = [
  {
    type: 'table',
    columns: [
      'Planet',
      { label: 'Moons', align: 'end' },
      { label: 'Status', template: 'status' },
      { label: 'Note', align: 'center', template: 'missing' },
      // An empty name is no template: shown as text, with no warning.
      { label: 'Plain', template: '' },
    ],
    rows: [{ header: 'Mars', cells: [2, 'ok', 'dusty', 'red'] }],
    footer: { header: 'Total', cells: [2, 'ok', '', ''] },
  },
  {
    type: 'fields',
    fields: [
      { label: 'Moons', value: 2 },
      {
        label: 'Go to',
        links: [
          { text: 'Mars', value: { id: 4 } },
          { text: 'Clear', value: null },
        ],
      },
    ],
  },
];

/**
 * Typed link values: `picked` only compiles if `linkClicked` emits `KawaiInfoPanelLink<Planet | null>`,
 * inferred from `items`.
 */
@Component({
  template: `
    <kawai-info-panel [items]="items" (linkClicked)="picked = $event.value">
      <ng-template kawaiInfoPanelCell="status" let-value let-row="row" let-section="section">
        <b class="status">{{ value }} {{ row.header }} {{ section }}</b>
      </ng-template>
    </kawai-info-panel>
  `,
  imports: [KawaiInfoPanelComponent, KawaiInfoPanelCellDirective],
})
class TableHostComponent {
  readonly items = TABLE;
  picked: Planet | null | undefined;
}

describe('KawaiInfoPanelComponent tables and links', () => {
  let fixture: ComponentFixture<TableHostComponent>;
  let warn: ReturnType<typeof vi.spyOn>;

  function root(): HTMLElement {
    return fixture.nativeElement as HTMLElement;
  }
  function cells(selector: string): HTMLElement[] {
    return Array.from(root().querySelectorAll<HTMLElement>(selector));
  }
  function nth(params: { selector: string; index: number }): HTMLElement {
    const { selector, index } = params;

    const element = cells(selector).at(index);
    if (!element) {
      throw new Error(`${selector} #${index} not rendered`);
    }
    return element;
  }

  beforeEach(async () => {
    // jsdom has no layout: every table body cell counts as clipped.
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (
      this: Element,
    ): number {
      return this.tagName === 'TD' ? 200 : 0;
    });
    warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    fixture = TestBed.createComponent(TableHostComponent);
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('aligns each column as set, start by default, header to footer', () => {
    const align = (selector: string): string[] =>
      cells(selector).map((cell) => cell.style.textAlign);
    expect(align('thead th')).toEqual(['start', 'end', 'start', 'center', 'start']);
    expect(align('tbody tr > *')).toEqual(['start', 'end', 'start', 'center', 'start']);
    expect(align('tfoot tr > *')).toEqual(['start', 'end', 'start', 'center', 'start']);
  });

  it('shows numbers as text, in cells and field values', () => {
    expect(nth({ selector: 'tbody td', index: 0 }).textContent.trim()).toBe('2');
    expect(nth({ selector: 'dd', index: 0 }).textContent.trim()).toBe('2');
  });

  it("renders a column's cells with its template and context, without a tooltip tab stop", () => {
    const status = nth({ selector: 'tbody td', index: 1 });
    expect(status.querySelector('.status')?.textContent.trim()).toBe('ok Mars body');
    expect(
      nth({ selector: 'tfoot td', index: 1 }).querySelector('.status')?.textContent.trim(),
    ).toBe('ok Total footer');
    expect(nth({ selector: 'tbody td', index: 0 }).getAttribute('tabindex')).toBe('0'); // a clipped text cell
    expect(status.hasAttribute('tabindex')).toBe(false); // the template's content is the app's
  });

  it('warns about a template name nothing provides, and shows the text', () => {
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('`missing`'));
    expect(warn).not.toHaveBeenCalledWith(expect.stringContaining('``'));
    expect(nth({ selector: 'tbody td', index: 2 }).textContent.trim()).toBe('dusty');
    expect(nth({ selector: 'tbody td', index: 3 }).textContent.trim()).toBe('red');
  });

  it("emits links with the app's own value type", () => {
    nth({ selector: 'dd.links button', index: 0 }).click();
    expect(fixture.componentInstance.picked).toEqual({ id: 4 });
    nth({ selector: 'dd.links button', index: 1 }).click();
    expect(fixture.componentInstance.picked).toBeNull();
  });

  it('has no axe violations', async () => {
    await expectNoAxeViolations(root());
  });
});

const MOTION_ITEMS: KawaiInfoPanelItem[] = [
  { type: 'fields', fields: [{ label: 'Go to', links: [{ text: 'Mars', value: 'mars' }] }] },
  { type: 'button', link: { text: 'Open', value: 'open' } },
];

@Component({
  template: `
    <kawai-info-panel id="still" motion="none" [items]="items" />
    <kawai-info-panel id="shared" [items]="items" />
  `,
  imports: [KawaiInfoPanelComponent],
  providers: [provideKawaiDefaults({ motion: 'expressive', button: { motion: 'subtle' } })],
})
class MotionHostComponent {
  readonly items = MOTION_ITEMS;
}

describe('KawaiInfoPanelComponent motion', () => {
  it('gives its motion to its link buttons, over the button defaults', async () => {
    const fixture = TestBed.createComponent(MotionHostComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;

    const classes = (id: string): DOMTokenList[] =>
      Array.from(root.querySelectorAll(`#${id} kawai-button`), (button) => button.classList);
    expect(classes('still')).toHaveLength(2);
    for (const list of classes('still')) {
      expect(list).toContain('kawai-motion-none');
    }
    for (const list of classes('shared')) {
      expect(list).toContain('kawai-motion-expressive');
    }
  });
});
