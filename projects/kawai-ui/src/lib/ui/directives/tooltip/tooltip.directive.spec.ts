import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { provideKawaiDefaults } from '../../../defaults/kawai-defaults';
import { expectNoAxeViolations } from '../../../testing/axe';
import { HOST_STYLING, HostStyling } from '../../../utils/styling/host-styling';
import type { KawaiLook } from '../../shared/look/look.model';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import { KawaiTooltipDirective } from './tooltip.directive';

/**
 * jsdom has no layout, so `data-scroll-width` stands in for a clipped element: its
 * `scrollWidth` is that number while `clientWidth` stays 0. `data-scroll-height` does the same
 * for `scrollHeight`.
 */
@Component({
  template: `
    <span id="hint">Hint</span>
    <button id="plain" type="button" aria-describedby="hint" kawaiTooltip="Saves the draft">
      Save
    </button>
    <button id="instant" type="button" [kawaiTooltip]="{ text: text(), showDelay: 0 }">Go</button>

    <button id="owner" type="button">
      <span id="inner" data-scroll-width="200" [kawaiTooltip]="truncated('Full heading')"
        >Full</span
      >
    </button>
    <label id="label" for="field" data-scroll-width="200" [kawaiTooltip]="truncated('Full label')">
      Full
    </label>
    <input id="field" />

    <p id="clipped" data-scroll-width="200" [kawaiTooltip]="truncated('Full text')">Full</p>
    <p id="fits" [kawaiTooltip]="truncated('Short')">Short</p>

    <!-- A wrapper around its own control, like <kawai-button> around its inner <button>. -->
    <div id="wrapper" [kawaiTooltip]="{ text: 'Not yet', showDelay: 0 }">
      <button id="wrapped" type="button" aria-describedby="hint">Send</button>
    </div>

    <span id="group-label" data-scroll-width="200" [kawaiTooltip]="truncated('Full group')"
      >Full</span
    >
    <div id="group" role="radiogroup" aria-labelledby="hint group-label">
      <input id="radio-a" type="radio" name="group" aria-label="A" />
      <input id="radio-b" type="radio" name="group" aria-label="B" />
    </div>

    <!-- Containers named by their heading: the heading's tooltip isn't theirs. -->
    <section aria-labelledby="section-title">
      <h2 id="section-title" data-scroll-width="200" [kawaiTooltip]="truncated('Full title')">
        Full
      </h2>
      <input id="section-field" aria-label="Field" />
    </section>
    <div role="dialog" tabindex="-1" aria-labelledby="dialog-title">
      <h2 id="dialog-title" [kawaiTooltip]="{ text: 'Updated hourly', showDelay: 0 }">Report</h2>
      <input id="dialog-field" aria-label="Field" />
    </div>

    <p id="resized" data-scroll-width="200" [kawaiTooltip]="resizedOptions()">Full</p>

    <span id="late-label" data-scroll-width="200" [kawaiTooltip]="lateOptions()">Full</span>
    <p id="clamped" data-scroll-height="60" [kawaiTooltip]="truncated('Full clamped')">Full</p>
    <p
      id="one-line"
      style="white-space: nowrap"
      data-scroll-height="20"
      [kawaiTooltip]="truncated('Full line')"
    >
      Full
    </p>
    @if (lateControl()) {
      <button id="late-control" type="button" aria-labelledby="late-label">Go</button>
    }
  `,
  imports: [KawaiTooltipDirective],
})
class HostComponent {
  readonly text = signal<string>('First');
  readonly resizedOptions = signal<{ text: string; onlyWhenTruncated: boolean }>(
    this.truncated('Full'),
  );
  readonly lateOptions = signal<{ text: string; onlyWhenTruncated: boolean }>(
    this.truncated('Full late'),
  );
  readonly lateControl = signal<boolean>(false);

  truncated(text: string): { text: string; onlyWhenTruncated: boolean } {
    return { text: text, onlyWhenTruncated: true };
  }
}

/**
 * jsdom has no `ResizeObserver`. This one only records the callback of the controller's shared
 * observer, so a spec can report a resize.
 */
class FakeResizeObserver {
  static callback: ResizeObserverCallback | null = null;

  constructor(callback: ResizeObserverCallback) {
    FakeResizeObserver.callback = callback;
  }

  observe(): void {
    // Nothing to watch in jsdom.
  }

  unobserve(): void {
    // Nothing to watch in jsdom.
  }

