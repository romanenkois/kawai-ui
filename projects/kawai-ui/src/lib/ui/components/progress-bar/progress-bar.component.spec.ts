import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../../../defaults/kawai-defaults';
import { expectNoAxeViolations } from '../../../testing/axe';
import { ProgressBarCheckpointDirective } from './progress-bar-templates.directive';
import { ProgressBarComponent } from './progress-bar.component';
import {
  ProgressBarAnnounceOptions,
  ProgressBarCheckpoint,
  ProgressBarCheckpointShape,
  ProgressBarCheckpointStyle,
  ProgressBarStatus,
} from './progress-bar.model';
import { crossesMilestone, trackSegments } from './progress-bar.util';

function find(root: HTMLElement, selector: string): HTMLElement {
  const element = root.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`${selector} not rendered`);
  return element;
}

/** The value or status text shown beside the bar, without the hidden texts that keep its space. */
function shownText(root: HTMLElement): string {
  return find(root, '.display-value').textContent.trim();
}

/**
 * A local level under the app level, plus instances with and without options. The local level
 * also sets the shared `label` key, which every component key beats.
 */
@Component({
  imports: [ProgressBarComponent],
  providers: [
    provideKawaiDefaults({
      label: { align: 'center', truncate: true },
      progressBar: { label: { truncate: false }, statusLabels: { error: 'Fehler' } },
    }),
  ],
  template: `
    <kawai-progress-bar id="plain" label="Generating" [value]="40" />
    <kawai-progress-bar
      id="own"
      [label]="{ text: 'Loading', align: 'center', position: 'start' }"
      [value]="2"
      [max]="8"
      [format]="format"
      [display]="{ align: 'start' }"
      [statusLabels]="{ success: 'Fertig' }"
      endMark="false"
    />
  `,
})
class DefaultsHostComponent {
  readonly format = (value: number, _min: number, max: number): string => `${value} of ${max}`;
}

describe('ProgressBarComponent defaults', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});
  let fixture: ComponentFixture<DefaultsHostComponent>;

  function bar(id: string): HTMLElement {
    return find(fixture.nativeElement as HTMLElement, `#${id}`);
  }
  function label(id: string): HTMLElement {
    return find(bar(id), '.label');
  }
  function spaces(id: string): string[] {
    return Array.from(bar(id).querySelectorAll('.display-space')).map((space) =>
      space.textContent.trim(),
    );
  }

  beforeEach(async () => {
    appDefaults.set({
      progressBar: {
        label: { align: 'end' },
        display: { position: 'top' },
        endMark: true,
        format: (value) => `${value} points`,
      },
    });
    TestBed.configureTestingModule({ providers: [provideKawaiDefaults(appDefaults)] });
    fixture = TestBed.createComponent(DefaultsHostComponent);
    await fixture.whenStable();
  });

  it('merges app and local levels', () => {
    expect(label('plain').style.textAlign).toBe('end'); // app level
    expect(label('plain').classList).not.toContain('kawai-label-truncate'); // local level
    expect(find(bar('plain'), '.body').dataset['display']).toBe('top');
    expect(shownText(bar('plain'))).toBe('40 points');
    expect(bar('plain').querySelector('.end-mark')).not.toBeNull();
    expect(spaces('plain')).toEqual(['0 points', '100 points', 'Done', 'Fehler']);
  });

  it('lets instance inputs win, field by field', () => {
    expect(label('own').style.textAlign).toBe('center');
    expect(bar('own').classList).toContain('label-start');
    expect(bar('plain').classList).not.toContain('label-start');
    expect(find(bar('own'), '.body').dataset['display']).toBe('top'); // app level
    expect(
      find(bar('own'), '.display').style.getPropertyValue('--_kawai-progress-bar-display-align'),
    ).toBe('start');
    expect(shownText(bar('own'))).toBe('2 of 8');
    expect(bar('own').querySelector('.end-mark')).toBeNull();
    expect(spaces('own')).toEqual(['0 of 8', '8 of 8', 'Fertig', 'Fehler']);
  });

  it('turns the display off with null, and an instance turns it back on', async () => {
    appDefaults.set({ progressBar: { display: null } });
    await fixture.whenStable();
    expect(shownText(bar('plain'))).toBe('');
    expect(shownText(bar('own'))).toBe('2 of 8');
    expect(find(bar('own'), '.body').dataset['display']).toBe('end');
  });

  it('follows a signal default live; the shared label key applies once nothing beats it', async () => {
    appDefaults.set({});
    await fixture.whenStable();
    expect(shownText(bar('plain'))).toBe('40 %');
    expect(bar('plain').querySelector('.end-mark')).toBeNull();
    expect(label('plain').style.textAlign).toBe('center');
  });
});

