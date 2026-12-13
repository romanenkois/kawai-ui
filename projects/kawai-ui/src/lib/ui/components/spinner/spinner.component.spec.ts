import { Component, inject, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../../../defaults/kawai-defaults';
import { expectNoAxeViolations } from '../../../testing/axe';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import { KAWAI_SPINNER_MOTION, KawaiSpinnerComponent } from './spinner.component';
import { KawaiSpinnerBuiltInShape, KawaiSpinnerShape } from './spinner.model';

/** An app's own spinner drawing. */
@Component({
  selector: 'kawai-test-logo-spinner',
  template: `<span class="logo">logo</span>`,
})
class LogoSpinnerComponent {}

/** An app's own spinner that wraps the library one: it must not draw itself forever. */
@Component({
  selector: 'kawai-test-wrapping-spinner',
  template: `
    <kawai-spinner class="inner" />
    <kawai-spinner class="inner-own" shape="breathing" />
  `,
  imports: [KawaiSpinnerComponent],
})
class WrappingSpinnerComponent {}

/** App level `breathing`, then two local levels: `comet`, and nearer the wrapping component. */
@Component({
  template: `<kawai-spinner id="wrapping" />`,
  imports: [KawaiSpinnerComponent],
  providers: [
    provideKawaiDefaults({ spinner: { shape: 'comet' } }),
    provideKawaiDefaults({ spinner: { shape: WrappingSpinnerComponent } }),
  ],
})
class WrappingHostComponent {}

@Component({
  template: `
    <kawai-spinner id="plain" />
    <kawai-spinner id="named" [aria-label]="name()" />
    <kawai-spinner id="static" aria-label="Loading results" />
    <kawai-spinner id="own" [shape]="shape()" [ghost]="false" />
    <kawai-spinner id="attr-ghost" shape="arc" ghost />
  `,
  imports: [KawaiSpinnerComponent],
  providers: [provideKawaiDefaults({ spinner: { ghost: true } })],
})
class HostComponent {
  readonly name = signal<string>('Loading results');
  readonly shape = signal<KawaiSpinnerShape>('comet');
}

describe('KawaiSpinnerComponent', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});
  let fixture: ComponentFixture<HostComponent>;

  function spinner(id: string): HTMLElement {
    const element = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${id}`);
    if (!element) {
      throw new Error(`#${id} not rendered`);
    }
    return element;
  }

  beforeEach(async () => {
    appDefaults.set({ spinner: { shape: 'breathing', ghost: false } });
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults(appDefaults)] });
    fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
  });

  it('is hidden from screen readers without an aria-label', () => {
    expect(spinner('plain').getAttribute('aria-hidden')).toBe('true');
    expect(spinner('plain').hasAttribute('role')).toBe(false);
  });

  it('is a named progressbar with an aria-label, and follows it', async () => {
    expect(spinner('named').getAttribute('role')).toBe('progressbar');
    expect(spinner('named').getAttribute('aria-label')).toBe('Loading results');
    expect(spinner('named').hasAttribute('aria-hidden')).toBe(false);
    expect(spinner('static').getAttribute('role')).toBe('progressbar');

    fixture.componentInstance.name.set('  ');
    await fixture.whenStable();
    expect(spinner('named').getAttribute('aria-hidden')).toBe('true'); // blank is no label
  });

  it('merges app and local levels', () => {
    expect(spinner('plain').classList).toContain('breathing'); // app level
    expect(spinner('plain').querySelector('svg.ghost')).not.toBeNull(); // local beats app
  });

  it('lets instance inputs win, a static attribute included', () => {
    expect(spinner('own').classList).toContain('comet');
    expect(spinner('own').classList).not.toContain('breathing');
    expect(spinner('own').querySelector('.ghost')).toBeNull();
    expect(spinner('attr-ghost').classList).not.toContain('breathing'); // `arc`
    expect(spinner('attr-ghost').querySelector('svg.ghost')).not.toBeNull();
  });

  it('follows a signal default live', async () => {
    appDefaults.set({});
    await fixture.whenStable();
    expect(spinner('plain').classList).not.toContain('breathing'); // library default: arc
  });

  it('draws an app component instead of the built-in arc, set at any level', async () => {
    fixture.componentInstance.shape.set(LogoSpinnerComponent);
    await fixture.whenStable();
    const custom = spinner('own').querySelector('.custom');
    expect(custom?.getAttribute('aria-hidden')).toBe('true');
    expect(custom?.querySelector('kawai-test-logo-spinner .logo')).not.toBeNull();
    expect(spinner('own').querySelector('svg')).toBeNull();
    expect(spinner('own').classList).not.toContain('comet');

    appDefaults.set({ spinner: { shape: LogoSpinnerComponent } });
    await fixture.whenStable();
    expect(spinner('plain').querySelector('kawai-test-logo-spinner')).not.toBeNull();
    expect(spinner('plain').querySelector('svg')).toBeNull(); // the local ghost is ignored
  });

  it('inside an app component, takes the nearest built-in style instead of the app component', async () => {
    const wrapping = TestBed.createComponent(WrappingHostComponent);
    await wrapping.whenStable();
    const outer = (wrapping.nativeElement as HTMLElement).querySelector('#wrapping');
    const inner = outer?.querySelector<HTMLElement>('kawai-test-wrapping-spinner .inner');
    expect(inner?.classList).toContain('comet'); // the local `comet`, not the nearer component
    expect(inner?.querySelector('kawai-test-wrapping-spinner')).toBeNull();
    expect(outer?.querySelector('.inner-own')?.classList).toContain('breathing'); // instance wins
  });

  it('inside an app component, falls back to arc when no built-in style is set above', async () => {
    appDefaults.set({ spinner: { shape: WrappingSpinnerComponent } });
    await fixture.whenStable();
    const inner = spinner('plain').querySelector<HTMLElement>('kawai-test-wrapping-spinner .inner');
    if (!inner) {
      throw new Error('the inner spinner not rendered');
    }
    expect(inner.classList).not.toContain('comet');
    expect(inner.classList).not.toContain('breathing');
    expect(inner.querySelector('svg.arc')).not.toBeNull();
    expect(inner.querySelector('svg.ghost')).not.toBeNull(); // ghost still follows the chain
  });

  it('draws each built-in shape, with a faint copy of it as the ghost', async () => {
    const shapes: [KawaiSpinnerBuiltInShape, string, string][] = [
      ['dual', 'svg.dual circle', 'svg.ring.ghost'],
      ['orbit', 'svg.orbit circle', 'svg.ring.ghost'],
      ['pulse', 'svg.pulse circle', 'svg.ring.ghost'],
      ['ripple', 'svg.ripple circle:nth-child(2)', 'svg.ring.ghost'],
      [
        'segments',
        'svg.segments:not(.ghost) line:nth-child(8)',
        'svg.segments.ghost line:nth-child(8)',
      ],
      ['dots', '.dots:not(.ghost) > span:nth-child(3)', '.dots.ghost > span:nth-child(3)'],
      ['bars', '.bars:not(.ghost) > span:nth-child(3)', '.bars.ghost > span:nth-child(3)'],
      ['grid', '.cells:not(.ghost) > span:nth-child(9)', '.cells.ghost > span:nth-child(9)'],
    ];
    for (const [shape, drawn, ghost] of shapes) {
      fixture.componentInstance.shape.set(shape);
      await fixture.whenStable();
      expect(spinner('own').querySelector(drawn), shape).not.toBeNull();
      expect(spinner('own').querySelector('svg.arc'), shape).toBeNull();
      expect(spinner('own').querySelector('.ghost'), shape).toBeNull(); // `[ghost]="false"`
      appDefaults.set({ spinner: { shape: shape } });
      await fixture.whenStable();
      expect(spinner('plain').querySelector(ghost), shape).not.toBeNull(); // local ghost
    }
  });

  it('has no axe violations', async () => {
    fixture.componentInstance.shape.set(LogoSpinnerComponent);
    await fixture.whenStable();
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });
});

/** An app's own spinner drawing that shows the motion level it is given. */
@Component({
  selector: 'kawai-test-motion-spinner',
  template: `<span class="motion">{{ motion() }}</span>`,
})
class MotionSpinnerComponent {
  protected readonly motion = inject(KAWAI_SPINNER_MOTION);
}

@Component({
  template: `
    <kawai-spinner id="own" [shape]="shape" [motion]="motion()" />
    <kawai-spinner id="shared" [shape]="shape" />
  `,
  imports: [KawaiSpinnerComponent],
  providers: [provideKawaiDefaults({ motion: 'expressive' })],
})
class MotionHostComponent {
  readonly shape = MotionSpinnerComponent;
  readonly motion = signal<KawaiMotion>('none');
}

describe('KawaiSpinnerComponent motion', () => {
  it("hands its motion to an app component's shape, live", async () => {
    const fixture = TestBed.createComponent(MotionHostComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;
    const motion = (id: string): string | undefined =>
      root.querySelector(`#${id} .motion`)?.textContent.trim();

    expect(motion('own')).toBe('none');
    expect(motion('shared')).toBe('expressive');

    fixture.componentInstance.motion.set('subtle');
    await fixture.whenStable();
    expect(motion('own')).toBe('subtle');
  });
});