  disconnect(): void {
    // Nothing to watch in jsdom.
  }
}

describe('KawaiTooltipDirective', () => {
  let fixture: ComponentFixture<HostComponent>;

  beforeAll(() => {
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  });

  afterAll(() => {
    vi.unstubAllGlobals();
  });

  /** Reports a resize of `target` to the shared observer, as the browser would. */
  function resize(target: HTMLElement): void {
    const callback = FakeResizeObserver.callback;
    if (!callback) {
      throw new Error('no resize observer was created');
    }
    callback([{ target: target } as unknown as ResizeObserverEntry], {} as ResizeObserver);
  }

  function element(id: string): HTMLElement {
    const found = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${id}`);
    if (!found) {
      throw new Error(`#${id} not rendered`);
    }
    return found;
  }
  function tooltip(): HTMLElement | null {
    return document.body.querySelector<HTMLElement>('.kawai-tooltip');
  }
  function hover(target: HTMLElement): void {
    target.dispatchEvent(new MouseEvent('mouseenter'));
  }
  function leave(target: HTMLElement): void {
    target.dispatchEvent(new MouseEvent('mouseleave'));
  }
  /** Focus that follows a Tab press, so the element matches `:focus-visible`. */
  function keyboardFocus(target: HTMLElement): void {
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    target.focus();
  }
  function openTooltip(): HTMLElement {
    const open = tooltip();
    if (!open) {
      throw new Error('tooltip not open');
    }
    return open;
  }

  beforeEach(async () => {
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (
      this: Element,
    ): number {
      return Number(this.getAttribute('data-scroll-width') ?? 0);
    });
    vi.spyOn(Element.prototype, 'scrollHeight', 'get').mockImplementation(function (
      this: Element,
    ): number {
      return Number(this.getAttribute('data-scroll-height') ?? 0);
    });
    TestBed.configureTestingModule({
      providers: [provideKawaiDefaults({ tooltip: { position: 'top' } })],
    });
    fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('opens on hover only after the show delay, in the top layer', () => {
    vi.useFakeTimers();
    hover(element('plain'));
    vi.advanceTimersByTime(299);
    expect(tooltip()).toBeNull();
    vi.advanceTimersByTime(1);
    expect(openTooltip().textContent).toBe('Saves the draft');
    expect(openTooltip().getAttribute('popover')).toBe('manual');
  });

  it('puts the glass looks on the tooltip, with the gradient layer before its text', async () => {
    @Component({
      template: `<button
        id="glass"
        type="button"
        [kawaiTooltip]="{ text: 'Frosted', showDelay: 0, hideDelay: 0, look: 'glass' }"
      >
        Save
      </button>`,
      imports: [KawaiTooltipDirective],
    })
    class GlassComponent {}
    const glass = TestBed.createComponent(GlassComponent);
    await glass.whenStable();
    const button = (glass.nativeElement as HTMLElement).querySelector<HTMLElement>('#glass');
    if (!button) {
      throw new Error('#glass not rendered');
    }
    hover(button);
    expect(openTooltip().style.getPropertyValue('--_kawai-tooltip-variant-backdrop-filter')).toBe(
      'var(--kawai-sys-glass-backdrop-filter)',
    );
    const looks = openTooltip().firstElementChild;
    expect(looks?.className).toBe('looks');
    expect(looks?.getAttribute('aria-hidden')).toBe('true');
    expect(openTooltip().textContent).toBe('Frosted');
  });

  it('takes the theme and contrast of the nearest ancestors that set them', async () => {
    @Component({
      template: `<div kawai-contrast="strong">
        <div kawai-theme="dark">
          <button id="themed" type="button" [kawaiTooltip]="{ text: 'Saved', showDelay: 0 }">
            Save
          </button>
        </div>
      </div>`,
      imports: [KawaiTooltipDirective],
    })
    class ThemedComponent {}
    const themed = TestBed.createComponent(ThemedComponent);
    await themed.whenStable();
    const button = (themed.nativeElement as HTMLElement).querySelector<HTMLElement>('#themed');
    if (!button) {
      throw new Error('#themed not rendered');
    }

    hover(button);

    expect(openTooltip().getAttribute('kawai-theme')).toBe('dark');
    expect(openTooltip().getAttribute('kawai-contrast')).toBe('strong');
  });

  it('copies no theme or contrast when no ancestor sets one', () => {
    vi.useFakeTimers();
    hover(element('plain'));
    vi.advanceTimersByTime(300);
    expect(openTooltip().hasAttribute('kawai-theme')).toBe(false);
    expect(openTooltip().hasAttribute('kawai-contrast')).toBe(false);
  });

  it('puts its variant and size on the tooltip: the defaults, or its own', async () => {
    hover(element('instant'));
    expect(openTooltip().style.getPropertyValue('--_kawai-tooltip-variant-background')).toBe(
      'var(--kawai-sys-color-surface-raised)',
    );
    expect(openTooltip().style.getPropertyValue('--_kawai-tooltip-size-font-size')).toBe(
      'var(--kawai-sys-font-size-sm)',
    );
    element('instant').dispatchEvent(new FocusEvent('focusout')); // closes it at once
    expect(tooltip()).toBeNull();

    @Component({
      template: `<button
        id="danger"
        type="button"
        [kawaiTooltip]="{
          text: 'Careful',
          showDelay: 0,
          hideDelay: 0,
          variant: 'danger',
          size: 'lg',
        }"
      >
        Delete
      </button>`,
      imports: [KawaiTooltipDirective],
    })
    class DangerComponent {}
    const danger = TestBed.createComponent(DangerComponent);
    await danger.whenStable();
    const button = (danger.nativeElement as HTMLElement).querySelector<HTMLElement>('#danger');
    if (!button) {
      throw new Error('#danger not rendered');
    }
    hover(button);
    expect(openTooltip().style.getPropertyValue('--_kawai-tooltip-variant-background')).toBe(
      'var(--kawai-sys-color-danger)',
    );
    expect(openTooltip().style.getPropertyValue('--_kawai-tooltip-size-font-size')).toBe(
      'var(--kawai-sys-font-size-md)',
    );
    leave(button);
  });

  it("fades in and out with motion 'expressive', giving its id up while it fades", async () => {
    @Component({
      template: `<button
        id="lively"
        type="button"
        [kawaiTooltip]="{ text: 'Lively', showDelay: 0, hideDelay: 0, motion: 'expressive' }"
      >
        Go
      </button>`,
      imports: [KawaiTooltipDirective],
    })
    class LivelyComponent {}
    const lively = TestBed.createComponent(LivelyComponent);
    await lively.whenStable();
    const button = (lively.nativeElement as HTMLElement).querySelector<HTMLElement>('#lively');
    if (!button) {
      throw new Error('#lively not rendered');
    }

    let endFade: () => void = () => undefined;
    const fade = {
      finished: new Promise<void>((resolve) => {
        endFade = resolve;
      }),
    };
    Object.defineProperty(HTMLElement.prototype, 'getAnimations', {
      configurable: true,
      value: () => [fade],
    });

    try {
      hover(button);
      const open = openTooltip();
      expect(open.classList).toContain('kawai-motion-expressive');
      const id = open.id;

      leave(button);
      expect(open.isConnected).toBe(true);
      expect(open.classList).toContain('kawai-tooltip-closing');
      expect(open.hasAttribute('id')).toBe(false);
      expect(open.getAttribute('aria-hidden')).toBe('true');
      expect(button.getAttribute('aria-describedby')).toBeNull();

      hover(button); // opens anew while the old one fades
      expect(document.querySelectorAll(`#${id}`)).toHaveLength(1);

      endFade();
      await fade.finished;
      await Promise.resolve();
      expect(open.isConnected).toBe(false);
      leave(button);
    } finally {
      Reflect.deleteProperty(HTMLElement.prototype, 'getAnimations');
    }
  });

  it('has no motion class by default, and closes at once', () => {
    hover(element('instant'));
    const open = openTooltip();
    expect(open.className).toBe('kawai-tooltip');
    element('instant').dispatchEvent(new FocusEvent('focusout'));
    expect(open.isConnected).toBe(false);
  });

  it('does not open when the pointer leaves before the show delay', () => {
    vi.useFakeTimers();
    hover(element('plain'));
    vi.advanceTimersByTime(100);
    leave(element('plain'));
    vi.advanceTimersByTime(1000);
    expect(tooltip()).toBeNull();
  });

  it('stays open while the pointer is over the tooltip, then hides after the hide delay', () => {
    vi.useFakeTimers();
    hover(element('instant'));
    const open = openTooltip();
    leave(element('instant'));
    vi.advanceTimersByTime(50);
    hover(open);
    vi.advanceTimersByTime(1000);
    expect(tooltip()).toBe(open);
    leave(open);
    vi.advanceTimersByTime(99);
    expect(tooltip()).toBe(open);
    vi.advanceTimersByTime(1);
    expect(tooltip()).toBeNull();
  });

  it('adds itself to an existing aria-describedby and restores it on hide', () => {
    const plain = element('plain');
    keyboardFocus(plain);
    expect(plain.getAttribute('aria-describedby')).toBe(`hint ${openTooltip().id}`);
    plain.blur();
    expect(tooltip()).toBeNull();
    expect(plain.getAttribute('aria-describedby')).toBe('hint');
  });

  it('does not open at once on focus from a click', () => {
    const plain = element('plain');
    plain.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    plain.focus();
    expect(tooltip()).toBeNull();
  });

  it('closes on Escape, listening on the document only while open', () => {
    const add = vi.spyOn(document, 'addEventListener');
    const remove = vi.spyOn(document, 'removeEventListener');
    expect(add.mock.calls.filter(([type]) => type === 'keydown')).toHaveLength(0);
    hover(element('instant'));
    expect(add.mock.calls.filter(([type]) => type === 'keydown')).toHaveLength(1);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(tooltip()).toBeNull();
    expect(remove.mock.calls.filter(([type]) => type === 'keydown')).toHaveLength(1);
  });

  it('opens clipped text when the button around it takes keyboard focus', () => {
    keyboardFocus(element('owner'));
    expect(openTooltip().textContent).toBe('Full heading');
    // A truncation tooltip repeats the text, so it isn't linked as a description.
    expect(element('inner').hasAttribute('aria-describedby')).toBe(false);
    element('owner').blur();
    expect(tooltip()).toBeNull();
  });

  it('opens a clipped label when its control takes keyboard focus', () => {
    keyboardFocus(element('field'));
    expect(openTooltip().textContent).toBe('Full label');
  });

  it('describes the focused control inside a host that cannot take focus', () => {
    const wrapper = element('wrapper');
    const wrapped = element('wrapped');
    keyboardFocus(wrapped);
    const id = openTooltip().id;
    expect(wrapped.getAttribute('aria-describedby')).toBe(`hint ${id}`);
    expect(wrapper.hasAttribute('aria-describedby')).toBe(false);
    wrapped.blur();
    expect(tooltip()).toBeNull();
    expect(wrapped.getAttribute('aria-describedby')).toBe('hint');
  });

  it('moves the description of a hover tooltip to the control that then takes focus', () => {
    const wrapper = element('wrapper');
    const wrapped = element('wrapped');
    hover(wrapper);
    const id = openTooltip().id;
    expect(wrapper.getAttribute('aria-describedby')).toBe(id);
    keyboardFocus(wrapped);
    expect(tooltip()?.id).toBe(id);
    expect(wrapper.hasAttribute('aria-describedby')).toBe(false);
    expect(wrapped.getAttribute('aria-describedby')).toBe(`hint ${id}`);
  });

  it('opens clipped text while the element it names through aria-labelledby has focus', () => {
    // Reached through the group, so it is no tab stop of its own.
    expect(element('group-label').hasAttribute('tabindex')).toBe(false);
    keyboardFocus(element('radio-a'));
    expect(openTooltip().textContent).toBe('Full group');
    keyboardFocus(element('radio-b'));
    expect(openTooltip().textContent).toBe('Full group');
    element('radio-b').blur();
    expect(tooltip()).toBeNull();
  });

  it('treats only controls as what names the host, never a container titled by it', () => {
    // The section is no control, so its clipped title is a tab stop of its own.
    expect(element('section-title').getAttribute('tabindex')).toBe('0');
    keyboardFocus(element('section-field'));
    expect(tooltip()).toBeNull();
    keyboardFocus(element('section-title'));
    expect(openTooltip().textContent).toBe('Full title');
  });

  it('never describes the fields of a dialog with its title tooltip', () => {
    keyboardFocus(element('dialog-field'));
    expect(tooltip()).toBeNull();
    expect(element('dialog-field').hasAttribute('aria-describedby')).toBe(false);
  });

  it('counts text cut off at the bottom only when it wraps', () => {
    // Wrapping text taller than its box: a line clamp.
    expect(element('clamped').getAttribute('tabindex')).toBe('0');
    keyboardFocus(element('clamped'));
    expect(openTooltip().textContent).toBe('Full clamped');
    element('clamped').blur();
    // One line that fits: a tight line-height or a larger inline font only overflows the glyphs.
    expect(element('one-line').hasAttribute('tabindex')).toBe(false);
  });

  it('keeps the tab stop in step after a resize changed it', async () => {
    const resized = element('resized');
    expect(resized.getAttribute('tabindex')).toBe('0');
    // The container widens: the text fits, and the observer removes the tab stop.
    resized.setAttribute('data-scroll-width', '0');
    resize(resized);
    expect(resized.hasAttribute('tabindex')).toBe(false);
    // A longer text is clipped again at the same size, so no resize follows: the render does it.
    resized.setAttribute('data-scroll-width', '300');
    fixture.componentInstance.resizedOptions.set({ text: 'Fuller', onlyWhenTruncated: true });
    await fixture.whenStable();
    expect(resized.getAttribute('tabindex')).toBe('0');
  });

  it('finds a control that names the host once it renders later', async () => {
    const label = element('late-label');
    expect(label.getAttribute('tabindex')).toBe('0');
    fixture.componentInstance.lateControl.set(true);
    await fixture.whenStable();
    resize(label);
    expect(label.hasAttribute('tabindex')).toBe(false);
    keyboardFocus(element('late-control'));
    expect(openTooltip().textContent).toBe('Full late');
    // And lets go of it when it goes again.
    element('late-control').blur();
    fixture.componentInstance.lateControl.set(false);
    await fixture.whenStable();
    fixture.componentInstance.lateOptions.set({ text: 'Full later', onlyWhenTruncated: true });
    await fixture.whenStable();
    expect(label.getAttribute('tabindex')).toBe('0');
  });

  it('flips to the other side rather than cover the control its host names', () => {
    // jsdom has no layout: a 1000px viewport, the group above its label, a 100 × 20 tooltip.
    // Its rectangle is still scaled to 96% (an expressive tooltip opening): placing goes by the
    // layout size, so the tooltip above `clipped` still ends 6px above it.
    const rects: Record<string, [left: number, top: number, width: number, height: number]> = {
      'group-label': [50, 100, 100, 20],
      group: [50, 60, 200, 35],
      clipped: [50, 300, 100, 20],
    };
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (
      this: Element,
    ): DOMRect {
      const [left, top, width, height] = this.classList.contains('kawai-tooltip')
        ? [0, 0, 96, 19.2]
        : (rects[this.id] ?? [0, 0, 0, 0]);
      return {
        left: left,
        top: top,
        width: width,
        height: height,
        right: left + width,
        bottom: top + height,
      } as DOMRect;
    });
    for (const size of ['clientWidth', 'clientHeight'] as const) {
      vi.spyOn(Element.prototype, size, 'get').mockImplementation(function (this: Element): number {
        return this === document.documentElement ? 1000 : 0;
      });
    }
    for (const [size, tooltipSize] of [
      ['offsetWidth', 100],
      ['offsetHeight', 20],
    ] as const) {
      vi.spyOn(HTMLElement.prototype, size, 'get').mockImplementation(function (
        this: HTMLElement,
      ): number {
        return this.classList.contains('kawai-tooltip') ? tooltipSize : 0;
      });
    }

    // Preferred top (app level) would cover the group, so it opens below the label.
    keyboardFocus(element('radio-a'));
    expect(openTooltip().style.top).toBe('126px');
    element('radio-a').blur();

    // Also where the tooltip is wider than a label at the viewport's edge: it moves into view.
    rects['group-label'] = [0, 100, 60, 20];
    keyboardFocus(element('radio-a'));
    expect(openTooltip().style.top).toBe('126px');
    expect(openTooltip().style.left).toBe('6px');
    element('radio-a').blur();

    // With no control to avoid, the preferred side stays.
    keyboardFocus(element('clipped'));
    expect(openTooltip().style.top).toBe('274px');
  });

  it('closes on scroll, but not when a text box scrolls its own text', () => {
    const input = document.createElement('input');
    document.body.append(input);
    keyboardFocus(element('clipped'));
    input.dispatchEvent(new Event('scroll'));
    expect(openTooltip().textContent).toBe('Full text');
    document.dispatchEvent(new Event('scroll'));
    expect(document.querySelector('.kawai-tooltip')).toBeNull();
    input.remove();
  });

  it('makes static text a tab stop only while it is clipped', () => {
    expect(element('clipped').getAttribute('tabindex')).toBe('0');
    expect(element('fits').hasAttribute('tabindex')).toBe(false);
    // Text inside a control is reached through that control instead.
    expect(element('inner').hasAttribute('tabindex')).toBe(false);
    keyboardFocus(element('clipped'));
    expect(openTooltip().textContent).toBe('Full text');
  });

  it('follows text and defaults while open', async () => {
    hover(element('instant'));
    expect(openTooltip().textContent).toBe('First');
    fixture.componentInstance.text.set('Second');
    await fixture.whenStable();
    expect(openTooltip().textContent).toBe('Second');
    fixture.componentInstance.text.set('');
    await fixture.whenStable();
    expect(tooltip()).toBeNull();
  });

  it('has no axe violations, closed and open as a description', async () => {
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
    // The tooltip lives in <body>, outside the fixture, so the whole page is checked while open.
    keyboardFocus(element('plain'));
    expect(element('plain').getAttribute('aria-describedby')).toContain(openTooltip().id);
    await expectNoAxeViolations(document.body);
  });
});

