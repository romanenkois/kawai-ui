import { TestBed } from '@angular/core/testing';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../defaults/kawai-defaults';
import { KawaiThemeSwitch, injectKawaiTheme } from './theme';

describe('injectKawaiTheme', () => {
  const root = document.documentElement;
  /** Calls the update at once, and finishes when `finish` is called. */
  let startViewTransition: ReturnType<typeof vi.fn>;
  let finish: () => void;
  let reducedMotion: boolean;

  function themeSwitch(config: KawaiDefaultsConfig = {}): KawaiThemeSwitch {
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults(config)] });
    return TestBed.runInInjectionContext(() => injectKawaiTheme());
  }

  beforeEach(() => {
    reducedMotion = false;
    startViewTransition = vi.fn((update: () => void) => {
      update();
      return {
        finished: new Promise<void>((resolve) => {
          finish = resolve;
        }),
      };
    });
    Object.defineProperty(document, 'startViewTransition', {
      configurable: true,
      value: startViewTransition,
    });
    Object.defineProperty(window, 'matchMedia', {
      configurable: true,
      value: (query: string): { matches: boolean } => ({
        matches: query.includes('reduce') && reducedMotion,
      }),
    });
  });

  afterEach(() => {
    Reflect.deleteProperty(document, 'startViewTransition');
    Reflect.deleteProperty(window, 'matchMedia');
    root.removeAttribute('kawai-theme');
    root.removeAttribute('class');
    root.removeAttribute('style');
  });

  it('sets the theme inside a view transition, marked on <html> while it runs', async () => {
    const done = themeSwitch().set('dark');

    expect(startViewTransition).toHaveBeenCalledOnce();
    expect(root.getAttribute('kawai-theme')).toBe('dark');
    expect(root.classList).toContain('kawai-theme-switching');
    expect(root.classList).not.toContain('kawai-theme-reveal');

    finish();
    await done;
    expect(root.classList).not.toContain('kawai-theme-switching');
  });

  it('sets it on the target element', async () => {
    const panel = document.createElement('section');

    const done = themeSwitch().set('light', { target: panel });
    finish();
    await done;

    expect(panel.getAttribute('kawai-theme')).toBe('light');
    expect(root.hasAttribute('kawai-theme')).toBe(false);
  });

  it('reveals from a point, reaching the farthest corner', async () => {
    const done = themeSwitch().set('dark', { from: { x: 0, y: 0 } });

    expect(root.classList).toContain('kawai-theme-reveal');
    expect(root.style.getPropertyValue('--_kawai-theme-reveal-x')).toBe('0px');
    expect(root.style.getPropertyValue('--_kawai-theme-reveal-radius')).toBe(
      `${Math.hypot(window.innerWidth, window.innerHeight)}px`,
    );

    finish();
    await done;
    expect(root.classList).not.toContain('kawai-theme-reveal');
    expect(root.style.getPropertyValue('--_kawai-theme-reveal-x')).toBe('');
  });

  it("leaves a later switch's classes alone when an earlier one ends", async () => {
    const theme = themeSwitch();
    const first = theme.set('dark', { from: { x: 0, y: 0 } });
    const finishFirst = finish;
    const second = theme.set('light', { from: { x: 0, y: 0 } });

    finishFirst();
    await first;
    expect(root.classList).toContain('kawai-theme-reveal');

    finish();
    await second;
    expect(root.classList).not.toContain('kawai-theme-switching');
  });

  it("switches at once with the shared motion key 'none'", async () => {
    await themeSwitch({ motion: 'none' }).set('dark');

    expect(startViewTransition).not.toHaveBeenCalled();
    expect(root.getAttribute('kawai-theme')).toBe('dark');
    expect(root.classList).not.toContain('kawai-theme-switching');
  });

  it('switches at once under reduced motion', async () => {
    reducedMotion = true;

    await themeSwitch().set('dark');

    expect(startViewTransition).not.toHaveBeenCalled();
    expect(root.getAttribute('kawai-theme')).toBe('dark');
  });

  it('switches at once without view transitions', async () => {
    Reflect.deleteProperty(document, 'startViewTransition');

    await themeSwitch().set('auto');

    expect(root.getAttribute('kawai-theme')).toBe('auto');
  });
});