@Component({
  imports: [ProgressBarComponent],
  template: `
    <kawai-progress-bar
      aria-describedby="why"
      [label]="label()"
      [value]="value()"
      [indeterminate]="indeterminate()"
      [min]="min()"
      [max]="max()"
      [status]="status()"
      [buffer]="buffer()"
      [segments]="segments()"
      [checkpoints]="checkpoints()"
      [checkpointStyle]="checkpointStyle()"
      [announce]="announce()"
      [display]="display()"
    />
    <p id="why">Why it failed</p>
  `,
})
class TaskHostComponent {
  readonly label = signal<string>('Generating planet');
  readonly value = signal<number | undefined>(undefined);
  readonly indeterminate = signal<boolean>(false);
  readonly min = signal<number>(0);
  readonly max = signal<number>(100);
  readonly status = signal<ProgressBarStatus>('active');
  readonly buffer = signal<number | undefined>(undefined);
  readonly segments = signal<number | readonly number[] | undefined>(undefined);
  readonly checkpoints = signal<readonly ProgressBarCheckpoint[]>([]);
  readonly checkpointStyle = signal<
    ProgressBarCheckpointShape | Partial<ProgressBarCheckpointStyle> | undefined
  >(undefined);
  readonly announce = signal<number | Partial<ProgressBarAnnounceOptions> | null | undefined>(
    undefined,
  );
  readonly display = signal<null | undefined>(undefined);
}

/** App level `number` and `overlay`; the first bar draws its own checkpoints. */
@Component({
  imports: [ProgressBarCheckpointDirective, ProgressBarComponent],
  providers: [
    provideKawaiDefaults({ progressBar: { checkpointStyle: { onSegments: 'overlay' } } }),
    provideKawaiDefaults({ progressBar: { checkpointStyle: 'number' } }),
  ],
  template: `
    <kawai-progress-bar
      id="template"
      label="Generating"
      [value]="20"
      [segments]="[10]"
      [checkpoints]="checkpoints"
      [checkpointStyle]="{ onSegments: 'gap' }"
    >
      <ng-template
        kawaiProgressBarCheckpoint
        let-reached
        let-label="label"
        let-value="value"
        let-index="index"
        let-status="status"
      >
        {{ index }} {{ label }} {{ value }} {{ reached }} {{ status }}
      </ng-template>
    </kawai-progress-bar>
    <kawai-progress-bar
      id="defaults"
      label="Loading"
      [segments]="[10]"
      [checkpoints]="checkpoints"
    />
  `,
})
class CheckpointTemplateHostComponent {
  readonly checkpoints: ProgressBarCheckpoint[] = [
    { value: 10, label: 'Faces' },
    { value: 70, label: 'Meshing' },
  ];
}

