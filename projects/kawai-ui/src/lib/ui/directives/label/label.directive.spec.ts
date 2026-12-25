import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../../../defaults/kawai-defaults';
import { expectNoAxeViolations } from '../../../testing/axe';
import { KawaiButtonComponent } from '../../components/button/button.component';
import { KawaiNumberStepperComponent } from '../../components/number-stepper/number-stepper.component';
import { KawaiProgressBarComponent } from '../../components/progress-bar/progress-bar.component';
import { KawaiRangeSliderComponent } from '../../components/range-slider/range-slider.component';
import { KawaiSegmentedControlComponent } from '../../components/segmented-control/segmented-control.component';
import { KawaiSliderComponent } from '../../components/slider/slider.component';
import { KawaiSwitchComponent } from '../../components/switch/switch.component';
import { KAWAI_LABEL_DEFAULTS } from './label.constant';
import { KawaiLabelDirective } from './label.directive';
import { resolveHeadingChain, resolveLabelChain } from './label.util';

/**
 * A local level under the app level. jsdom has no layout, so `data-scroll-width` stands in for
 * a clipped element: its `scrollWidth` is that number while `clientWidth` stays 0.
 */
@Component({
  template: `
    <label id="plain" for="email" data-scroll-width="200" [kawaiLabel]="text()"></label>
    <input id="email" />

    <span id="own" [kawaiLabel]="{ text: 'Range', align: 'center', truncate: true }"></span>
    <span id="fits" kawaiLabel="Short"></span>
    <span id="silent" data-scroll-width="200" [kawaiLabel]="{ text: 'Quiet', tooltip: null }">
    </span>
  `,
  imports: [KawaiLabelDirective],
  providers: [provideKawaiDefaults({ label: { tooltip: { position: 'top' } } })],
})
class HostComponent {
  readonly text = signal<string>('Email address');
}

describe('KawaiLabelDirective', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});
  let fixture: ComponentFixture<HostComponent>;

  function label(id: string): HTMLElement {
    const element = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${id}`);
    if (!element) {
      throw new Error(`#${id} not rendered`);
    }
    return element;
  }
  function tooltip(): HTMLElement | null {
    return document.body.querySelector<HTMLElement>('.kawai-tooltip');
  }
  function hover(target: HTMLElement): void {
    target.dispatchEvent(new MouseEvent('mouseenter'));
  }

  beforeEach(async () => {
    vi.spyOn(Element.prototype, 'scrollWidth', 'get').mockImplementation(function (
      this: Element,
    ): number {
      return Number(this.getAttribute('data-scroll-width') ?? 0);
    });
    appDefaults.set({ label: { align: 'end', truncate: false }, tooltip: { showDelay: 0 } });
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults(appDefaults)] });
    fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
  });

  afterEach(() => {
    label('plain').dispatchEvent(new FocusEvent('focusout'));
    vi.restoreAllMocks();
  });

  it('writes the text and follows it', async () => {
    expect(label('plain').textContent).toBe('Email address');
    fixture.componentInstance.text.set('Email');
    await fixture.whenStable();
    expect(label('plain').textContent).toBe('Email');
  });

  it('takes options from the shared label key at the app level', () => {
    expect(label('plain').style.textAlign).toBe('end');
    expect(label('plain').classList).not.toContain('kawai-label-truncate');
  });

  it('lets instance options win', () => {
    expect(label('own').style.textAlign).toBe('center');
    expect(label('own').classList).toContain('kawai-label-truncate');
  });

  it('follows a signal default live', async () => {
    appDefaults.set({ tooltip: { showDelay: 0 } });
    await fixture.whenStable();
    expect(label('plain').style.textAlign).toBe('start'); // library default
    expect(label('plain').classList).toContain('kawai-label-truncate');
  });

  it('shows the full text in a tooltip only while truncated and clipped', async () => {
    hover(label('plain'));
    expect(tooltip()).toBeNull(); // app level: truncate off

    appDefaults.set({ tooltip: { showDelay: 0 } });
    await fixture.whenStable();
    hover(label('fits'));
    expect(tooltip()).toBeNull(); // not clipped
    hover(label('plain'));
    expect(tooltip()?.textContent).toBe('Email address');
  });

  it('opens the tooltip while the labelled control has keyboard focus', async () => {
    appDefaults.set({});
    await fixture.whenStable();
    const field = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('#email');
    if (!field) {
      throw new Error('#email not rendered');
    }
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    field.focus();
    expect(tooltip()?.textContent).toBe('Email address');
    field.blur();
    expect(tooltip()).toBeNull();
  });

  it('shows no tooltip when the label turns it off', async () => {
    appDefaults.set({ tooltip: { showDelay: 0 } });
    await fixture.whenStable();
    hover(label('silent'));
    expect(tooltip()).toBeNull();
  });

  it('has no axe violations', async () => {
    await expectNoAxeViolations(fixture.nativeElement as HTMLElement);
  });
});

