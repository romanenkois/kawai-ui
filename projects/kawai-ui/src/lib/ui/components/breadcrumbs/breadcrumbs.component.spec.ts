import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../../../defaults/kawai-defaults';
import { expectNoAxeViolations } from '../../../testing/axe';
import {
  KawaiBreadcrumbsIconDirective,
  KawaiBreadcrumbsSeparatorDirective,
} from './breadcrumbs-templates.directive';
import { KawaiBreadcrumbsComponent } from './breadcrumbs.component';
import {
  KawaiBreadcrumbsButtonItem,
  KawaiBreadcrumbsItem,
  KawaiBreadcrumbsLinkClick,
  KawaiBreadcrumbsOverflow,
} from './breadcrumbs.model';
import { crumbsToCut, crumbsToHide, samePath } from './breadcrumbs.util';

/** Widths of the mocked layout: every crumb and the `…`, separators included. */
const CRUMB_WIDTH = 50;
const MORE_WIDTH = 30;

function tiles(count: number): KawaiBreadcrumbsItem<number>[] {
  return Array.from({ length: count }, (_, index) => ({ text: `Tile ${index}`, value: index }));
}

/** The app owns the path: a clicked crumb becomes the current one. */
@Component({
  template: `
    <kawai-breadcrumbs
      id="path"
      [aria-label]="name()"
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
  imports: [KawaiBreadcrumbsComponent, KawaiBreadcrumbsIconDirective],
})
class HostComponent {
  readonly items = signal<KawaiBreadcrumbsItem<number>[]>(tiles(5));
  readonly overflow = signal<KawaiBreadcrumbsOverflow | undefined>(undefined);
  readonly name = signal<string>('Tile');
  readonly clicked: number[] = [];
  readonly followed: string[] = [];
  /** Runs when a crumb is clicked, after the path changed. */
  afterStep: () => void = () => undefined;

  stepTo(item: KawaiBreadcrumbsButtonItem<number>): void {
    this.clicked.push(item.value);
    this.items.update((items) => items.slice(0, items.indexOf(item) + 1));
    this.afterStep();
  }

  follow({ item, event }: KawaiBreadcrumbsLinkClick<number>): void {
    event.preventDefault();
    this.followed.push(item.link);
  }
}

@Component({
  template: `
    <kawai-breadcrumbs id="plain" [items]="items" />
    <kawai-breadcrumbs id="own" [items]="items" overflow="scroll" separator="|" aria-label="Own" />
    <kawai-breadcrumbs id="custom" [items]="items" aria-label="Custom">
      <ng-template kawaiBreadcrumbsSeparator><b>dot</b></ng-template>
    </kawai-breadcrumbs>
  `,
  imports: [KawaiBreadcrumbsComponent, KawaiBreadcrumbsSeparatorDirective],
  providers: [provideKawaiDefaults({ breadcrumbs: { strings: { path: 'Pfad' } } })],
})
class DefaultsComponent {
  readonly items = tiles(3);
}

describe('KawaiBreadcrumbsComponent', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});
  let fixture: ComponentFixture<HostComponent>;
  let rowWidth: number;
  let resized: (() => void)[];

  function find(params: { selector: string; root?: ComponentFixture<unknown> }): HTMLElement {
    const { selector, root = fixture } = params;

    const element = (root.nativeElement as HTMLElement).querySelector<HTMLElement>(selector);
    if (!element) {
      throw new Error(`${selector} not rendered`);
    }
    return element;
  }

  function control(text: string): HTMLElement {
    const match = Array.from(
      (fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('.crumb .control'),
    ).find((each) => (each.getAttribute('aria-label') ?? each.textContent.trim()) === text);
    if (!match) {
      throw new Error(`crumb ${text} not rendered`);
    }
    return match;
  }

  /** The texts of the crumbs hidden behind the `…`. */
  function hidden(): string[] {
    const crumbs = (fixture.nativeElement as HTMLElement).querySelectorAll('.crumb.hidden .text');
    return Array.from(crumbs, (each) => each.textContent.trim());
  }
  function revealed(): string[] {
    const crumbs = (fixture.nativeElement as HTMLElement).querySelectorAll('.crumb.revealed .text');
    return Array.from(crumbs, (each) => each.textContent.trim());
  }

  async function show(params: {
    items: KawaiBreadcrumbsItem<number>[];
    overflow?: KawaiBreadcrumbsOverflow;
  }): Promise<void> {
    const { items, overflow } = params;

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
        private readonly _callback: () => void;
        constructor(callback: () => void) {
          this._callback = callback;
        }
        observe(element: Element): void {
          if (element.localName === 'ol') {
            resized.push(this._callback);
          }
        }
        disconnect(): void {
          resized = resized.filter((each) => each !== this._callback);
        }
      },
    );
  }

  function resizeTo(width: number): void {
    rowWidth = width;
    for (const callback of resized) {
      callback();
    }
  }

  beforeEach(async () => {
    rowWidth = 1000;
    resized = [];
    // jsdom has no layout: every crumb and the `…` get a fixed width, the row `rowWidth`.
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockImplementation(() => rowWidth);
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ): DOMRect {
      if (this.localName === 'ol') {
        return new DOMRect(0, 0, rowWidth, 24);
      }
      if (this.localName !== 'li') {
        return new DOMRect();
      }
      return new DOMRect(0, 0, this.classList.contains('crumb') ? CRUMB_WIDTH : MORE_WIDTH, 24);
    });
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
        breadcrumbs: { overflow: 'wrap', separator: '/', strings: { path: 'Path', more: 'x' } },
      });
      defaults = TestBed.createComponent(DefaultsComponent);
      await defaults.whenStable();
    });

    it('merges app and local levels', () => {
      expect(find({ selector: '#plain ol', root: defaults }).classList).toContain('wrap'); // app level
      expect(find({ selector: '#plain .separator', root: defaults }).textContent.trim()).toBe('/'); // app level
      expect(find({ selector: '#plain .path', root: defaults }).getAttribute('aria-label')).toBe(
        'Pfad',
      ); // local
    });

    it('lets instance inputs win', () => {
      expect(find({ selector: '#own ol', root: defaults }).classList).toContain('scroll');
      expect(find({ selector: '#own .separator', root: defaults }).textContent.trim()).toBe('|');
      expect(find({ selector: '#own .path', root: defaults }).getAttribute('aria-label')).toBe(
        'Own',
      );
      expect(find({ selector: '#own', root: defaults }).hasAttribute('aria-label')).toBe(false);
    });

    it('follows a signal default live', async () => {
      appDefaults.set({});
      await defaults.whenStable();
      expect(find({ selector: '#plain ol', root: defaults }).classList).toContain('scroll'); // library default
      expect(find({ selector: '#plain .separator', root: defaults }).textContent.trim()).toBe('›');
    });

    it('takes a separator template, hidden from screen readers', () => {
      const separator = find({ selector: '#custom .separator', root: defaults });
      expect(separator.textContent.trim()).toBe('dot');
      expect(separator.getAttribute('aria-hidden')).toBe('true');
    });
  });

  it('is a group of buttons that ends at the current location', async () => {
    expect(find({ selector: '.path' }).getAttribute('role')).toBe('group');
    expect(find({ selector: '.path' }).getAttribute('aria-label')).toBe('Tile');
    expect(control('Tile 1').localName).toBe('button');
    expect(find({ selector: '[aria-current="location"]' }).textContent.trim()).toBe('Tile 4');
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });

  it('is a navigation landmark that ends at the current page once an item has a link', async () => {
    await show({
      items: [
        { text: 'Home', link: '/', icon: 'home', iconOnly: true },
        { text: 'Here', link: '/here' },
      ],
    });
    expect(find({ selector: '.path' }).localName).toBe('nav');
    expect(control('Home').getAttribute('href')).toBe('/');
    expect(find({ selector: '[aria-current="page"]' }).textContent.trim()).toBe('Here');
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);

    await show({ items: [{ text: 'Home', link: '/' }] });
    expect(find({ selector: '.path' }).localName).toBe('nav');
  });

  it('falls back to `strings.path` for an empty `aria-label`, and warns without either', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    fixture.componentInstance.name.set(' ');
    await fixture.whenStable();
    expect(find({ selector: '.path' }).getAttribute('aria-label')).toBe('Breadcrumbs');
    expect(warn).not.toHaveBeenCalled();
    appDefaults.set({ breadcrumbs: { strings: { path: '' } } });
    await fixture.whenStable();
    expect(warn).toHaveBeenCalledExactlyOnceWith(expect.stringContaining('`strings.path`'));
  });

  it('renders nothing without items', async () => {
    await show({ items: [] });
    expect(find({ selector: '#path' }).childElementCount).toBe(0);
  });

  it('emits plain link clicks, which the app can cancel, and no others', async () => {
    await show({
      items: [
        { text: 'Home', link: '#home' },
        { text: 'Here', link: '#here' },
      ],
    });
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
      await show({
        items: [
          { text: 'Home', value: 0, icon: 'home', iconOnly: true },
          { text: 'Here', value: 1, icon: 'home', iconOnly: true },
        ],
      });
      const home = control('Home');
      expect(home.querySelector('.text')).toBeNull();
      expect(home.textContent.trim()).toBe('Home icon');
      // The current crumb keeps its text.
      expect(find({ selector: '.current .text' }).textContent).toBe('Here');

      // Focus that follows a Tab press matches `:focus-visible`.
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
      home.focus();
      expect(document.querySelector('.kawai-tooltip')?.textContent).toBe('Home');
      expect(home.hasAttribute('aria-describedby')).toBe(false);
      home.blur();
    });

    it('warns about items it cannot name or draw', async () => {
      const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
      await show({
        items: [
          { text: '', value: 0 },
          { text: 'Moon', value: 1, icon: 'moon', iconOnly: true },
          { text: 'Sun', value: 2, iconOnly: true },
          { text: 'Here', value: 3 },
        ],
      });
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
      expect(document.activeElement).toBe(find({ selector: '.current' }));
      expect(find({ selector: '.current' }).textContent.trim()).toBe('Tile 2');
    });

    it('stays where the app moved it', async () => {
      fixture.componentInstance.afterStep = (): void => {
        find({ selector: '#outside' }).focus();
      };
      const crumb = control('Tile 2');
      crumb.focus();
      crumb.click();
      await fixture.whenStable();
      expect(document.activeElement).toBe(find({ selector: '#outside' }));
    });

    it('waits while the path is empty, then moves to the current crumb', async () => {
      const focus = vi.spyOn(HTMLElement.prototype, 'focus');
      control('Tile 2').focus();
      await show({ items: [] });
      expect(document.activeElement).toBe(document.body);
      await show({ items: tiles(3) });
      expect(document.activeElement).toBe(find({ selector: '.current' }));
      expect(focus).toHaveBeenLastCalledWith({ preventScroll: true });
    });

    it('moves to the current crumb, not a hidden one, when the … went away with its path', async () => {
      rowWidth = 3 * CRUMB_WIDTH;
      await show({ items: tiles(5), overflow: 'expand' });
      find({ selector: '.more' }).focus();
      await show({ items: [], overflow: 'expand' });
      await show({ items: tiles(6), overflow: 'expand' });
      expect(document.activeElement).toBe(find({ selector: '.current' }));
    });

    it('stays where the user moved it while the path was empty', async () => {
      control('Tile 2').focus();
      await show({ items: [] });
      find({ selector: '#outside' }).focus();
      await show({ items: tiles(3) });
      expect(document.activeElement).toBe(find({ selector: '#outside' }));
    });

    it('is left alone when it was not in the path', async () => {
      await show({ items: tiles(2) });
      expect(document.activeElement).toBe(document.body);
    });
  });

  describe("overflow 'scroll'", () => {
    /** The row shows two of its five crumbs, so it scrolls by up to three. */
    const END = 3 * CRUMB_WIDTH;
    const FADE = 10;
    let scrollLeft: number;

    /** The user scrolls the row. */
    function scrollTo(left: number): void {
      scrollLeft = left;
      find({ selector: 'ol' }).dispatchEvent(new Event('scroll'));
    }

    function pressTab(): void {
      // Focus that follows a Tab press matches `:focus-visible`.
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    }

    function nextFrame(): Promise<unknown> {
      return new Promise((resolve) => requestAnimationFrame(resolve));
    }

    beforeEach(async () => {
      scrollLeft = 0;
      rowWidth = 2 * CRUMB_WIDTH;
      const pathWidth = (list: Element): number =>
        list.querySelectorAll('.crumb').length * CRUMB_WIDTH;
      vi.spyOn(Element.prototype, 'clientWidth', 'get').mockImplementation(function (
        this: Element,
      ): number {
        return this.localName === 'ol' ? rowWidth : 0;
      });
      // Every text is cut off.
      vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (
        this: Element,
      ): number {
        return this.localName === 'ol' ? Math.max(rowWidth, pathWidth(this)) : CRUMB_WIDTH;
      });
      vi.spyOn(Element.prototype, 'scrollLeft', 'get').mockImplementation(() => scrollLeft);
      vi.spyOn(Element.prototype, 'scrollLeft', 'set').mockImplementation(function (
        this: Element,
        left: number,
      ): void {
        scrollLeft = Math.max(0, Math.min(left, pathWidth(this) - rowWidth));
      });
      vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
        this: Element,
      ): DOMRect {
        if (this.localName === 'ol') {
          return new DOMRect(0, 0, rowWidth, 24);
        }
        const crumb = this.closest('.crumb');
        const index = crumb ? Array.from(crumb.parentElement?.children ?? []).indexOf(crumb) : 0;
        return new DOMRect(index * CRUMB_WIDTH - scrollLeft, 0, CRUMB_WIDTH, 24);
      });
      mockResizeObserver();
      // Through `expand`, so the mocked observer is used.
      await show({ items: tiles(5), overflow: 'expand' });
      await show({ items: tiles(5), overflow: 'scroll' });
      find({ selector: 'ol' }).style.scrollPaddingLeft = `${FADE}px`;
    });

    it('limits its crumbs only while the path is too long', () => {
      expect(find({ selector: 'ol' }).classList).toContain('limited');
      resizeTo(5 * CRUMB_WIDTH);
      expect(find({ selector: 'ol' }).classList).not.toContain('limited');
      resizeTo(5 * CRUMB_WIDTH - 2);
      expect(find({ selector: 'ol' }).classList).toContain('limited');
    });

    it('stays at the current crumb on resize, until the user scrolls away', () => {
      expect(scrollLeft).toBe(END);
      resizeTo(CRUMB_WIDTH);
      expect(scrollLeft).toBe(END + CRUMB_WIDTH);
      scrollTo(20);
      resizeTo(2 * CRUMB_WIDTH);
      expect(scrollLeft).toBe(20);
    });

    it('goes to the current crumb of a changed path, not of the same one in a new array', async () => {
      scrollTo(20);
      await show({ items: tiles(5), overflow: 'scroll' });
      expect(scrollLeft).toBe(20);
      await show({
        items: tiles(5).map((item, index) => ({ ...item, value: index + 10 })),
        overflow: 'scroll',
      });
      expect(scrollLeft).toBe(END);
    });

    it('scrolls a crumb with keyboard focus clear of the fade, on both sides', () => {
      pressTab();
      control('Tile 3').focus(); // at the start of the row, under the fade
      expect(scrollLeft).toBe(END - FADE);
      scrollTo(2 * CRUMB_WIDTH);
      control('Tile 2').focus();
      expect(scrollLeft).toBe(2 * CRUMB_WIDTH - FADE);
      scrollTo(2 * CRUMB_WIDTH);
      control('Tile 3').focus(); // at its end
      expect(scrollLeft).toBe(2 * CRUMB_WIDTH + FADE);
    });

    it('does not scroll for focus from the mouse', () => {
      vi.spyOn(Element.prototype, 'matches').mockReturnValue(false); // `:focus-visible`
      control('Tile 3').focus();
      expect(scrollLeft).toBe(END);
    });

    it('stays put when the window gets its focus back', () => {
      pressTab();
      const crumb = control('Tile 3');
      crumb.focus();
      scrollTo(0);
      // The browser blurs and focuses the crumb, which stays the active element.
      crumb.dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
      crumb.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
      expect(scrollLeft).toBe(0);

      find({ selector: '#outside' }).focus();
      crumb.focus();
      expect(scrollLeft).toBe(2 * CRUMB_WIDTH + FADE);
    });

    it('keeps the tooltip open when focus scrolled the row, and closes it on later scrolling', async () => {
      pressTab();
      control('Tile 3').focus();
      scrollTo(scrollLeft);
      expect(document.querySelector('.kawai-tooltip')?.textContent).toBe('Tile 3');
      await nextFrame();
      scrollTo(0);
      expect(document.querySelector('.kawai-tooltip')).toBeNull();
    });
  });

  describe("overflow 'expand'", () => {
    it('hides nothing while the path fits', async () => {
      rowWidth = 5 * CRUMB_WIDTH;
      await show({ items: tiles(5), overflow: 'expand' });
      expect(hidden()).toEqual([]);
      expect(find({ selector: '.more' }).closest('li')?.classList).toContain('hidden');
    });

    it('hides as few crumbs after the first as it can', async () => {
      mockResizeObserver();
      rowWidth = 5 * CRUMB_WIDTH - 1;
      await show({ items: tiles(5), overflow: 'expand' });
      expect(hidden()).toEqual(['Tile 1']);
      resizeTo(3 * CRUMB_WIDTH);
      expect(hidden()).toEqual(['Tile 1', 'Tile 2', 'Tile 3']);
      expect(find({ selector: '.more' }).getAttribute('aria-label')).toBe('Show 3 more');
      resizeTo(5 * CRUMB_WIDTH);
      expect(hidden()).toEqual([]);
    });

    it('expands, focuses the first crumb that was hidden, and collapses on a new path', async () => {
      rowWidth = 3 * CRUMB_WIDTH;
      await show({ items: tiles(5), overflow: 'expand' });
      find({ selector: '.more' }).focus();
      find({ selector: '.more' }).click();
      await fixture.whenStable();
      expect(hidden()).toEqual([]);
      expect(find({ selector: 'ol' }).classList).toContain('wrap');
      expect(document.activeElement).toBe(control('Tile 1'));

      await show({ items: tiles(5), overflow: 'expand' }); // the same path in a new array
      expect(find({ selector: 'ol' }).classList).toContain('wrap');
      await show({ items: tiles(6), overflow: 'expand' });
      expect(hidden()).toEqual(['Tile 1', 'Tile 2', 'Tile 3', 'Tile 4']);
    });

    it('marks the crumbs the … showed, for their entrance, until the path changes', async () => {
      rowWidth = 3 * CRUMB_WIDTH;
      await show({ items: tiles(5), overflow: 'expand' });
      expect(revealed()).toEqual([]);
      const before = hidden();

      find({ selector: '.more' }).click();
      await fixture.whenStable();
      expect(revealed()).toEqual(before);

      await show({ items: tiles(6), overflow: 'expand' });
      expect(revealed()).toEqual([]);
    });

    it('moves focus to the … when a resize hides the focused crumb', async () => {
      mockResizeObserver();
      await show({ items: tiles(5), overflow: 'expand' });
      control('Tile 2').focus();
      resizeTo(3 * CRUMB_WIDTH);
      expect(document.activeElement).toBe(find({ selector: '.more' }));
      resizeTo(1000);
      expect(document.activeElement).toBe(control('Tile 1'));
    });
  });

  it('samePath compares texts, links and values', () => {
    const path = (id: number): KawaiBreadcrumbsItem<number>[] => [
      { text: 'Alex', link: `/users/${id}` },
    ];
    expect(samePath(path(1), path(1))).toBe(true);
    expect(samePath(path(1), path(2))).toBe(false);
    expect(samePath(tiles(2), tiles(2))).toBe(true);
    expect(samePath(tiles(2), tiles(3))).toBe(false);
    expect(samePath([{ text: 'A', value: 1 }], [{ text: 'A', value: 2 }])).toBe(false);
  });

  it('crumbsToCut cuts off only crumbs that need more than half of the room', () => {
    expect(crumbsToCut({ first: 50, current: 50, room: 100 })).toEqual({
      first: false,
      current: false,
    });
    expect(crumbsToCut({ first: 400, current: 14, room: 200 })).toEqual({
      first: true,
      current: false,
    });
    expect(crumbsToCut({ first: 50, current: 400, room: 200 })).toEqual({
      first: false,
      current: true,
    });
    expect(crumbsToCut({ first: 400, current: 300, room: 200 })).toEqual({
      first: true,
      current: true,
    });
  });

  it('crumbsToHide keeps the first and the current crumb, however narrow the row', () => {
    expect(crumbsToHide({ crumbs: [], more: 30, row: 10 })).toBe(0);
    expect(crumbsToHide({ crumbs: [50, 50], more: 30, row: 10 })).toBe(0);
    expect(crumbsToHide({ crumbs: [50, 50, 50, 50], more: 30, row: 10 })).toBe(2);
    expect(crumbsToHide({ crumbs: [20, 90, 20, 20], more: 30, row: 100 })).toBe(1);
  });
});
