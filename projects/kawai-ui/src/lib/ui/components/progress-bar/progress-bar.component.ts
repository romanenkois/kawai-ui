import { NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  PLATFORM_ID,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  isDevMode,
  linkedSignal,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

import { injectKawaiDefaults } from '../../../defaults/kawai-defaults';
import { optionalBooleanAttribute } from '../../../utils/attributes';
import { warnAboutHostAria } from '../../../utils/host-aria';
import { KawaiDeepPartial, resolveOptionsChain, resolveValueChain } from '../../../utils/options';
import { LabelDirective } from '../../directives/label/label.directive';
import { KawaiLabelOptions } from '../../directives/label/label.model';
import { resolveLabelChain } from '../../directives/label/label.util';
import { ProgressBarCheckpointDirective } from './progress-bar-templates.directive';
import { ProgressBarTooltipDirective } from './progress-bar-tooltip.directive';
import { KAWAI_PROGRESS_BAR_DEFAULTS } from './progress-bar.constant';
import {
  ProgressBarAnnounceOptions,
  ProgressBarCheckpoint,
  ProgressBarCheckpointLabels,
  ProgressBarCheckpointShape,
  ProgressBarCheckpointStyle,
  ProgressBarCheckpointTemplateContext,
  ProgressBarDefaultsConfig,
  ProgressBarDisplayOptions,
  ProgressBarFormat,
  ProgressBarStatus,
  ProgressBarStatusLabels,
} from './progress-bar.model';
import {
  ProgressBarScale,
  ProgressBarSegment,
  clampToScale,
  crossesMilestone,
  scaleFraction,
  trackSegments,
} from './progress-bar.util';

/** Stands for the checkpoint's text in `checkpointLabels`. */
const LABEL_PLACEHOLDER = '{label}';

/** The native attributes the progress bar takes as inputs and hands to its track. */
const NATIVE_ATTRIBUTES = ['aria-describedby'] as const;

/**
 * Milliseconds a message stays in the status region. Screen readers have picked it up by then;
 * left there, someone reading the page line by line would meet an old "25 %" after the bar.
 */
const MESSAGE_LIFETIME = 5000;

let nextId = 0;

/** Two places along the track (0 to 1) this close are the same one. */
const SAME_PLACE = 1e-9;

/** A segment as drawn. */
interface SegmentView extends ProgressBarSegment {
  /** Full, when the bar has `segments`. */
  complete: boolean;
  /** The track opens around a checkpoint at its start, or at its end. */
  cutStart: boolean;
  cutEnd: boolean;
}

/** A checkpoint as drawn. */
interface CheckpointView {
  text: string;
  /** Accessible name, from `checkpointLabels`. */
  name: string;
  /** Where it sits along the track, 0 to 1. */
  at: number;
  context: ProgressBarCheckpointTemplateContext;
}

/**
 * A labelled bar for a task that takes a while: it fills from `min` to `max` as `value` grows, or
 * shows a moving stripe while the amount done isn't known (`indeterminate`). Both are the same
 * element, so a bar can start unknown and fill later without anything moving. Not a gauge (disk
 * space, health); for a small "busy" mark use `kawai-spinner`.
 *
 * Stateless: the parent owns `value`, `indeterminate`, `buffer` and `status`. `status` ends the
 * task: `success` fills the bar, `error` leaves it where it stopped, both with a mark and the
 * `statusLabels` text in place of the value text (shown with `display` `null` too). Say why a task
 * failed in your own text and link it with `aria-describedby`.
 *
 * Optional parts: `segments` splits the track, `buffer` draws a second, lighter fill, `checkpoints`
 * are points with a text in a tooltip (each a tab stop, so keep them few), and `endMark` puts a
 * dot where "full" is. `checkpointStyle` picks the shape of checkpoints and whether the track
 * opens around one where segments meet; a `kawaiProgressBarCheckpoint` template draws them instead.
 *
 * Screen readers don't announce a progress bar that changes, so the bar says it in a polite status
 * region: the label at the start, the value every 25 %, reached checkpoints and the end
 * (`announce`). `format` writes the value, "58 %" by default, everywhere it is shown or heard.
 *
 * `label` takes the text or {@link KawaiLabelOptions}; it names the bar, so keep it the same
 * during a task. Configuration left out comes from `provideKawaiDefaults()` levels, then
 * `KAWAI_PROGRESS_BAR_DEFAULTS`.
 */
@Component({
  selector: 'kawai-progress-bar',
  host: {
    '[class.label-start]': "labelOptions().position === 'start'",
    '[class.indeterminate]': 'unknown()',
    '[class.success]': "status() === 'success'",
    '[class.error]': "status() === 'error'",
    '[class.falling]': 'falling()',
  },
  imports: [LabelDirective, NgTemplateOutlet, ProgressBarTooltipDirective],
  templateUrl: './progress-bar.component.html',
  styleUrl: './progress-bar.component.scss',
})
export class ProgressBarComponent {
  /** Label text, or {@link KawaiLabelOptions}. Its text also names the bar. */
  readonly label = input.required<string | KawaiDeepPartial<KawaiLabelOptions>>();
  /**
   * How far the task is, on the `min`..`max` scale. Left out: `min`. A value outside the scale is
   * drawn as empty or full, with a dev-mode warning.
   */
  readonly value = input<number | undefined>();
  /**
   * The amount done isn't known: a moving stripe instead of the fill. `value` is kept, but neither
   * shown nor heard. Ignored once `status` is `success` or `error`.
   */
  readonly indeterminate = input<boolean, unknown>(false, { transform: booleanAttribute });
  /** Where the bar is empty. Default `0`; not a `provideKawaiDefaults()` setting. */
  readonly min = input<number>(0);
  /** Where the bar is full. Default `100`; not a `provideKawaiDefaults()` setting. */
  readonly max = input<number>(100);
  /**
   * `active` while the task runs, then `success` (full) or `error` (stays where it stopped). Back
   * to `active` starts a new task, announced from the start again.
   */
  readonly status = input<ProgressBarStatus>('active');
  /**
   * A second, lighter fill ahead of the main one, e.g. loaded but not processed yet. On the same
   * scale as `value`, and never behind it. Only seen, and only while `active` and not
   * `indeterminate`.
   */
  readonly buffer = input<number | undefined>();
  /**
   * Splits the track: a count of equal parts (`5`), or the values where parts end
   * (`[10, 40, 70, 100]`; `max` is added when missing). Only a look: `value` keeps its scale.
   */
  readonly segments = input<number | readonly number[] | undefined>();
  /**
   * Points on the bar with a text, shown in a tooltip on hover and keyboard focus. Each is a tab
   * stop and needs about 24px of the bar for itself; closer ones overlap, with a dev-mode warning.
   */
  readonly checkpoints = input<readonly ProgressBarCheckpoint[]>([]);
  /**
   * Accessible name of a checkpoint by state, for translation; `{label}` is its text. The
   * `reached` one is also announced. Default `{label}` and `{label}, reached`.
   */
  readonly checkpointLabels = input<KawaiDeepPartial<ProgressBarCheckpointLabels>>();
  /**
   * How checkpoints look: the shape, or {@link ProgressBarCheckpointStyle}. Default
   * `{ shape: 'circle', onSegments: 'gap' }`.
   */
  readonly checkpointStyle = input<
    ProgressBarCheckpointShape | KawaiDeepPartial<ProgressBarCheckpointStyle>
  >();
  /** Writes the value wherever it is shown or heard. Default a rounded percentage, `58 %`. */
  readonly format = input<ProgressBarFormat>();
  /**
   * Where the value text sits ({@link ProgressBarDisplayOptions}), or `null` for none; the status
   * text at the end of a task then still shows, beside the bar. Default
   * `{ position: 'end', align: 'end' }`.
   */
  readonly display = input<KawaiDeepPartial<ProgressBarDisplayOptions> | null>();
  /** The text shown and announced at the end, for translation. Default `Done` and `Failed`. */
  readonly statusLabels = input<KawaiDeepPartial<ProgressBarStatusLabels>>();
  /**
   * What screen readers hear on their own: a number of percent between milestones, or
   * {@link ProgressBarAnnounceOptions}; `null` for nothing, when the app announces it itself.
   * Default `{ start: true, every: 25, end: true, checkpoints: true }`.
   */
  readonly announce = input<number | KawaiDeepPartial<ProgressBarAnnounceOptions> | null>();
  /** A dot at the track's end, showing where "full" is. Default `false`. */
  readonly endMark = input<boolean | undefined, unknown>(undefined, {
    transform: optionalBooleanAttribute,
  });
  /** Native `aria-describedby` of the bar, e.g. the id of the app's error text. */
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' });

  protected readonly checkpointTemplate = contentChild<ProgressBarCheckpointDirective>(
    ProgressBarCheckpointDirective,
  );

  private readonly defaultLevels = injectKawaiDefaults();
  /** `provideKawaiDefaults()` levels above this bar, app level first. */
  private readonly defaults = computed<readonly (ProgressBarDefaultsConfig | undefined)[]>(() =>
    this.defaultLevels().map((level) => level.progressBar),
  );
  protected readonly labelOptions = computed<KawaiLabelOptions>(() =>
    resolveLabelChain(
      this.defaultLevels(),
      (level) => level.progressBar?.label,
      this.label(),
      KAWAI_PROGRESS_BAR_DEFAULTS.label,
    ),
  );
  private readonly formatValue = computed<ProgressBarFormat>(() =>
    resolveValueChain(
      [...this.defaults().map((level) => level?.format), this.format()],
      KAWAI_PROGRESS_BAR_DEFAULTS.format,
    ),
  );
  private readonly displayOptions = computed<ProgressBarDisplayOptions | null>(() =>
    resolveOptionsChain(
      [...this.defaults().map((level) => level?.display), this.display()],
      KAWAI_PROGRESS_BAR_DEFAULTS.display,
      'position',
    ),
  );
  protected readonly statusLabelsValue = computed<ProgressBarStatusLabels>(() =>
    resolveOptionsChain(
      [...this.defaults().map((level) => level?.statusLabels), this.statusLabels()],
      KAWAI_PROGRESS_BAR_DEFAULTS.statusLabels,
      'success',
    ),
  );
  private readonly checkpointLabelsValue = computed<ProgressBarCheckpointLabels>(() =>
    resolveOptionsChain(
      [...this.defaults().map((level) => level?.checkpointLabels), this.checkpointLabels()],
      KAWAI_PROGRESS_BAR_DEFAULTS.checkpointLabels,
      'pending',
    ),
  );
  protected readonly checkpointStyleValue = computed<ProgressBarCheckpointStyle>(() =>
    resolveOptionsChain(
      [...this.defaults().map((level) => level?.checkpointStyle), this.checkpointStyle()],
      KAWAI_PROGRESS_BAR_DEFAULTS.checkpointStyle,
      'shape',
    ),
  );
  private readonly announceOptions = computed<ProgressBarAnnounceOptions | null>(() =>
    resolveOptionsChain(
      [...this.defaults().map((level) => level?.announce), this.announce()],
      KAWAI_PROGRESS_BAR_DEFAULTS.announce,
      'every',
    ),
  );
  protected readonly endMarkValue = computed<boolean>(() =>
    resolveValueChain(
      [...this.defaults().map((level) => level?.endMark), this.endMark()],
      KAWAI_PROGRESS_BAR_DEFAULTS.endMark,
    ),
  );

  private readonly scale = computed<ProgressBarScale>(() => ({ min: this.min(), max: this.max() }));
  /** The stripe shows: `indeterminate`, until the task ends. */
  protected readonly unknown = computed<boolean>(
    () => this.indeterminate() && this.status() === 'active',
  );
  /** `value` within the scale. */
  private readonly clamped = computed<number>(() =>
    clampToScale(this.value() ?? this.min(), this.scale()),
  );
  /** What the bar shows, on the scale: a success is full whatever `value` says. */
  protected readonly shown = computed<number>(() =>
    this.status() === 'success' ? this.max() : this.clamped(),
  );
  /** How much of the track is filled, 0 to 1; nothing while unknown. */
  protected readonly fraction = computed<number>(() => {
    if (this.unknown()) return 0;
    return this.status() === 'success' ? 1 : scaleFraction(this.clamped(), this.scale());
  });
  /** The fill just went down (a new task): it jumps there instead of running backwards. */
  protected readonly falling = linkedSignal<number, boolean>({
    source: this.fraction,
    computation: (fraction, previous) => previous !== undefined && fraction < previous.source,
  });
  /** How much of the track the buffer covers, 0 to 1, or `null` when there is none to show. */
  protected readonly bufferFraction = computed<number | null>(() => {
    const buffer = this.buffer();
    if (buffer === undefined || this.unknown() || this.status() !== 'active') return null;
    return Math.max(this.fraction(), scaleFraction(buffer, this.scale()));
  });

  protected readonly segmentViews = computed<SegmentView[]>(() => {
    const segments = trackSegments(this.segments(), this.scale());
    const split = segments.length > 1;
    const filled = this.fraction();
    const cuts =
      split && this.checkpointStyleValue().onSegments === 'gap'
        ? this.checkpointViews().map(({ at }) => at)
        : [];
    const cutAt = (place: number): boolean => cuts.some((at) => Math.abs(at - place) < SAME_PLACE);
    return segments.map((segment) => ({
      ...segment,
      complete: split && filled >= segment.end,
      cutStart: cutAt(segment.start),
      cutEnd: cutAt(segment.end),
    }));
  });
  /** In the order they sit on the bar, which is also their tab order. */
  protected readonly checkpointViews = computed<CheckpointView[]>(() => {
    const { min, max } = this.scale();
    const labels = this.checkpointLabelsValue();
    return this.checkpoints()
      .filter(({ value }) => value >= min && value <= max)
      .sort((a, b) => a.value - b.value)
      .map(({ value, label }, index) => {
        const reached = !this.unknown() && this.shown() >= value;
        return {
          text: label,
          name: withLabel(reached ? labels.reached : labels.pending, label),
          at: scaleFraction(value, this.scale()),
          context: { $implicit: reached, reached, label, value, index, status: this.status() },
        };
      });
  });

  /** With `display` `null` only the status text shows, at the default place. */
  protected readonly displayLayout = computed<ProgressBarDisplayOptions>(
    () => this.displayOptions() ?? KAWAI_PROGRESS_BAR_DEFAULTS.display,
  );
  /** The texts that keep the value text's space, so the bar never changes length. */
  protected readonly valueSpaces = computed<string[]>(() => {
    if (!this.displayOptions()) return [];
    const { min, max } = this.scale();
    return [min, max].map((value) => this.formatValue()(value, min, max));
  });
  private readonly valueText = computed<string>(() => {
    const { min, max } = this.scale();
    return this.formatValue()(this.shown(), min, max);
  });
  /** What is written beside the bar now: the value, the status text, or nothing. */
  protected readonly displayText = computed<string>(() => {
    const status = this.status();
    if (status !== 'active') return this.statusLabelsValue()[status];
    return this.displayOptions() && !this.unknown() ? this.valueText() : '';
  });
  /**
   * What screen readers say for the bar: the value, and how the task ended. The text beside the
   * bar is hidden from them, so this is where they find it.
   */
  protected readonly ariaValueText = computed<string | null>(() => {
    if (this.unknown()) return null;
    const { success, error } = this.statusLabelsValue();
    switch (this.status()) {
      case 'active':
        return this.valueText();
      case 'success':
        return success;
      case 'error':
        return `${this.valueText()}, ${error}`;
    }
  });

  /** The text of the status region: announced when it changes. */
  protected readonly message = signal<string>('');
  private messageTimer?: ReturnType<typeof setTimeout>;
  /** `status` as of the last announcement check; `undefined` before the first. */
  private lastStatus: ProgressBarStatus | undefined;
  /** The furthest this task got, as a value and as a percentage: only beyond it is news. */
  private furthest = { value: 0, percent: 0 };
  /** The current task hasn't moved up yet, see {@link progressMessage}. */
  private fresh = true;

  private readonly rail = viewChild.required<ElementRef<HTMLElement>>('rail');
  protected readonly labelId = `kawai-progress-bar-${nextId++}-label`;

  constructor() {
    // Static attributes are already on the host here; their inputs keep the values.
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    for (const name of NATIVE_ATTRIBUTES) host.removeAttribute(name);

    // Never on the server, where nothing is announced and a timer would only hold up the render.
    if (isPlatformBrowser(inject(PLATFORM_ID))) {
      effect(() => {
        const status = this.status();
        const known = !this.unknown();
        const value = this.clamped();
        const percent = scaleFraction(value, this.scale()) * 100;
        // Only a change of the task is news, not new options or a translated label.
        untracked(() => {
          this.announceChange({ status, known, value, percent });
        });
      });
      inject(DestroyRef).onDestroy(() => {
        clearTimeout(this.messageTimer);
      });
    }

    this.warnAboutInputs();
    if (isDevMode()) {
      warnAboutHostAria(host, 'kawai-progress-bar', NATIVE_ATTRIBUTES, 'bar');
    }
  }

  /** Says what changed in the task, if `announce` wants it said. */
  private announceChange(now: {
    status: ProgressBarStatus;
    known: boolean;
    value: number;
    percent: number;
  }): void {
    const { status, known, value, percent } = now;
    const options = this.announceOptions();
    const previous = this.lastStatus;
    this.lastStatus = status;

    if (status !== previous) {
      if (status === 'active') {
        this.furthest = known ? { value, percent } : { value: this.min(), percent: 0 };
        this.fresh = true;
        const text = options?.start ? this.labelOptions().text : '';
        // A region that appears with its text isn't announced, so the first one waits until the
        // bar is in the page.
        if (previous) this.say(text);
        else if (text) {
          this.messageTimer = setTimeout(() => {
            this.say(text);
          });
        }
      } else if (previous) {
        this.say(options?.end ? this.statusLabelsValue()[status] : '');
      }
      return;
    }
    if (status !== 'active' || !known) return;

    const text = this.progressMessage({ value, percent, options });
    if (text) this.say(text);
  }

  /**
   * The milestone and checkpoints passed since the furthest point of this task, which moves on.
   * Until a new task first moves up, that point follows the value down: an app may set `status`
   * back to `active` first and reset `value` a moment later.
   */
  private progressMessage(now: {
    value: number;
    percent: number;
    options: ProgressBarAnnounceOptions | null;
  }): string {
    const { value, percent, options } = now;
    const from = this.furthest;
    if (this.fresh && value < from.value) {
      this.furthest = { value, percent };
      return '';
    }
    if (value > from.value) this.fresh = false;
    this.furthest = {
      value: Math.max(value, from.value),
      percent: Math.max(percent, from.percent),
    };
    if (!options) return '';

    const parts: string[] = [];
    if (crossesMilestone({ from: from.percent, to: percent, every: options.every })) {
      parts.push(this.valueText());
    }
    if (options.checkpoints) {
      const { reached } = this.checkpointLabelsValue();
      for (const { text, context } of this.checkpointViews()) {
        if (context.value > from.value && context.value <= value) {
          parts.push(withLabel(reached, text));
        }
      }
    }
    return parts.join('. ');
  }

  /** Puts `text` in the status region, and takes it out again once it has been heard. */
  private say(text: string): void {
    clearTimeout(this.messageTimer);
    this.message.set(text);
    if (!text) return;
    this.messageTimer = setTimeout(() => {
      this.message.set('');
    }, MESSAGE_LIFETIME);
  }

  /** Dev mode: an empty name, values that can't be drawn, and checkpoints on top of each other. */
  private warnAboutInputs(): void {
    if (isDevMode()) {
      effect(() => {
        if (this.labelOptions().text) return;
        console.warn('kawai-progress-bar: `label` has no text, so the bar has no accessible name.');
      });

      // Computed, so a bar that stays outside warns once, not on every new value.
      const emptyScale = computed<boolean>(() => !(this.max() > this.min()));
      const valueOutside = computed<boolean>(() => {
        const value = this.value();
        return !emptyScale() && value !== undefined && this.clamped() !== value;
      });
      const checkpointsOutside = computed<boolean>(
        () => !emptyScale() && this.checkpointViews().length < this.checkpoints().length,
      );
      effect(() => {
        if (!emptyScale()) return;
        console.warn('kawai-progress-bar: `max` must be above `min`; the bar stays empty.');
      });
      effect(() => {
        if (!valueOutside()) return;
        console.warn(
          'kawai-progress-bar: `value` is outside `min`..`max`, so the bar is drawn empty or full.',
        );
      });
      effect(() => {
        if (!checkpointsOutside()) return;
        console.warn('kawai-progress-bar: a checkpoint outside `min`..`max` is not shown.');
      });

      const positions = computed<string>(() =>
        this.checkpointViews()
          .map(({ at }) => at)
          .join(' '),
      );
      afterRenderEffect({
        read: () => {
          const ats = positions().split(' ').map(Number);
          if (ats.length < 2) return;
          const rail = this.rail().nativeElement;
          const target = rail.querySelector<HTMLElement>('.checkpoint')?.offsetWidth ?? 0;
          const length = rail.offsetWidth;
          // Half a pixel for rounding. No layout (hidden, or not a browser): nothing to compare.
          if (!length || !ats.some((at, i) => i > 0 && (at - ats[i - 1]) * length < target - 0.5)) {
            return;
          }
          console.warn(
            `kawai-progress-bar: checkpoints closer than ${target}px overlap, so some can't be ` +
              'pointed at. Use fewer, or a longer bar.',
          );
        },
      });
    }
  }
}

/** A `checkpointLabels` template with the checkpoint's text in it. */
function withLabel(template: string, label: string): string {
  return template.replaceAll(LABEL_PLACEHOLDER, () => label);
}