/** Stands in for a library component: gives the tooltips in its template its `motion`. */
@Component({
  selector: 'kawai-test-styling-host',
  template: `
    <button id="inherits" type="button" kawaiTooltip="Inherits">Inherits</button>
    <button
      id="own"
      type="button"
      [kawaiTooltip]="{ text: 'Own', look: 'plain', motion: 'expressive' }"
    >
      Own
    </button>
  `,
  imports: [KawaiTooltipDirective],
  viewProviders: [{ provide: HOST_STYLING, useFactory: (): HostStyling => HOST_INPUTS }],
})
class StylingHostComponent {}

/** The stand-in component's `look` and `motion` inputs. */
const HOST_INPUTS = {
  look: signal<KawaiLook | undefined>(undefined),
  motion: signal<KawaiMotion | undefined>('none'),
};

describe('KawaiTooltipDirective in a component with look and motion inputs', () => {
  beforeAll(() => {
    vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  });

  afterAll(() => {
    vi.unstubAllGlobals();
  });

  it("takes the component's motion when set, after its own and before the tooltip chain", async () => {
    TestBed.configureTestingModule({
      providers: [provideKawaiDefaults({ tooltip: { motion: 'subtle' } })],
    });
    HOST_INPUTS.motion.set('none');
    const fixture = TestBed.createComponent(StylingHostComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;

    /** The motion classes of the tooltip that opens on keyboard focus of `id`. */
    const classes = (id: string): string[] => {
      const target = root.querySelector<HTMLElement>(`#${id}`);
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
      target?.focus();
      const open = document.body.querySelector('.kawai-tooltip');
      if (!open) {
        throw new Error(`no tooltip opened on #${id}`);
      }
      const motion = Array.from(open.classList).filter((name) => name.startsWith('kawai-motion-'));
      target?.blur();
      return motion;
    };
    expect(classes('inherits')).toEqual(['kawai-motion-none']);
    expect(classes('own')).toEqual(['kawai-motion-expressive']);

    // Left out on the component, the tooltip chain decides: `subtle` has no class.
    HOST_INPUTS.motion.set(undefined);
    await fixture.whenStable();
    expect(classes('inherits')).toEqual([]);
  });

  it("takes the component's look when set, after its own and before the tooltip chain", async () => {
    TestBed.configureTestingModule({
      providers: [provideKawaiDefaults({ look: 'plain', tooltip: { look: 'plain' } })],
    });
    HOST_INPUTS.look.set('glass');
    const fixture = TestBed.createComponent(StylingHostComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;

    /** The background of the tooltip that opens on keyboard focus of `id`. */
    const background = (id: string): string => {
      const target = root.querySelector<HTMLElement>(`#${id}`);
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
      target?.focus();
      const open = document.body.querySelector<HTMLElement>('.kawai-tooltip');
      const value = open?.style.getPropertyValue('--_kawai-tooltip-variant-background') ?? '';
      target?.blur();
      return value;
    };
    expect(background('inherits')).toBe('var(--kawai-sys-color-glass)');
    expect(background('own')).toBe('var(--kawai-sys-color-surface-raised)');

    HOST_INPUTS.look.set(undefined);
    await fixture.whenStable();
    expect(background('inherits')).toBe('var(--kawai-sys-color-surface-raised)');
  });
});
