import { Component, ErrorHandler, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../../defaults/kawai-defaults';
import { KawaiButtonComponent } from '../../ui/components/button/button.component';
import { KawaiSwitchComponent } from '../../ui/components/switch/switch.component';
import type {
  KawaiHapticKind,
  KawaiHapticMap,
  KawaiHaptics,
} from '../../ui/shared/haptics/haptics.model';
import { HAPTIC_PLAYER } from './haptics';

/** What the page's own level says; the app's is in the suite. */
const page = signal<KawaiDefaultsConfig>({});

@Component({
  template: `
    <kawai-switch
      label="Sound"
      [haptics]="haptics()"
      (valueChange)="log.push($event ? 'set on' : 'set off')"
    />
    <kawai-button (clicked)="log.push('clicked')">Save</kawai-button>
  `,
  imports: [KawaiSwitchComponent, KawaiButtonComponent],
  providers: [provideKawaiDefaults(page)],
})
class HostComponent {
  readonly haptics = signal<KawaiHaptics | undefined>(undefined);
  readonly log: string[] = [];
}

describe('haptics', () => {
  const app = signal<KawaiDefaultsConfig>({});

  let vibrate: ReturnType<typeof vi.fn>;
  let now: number;
  let fixture: ComponentFixture<HostComponent>;

  /** Toggles the switch on and off, a second apart, and returns how long each vibrated. */
  function toggleTwice(): number[] {
    vibrate.mockClear();
    const input = (fixture.nativeElement as HTMLElement).querySelector('input');
    input?.click();
    now += 1000;
    input?.click();
    now += 1000;
    return vibrate.mock.calls.map(([length]) => length as number);
  }
  function pressButton(): void {
    (fixture.nativeElement as HTMLElement).querySelector('button')?.click();
  }

  beforeEach(async () => {
    now = 1000;
    vi.spyOn(performance, 'now').mockImplementation(() => now);
    vibrate = vi.fn(() => true);
    Object.defineProperty(navigator, 'vibrate', { configurable: true, value: vibrate });

    app.set({});
    page.set({});
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults(app)] });
    fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
  });

  afterEach(() => {
    Reflect.deleteProperty(navigator, 'vibrate');
    vi.restoreAllMocks();
  });

  describe('levels', () => {
    it('is off by default', () => {
      expect(toggleTwice()).toEqual([]);
    });

    it('vibrates 24 ms for every kind with true, live with a signal', () => {
      app.set({ haptics: true });
      expect(toggleTwice()).toEqual([24, 24]);
      app.set({ haptics: false });
      expect(toggleTwice()).toEqual([]);
    });

    it('takes a length per kind, the kinds left out keeping what a farther level says', () => {
      app.set({ haptics: { on: 50 } });
      expect(toggleTwice()).toEqual([50, 24]);
      page.set({ haptics: { off: 10 } });
      expect(toggleTwice()).toEqual([50, 10]);
      page.set({ haptics: { off: undefined } });
      expect(toggleTwice()).toEqual([50, 24]);
    });

    it('calls a function for every kind, and an object changes only the kinds it names', () => {
      const played: KawaiHapticKind[] = [];
      app.set({ haptics: (kind) => played.push(kind) });
      expect(toggleTwice()).toEqual([]);
      expect(played).toEqual(['on', 'off']);

      page.set({ haptics: { on: 50 } });
      expect(toggleTwice()).toEqual([50]);
      expect(played).toEqual(['on', 'off', 'off']);
    });

    it('lets a nearer function replace everything farther levels play', () => {
      const played: KawaiHapticKind[] = [];
      app.set({ haptics: { on: 50, off: 10 } });
      page.set({ haptics: (kind) => played.push(kind) });
      expect(toggleTwice()).toEqual([]);
      expect(played).toEqual(['on', 'off']);
    });

    it('takes a function for one kind', () => {
      const on = vi.fn();
      app.set({ haptics: { on: on } });
      expect(toggleTwice()).toEqual([24]);
      expect(on.mock.calls).toEqual([['on']]);
    });

    it("keeps the app's own haptics for a control switched on where the page is off", async () => {
      const played: KawaiHapticKind[] = [];
      app.set({ haptics: (kind) => played.push(kind) });
      page.set({ haptics: false });
      toggleTwice();
      expect(played).toEqual([]);

      fixture.componentInstance.haptics.set(true);
      await fixture.whenStable();
      expect(toggleTwice()).toEqual([]);
      expect(played).toEqual(['on', 'off']);
    });

    it("lets a component's own key beat the shared one at any level, and the input both", async () => {
      app.set({ switch: { haptics: false } });
      page.set({ haptics: true });
      expect(toggleTwice()).toEqual([]);
      pressButton();
      expect(vibrate).toHaveBeenCalledTimes(1);
      now += 1000;

      fixture.componentInstance.haptics.set({ on: 40 });
      await fixture.whenStable();
      expect(toggleTwice()).toEqual([40, 24]);
      fixture.componentInstance.haptics.set(false);
      await fixture.whenStable();
      expect(toggleTwice()).toEqual([]);
    });
  });

  describe('playing', () => {
    it('comes after the value is set and the outputs have fired', () => {
      const { log } = fixture.componentInstance;
      app.set({ haptics: (kind) => log.push(kind) });
      toggleTwice();
      pressButton();
      expect(log).toEqual(['set on', 'on', 'set off', 'off', 'clicked', 'press']);
    });

    it("hands what a function throws to Angular's ErrorHandler, and keeps the change", () => {
      const handleError = vi
        .spyOn(TestBed.inject(ErrorHandler), 'handleError')
        .mockReturnValue(undefined);
      const error = new Error('no motor');
      const fail = (): void => {
        throw error;
      };
      app.set({ haptics: fail });
      toggleTwice();
      expect(handleError.mock.calls).toEqual([[error], [error]]);
      expect(fixture.componentInstance.log).toEqual(['set on', 'set off']);

      // Also where no Angular listener would catch it, such as a dropdown's click outside.
      TestBed.inject(HAPTIC_PLAYER).play({ kind: 'close', haptic: fail });
      expect(handleError).toHaveBeenCalledTimes(3);
    });

    it('does nothing where the browser cannot vibrate', () => {
      Reflect.deleteProperty(navigator, 'vibrate');
      app.set({ haptics: true });
      toggleTwice();
      expect(vibrate).not.toHaveBeenCalled();
      expect(fixture.componentInstance.log).toEqual(['set on', 'set off']);
    });
  });

  describe('rate limit', () => {
    function play(params: { kind: KawaiHapticKind; haptics?: KawaiHapticMap }): void {
      const { kind, haptics = {} } = params;
      TestBed.inject(HAPTIC_PLAYER).play({ kind: kind, haptic: haptics[kind] ?? 24 });
    }

    it('drops what comes less than 30 ms after the last one, for the whole page', () => {
      app.set({ haptics: true });
      pressButton();
      now += 29;
      play({ kind: 'step' });
      expect(vibrate).toHaveBeenCalledTimes(1);
      now += 1;
      play({ kind: 'step' });
      expect(vibrate).toHaveBeenCalledTimes(2);
    });

    it('counts functions too', () => {
      const step = vi.fn();
      play({ kind: 'step', haptics: { step: step } });
      play({ kind: 'step', haptics: { step: step } });
      play({ kind: 'step' });
      expect(step).toHaveBeenCalledTimes(1);
      expect(vibrate).not.toHaveBeenCalled();
    });

    it('never drops a limit', () => {
      play({ kind: 'step' });
      play({ kind: 'limit' });
      expect(vibrate).toHaveBeenCalledTimes(2);
    });

    it('makes no call for 0, and lets the next one play', () => {
      play({ kind: 'press', haptics: { press: 0 } });
      expect(vibrate).not.toHaveBeenCalled();
      play({ kind: 'open' });
      expect(vibrate).toHaveBeenCalledTimes(1);
    });
  });
});
