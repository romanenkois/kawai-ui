import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../../../defaults/kawai-defaults';
import { expectNoAxeViolations } from '../../../testing/axe';
import { SpinnerComponent } from './spinner.component';
import { SpinnerVariant } from './spinner.model';

/** An app's own spinner drawing. */
@Component({
  selector: 'kawai-test-logo-spinner',
  template: `<span class="logo">logo</span>`,
})
class LogoSpinnerComponent {}

@Component({
  imports: [SpinnerComponent],
  providers: [provideKawaiDefaults({ spinner: { track: true } })],
  template: `
    <kawai-spinner id="plain" />
    <kawai-spinner id="named" [aria-label]="name()" />
    <kawai-spinner id="static" aria-label="Loading results" />
    <kawai-spinner id="own" [variant]="variant()" [track]="false" />
    <kawai-spinner id="attr-track" variant="arc" track />
  `,
})
class HostComponent {
  readonly name = signal<string>('Loading results');
  readonly variant = signal<SpinnerVariant>('comet');
}

describe('SpinnerComponent', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});
  let fixture: ComponentFixture<HostComponent>;

  function spinner(id: string): HTMLElement {
    const element = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${id}`);
    if (!element) throw new Error(`#${id} not rendered`);
    return element;
  }

  beforeEach(async () => {
    appDefaults.set({ spinner: { variant: 'breathing', track: false } });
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
    expect(spinner('plain').querySelector('svg.track')).not.toBeNull(); // local beats app
  });

  it('lets instance inputs win, a static attribute included', () => {
    expect(spinner('own').classList).toContain('comet');
    expect(spinner('own').classList).not.toContain('breathing');
    expect(spinner('own').querySelector('svg.track')).toBeNull();
    expect(spinner('attr-track').classList).not.toContain('breathing'); // `arc`
    expect(spinner('attr-track').querySelector('svg.track')).not.toBeNull();
  });

  it('follows a signal default live', async () => {
    appDefaults.set({});
    await fixture.whenStable();
    expect(spinner('plain').classList).not.toContain('breathing'); // library default: arc
  });

  it('draws an app component instead of the built-in arc, set at any level', async () => {
    fixture.componentInstance.variant.set(LogoSpinnerComponent);
    await fixture.whenStable();
    const custom = spinner('own').querySelector('.custom');
    expect(custom?.getAttribute('aria-hidden')).toBe('true');
    expect(custom?.querySelector('kawai-test-logo-spinner .logo')).not.toBeNull();
    expect(spinner('own').querySelector('svg')).toBeNull();
    expect(spinner('own').classList).not.toContain('comet');

    appDefaults.set({ spinner: { variant: LogoSpinnerComponent } });
    await fixture.whenStable();
    expect(spinner('plain').querySelector('kawai-test-logo-spinner')).not.toBeNull();
    expect(spinner('plain').querySelector('svg')).toBeNull(); // the local track is ignored
  });

  it('has no axe violations', async () => {
    fixture.componentInstance.variant.set(LogoSpinnerComponent);
    await fixture.whenStable();
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });
});
