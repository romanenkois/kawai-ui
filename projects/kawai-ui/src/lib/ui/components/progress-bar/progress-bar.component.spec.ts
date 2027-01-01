import { Component, NgZone, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';

import { KawaiDefaultsConfig, provideKawaiDefaults } from '../../../defaults/kawai-defaults';
import { expectNoAxeViolations } from '../../../testing/axe';
import { KawaiProgressBarCheckpointDirective } from './progress-bar-templates.directive';
import { KawaiProgressBarComponent } from './progress-bar.component';
import {
  KawaiProgressBarAnnounceOptions,
  KawaiProgressBarCheckpoint,
  KawaiProgressBarCheckpointShape,
  KawaiProgressBarCheckpointStyle,
  KawaiProgressBarStatus,
} from './progress-bar.model';
import { crossesMilestone, fillTemplate, trackSegments } from './progress-bar.util';

/** How long the status region stays empty after the bar appears. */
const REGION_DELAY = 100;

function find(params: { root: HTMLElement; selector: string }): HTMLElement {
  const { root, selector } = params;

  const element = root.querySelector<HTMLElement>(selector);
  if (!element) {
    throw new Error(`${selector} not rendered`);
  }
  return element;
}

/** The value or status text shown beside the bar, without the hidden texts that keep its space. */
function shownText(root: HTMLElement): string {
  return find({ root: root, selector: '.display-value' }).textContent.trim();
}

/**
 * A local level under the app level, plus instances with and without options. The local level
 * also sets the shared `label` key, which every component key beats.
 */
@Component({
  template: `
    <kawai-progress-bar id="plain" label="Generating" [value]="40" />
    <kawai-progress-bar
      id="own"
      [label]="{ text: 'Loading', align: 'center', position: 'start' }"
      [value]="2"
      [max]="8"
      [format]="format"
      [display]="{ align: 'start' }"
      [strings]="{ status: { success: 'Fertig' } }"
      endMark="false"
    />
  `,
  imports: [KawaiProgressBarComponent],
  providers: [
    provideKawaiDefaults({
      label: { align: 'center', truncate: true },
      progressBar: { label: { truncate: false }, strings: { status: { error: 'Fehler' } } },
    }),
  ],
})
class DefaultsHostComponent {
  readonly format = (value: number, _min: number, max: number): string => `${value} of ${max}`;
}

describe('KawaiProgressBarComponent defaults', () => {
  const appDefaults = signal<KawaiDefaultsConfig>({});
  let fixture: ComponentFixture<DefaultsHostComponent>;

  function bar(id: string): HTMLElement {
    return find({ root: fixture.nativeElement as HTMLElement, selector: `#${id}` });
  }
  function label(id: string): HTMLElement {
    return find({ root: bar(id), selector: '.label' });
  }
  function spaces(id: string): string[] {
    return Array.from(
      bar(id).querySelectorAll<HTMLElement>('.display-space .display-text'),
      (text) => text.dataset['text'] ?? '',
    );
  }

  beforeEach(async () => {
    appDefaults.set({
      progressBar: {
        label: { align: 'end' },
        display: 'top',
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
    expect(find({ root: bar('plain'), selector: '.body' }).dataset['display']).toBe('top');
    expect(shownText(bar('plain'))).toBe('40 points');
    expect(bar('plain').querySelector('.end-mark')).not.toBeNull();
    expect(spaces('plain')).toEqual(['0 points', '100 points', 'Done', 'Fehler']);
    // Drawn by CSS: an app's test waiting for "Done" must not find it yet.
    expect(bar('plain').textContent).not.toContain('Done');
  });

  it('lets instance inputs win, field by field', () => {
    expect(label('own').style.textAlign).toBe('center');
    expect(bar('own').classList).toContain('label-start');
    expect(bar('plain').classList).not.toContain('label-start');
    expect(find({ root: bar('own'), selector: '.body' }).dataset['display']).toBe('top'); // app level
    expect(
      find({ root: bar('own'), selector: '.display' }).style.getPropertyValue(
        '--_kawai-progress-bar-display-align',
      ),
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
    expect(find({ root: bar('own'), selector: '.body' }).dataset['display']).toBe('end');
  });

  it('follows a signal default live; the shared label key applies once nothing beats it', async () => {
    appDefaults.set({});
    await fixture.whenStable();
    expect(shownText(bar('plain'))).toBe('40 %');
    expect(bar('plain').querySelector('.end-mark')).toBeNull();
    expect(label('plain').style.textAlign).toBe('center');
  });

  it('leaves the parts that follow the fill out of the built-in, and passes an app value on', async () => {
    const style = (name: string): string => bar('plain').style.getPropertyValue(name);
    expect(style('--_kawai-progress-bar-variant-fill-color')).toBe(
      'var(--kawai-sys-color-on-primary)',
    );
    expect(style('--_kawai-progress-bar-variant-checkpoint-background-reached')).toBe('');
    expect(style('--_kawai-progress-bar-variant-buffer-background')).toBe('');
    appDefaults.set({
      looks: {
        plain: { progressBar: { primary: { checkpoint: { reached: { color: 'black' } } } } },
      },
    });
    await fixture.whenStable();
    expect(style('--_kawai-progress-bar-variant-checkpoint-color-reached')).toBe('black');
  });
});

@Component({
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
  imports: [KawaiProgressBarComponent],
})
class TaskHostComponent {
  readonly label = signal<string>('Generating planet');
  readonly value = signal<number | undefined>(undefined);
  readonly indeterminate = signal<boolean>(false);
  readonly min = signal<number>(0);
  readonly max = signal<number>(100);
  readonly status = signal<KawaiProgressBarStatus>('active');
  readonly buffer = signal<number | undefined>(undefined);
  readonly segments = signal<number | readonly number[] | undefined>(undefined);
  readonly checkpoints = signal<readonly KawaiProgressBarCheckpoint[]>([]);
  readonly checkpointStyle = signal<
    KawaiProgressBarCheckpointShape | Partial<KawaiProgressBarCheckpointStyle> | undefined
  >(undefined);
  readonly announce = signal<number | Partial<KawaiProgressBarAnnounceOptions> | null | undefined>(
    undefined,
  );
  readonly display = signal<null | undefined>(undefined);
}

/** Wording and `announce` from the app level; the second bar changes part of it. */
@Component({
  template: `
    <kawai-progress-bar
      id="app"
      label="Planet"
      [value]="value()"
      [status]="status()"
      [checkpoints]="checkpoints"
    />
    <kawai-progress-bar
      id="own"
      label="Monde"
      [value]="value()"
      [status]="status()"
      [checkpoints]="checkpoints"
      [strings]="{
        announce: { progress: '{label}, {value}' },
        checkpoint: { reached: '{label}!' },
      }"
    />
  `,
  imports: [KawaiProgressBarComponent],
  providers: [
    provideKawaiDefaults({
      progressBar: {
        announce: 10,
        strings: {
          announce: { progress: '{value}', end: '{label} ist fertig: {status}' },
          checkpoint: { reached: '{label} erreicht' },
        },
      },
    }),
  ],
})
class WordingHostComponent {
  readonly value = signal<number>(0);
  readonly status = signal<KawaiProgressBarStatus>('active');
  readonly checkpoints: KawaiProgressBarCheckpoint[] = [{ value: 10, label: 'Faces' }];
}

/** App level `number` and `overlay`; the first bar draws its own checkpoints. */
@Component({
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
  imports: [KawaiProgressBarCheckpointDirective, KawaiProgressBarComponent],
  providers: [
    provideKawaiDefaults({ progressBar: { checkpointStyle: { onSegments: 'overlay' } } }),
    provideKawaiDefaults({ progressBar: { checkpointStyle: 'number' } }),
  ],
})
class CheckpointTemplateHostComponent {
  readonly checkpoints: KawaiProgressBarCheckpoint[] = [
    { value: 10, label: 'Faces' },
    { value: 70, label: 'Meshing' },
  ];
}

describe('KawaiProgressBarComponent checkpoint template', () => {
  let root: HTMLElement;

  beforeEach(async () => {
    const fixture = TestBed.createComponent(CheckpointTemplateHostComponent);
    await fixture.whenStable();
    root = fixture.nativeElement as HTMLElement;
  });

  it('replaces the shape and keeps the name, the tab stop and the gap', async () => {
    const bar = find({ root: root, selector: '#template' });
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
    expect(find({ root: bar, selector: '.rail' }).dataset['shape']).toBe('custom');
    expect(bar.querySelector('.cut-end')).not.toBeNull(); // the instance's `gap`
    await expectNoAxeViolations(root);
  });

  it('merges checkpointStyle through the defaults, field by field', () => {
    const bar = find({ root: root, selector: '#defaults' });
    expect(find({ root: bar, selector: '.rail' }).dataset['shape']).toBe('number');
    expect(bar.querySelector('.cut-end')).toBeNull();
  });
});

describe('KawaiProgressBarComponent', () => {
  let fixture: ComponentFixture<TaskHostComponent>;
  let task: TaskHostComponent;
  let root: HTMLElement;

  function track(): HTMLElement {
    return find({ root: root, selector: '[role="progressbar"]' });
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
    expect(aria('labelledby')).toBe(find({ root: root, selector: '.label' }).id);
    expect(aria('describedby')).toBe('why');
    expect(
      find({ root: root, selector: 'kawai-progress-bar' }).hasAttribute('aria-describedby'),
    ).toBe(false);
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
    task.checkpoints.set([{ value: 10, label: '' }]);
    await fixture.whenStable();
    task.max.set(0);
    await fixture.whenStable();
    const warnings = warn.mock.calls.map(([text]) => String(text)).join('\n');
    expect(warnings).toContain('no accessible name');
    expect(warnings).toContain('a checkpoint outside');
    expect(warnings).toContain('a checkpoint has no `label`');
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
    const host = (): HTMLElement => find({ root: root, selector: 'kawai-progress-bar' });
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

  it('moves and jumps the buffer by its own value, not by the fill', async () => {
    const falling = (): boolean =>
      find({ root: root, selector: '.buffer' }).classList.contains('falling');
    task.buffer.set(75);
    await fixture.whenStable();
    expect(falling()).toBe(false);
    task.buffer.set(10);
    await fixture.whenStable();
    expect(falling()).toBe(true);
    task.value.set(5);
    await fixture.whenStable();
    task.value.set(0);
    task.buffer.set(20);
    await fixture.whenStable();
    expect(find({ root: root, selector: 'kawai-progress-bar' }).classList).toContain('falling');
    expect(falling()).toBe(false);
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

    task.indeterminate.set(false);
    task.status.set('error');
    await fixture.whenStable();
    expect(at()).toBe('0.4');
    expect(aria('valuenow')).toBe('40');
    expect(aria('valuetext')).toBe('40 %, Failed');
    expect(shownText(root)).toBe('Failed');
    expect(root.querySelector('.stripe, .buffer')).toBeNull();
  });

  it('is empty and only says the status when an unknown task fails', async () => {
    task.value.set(40);
    task.checkpoints.set([{ value: 10, label: 'Faces' }]);
    task.indeterminate.set(true);
    task.status.set('error');
    await fixture.whenStable();
    expect(at()).toBe('0');
    expect(aria('valuenow')).toBeNull();
    expect(aria('valuetext')).toBe('Failed');
    expect(shownText(root)).toBe('Failed');
    expect(root.querySelector('.stripe')).toBeNull();
    expect(checkpoints()[0].classList).not.toContain('reached');
    await expectNoAxeViolations(root);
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

  it('counts segments and checkpoints as reached despite floating point error', async () => {
    task.max.set(1);
    task.value.set(Array.from({ length: 8 }, () => 0.1).reduce((sum, step) => sum + step, 0));
    task.segments.set([0.8]);
    task.checkpoints.set([{ value: 0.8, label: 'Meshing' }]);
    await fixture.whenStable();
    expect(task.value()).toBeLessThan(0.8);
    expect(find({ root: root, selector: '.segment' }).classList).toContain('complete');
    expect(checkpoints()[0].classList).toContain('reached');
  });

  it('splits the track by a count or by the values where parts end', () => {
    const scale = { min: 0, max: 8 };
    const whole = [{ start: 0, end: 1 }];
    expect(trackSegments({ segments: undefined, scale: scale })).toEqual(whole);
    expect(trackSegments({ segments: 0, scale: scale })).toEqual(whole);
    expect(trackSegments({ segments: Number.NaN, scale: scale })).toEqual(whole);
    expect(trackSegments({ segments: [], scale: scale })).toEqual(whole);
    expect(trackSegments({ segments: 2, scale: scale })).toEqual([
      { start: 0, end: 0.5 },
      { start: 0.5, end: 1 },
    ]);
    const unequal = [
      { start: 0, end: 0.25 },
      { start: 0.25, end: 0.5 },
      { start: 0.5, end: 1 },
    ];
    expect(trackSegments({ segments: [2, 4, 8], scale: scale })).toEqual(unequal);
    expect(trackSegments({ segments: [4, 2, 2, 20, -1], scale: scale })).toEqual(unequal);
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

  it('leaves room at an end of the track that has a checkpoint', async () => {
    const taken = (): string[] =>
      ['start-taken', 'end-taken'].filter((name) =>
        find({ root: root, selector: '.rail' }).classList.contains(name),
      );
    task.checkpoints.set([{ value: 50, label: 'Halfway' }]);
    await fixture.whenStable();
    expect(taken()).toEqual([]);
    task.checkpoints.set([{ value: 100, label: 'The end' }]);
    await fixture.whenStable();
    expect(taken()).toEqual(['end-taken']);
    task.checkpoints.update((points) => [...points, { value: 0, label: 'The start' }]);
    await fixture.whenStable();
    expect(taken()).toEqual(['start-taken', 'end-taken']);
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
    expect(find({ root: root, selector: '.rail' }).dataset['shape']).toBe('circle');
    expect(points()).toEqual(['', '']);
    expect(checkpoints().map((point) => point.getAttribute('aria-label'))).toEqual([
      'Faces, reached',
      'Meshing',
    ]);
    task.checkpointStyle.set('number');
    await fixture.whenStable();
    expect(find({ root: root, selector: '.rail' }).dataset['shape']).toBe('number');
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
    // Focus that follows a Tab press matches `:focus-visible`.
    document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Tab', bubbles: true }));
    point.focus();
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

  it('fills templates in one pass, leaving unknown names alone', () => {
    expect(
      fillTemplate({
        template: '{label}: {value} {other}',
        values: { label: '{value}', value: '5 $&' },
      }),
    ).toBe('{value}: 5 $& {other}');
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
      return find({ root: root, selector: '[role="status"]' }).textContent;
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
      await settle(REGION_DELAY - 1);
      expect(heard()).toBe('');
      await settle(1);
      expect(heard()).toBe('Generating planet');
      await settle(5000);
      expect(heard()).toBe('');
    });

    it('keeps the region empty that long for a task that moves at once too', async () => {
      await settle();
      expect(await move(30)).toBe('');
      await settle(REGION_DELAY);
      expect(heard()).toBe('Generating planet: 30 %');
    });

    it('starts its timers outside the Angular zone', async () => {
      await settle(REGION_DELAY + 5000);
      const outside = vi.spyOn(TestBed.inject(NgZone), 'runOutsideAngular');
      await move(30);
      expect(vi.getTimerCount()).toBe(1); // the one that clears the message
      // The only timer left is one that a call outside the zone returned.
      for (const { value } of outside.mock.results) {
        if (typeof value !== 'function') {
          clearTimeout(value as ReturnType<typeof setTimeout>);
        }
      }
      expect(vi.getTimerCount()).toBe(0);
      outside.mockRestore();
    });

    it('says each milestone once, going up only', async () => {
      await settle(6000);
      await settle();
      expect(await move(24)).toBe('');
      expect(await move(26)).toBe('Generating planet: 26 %');
      await settle(5000);
      expect(await move(40)).toBe('');
      expect(await move(80)).toBe('Generating planet: 80 %');
    });

    it('starts over when the value goes down after going up', async () => {
      task.checkpoints.set([{ value: 10, label: 'Faces' }]);
      await settle(REGION_DELAY);
      await move(60);
      expect(await move(40)).toBe('Generating planet');
      await settle(5000);
      expect(await move(0)).toBe(''); // still the same new task
      expect(await move(30)).toBe('Generating planet: 30 %. Faces, reached');
    });

    it('starts over when a running task goes back to unknown with its value reset', async () => {
      await settle(REGION_DELAY);
      await move(60);
      task.indeterminate.set(true);
      expect(await move(0)).toBe('Generating planet');
      await settle(5000);
      task.indeterminate.set(false);
      expect(await move(30)).toBe('Generating planet: 30 %');
    });

    it('is the same task when it is unknown for a while, or its value is only rounded', async () => {
      await settle(REGION_DELAY);
      task.max.set(1);
      await move(0.1 + 0.2);
      await settle(5000);
      task.indeterminate.set(true);
      await settle();
      expect(heard()).toBe('');
      task.indeterminate.set(false);
      expect(await move(0.3)).toBe('');
    });

    it('says nothing about the value while unknown, and catches up once known', async () => {
      task.indeterminate.set(true);
      await settle(REGION_DELAY);
      await settle(5000);
      expect(await move(60)).toBe('');
      task.indeterminate.set(false);
      await settle();
      expect(heard()).toBe('Generating planet: 60 %');
    });

    it('says reached checkpoints once, with the milestone they share', async () => {
      task.checkpoints.set([
        { value: 10, label: 'Faces' },
        { value: 50, label: 'Subdivide' },
      ]);
      await settle(REGION_DELAY);
      expect(await move(10)).toBe('Generating planet: Faces, reached');
      expect(await move(50)).toBe('Generating planet: 50 %. Subdivide, reached');
      await settle(5000);
      expect(await move(55)).toBe('');
    });

    it('says the end, and starts over when the task does, even if value resets later', async () => {
      task.value.set(80);
      await settle(REGION_DELAY);
      task.status.set('error');
      await settle();
      expect(heard()).toBe('Generating planet: Failed');
      task.status.set('active');
      await settle();
      expect(heard()).toBe('Generating planet');
      await move(0);
      expect(await move(30)).toBe('Generating planet: 30 %');
      task.status.set('success');
      await settle();
      expect(heard()).toBe('Generating planet: Done');
    });

    it('says nothing for a bar that appears already finished', async () => {
      task.status.set('success');
      await settle(REGION_DELAY);
      expect(heard()).toBe('');
    });

    it('takes the interval as a shorthand, options one by one, and null for nothing', async () => {
      task.announce.set(10);
      await settle(REGION_DELAY);
      expect(heard()).toBe('Generating planet');
      expect(await move(10)).toBe('Generating planet: 10 %');
      task.announce.set({ every: null, end: false });
      expect(await move(90)).toBe('Generating planet: 10 %');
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

    it('leaves out the start and checkpoints when told to', async () => {
      task.announce.set({ start: false, checkpoints: false });
      task.checkpoints.set([{ value: 10, label: 'Faces' }]);
      await settle(REGION_DELAY);
      expect(heard()).toBe('');
      expect(await move(10)).toBe('');
      expect(await move(30)).toBe('Generating planet: 30 %');
    });

    it('takes announce and every wording from the defaults, and an instance wins', async () => {
      const words = TestBed.createComponent(WordingHostComponent);
      root = words.nativeElement as HTMLElement;
      const says = (id: string): string =>
        find({ root: root, selector: `#${id} [role="status"]` }).textContent;
      words.detectChanges();
      await vi.advanceTimersByTimeAsync(REGION_DELAY);
      words.componentInstance.value.set(10);
      words.detectChanges();
      expect(says('app')).toBe('10 %. Faces erreicht');
      expect(says('own')).toBe('Monde, 10 %. Faces!');
      expect(find({ root: root, selector: '#own .checkpoint' }).getAttribute('aria-label')).toBe(
        'Faces!',
      );
      words.componentInstance.status.set('success');
      words.detectChanges();
      expect(says('app')).toBe('Planet ist fertig: Done');
      expect(says('own')).toBe('Monde ist fertig: Done');
    });
  });
});

describe('KawaiProgressBarComponent looks', () => {
  @Component({
    template: `
      <kawai-progress-bar id="glass" look="glass" label="Generating" [value]="40" />
      <kawai-progress-bar id="plain" label="Generating" [value]="40" />
    `,
    imports: [KawaiProgressBarComponent],
  })
  class LooksHostComponent {}

  let fixture: ComponentFixture<LooksHostComponent>;

  function host(id: string): HTMLElement {
    const found = (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(`#${id}`);
    if (!found) {
      throw new Error(`#${id} not rendered`);
    }
    return found;
  }
  function style(params: { id: string; name: string }): string {
    const { id, name } = params;
    return host(id).style.getPropertyValue(name);
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        // The default variant with a look of its own, as an app adds one.
        provideKawaiDefaults({
          looks: { plain: { progressBar: { primary: { fill: { shadow: '0 0 4px red' } } } } },
        }),
      ],
    });
    fixture = TestBed.createComponent(LooksHostComponent);
    await fixture.whenStable();
  });

  it('has the built-in glass', () => {
    expect(style({ id: 'glass', name: '--_kawai-progress-bar-variant-track-background' })).toBe(
      'var(--kawai-sys-color-glass-track)',
    );
    expect(
      style({ id: 'glass', name: '--_kawai-progress-bar-variant-track-backdrop-filter' }),
    ).toBe('var(--kawai-sys-glass-backdrop-filter)');
  });

  it('sets the looks a variant gives on the host, in every state', () => {
    expect(style({ id: 'plain', name: '--_kawai-progress-bar-variant-fill-shadow' })).toBe(
      '0 0 4px red',
    );
    expect(style({ id: 'plain', name: '--_kawai-progress-bar-variant-fill-shadow-error' })).toBe(
      'none',
    ); // a distinct state
    expect(style({ id: 'plain', name: '--_kawai-progress-bar-variant-fill-backdrop-filter' })).toBe(
      '',
    ); // never set
  });
});