describe('resolveLabelChain', () => {
  it('turns the tooltip off for a hidden label, but not for a heading', () => {
    const levels = [{ label: { position: 'hidden' as const } }];
    const none = (): undefined => undefined;
    expect(
      resolveLabelChain({ levels: levels, own: none, input: 'A', defaults: KAWAI_LABEL_DEFAULTS })
        .tooltip,
    ).toBeNull();
    expect(
      resolveHeadingChain({ levels: levels, own: none, input: 'A', defaults: KAWAI_LABEL_DEFAULTS })
        .tooltip,
    ).toEqual({});
  });
});

/**
 * Every control with a label beside it, under an app level that hides labels: each binds the
 * hidden class on its own label element, and lays `border` out as `top` (only the text field and
 * the select draw a border label; their own specs cover it).
 */
@Component({
  template: `
    <kawai-button id="button-hidden" label="Hidden">Go</kawai-button>
    <kawai-button id="button-border" [label]="{ text: 'Border', position: 'border' }">
      Go
    </kawai-button>
    <kawai-number-stepper id="number-stepper-hidden" label="Hidden" />
    <kawai-number-stepper
      id="number-stepper-border"
      [label]="{ text: 'Border', position: 'border' }"
    />
    <kawai-progress-bar id="progress-bar-hidden" label="Hidden" [value]="40" />
    <kawai-progress-bar
      id="progress-bar-border"
      [label]="{ text: 'Border', position: 'border' }"
      [value]="40"
    />
    <kawai-range-slider id="range-slider-hidden" label="Hidden" />
    <kawai-range-slider id="range-slider-border" [label]="{ text: 'Border', position: 'border' }" />
    <kawai-segmented-control id="segmented-control-hidden" label="Hidden" [options]="[]" />
    <kawai-segmented-control
      id="segmented-control-border"
      [label]="{ text: 'Border', position: 'border' }"
      [options]="[]"
    />
    <kawai-slider id="slider-hidden" label="Hidden" />
    <kawai-slider id="slider-border" [label]="{ text: 'Border', position: 'border' }" />
    <kawai-switch id="switch-hidden" label="Hidden" />
    <kawai-switch id="switch-border" [label]="{ text: 'Border', position: 'border' }" />
  `,
  imports: [
    KawaiButtonComponent,
    KawaiNumberStepperComponent,
    KawaiProgressBarComponent,
    KawaiRangeSliderComponent,
    KawaiSegmentedControlComponent,
    KawaiSliderComponent,
    KawaiSwitchComponent,
  ],
  providers: [provideKawaiDefaults({ label: { position: 'hidden' } })],
})
class PositionsComponent {}

describe('label positions in every control', () => {
  const controls = [
    'button',
    'number-stepper',
    'progress-bar',
    'range-slider',
    'segmented-control',
    'slider',
    'switch',
  ];

  it('hides the label but keeps its name, and treats border as top', async () => {
    const fixture = TestBed.createComponent(PositionsComponent);
    await fixture.whenStable();
    const root = fixture.nativeElement as HTMLElement;

    for (const control of controls) {
      const hidden = root.querySelector(`#${control}-hidden .label`);
      expect(hidden?.classList, control).toContain('kawai-label-hidden');
      expect(hidden?.textContent, control).toBe('Hidden');

      const border = root.querySelector(`#${control}-border .label`);
      expect(border?.classList, control).not.toContain('kawai-label-hidden');

      for (const id of [`${control}-hidden`, `${control}-border`]) {
        expect(root.querySelector(`#${id}`)?.classList, id).not.toContain('label-start');
      }
    }
    await expectNoAxeViolations(root);
  });
});
