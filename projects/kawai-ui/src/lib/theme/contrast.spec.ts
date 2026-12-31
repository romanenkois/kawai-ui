import { TestBed } from '@angular/core/testing';

import { provideKawaiDefaults } from '../defaults/kawai-defaults';
import { injectKawaiContrast } from './contrast';

// How a switch shows is tested with `injectKawaiTheme()`, which shares it.
describe('injectKawaiContrast', () => {
  const root = document.documentElement;

  beforeEach(() => {
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults({ motion: 'none' })] });
  });

  afterEach(() => {
    root.removeAttribute('kawai-contrast');
  });

  it('sets the contrast on <html>, leaving the theme alone', async () => {
    const contrast = TestBed.runInInjectionContext(() => injectKawaiContrast());

    await contrast.set('strong');
    expect(root.getAttribute('kawai-contrast')).toBe('strong');
    expect(root.hasAttribute('kawai-theme')).toBe(false);

    await contrast.set('auto');
    expect(root.getAttribute('kawai-contrast')).toBe('auto');
  });

  it('sets it on the target element', async () => {
    const panel = document.createElement('section');

    await TestBed.runInInjectionContext(() => injectKawaiContrast()).set('strong', {
      target: panel,
    });

    expect(panel.getAttribute('kawai-contrast')).toBe('strong');
    expect(root.hasAttribute('kawai-contrast')).toBe(false);
  });
});
