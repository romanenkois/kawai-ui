import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../../../defaults/kawai-defaults';
import { expectNoAxeViolations } from '../../../testing/axe';
import {
  BreadcrumbsIconDirective,
  BreadcrumbsSeparatorDirective,
} from './breadcrumbs-templates.directive';
import { BreadcrumbsComponent } from './breadcrumbs.component';
import {
  BreadcrumbButtonItem,
  BreadcrumbItem,
  BreadcrumbLinkClick,
  BreadcrumbsOverflow,
} from './breadcrumbs.model';
import { crumbsToHide } from './breadcrumbs.util';

/** Widths of the mocked layout: every crumb and the `…`, separators included. */
const CRUMB_WIDTH = 50;
const MORE_WIDTH = 30;

function tiles(count: number): BreadcrumbItem<number>[] {
  return Array.from({ length: count }, (_, index) => ({ text: `Tile ${index}`, value: index }));
}

/** The app owns the path: a clicked crumb becomes the current one. */
@Component({
  imports: [BreadcrumbsComponent, BreadcrumbsIconDirective],
  template: `
    <kawai-breadcrumbs
      id="path"
      aria-label="Tile"
      [items]="items()"
      [overflow]="overflow()"
      (itemClicked)="stepTo($event)"
      (linkClicked)="follow($event)"
    >
      <ng-template kawaiBreadcrumbsIcon="home" let-item
        ><i>{{ item.text }} icon</i></ng-template
      >
    </kawai-breadcrumbs>
    <button id="outside" type="button">Outside</button>
  `,
})
class HostComponent {
  readonly items = signal<BreadcrumbItem<number>[]>(tiles(5));
  readonly overflow = signal<BreadcrumbsOverflow | undefined>(undefined);
  readonly clicked: number[] = [];
  readonly followed: string[] = [];
  /** Runs when a crumb is clicked, after the path changed. */
  afterStep: () => void = () => undefined;

  stepTo(item: BreadcrumbButtonItem<number>): void {
    this.clicked.push(item.value);
    this.items.update((items) => items.slice(0, items.indexOf(item) + 1));
    this.afterStep();
  }

  follow({ item, event }: BreadcrumbLinkClick<number>): void {
    event.preventDefault();
    this.followed.push(item.link);
  }
}

@Component({
  imports: [BreadcrumbsComponent, BreadcrumbsSeparatorDirective],
  providers: [provideKawaiDefaults({ breadcrumbs: { labels: { path: 'Pfad' } } })],
  template: `
    <kawai-breadcrumbs id="plain" [items]="items" />
    <kawai-breadcrumbs id="own" [items]="items" overflow="scroll" separator="|" aria-label="Own" />
    <kawai-breadcrumbs id="custom" [items]="items" aria-label="Custom">
      <ng-template kawaiBreadcrumbsSeparator><b>dot</b></ng-template>
    </kawai-breadcrumbs>
  `,
})
class DefaultsComponent {
  readonly items = tiles(3);
}

