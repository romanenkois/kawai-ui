import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../../../defaults/kawai-defaults';
import { KawaiButtonComponent } from '../../components/button/button.component';
import type { KawaiButtonVariant } from '../../components/button/button.model';
import { KawaiSwitchComponent } from '../../components/switch/switch.component';
import type { KawaiSwitchVariant } from '../../components/switch/switch.model';
import type { KawaiLookOptions } from './look.model';

/** Built on `glass`: one button variant changed, one added, the rest from `glass`. */
const NEON = {
  extends: 'glass',
  button: {
    'secondary-hollow': { color: 'lime' },
    laser: { extends: 'secondary-hollow', background: 'black' },
  },
} as const satisfies KawaiLookOptions;

/** Built on nothing: only the buttons it lists; everything else is as in `plain`. */
const SOLO = {
  button: { only: { color: 'teal' } },
} as const satisfies KawaiLookOptions;

declare module './look.model' {
  interface KawaiLookRegistry {
    neon: typeof NEON;
    solo: typeof SOLO;
  }
}

@Component({
  template: `
    <kawai-button id="laser" look="neon" variant="laser">Laser</kawai-button>
    <kawai-button id="changed" look="neon" variant="secondary-hollow">Changed</kawai-button>
    <kawai-button id="only" look="solo" variant="only">Only</kawai-button>
    <kawai-switch id="neon-switch" look="neon" label="Neon" />
    <kawai-switch id="solo-switch" look="solo" label="Solo" />
    <kawai-switch id="switch" label="Follows the defaults" />
    <kawai-switch id="plain-switch" look="plain" label="Plain" />
  `,
  imports: [KawaiButtonComponent, KawaiSwitchComponent],
})
class LooksComponent {}

@Component({
  template: `<kawai-button>Follows the defaults</kawai-button>`,
  imports: [KawaiButtonComponent],
})
class FollowingButtonComponent {}

describe('looks', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});
  let fixture: ComponentFixture<LooksComponent>;
  let warn: ReturnType<typeof vi.spyOn>;

  function value(params: { id: string; name: string }): string {
    const { id, name } = params;

    const host = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${id}`);
    if (!host) {
      throw new Error(`#${id} not rendered`);
    }

    return host.style.getPropertyValue(`--_${host.localName}-variant-${name}`);
  }

  beforeEach(async () => {
    warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    appDefaults.set({ looks: { neon: NEON, solo: SOLO }, button: { variant: 'secondary' } });
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults(appDefaults)] });
    fixture = TestBed.createComponent(LooksComponent);
    await fixture.whenStable();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("gives a look's own variants, and those of the look it extends", () => {
    expect(value({ id: 'laser', name: 'background' })).toBe('black');
    expect(value({ id: 'laser', name: 'color' })).toBe('lime'); // its `extends`, in the same look
    expect(value({ id: 'laser', name: 'backdrop-filter' })).toBe(
      'var(--kawai-sys-glass-backdrop-filter)',
    ); // glass, under both
    expect(value({ id: 'changed', name: 'color' })).toBe('lime');
    expect(value({ id: 'changed', name: 'background' })).toBe('var(--kawai-sys-color-glass)');
  });

  it('draws what a look leaves out as the look it extends, else as plain', () => {
    const plain = value({ id: 'plain-switch', name: 'track-background' });
    expect(value({ id: 'neon-switch', name: 'track-background' })).not.toBe(plain);
    expect(value({ id: 'neon-switch', name: 'track-backdrop-filter' })).toBe(
      'var(--kawai-sys-glass-backdrop-filter)',
    );
    expect(value({ id: 'solo-switch', name: 'track-background' })).toBe(plain);
    expect(value({ id: 'only', name: 'color' })).toBe('teal');
    expect(warn).not.toHaveBeenCalled();
  });

  it("follows the shared look key, live, a component's own key and the instance winning", async () => {
    const plain = value({ id: 'plain-switch', name: 'track-background' });
    const glass = value({ id: 'neon-switch', name: 'track-background' });
    expect(value({ id: 'switch', name: 'track-background' })).toBe(plain);

    appDefaults.update((config) => ({ ...config, look: 'glass' }));
    await fixture.whenStable();
    expect(value({ id: 'switch', name: 'track-background' })).toBe(glass);
    expect(value({ id: 'plain-switch', name: 'track-background' })).toBe(plain);

    appDefaults.update((config) => ({ ...config, switch: { look: 'plain' } }));
    await fixture.whenStable();
    expect(value({ id: 'switch', name: 'track-background' })).toBe(plain);
  });

  it('lets a level change one value of a built-in look', async () => {
    appDefaults.update((config) => ({
      ...config,
      looks: { ...config.looks, glass: { switch: { primary: { focusRingColor: 'navy' } } } },
    }));
    await fixture.whenStable();
    expect(value({ id: 'neon-switch', name: 'focus-ring-color' })).toBe('navy'); // `extends` glass
    expect(value({ id: 'plain-switch', name: 'focus-ring-color' })).not.toBe('navy');
  });

  it('warns about a look no level defines', async () => {
    appDefaults.set({ looks: { solo: SOLO } });
    await fixture.whenStable();
    expect(warn).toHaveBeenCalledWith(expect.stringContaining('look `neon` is not defined'));
    expect(value({ id: 'neon-switch', name: 'track-background' })).toBe(
      value({ id: 'plain-switch', name: 'track-background' }),
    );
  });

  it('warns about a variant only plain has, for a component the look lists', async () => {
    appDefaults.update((config) => ({ ...config, look: 'solo' }));
    await TestBed.createComponent(FollowingButtonComponent).whenStable();
    expect(warn).toHaveBeenCalledWith(
      expect.stringContaining('look `solo` has no variant `secondary`; using the one of `plain`'),
    );
  });
});

// Checked by the compiler, not at runtime: the test build fails when the types let more through.
describe('look types', () => {
  it('knows the variants of each look', () => {
    expectTypeOf<'laser'>().toExtend<KawaiButtonVariant<'neon'>>();
    expectTypeOf<'danger'>().toExtend<KawaiButtonVariant<'neon'>>(); // from glass
    expectTypeOf<KawaiButtonVariant<'solo'>>().toEqualTypeOf<'only'>();
    expectTypeOf<'laser'>().not.toExtend<KawaiButtonVariant<'glass'>>();
    expectTypeOf<'laser'>().not.toExtend<KawaiButtonVariant>(); // the app's look, `plain` here
    expectTypeOf<'primary'>().toExtend<KawaiSwitchVariant<'solo'>>(); // left out: as in plain
    expectTypeOf<'only'>().not.toExtend<KawaiSwitchVariant<'solo'>>();
  });

  it('rejects a misspelled value in a look', () => {
    const typo = {
      // @ts-expect-error -- `backgrond` is no value of a button variant
      button: { x: { backgrond: 'red' } },
    } as const satisfies KawaiLookOptions;
    expect(typo).toBeDefined();
  });

  it('rejects a misspelled `extends`, of a look and of a variant', () => {
    const look = {
      // @ts-expect-error -- no such look
      extends: 'glas',
    } as const satisfies KawaiLookOptions;
    const defaults: KawaiDefaultsConfig = {
      looks: {
        neon: { extends: 'glass', button: { laser: { extends: 'danger' } } }, // from glass
        // @ts-expect-error -- `plain` has no such variant
        plain: { button: { primary: { extends: 'laser' } } },
      },
    };
    expect([look, defaults]).toBeDefined();
  });
});
