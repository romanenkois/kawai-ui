import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { expectNoAxeViolations } from '../../../testing/axe';
import { SpinnerComponent } from './spinner.component';

@Component({
  imports: [SpinnerComponent],
  template: `
    <kawai-spinner id="plain" />
    <kawai-spinner id="named" [label]="label()" />
  `,
})
class HostComponent {
  readonly label = signal<string>('Loading results');
}

describe('SpinnerComponent', () => {
  let fixture: ComponentFixture<HostComponent>;

  function spinner(id: string): HTMLElement {
    const element = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${id}`);
    if (!element) throw new Error(`#${id} not rendered`);
    return element;
  }

  beforeEach(async () => {
    fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
  });

  it('is hidden from screen readers without a label', () => {
    expect(spinner('plain').getAttribute('aria-hidden')).toBe('true');
    expect(spinner('plain').hasAttribute('role')).toBe(false);
  });

  it('is a named progressbar with a label, and follows it', async () => {
    expect(spinner('named').getAttribute('role')).toBe('progressbar');
    expect(spinner('named').getAttribute('aria-label')).toBe('Loading results');
    expect(spinner('named').hasAttribute('aria-hidden')).toBe(false);

    fixture.componentInstance.label.set('  ');
    await fixture.whenStable();
    expect(spinner('named').getAttribute('aria-hidden')).toBe('true'); // blank is no label
  });

  it('has no axe violations', async () => {
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });
});