describe('BreadcrumbsComponent', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});
  let fixture: ComponentFixture<HostComponent>;
  let rowWidth: number;
  let resized: (() => void)[];

  function find(selector: string, root: ComponentFixture<unknown> = fixture): HTMLElement {
    const element = (root.nativeElement as HTMLElement).querySelector<HTMLElement>(selector);
    if (!element) throw new Error(`${selector} not rendered`);
    return element;
  }

  function control(text: string): HTMLElement {
    const match = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.crumb .control'),
    ).find((each) => (each.getAttribute('aria-label') ?? each.textContent.trim()) === text);
    if (!match) throw new Error(`crumb ${text} not rendered`);
    return match;
  }

  /** The texts of the crumbs hidden behind the `…`. */
  function hidden(): string[] {
    const crumbs = (fixture.nativeElement as HTMLElement).querySelectorAll('.crumb.hidden .text');
    return Array.from(crumbs, (each) => each.textContent.trim());
  }

  async function show(
    items: BreadcrumbItem<number>[],
    overflow?: BreadcrumbsOverflow,
  ): Promise<void> {
    fixture.componentInstance.items.set(items);
    fixture.componentInstance.overflow.set(overflow);
    await fixture.whenStable();
  }

  /**
   * jsdom has no `ResizeObserver`. Call this before switching the rendered path to `expand`, which
   * makes the component observe its row again, and never with new crumbs: their tooltips would take
   * this class for the observer all tooltips share, also in other specs.
   */
  function mockResizeObserver(): void {
    vi.stubGlobal(
      'ResizeObserver',
      class {
        private readonly callback: () => void;
        constructor(callback: () => void) {
          this.callback = callback;
        }
        observe(element: Element): void {
          if (element.localName === 'ol') resized.push(this.callback);
        }
        disconnect(): void {
          resized = resized.filter((each) => each !== this.callback);
        }
      },
    );
  }

  function resizeTo(width: number): void {
    rowWidth = width;
    for (const callback of resized) callback();
  }

  beforeEach(async () => {
    rowWidth = 1000;
    resized = [];
    // jsdom has no layout: every crumb and the `…` get a fixed width, the row `rowWidth`.
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(() => rowWidth);
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ): DOMRect {
      if (this.localName === 'ol') return new DOMRect(0, 0, rowWidth, 24);
      if (this.localName !== 'li') return new DOMRect();
      return new DOMRect(0, 0, this.classList.contains('crumb') ? CRUMB_WIDTH : MORE_WIDTH, 24);
    });
    // Missing in jsdom.
    Object.assign(Element.prototype, { scrollIntoView: vi.fn() });
    appDefaults.set({});
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults(appDefaults)] });
    fixture = TestBed.createComponent(HostComponent);
    document.body.append(fixture.nativeElement as HTMLElement);
    await fixture.whenStable();
  });

  afterEach(() => {
    (fixture.nativeElement as HTMLElement).remove();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  describe('defaults', () => {
    let defaults: ComponentFixture<DefaultsComponent>;

    beforeEach(async () => {
      appDefaults.set({
        breadcrumbs: { overflow: 'wrap', separator: '/', labels: { path: 'Path', more: 'x' } },
      });
      defaults = TestBed.createComponent(DefaultsComponent);
      await defaults.whenStable();
    });

    it('merges app and local levels', () => {
      expect(find('#plain ol', defaults).classList).toContain('wrap'); // app level
      expect(find('#plain .separator', defaults).textContent.trim()).toBe('/'); // app level
      expect(find('#plain .path', defaults).getAttribute('aria-label')).toBe('Pfad'); // local
    });

    it('lets instance inputs win', () => {
      expect(find('#own ol', defaults).classList).toContain('scroll');
      expect(find('#own .separator', defaults).textContent.trim()).toBe('|');
      expect(find('#own .path', defaults).getAttribute('aria-label')).toBe('Own');
      expect(find('#own', defaults).hasAttribute('aria-label')).toBe(false);
    });

    it('follows a signal default live', async () => {
      appDefaults.set({});
      await defaults.whenStable();
      expect(find('#plain ol', defaults).classList).toContain('scroll'); // library default
      expect(find('#plain .separator', defaults).textContent.trim()).toBe('›');
    });

    it('takes a separator template, hidden from screen readers', () => {
      const separator = find('#custom .separator', defaults);
      expect(separator.textContent.trim()).toBe('dot');
      expect(separator.getAttribute('aria-hidden')).toBe('true');
    });
  });

  it('is a group of buttons that ends at the current location', async () => {
    expect(find('.path').getAttribute('role')).toBe('group');
    expect(find('.path').getAttribute('aria-label')).toBe('Tile');
    expect(control('Tile 1').localName).toBe('button');
    expect(find('[aria-current="location"]').textContent.trim()).toBe('Tile 4');
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });

  it('is a navigation landmark that ends at the current page once an item has a link', async () => {
    await show([
      { text: 'Home', link: '/', icon: 'home', iconOnly: true },
      { text: 'Here', link: '/here' },
    ]);
    expect(find('.path').localName).toBe('nav');
    expect(control('Home').getAttribute('href')).toBe('/');
    expect(find('[aria-current="page"]').textContent.trim()).toBe('Here');
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);

    await show([{ text: 'Home', link: '/' }]);
    expect(find('.path').localName).toBe('nav');
  });

  it('renders nothing without items', async () => {
    await show([]);
    expect(find('#path').childElementCount).toBe(0);
  });

  it('emits plain link clicks, which the app can cancel, and no others', async () => {
    await show([
      { text: 'Home', link: '#home' },
      { text: 'Here', link: '#here' },
    ]);
    const click = (init: MouseEventInit): boolean =>
      control('Home').dispatchEvent(
        new MouseEvent('click', { bubbles: true, cancelable: true, ...init }),
      );
    expect(click({})).toBe(false); // the app called preventDefault()
    expect(click({ ctrlKey: true })).toBe(true);
    expect(click({ metaKey: true })).toBe(true);
    expect(click({ shiftKey: true })).toBe(true);
    expect(click({ button: 1 })).toBe(true);
    expect(fixture.componentInstance.followed).toEqual(['#home']);
    expect(fixture.componentInstance.clicked).toEqual([]);
  });

  describe('icons', () => {
    it('shows an icon alone, named by the text, with a tooltip that is no description', async () => {
      await show([
        { text: 'Home', value: 0, icon: 'home', iconOnly: true },
        { text: 'Here', value: 1, icon: 'home', iconOnly: true },
      ]);
      const home = control('Home');
      expect(home.querySelector('.text')).toBeNull();
      expect(home.textContent.trim()).toBe('Home icon');
      // The current crumb keeps its text.
      expect(find('.current .text').textContent).toBe('Here');

      // Focus that follows a Tab press matches `:focus-visible`.
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
      home.focus();
      expect(document.querySelector('.kawai-tooltip')?.textContent).toBe('Home');
      expect(home.hasAttribute('aria-describedby')).toBe(false);
      home.blur();
    });

    it('warns about items it cannot name or draw', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      await show([
        { text: '', value: 0 },
        { text: 'Moon', value: 1, icon: 'moon', iconOnly: true },
        { text: 'Sun', value: 2, iconOnly: true },
        { text: 'Here', value: 3 },
      ]);
      const warnings = warn.mock.calls.map(([message]) => String(message));
      expect(warnings).toHaveLength(3);
      expect(warnings[0]).toContain('no `text`');
      expect(warnings[1]).toContain('`moon`');
      expect(warnings[2]).toContain('without an `icon`');
      expect(control('Moon').querySelector('.text')).not.toBeNull();
    });
  });

  describe('focus', () => {
    it('moves to the new current crumb when the clicked one becomes it', async () => {
      const crumb = control('Tile 2');
      crumb.focus();
      crumb.click();
      await fixture.whenStable();
      expect(fixture.componentInstance.clicked).toEqual([2]);
      expect(document.activeElement).toBe(find('.current'));
      expect(find('.current').textContent.trim()).toBe('Tile 2');
    });

    it('stays where the app moved it', async () => {
      fixture.componentInstance.afterStep = (): void => {
        find('#outside').focus();
      };
      const crumb = control('Tile 2');
      crumb.focus();
      crumb.click();
      await fixture.whenStable();
      expect(document.activeElement).toBe(find('#outside'));
    });

    it('is left alone when it was not in the path', async () => {
      await show(tiles(2));
      expect(document.activeElement).toBe(document.body);
    });
  });

  describe("overflow 'expand'", () => {
    it('hides nothing while the path fits', async () => {
      rowWidth = 5 * CRUMB_WIDTH;
      await show(tiles(5), 'expand');
      expect(hidden()).toEqual([]);
      expect(find('.more').closest('li')?.classList).toContain('hidden');
    });

    it('hides as few crumbs after the first as it can', async () => {
      mockResizeObserver();
      rowWidth = 5 * CRUMB_WIDTH - 1;
      await show(tiles(5), 'expand');
      expect(hidden()).toEqual(['Tile 1']);
      resizeTo(3 * CRUMB_WIDTH);
      expect(hidden()).toEqual(['Tile 1', 'Tile 2', 'Tile 3']);
      expect(find('.more').getAttribute('aria-label')).toBe('Show 3 more');
      resizeTo(5 * CRUMB_WIDTH);
      expect(hidden()).toEqual([]);
    });

    it('expands, focuses the first crumb that was hidden, and collapses on a new path', async () => {
      rowWidth = 3 * CRUMB_WIDTH;
      await show(tiles(5), 'expand');
      find('.more').focus();
      find('.more').click();
      await fixture.whenStable();
      expect(hidden()).toEqual([]);
      expect(find('ol').classList).toContain('wrap');
      expect(document.activeElement).toBe(control('Tile 1'));

      await show(tiles(5), 'expand'); // the same path in a new array
      expect(find('ol').classList).toContain('wrap');
      await show(tiles(6), 'expand');
      expect(hidden()).toEqual(['Tile 1', 'Tile 2', 'Tile 3', 'Tile 4']);
    });

    it('moves focus to the … when a resize hides the focused crumb', async () => {
      mockResizeObserver();
      await show(tiles(5), 'expand');
      control('Tile 2').focus();
      resizeTo(3 * CRUMB_WIDTH);
      expect(document.activeElement).toBe(find('.more'));
      resizeTo(1000);
      expect(document.activeElement).toBe(control('Tile 1'));
    });
  });

  it('crumbsToHide keeps the first and the current crumb, however narrow the row', () => {
    expect(crumbsToHide({ crumbs: [], more: 30, row: 10 })).toBe(0);
    expect(crumbsToHide({ crumbs: [50, 50], more: 30, row: 10 })).toBe(0);
    expect(crumbsToHide({ crumbs: [50, 50, 50, 50], more: 30, row: 10 })).toBe(2);
    expect(crumbsToHide({ crumbs: [20, 90, 20, 20], more: 30, row: 100 })).toBe(1);
  });
});