describe('ProgressBarComponent checkpoint template', () => {
  let root: HTMLElement;

  beforeEach(async () => {
    const fixture = TestBed.createComponent(CheckpointTemplateHostComponent);
    await fixture.whenStable();
    root = fixture.nativeElement as HTMLElement;
  });

  it('replaces the shape and keeps the name, the tab stop and the gap', async () => {
    const bar = find(root, '#template');
    const points = Array.from(bar.querySelectorAll<HTMLElement>('.checkpoint'));
    expect(points.map((point) => point.textContent.trim())).toEqual([
      '0 Faces 10 true active',
      '1 Meshing 70 false active',
    ]);
    expect(points.map((point) => point.getAttribute('aria-label'))).toEqual([
      'Faces, reached',
      'Meshing',
    ]);
    expect(points.every((point) => point.tabIndex === 0)).toBe(true);
    expect(bar.querySelector('.point')).toBeNull();
    expect(find(bar, '.rail').dataset['shape']).toBe('custom');
    expect(bar.querySelector('.cut-end')).not.toBeNull(); // the instance's `gap`
    await expectNoAxeViolations(root);
  });

  it('merges checkpointStyle through the defaults, field by field', () => {
    const bar = find(root, '#defaults');
    expect(find(bar, '.rail').dataset['shape']).toBe('number');
    expect(bar.querySelector('.cut-end')).toBeNull();
  });
});

describe('ProgressBarComponent', () => {
  let fixture: ComponentFixture<TaskHostComponent>;
  let task: TaskHostComponent;
  let root: HTMLElement;

  function track(): HTMLElement {
    return find(root, '[role="progressbar"]');
  }
  function aria(name: string): string | null {
    return track().getAttribute(`aria-${name}`);
  }
  function at(property = 'at'): string {
    return track().style.getPropertyValue(`--_kawai-progress-bar-${property}`);
  }
  function checkpoints(): HTMLElement[] {
    return Array.from(root.querySelectorAll<HTMLElement>('.checkpoint'));
  }

  beforeEach(() => {
    fixture = TestBed.createComponent(TaskHostComponent);
    task = fixture.componentInstance;
    root = fixture.nativeElement as HTMLElement;
  });

  it('exposes the value on the track, named by the label and described by the app', async () => {
    task.value.set(5);
    task.min.set(2);
    task.max.set(8);
    await fixture.whenStable();
    expect(aria('labelledby')).toBe(find(root, '.label').id);
    expect(aria('describedby')).toBe('why');
    expect(find(root, 'kawai-progress-bar').hasAttribute('aria-describedby')).toBe(false);
    expect([aria('valuemin'), aria('valuemax'), aria('valuenow')]).toEqual(['2', '8', '5']);
    expect(aria('valuetext')).toBe('50 %');
    expect(shownText(root)).toBe('50 %');
    expect(at()).toBe('0.5');
  });

  it('is empty without a value', async () => {
    task.min.set(10);
    await fixture.whenStable();
    expect(aria('valuenow')).toBe('10');
    expect(at()).toBe('0');
  });

  it('clamps a value outside the scale and warns once while it stays there', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    task.value.set(120);
    await fixture.whenStable();
    expect(aria('valuenow')).toBe('100');
    task.value.set(130);
    await fixture.whenStable();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.lastCall?.[0]).toContain('`value` is outside');
    task.value.set(Number.NaN);
    await fixture.whenStable();
    expect(aria('valuenow')).toBe('0');
    warn.mockRestore();
  });

  it('warns about an empty name, an empty scale and a checkpoint outside it', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    task.label.set('');
    task.checkpoints.set([{ value: 120, label: 'Beyond' }]);
    await fixture.whenStable();
    expect(checkpoints()).toEqual([]);
    task.max.set(0);
    await fixture.whenStable();
    const warnings = warn.mock.calls.map(([text]) => String(text)).join('\n');
    expect(warnings).toContain('no accessible name');
    expect(warnings).toContain('a checkpoint outside');
    expect(warnings).toContain('`max` must be above `min`');
    expect(at()).toBe('0');
    warn.mockRestore();
  });

  it('switches between unknown and known in the same element', async () => {
    task.value.set(40);
    task.buffer.set(60);
    task.checkpoints.set([{ value: 10, label: 'Faces' }]);
    task.indeterminate.set(true);
    await fixture.whenStable();
    const element = track();
    expect(aria('valuenow')).toBeNull();
    expect(aria('valuetext')).toBeNull();
    expect(shownText(root)).toBe('');
    expect(root.querySelector('.stripe')).not.toBeNull();
    expect(root.querySelector('.fill, .buffer')).toBeNull();
    expect(checkpoints()[0].classList).not.toContain('reached');

    task.indeterminate.set(false);
    await fixture.whenStable();
    expect(track()).toBe(element);
    expect(aria('valuenow')).toBe('40');
    expect(root.querySelector('.stripe')).toBeNull();
    expect(root.querySelector('.fill')).not.toBeNull();
    expect(checkpoints()[0].classList).toContain('reached');
  });

  it('jumps back when the fill goes down, and moves when it goes up', async () => {
    const host = (): HTMLElement => find(root, 'kawai-progress-bar');
    task.value.set(80);
    await fixture.whenStable();
    expect(host().classList).not.toContain('falling');
    task.value.set(0);
    await fixture.whenStable();
    expect(host().classList).toContain('falling');
    task.value.set(10);
    await fixture.whenStable();
    expect(host().classList).not.toContain('falling');
  });

  it('fills up on success and stops where it was on error, each with a mark and text', async () => {
    task.value.set(40);
    task.buffer.set(60);
    task.indeterminate.set(true);
    task.status.set('success');
    await fixture.whenStable();
    expect(at()).toBe('1');
    expect(aria('valuenow')).toBe('100');
    expect(aria('valuetext')).toBe('Done');
    expect(shownText(root)).toBe('Done');
    expect(root.querySelector('.display-value .mark')).not.toBeNull();

    task.status.set('error');
    await fixture.whenStable();
    expect(at()).toBe('0.4');
    expect(aria('valuenow')).toBe('40');
    expect(aria('valuetext')).toBe('40 %, Failed');
    expect(shownText(root)).toBe('Failed');
    expect(root.querySelector('.stripe, .buffer')).toBeNull();
  });

  it('still shows the status with display null', async () => {
    task.display.set(null);
    await fixture.whenStable();
    expect(shownText(root)).toBe('');
    expect(aria('valuetext')).toBe('0 %');
    task.status.set('error');
    await fixture.whenStable();
    expect(shownText(root)).toBe('Failed');
  });

  it('keeps the buffer between the value and max', async () => {
    task.value.set(40);
    await fixture.whenStable();
    expect(root.querySelector('.buffer')).toBeNull();
    task.buffer.set(60);
    await fixture.whenStable();
    expect(root.querySelector('.buffer')).not.toBeNull();
    expect(at('buffer-at')).toBe('0.6');
    task.buffer.set(20);
    await fixture.whenStable();
    expect(at('buffer-at')).toBe('0.4');
    task.buffer.set(200);
    await fixture.whenStable();
    expect(at('buffer-at')).toBe('1');
  });

  it('marks full segments, but not a bar without segments', async () => {
    const complete = (): boolean[] =>
      Array.from(root.querySelectorAll('.segment')).map((segment) =>
        segment.classList.contains('complete'),
      );
    task.value.set(100);
    await fixture.whenStable();
    expect(complete()).toEqual([false]);
    task.segments.set([10, 40, 70]);
    task.value.set(40);
    await fixture.whenStable();
    expect(complete()).toEqual([true, true, false, false]);
  });

  it('splits the track by a count or by the values where parts end', () => {
    const scale = { min: 0, max: 8 };
    const whole = [{ start: 0, end: 1 }];
    expect(trackSegments(undefined, scale)).toEqual(whole);
    expect(trackSegments(0, scale)).toEqual(whole);
    expect(trackSegments(Number.NaN, scale)).toEqual(whole);
    expect(trackSegments([], scale)).toEqual(whole);
    expect(trackSegments(2, scale)).toEqual([
      { start: 0, end: 0.5 },
      { start: 0.5, end: 1 },
    ]);
    const unequal = [
      { start: 0, end: 0.25 },
      { start: 0.25, end: 0.5 },
      { start: 0.5, end: 1 },
    ];
    expect(trackSegments([2, 4, 8], scale)).toEqual(unequal);
    expect(trackSegments([4, 2, 2, 20, -1], scale)).toEqual(unequal);
  });

  it('names checkpoints by state, outside the progressbar', async () => {
    task.value.set(40);
    task.checkpoints.set([
      { value: 40, label: 'Subdivide' },
      { value: 70, label: 'Meshing' },
    ]);
    await fixture.whenStable();
    expect(checkpoints().map((point) => point.getAttribute('aria-label'))).toEqual([
      'Subdivide, reached',
      'Meshing',
    ]);
    expect(checkpoints().map((point) => point.classList.contains('reached'))).toEqual([
      true,
      false,
    ]);
    expect(checkpoints().every((point) => point.tabIndex === 0)).toBe(true);
    expect(track().querySelector('.checkpoint')).toBeNull();
  });

  it('opens the track only around checkpoints where a segment starts or ends', async () => {
    const cuts = (): string[] =>
      Array.from(root.querySelectorAll('.segment')).map((segment) =>
        ['cut-start', 'cut-end'].filter((name) => segment.classList.contains(name)).join(' '),
      );
    task.checkpoints.set([
      { value: 60, label: 'Where segments meet' },
      { value: 70, label: 'Inside one' },
      { value: 100, label: 'The end' },
    ]);
    await fixture.whenStable();
    expect(cuts()).toEqual(['']); // no segments
    task.segments.set(5);
    await fixture.whenStable();
    expect(cuts()).toEqual(['', '', 'cut-end', 'cut-start', 'cut-end']);
    task.checkpointStyle.set({ onSegments: 'overlay' });
    await fixture.whenStable();
    expect(cuts()).toEqual(['', '', '', '', '']);
  });

  it('draws the shape, numbering checkpoints in their order on the bar', async () => {
    const points = (): string[] =>
      Array.from(root.querySelectorAll('.point')).map((point) => point.textContent.trim());
    task.value.set(20);
    task.checkpoints.set([
      { value: 70, label: 'Meshing' },
      { value: 10, label: 'Faces' },
    ]);
    await fixture.whenStable();
    expect(find(root, '.rail').dataset['shape']).toBe('circle');
    expect(points()).toEqual(['', '']);
    expect(checkpoints().map((point) => point.getAttribute('aria-label'))).toEqual([
      'Faces, reached',
      'Meshing',
    ]);
    task.checkpointStyle.set('number');
    await fixture.whenStable();
    expect(find(root, '.rail').dataset['shape']).toBe('number');
    expect(points()).toEqual(['1', '2']);
    task.checkpointStyle.set('check');
    await fixture.whenStable();
    expect(checkpoints().map((point) => point.querySelector('.mark') !== null)).toEqual([
      true,
      false,
    ]);
  });

  it("opens a checkpoint's tooltip on focus, without describing it a second time", async () => {
    task.checkpoints.set([{ value: 40, label: 'Subdivide' }]);
    await fixture.whenStable();
    document.body.appendChild(root);
    const [point] = checkpoints();
    point.focus();
    point.dispatchEvent(new FocusEvent('focusin', { bubbles: true }));
    expect(document.querySelector('.kawai-tooltip')?.textContent).toBe('Subdivide');
    expect(point.hasAttribute('aria-describedby')).toBe(false);
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape' }));
    expect(document.querySelector('.kawai-tooltip')).toBeNull();
  });

  it('warns when checkpoints are closer than their pointer targets', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    // jsdom has no layout: a 200px bar with 24px targets.
    const width = vi
      .spyOn(HTMLElement.prototype, 'offsetWidth', 'get')
      .mockImplementation(function (this: HTMLElement) {
        return this.classList.contains('checkpoint') ? 24 : 200;
      });
    task.checkpoints.set([
      { value: 22, label: 'Subdivide' },
      { value: 10, label: 'Faces' },
    ]);
    await fixture.whenStable();
    expect(warn).not.toHaveBeenCalled();
    task.checkpoints.update((points) => [...points, { value: 30, label: 'Meshing' }]);
    await fixture.whenStable();
    expect(warn).toHaveBeenCalledTimes(1);
    expect(warn.mock.lastCall?.[0]).toContain('closer than 24px');
    width.mockRestore();
    warn.mockRestore();
  });

  it('counts milestones despite floating point error, and none without an interval', () => {
    expect(crossesMilestone({ from: 0, to: 0.29 * 100, every: 29 })).toBe(true);
    expect(crossesMilestone({ from: 25, to: 49, every: 25 })).toBe(false);
    expect(crossesMilestone({ from: 49, to: 50, every: 25 })).toBe(true);
    expect(crossesMilestone({ from: 0, to: 100, every: null })).toBe(false);
    expect(crossesMilestone({ from: 0, to: 100, every: 0 })).toBe(false);
  });

  it('passes axe while running, unknown, failed and done', async () => {
    task.value.set(40);
    task.segments.set(4);
    task.checkpoints.set([{ value: 40, label: 'Subdivide' }]);
    await fixture.whenStable();
    await expectNoAxeViolations(root);
    task.indeterminate.set(true);
    await fixture.whenStable();
    await expectNoAxeViolations(root);
    for (const status of ['error', 'success'] as const) {
      task.status.set(status);
      await fixture.whenStable();
      await expectNoAxeViolations(root);
    }
  });

  describe('announcements', () => {
    function heard(): string {
      return find(root, '[role="status"]').textContent;
    }
    /** Renders pending changes; `ms` also lets that much time pass. */
    async function settle(ms = 0): Promise<void> {
      fixture.detectChanges();
      await vi.advanceTimersByTimeAsync(ms);
      fixture.detectChanges();
    }
    async function move(value: number): Promise<string> {
      task.value.set(value);
      await settle();
      return heard();
    }

    beforeEach(() => {
      vi.useFakeTimers();
    });
    afterEach(() => {
      vi.useRealTimers();
    });

    it('says the label once the bar is in the page, then clears it', async () => {
      fixture.detectChanges();
      expect(heard()).toBe('');
      await settle(1);
      expect(heard()).toBe('Generating planet');
      await settle(5000);
      expect(heard()).toBe('');
    });

    it('says each milestone once, going up only', async () => {
      await settle(6000);
      await settle();
      expect(await move(24)).toBe('');
      expect(await move(26)).toBe('26 %');
      await settle(5000);
      expect(await move(40)).toBe('');
      expect(await move(10)).toBe('');
      expect(await move(30)).toBe('');
      expect(await move(80)).toBe('80 %');
    });

    it('says nothing about the value while unknown, and catches up once known', async () => {
      task.indeterminate.set(true);
      await settle(1);
      await settle(5000);
      expect(await move(60)).toBe('');
      task.indeterminate.set(false);
      await settle();
      expect(heard()).toBe('60 %');
    });

    it('says reached checkpoints once, with the milestone they share', async () => {
      task.checkpoints.set([
        { value: 10, label: 'Faces' },
        { value: 50, label: 'Subdivide' },
      ]);
      await settle(1);
      expect(await move(10)).toBe('Faces, reached');
      expect(await move(50)).toBe('50 %. Subdivide, reached');
      await settle(5000);
      expect(await move(5)).toBe('');
      expect(await move(55)).toBe('');
    });

    it('says the end, and starts over when the task does, even if value resets later', async () => {
      task.value.set(80);
      await settle(1);
      task.status.set('error');
      await settle();
      expect(heard()).toBe('Failed');
      task.status.set('active');
      await settle();
      expect(heard()).toBe('Generating planet');
      await move(0);
      expect(await move(30)).toBe('30 %');
      task.status.set('success');
      await settle();
      expect(heard()).toBe('Done');
    });

    it('says nothing for a bar that appears already finished', async () => {
      task.status.set('success');
      await settle(1);
      expect(heard()).toBe('');
    });

    it('takes the interval as a shorthand, options one by one, and null for nothing', async () => {
      task.announce.set(10);
      await settle(1);
      expect(heard()).toBe('Generating planet');
      expect(await move(10)).toBe('10 %');
      task.announce.set({ every: null, end: false });
      expect(await move(90)).toBe('10 %');
      task.status.set('success');
      await settle();
      expect(heard()).toBe('');
      task.announce.set(null);
      task.status.set('active');
      await settle();
      expect(heard()).toBe('');
      task.status.set('error');
      await settle();
      expect(heard()).toBe('');
    });
  });
});
