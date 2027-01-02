import { NgTemplateOutlet, isPlatformBrowser } from '@angular/common';
import {
  Component,
  DestroyRef,
  ElementRef,
  NgZone,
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
import { warnAboutHostAria } from '../../../utils/control/host-aria';
import { optionalBooleanAttribute } from '../../../utils/options/attributes';
import {
  KawaiDeepPartial,
  resolveOptionsChain,
  resolveValueChain,
} from '../../../utils/options/options';
import { HOST_STYLING, HostStyling } from '../../../utils/styling/host-styling';
import { injectKawaiStyling } from '../../../utils/styling/styling';
import { KawaiLabelDirective } from '../../directives/label/label.directive';
import { KawaiLabelOptions } from '../../directives/label/label.model';
import { resolveLabelChain } from '../../directives/label/label.util';
import type { KawaiAppLookName, KawaiLook } from '../../shared/look/look.model';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import { resolveStringsChain } from '../../shared/strings/strings.util';
import { KawaiProgressBarCheckpointDirective } from './progress-bar-templates.directive';
import { ProgressBarTooltipDirective } from './progress-bar-tooltip.directive';
import { KAWAI_PROGRESS_BAR_DEFAULTS } from './progress-bar.constant';
import {
  KawaiProgressBarAnnounceOptions,
  KawaiProgressBarCheckpoint,
  KawaiProgressBarCheckpointShape,
  KawaiProgressBarCheckpointStyle,
  KawaiProgressBarCheckpointTemplateContext,
  KawaiProgressBarDefaultsConfig,
  KawaiProgressBarDisplayOptions,
  KawaiProgressBarDisplayPosition,
  KawaiProgressBarFormat,
  KawaiProgressBarSize,
  KawaiProgressBarSizeOptions,
  KawaiProgressBarStatus,
  KawaiProgressBarStatusStrings,
  KawaiProgressBarStrings,
  KawaiProgressBarVariant,
  KawaiProgressBarVariantValues,
} from './progress-bar.model';
import {
  ProgressBarScale,
  ProgressBarSegment,
  clampToScale,
  crossesMilestone,
  fillTemplate,
  scaleFraction,
  trackSegments,
} from './progress-bar.util';

/** The native attributes the progress bar takes as inputs and hands to its track. */
const NATIVE_ATTRIBUTES = ['aria-describedby'] as const;

/**
 * Milliseconds a message stays in the status region. Screen readers have picked it up by then;
 * left there, someone reading the page line by line would meet an old "25 %" after the bar.
 */
const MESSAGE_LIFETIME = 5000;

/**
 * Milliseconds the status region stays empty after the bar appears. Screen readers only announce
 * text that changes in a region they already know.
 */
const REGION_DELAY = 100;

let nextId = 0;

/** Two places along the track (0 to 1) this close are the same one: floating point error. */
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
  /** Accessible name, from `strings.checkpoint`. */
  name: string;
  /** Where it sits along the track, 0 to 1. */
  at: number;
  /** The track opens around it (`checkpointStyle.onSegments: 'gap'`, where segments meet). */
  inGap: boolean;
  context: KawaiProgressBarCheckpointTemplateContext;
}

/**
 * A labelled bar for a task that takes a while: it fills from `min` to `max` as `value` grows, or
 * shows a moving stripe while the amount done isn't known (`indeterminate`). Both are the same
 * element, so a bar can start unknown and fill later without anything moving. Not a gauge (disk
 * space, health); for a small "busy" mark use `kawai-spinner`.
 *
 * Stateless: the parent owns `value`, `indeterminate`, `buffer` and `status`. `status` ends the
 * task: `success` fills the bar, `error` leaves it where it stopped, both with a mark and the
 * `strings.status` text in place of the value text (shown with `display` `null` too). Say why a task
 * failed in your own text and link it with `aria-describedby`.
 *
 * Optional parts: `segments` splits the track, `buffer` draws a second, lighter fill, `checkpoints`
 * are points with a text in a tooltip (each a tab stop, so keep them few), and `endMark` puts a
 * dot where "full" is. `checkpointStyle` picks the shape of checkpoints and whether the track
 * opens around one where segments meet; a `kawaiProgressBarCheckpoint` template draws them instead.
 *
 * Screen readers don't announce a progress bar that changes, so the bar says it in a polite status
 * region: the label at the start, the value every 25 %, reached checkpoints and the end
 * (`announce`), each with the label, so several bars can be told apart (`strings.announce`). A
 * `value` that goes down starts a new task, announced from the start again. `format` writes the value, "58 %" by default, everywhere it is shown or heard.
 *
 * `label` takes the text or {@link KawaiLabelOptions}; it names the bar, so keep it the same
 * during a task. Configuration left out comes from `provideKawaiDefaults()` levels, then
 * `KAWAI_PROGRESS_BAR_DEFAULTS`.
 */
@Component({
  selector: 'kawai-progress-bar',
  styleUrl: './progress-bar.component.scss',
  templateUrl: './progress-bar.component.html',
  imports: [KawaiLabelDirective, NgTemplateOutlet, ProgressBarTooltipDirective],
  viewProviders: [
    {
      provide: HOST_STYLING,
      useFactory: (): HostStyling => inject(KawaiProgressBarComponent),
    },
  ],
  host: {
    '[style]': 'styling.style()',
    '[class]': 'styling.hostClass()',
    '[class.label-start]': "labelOptions().position === 'start'",
    '[class.indeterminate]': 'unknown()',
    '[class.success]': "status() === 'success'",
    '[class.error]': "status() === 'error'",
    '[class.falling]': 'falling()',
  },
})
export class KawaiProgressBarComponent<Look extends KawaiLook = KawaiAppLookName> {
  private readonly _ngZone = inject(NgZone);

  private readonly _defaultLevels = injectKawaiDefaults();

  // #region Inputs

  /** Label text, or {@link KawaiLabelOptions}. Its text also names the bar. */
  readonly label = input.required<string | KawaiDeepPartial<KawaiLabelOptions>>();
  /**
   * How far the task is, on the `min`..`max` scale. Left out: `min`. A value outside the scale is
   * drawn as empty or full, with a dev-mode warning. Once it has gone up, going down starts a new
   * task: the fill jumps back, and the task is announced from the start again.
   */
  readonly value = input<number | undefined>();
  /**
   * The amount done isn't known: a moving stripe instead of the fill. `value` is kept, but neither
   * shown nor heard. With `status` `error` the bar is empty and only the status text is heard, as
   * nobody knows how far the task got. Ignored once `status` is `success`.
   */
  readonly indeterminate = input<boolean, unknown>(false, { transform: booleanAttribute });
  /** Where the bar is empty. Default `0`; not a `provideKawaiDefaults()` setting. */
  readonly min = input<number>(0);
  /** Where the bar is full. Default `100`; not a `provideKawaiDefaults()` setting. */
  readonly max = input<number>(100);
  /**
   * `active` while the task runs, then `success` (full) or `error` (stays where it stopped; empty
   * while `indeterminate`). Back to `active` starts a new task, announced from the start again.
   */
  readonly status = input<KawaiProgressBarStatus>('active');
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
   * One at `min` or `max` makes the track shorter at that end, so it stays inside the component.
   */
  readonly checkpoints = input<readonly KawaiProgressBarCheckpoint[]>([]);
  /**
   * How checkpoints look: the shape, or {@link KawaiProgressBarCheckpointStyle}. Default
   * `{ shape: 'circle', onSegments: 'gap' }`.
   */
  readonly checkpointStyle = input<
    KawaiProgressBarCheckpointShape | KawaiDeepPartial<KawaiProgressBarCheckpointStyle>
  >();
  /** Writes the value wherever it is shown or heard. Default a rounded percentage, `58 %`. */
  readonly format = input<KawaiProgressBarFormat>();
  /**
   * Where the value text sits: the position, or {@link KawaiProgressBarDisplayOptions}; `null` for
   * none, and the status text at the end of a task then still shows, beside the bar. Default
   * `{ position: 'end', align: 'end' }`.
   */
  readonly display = input<
    KawaiProgressBarDisplayPosition | KawaiDeepPartial<KawaiProgressBarDisplayOptions> | null
  >();
  /**
   * The text the bar writes itself, for translation ({@link KawaiProgressBarStrings}): `status`,
   * shown and announced at the end (default `Done` and `Failed`); `checkpoint`, a checkpoint's
   * accessible name by state, where `{label}` is its text and `reached` is also announced (default
   * `{label}` and `{label}, reached`); `announce`, how announcements are worded, also to leave the
   * label out (default `{label}: {value}` and `{label}: {status}`).
   */
  readonly strings = input<KawaiDeepPartial<KawaiProgressBarStrings>>();
  /**
   * What screen readers hear on their own: a number of percent between milestones, or
   * {@link KawaiProgressBarAnnounceOptions}; `null` for nothing, when the app announces it itself.
   * Default `{ start: true, every: 25, end: true, checkpoints: true }`.
   */
  readonly announce = input<number | KawaiDeepPartial<KawaiProgressBarAnnounceOptions> | null>();
  /** A dot at the track's end, showing where "full" is. Default `false`. */
  readonly endMark = input<boolean | undefined, unknown>(undefined, {
    transform: optionalBooleanAttribute,
  });
  /** Native `aria-describedby` of the bar, e.g. the id of the app's error text. */
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' });
  /**
   * What the progress bar is made of: `plain`, `raised`, `glass` or a look of the app's own,
   * defined under `looks` in `provideKawaiDefaults()`. Default `plain`. See
   * {@link KawaiLookRegistry}.
   */
  readonly look = input<Look>();
  /**
   * The colors: a variant its look has. Default `primary`. See
   * {@link KawaiProgressBarVariantRegistry}.
   */
  readonly variant = input<KawaiProgressBarVariant<Look>>();
  /**
   * A name from `progressBar.sizes` in `provideKawaiDefaults()`: `sm`, `md` (default) or `lg` built in.
   * See {@link KawaiProgressBarSizeRegistry}.
   */
  readonly size = input<KawaiProgressBarSize>();
  /**
   * How much the progress bar moves: `none`, `subtle` (default) or `expressive`. Beats
   * `progressBar.motion` and the shared `motion` key in `provideKawaiDefaults()`. See
   * {@link KawaiMotion}.
   */
  readonly motion = input<KawaiMotion>();

  // #endregion Inputs

  // #region Queries

  protected readonly checkpointTemplate = contentChild<KawaiProgressBarCheckpointDirective>(
    KawaiProgressBarCheckpointDirective,
  );
  private readonly _rail = viewChild.required<ElementRef<HTMLElement>>('rail');

  // #endregion Queries

  // #region Internal state

  /** The text of the status region: announced when it changes. */
  protected readonly message = signal<string>('');
  private _messageTimer?: ReturnType<typeof setTimeout>;
  /** Screen readers know the status region by now, see {@link REGION_DELAY}. */
  private _regionReady = false;
  /** What to say once they do. */
  private _waitingMessage = '';
  /** `status` as of the last announcement check; `undefined` before the first. */
  private _lastStatus: KawaiProgressBarStatus | undefined;
  /** The furthest this task got, as a value and as a percentage: only beyond it is news. */
  private _furthest = { value: 0, percent: 0 };
  /** The current task hasn't moved up yet, see {@link _announceChange}. */
  private _fresh = true;
  protected readonly labelId = `kawai-progress-bar-${nextId++}-label`;

  // #endregion Internal state

  // #region Derived state

  /** The variant's colors and the size's lengths, as private properties on the host. */
  protected readonly styling = injectKawaiStyling<
    KawaiProgressBarVariantValues,
    KawaiProgressBarSizeOptions
  >({
    component: 'progress-bar',
    key: 'progressBar',
    look: this.look,
    variant: this.variant,
    size: this.size,
    motion: this.motion,
    defaults: KAWAI_PROGRESS_BAR_DEFAULTS,
  });
  /** `provideKawaiDefaults()` levels above this bar, app level first. */
  private readonly _defaults = computed<readonly (KawaiProgressBarDefaultsConfig | undefined)[]>(
    () => this._defaultLevels().map((level) => level.progressBar),
  );
  protected readonly labelOptions = computed<KawaiLabelOptions>(() =>
    resolveLabelChain({
      levels: this._defaultLevels(),
      own: (level) => level.progressBar?.label,
      input: this.label(),
      defaults: KAWAI_PROGRESS_BAR_DEFAULTS.label,
    }),
  );
  private readonly _formatValue = computed<KawaiProgressBarFormat>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.format), this.format()],
      fallback: KAWAI_PROGRESS_BAR_DEFAULTS.format,
    }),
  );
  private readonly _displayOptions = computed<KawaiProgressBarDisplayOptions | null>(() =>
    resolveOptionsChain({
      levels: [...this._defaults().map((level) => level?.display), this.display()],
      defaults: KAWAI_PROGRESS_BAR_DEFAULTS.display,
      shorthandKey: 'position',
    }),
  );
  private readonly _stringsValue = computed<KawaiProgressBarStrings>(() =>
    resolveStringsChain({
      levels: this._defaultLevels(),
      component: 'progressBar',
      own: (level) => level.progressBar?.strings,
      input: this.strings(),
      defaults: KAWAI_PROGRESS_BAR_DEFAULTS.strings,
    }),
  );
  protected readonly statusStrings = computed<KawaiProgressBarStatusStrings>(
    () => this._stringsValue().status,
  );
  protected readonly checkpointStyleValue = computed<KawaiProgressBarCheckpointStyle>(() =>
    resolveOptionsChain({
      levels: [...this._defaults().map((level) => level?.checkpointStyle), this.checkpointStyle()],
      defaults: KAWAI_PROGRESS_BAR_DEFAULTS.checkpointStyle,
      shorthandKey: 'shape',
    }),
  );
  private readonly _announceOptions = computed<KawaiProgressBarAnnounceOptions | null>(() =>
    resolveOptionsChain({
      levels: [...this._defaults().map((level) => level?.announce), this.announce()],
      defaults: KAWAI_PROGRESS_BAR_DEFAULTS.announce,
      shorthandKey: 'every',
    }),
  );
  protected readonly endMarkValue = computed<boolean>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.endMark), this.endMark()],
      fallback: KAWAI_PROGRESS_BAR_DEFAULTS.endMark,
    }),
  );
  private readonly _scale = computed<ProgressBarScale>(() => ({
    min: this.min(),
    max: this.max(),
  }));
  /** The stripe shows: `indeterminate`, until the task ends. */
  protected readonly unknown = computed<boolean>(
    () => this.indeterminate() && this.status() === 'active',
  );
  /** How far the task is can be said: always on success, else unless `indeterminate`. */
  protected readonly known = computed<boolean>(
    () => this.status() === 'success' || !this.indeterminate(),
  );
  /** `value` within the scale. */
  private readonly _clamped = computed<number>(() =>
    clampToScale({ value: this.value() ?? this.min(), scale: this._scale() }),
  );
  /** What the bar shows, on the scale: a success is full whatever `value` says. */
  protected readonly shown = computed<number>(() =>
    this.status() === 'success' ? this.max() : this._clamped(),
  );
  /** How much of the track is filled, 0 to 1; nothing while not known. */
  protected readonly fraction = computed<number>(() => {
    if (!this.known()) {
      return 0;
    }
    return this.status() === 'success'
      ? 1
      : scaleFraction({ value: this._clamped(), scale: this._scale() });
  });
  /** How much of the track the buffer covers, 0 to 1, or `null` when there is none to show. */
  protected readonly bufferFraction = computed<number | null>(() => {
    const buffer = this.buffer();
    if (buffer === undefined || this.unknown() || this.status() !== 'active') {
      return null;
    }
    return Math.max(this.fraction(), scaleFraction({ value: buffer, scale: this._scale() }));
  });
  private readonly _trackParts = computed<ProgressBarSegment[]>(() =>
    trackSegments({ segments: this.segments(), scale: this._scale() }),
  );
  protected readonly segmentViews = computed<SegmentView[]>(() => {
    const segments = this._trackParts();
    const filled = this.fraction();
    const cuts = this.checkpointViews().filter(({ inGap }) => inGap);
    const cutAt = (place: number): boolean => cuts.some(({ at }) => samePlace({ a: at, b: place }));

    return segments.map((segment) => ({
      ...segment,
      complete: segments.length > 1 && gotTo({ filled: filled, place: segment.end }),
      cutStart: cutAt(segment.start),
      cutEnd: cutAt(segment.end),
    }));
  });
  /** In the order they sit on the bar, which is also their tab order. */
  protected readonly checkpointViews = computed<CheckpointView[]>(() => {
    const { min, max } = this._scale();
    const labels = this._stringsValue().checkpoint;
    const parts = this._trackParts();
    const gaps = parts.length > 1 && this.checkpointStyleValue().onSegments === 'gap';

    return this.checkpoints()
      .filter(({ value }) => value >= min && value <= max)
      .sort((a, b) => a.value - b.value)
      .map(({ value, label }, index) => {
        const at = scaleFraction({ value: value, scale: this._scale() });
        const reached = this.known() && gotTo({ filled: this.fraction(), place: at });

        return {
          text: label,
          name: fillTemplate({
            template: reached ? labels.reached : labels.pending,
            values: { label: label },
          }),
          at: at,
          inGap:
            gaps &&
            parts.some(
              ({ start, end }) => samePlace({ a: at, b: start }) || samePlace({ a: at, b: end }),
            ),
          context: {
            $implicit: reached,
            reached: reached,
            label: label,
            value: value,
            index: index,
            status: this.status(),
          },
        };
      });
  });
  /** A checkpoint sits at the track's start, or at its end: the track leaves room for it there. */
  protected readonly startTaken = computed<boolean>(() =>
    this.checkpointViews().some(({ at }) => samePlace({ a: at, b: 0 })),
  );
  protected readonly endTaken = computed<boolean>(() =>
    this.checkpointViews().some(({ at }) => samePlace({ a: at, b: 1 })),
  );
  /** With `display` `null` only the status text shows, at the default place. */
  protected readonly displayLayout = computed<KawaiProgressBarDisplayOptions>(
    () => this._displayOptions() ?? KAWAI_PROGRESS_BAR_DEFAULTS.display,
  );
  /** The texts that keep the value text's space, so the bar never changes length. */
  protected readonly valueSpaces = computed<string[]>(() => {
    if (!this._displayOptions()) {
      return [];
    }
    const { min, max } = this._scale();
    return [min, max].map((value) => this._formatValue()(value, min, max));
  });
  private readonly _valueText = computed<string>(() => {
    const { min, max } = this._scale();
    return this._formatValue()(this.shown(), min, max);
  });
  /** What is written beside the bar now: the value, the status text, or nothing. */
  protected readonly displayText = computed<string>(() => {
    const status = this.status();
    if (status !== 'active') {
      return this.statusStrings()[status];
    }
    return this._displayOptions() && !this.unknown() ? this._valueText() : '';
  });
  /**
   * What screen readers say for the bar: the value, and how the task ended. The text beside the
   * bar is hidden from them, so this is where they find it.
   */
  protected readonly ariaValueText = computed<string | null>(() => {
    if (this.unknown()) {
      return null;
    }
    const { success, error } = this.statusStrings();
    switch (this.status()) {
      case 'active':
        return this._valueText();
      case 'success':
        return success;
      case 'error':
        return this.known() ? `${this._valueText()}, ${error}` : error;
    }
  });
  /** The fill just went down (a new task): it jumps there instead of running backwards. */
  protected readonly falling = linkedSignal<number, boolean>({
    source: this.fraction,
    computation: (fraction, previous) => previous !== undefined && fraction < previous.source,
  });
  /** The same as `falling`, for the buffer. */
  protected readonly bufferFalling = linkedSignal<number | null, boolean>({
    source: this.bufferFraction,
    computation: (fraction, previous) => (fraction ?? 0) < (previous?.source ?? 0),
  });

  // #endregion Derived state

  // #region Lifecycle

  constructor() {
    // Static attributes are already on the host here; their inputs keep the values.
    const host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    for (const name of NATIVE_ATTRIBUTES) {
      host.removeAttribute(name);
    }

    // Never on the server, where nothing is announced and a timer would only hold up the render.
    if (isPlatformBrowser(inject(PLATFORM_ID))) {
      effect(() => {
        const status = this.status();
        const known = this.known();
        const value = this._clamped();
        const percent = scaleFraction({ value: value, scale: this._scale() }) * 100;

        // Only a change of the task is news, not new options or a translated label.
        untracked(() => {
          this._announceChange({ status: status, known: known, value: value, percent: percent });
        });
      });
      inject(DestroyRef).onDestroy(() => {
        clearTimeout(this._messageTimer);
      });
    }

    this._warnAboutInputs();
    if (isDevMode()) {
      warnAboutHostAria({
        host: host,
        selector: 'kawai-progress-bar',
        inputs: NATIVE_ATTRIBUTES,
        target: 'bar',
      });
    }
  }

  // #endregion Lifecycle

  // #region Private methods

  /**
   * Says what changed in the task, if `announce` wants it said. A value that goes down starts a new
   * task, unless the current one hasn't moved up yet: an app may set `status` back to `active`
   * first and reset `value` a moment later.
   */
  private _announceChange(now: {
    status: KawaiProgressBarStatus;
    known: boolean;
    value: number;
    percent: number;
  }): void {
    const { status, known, value, percent } = now;
    const previous = this._lastStatus;
    this._lastStatus = status;
    if (!previous) {
      this._startTimer({
        delay: REGION_DELAY,
        run: () => {
          this._regionReady = true;
          this._say(this._waitingMessage);
        },
      });
    }

    const changed = status !== previous;
    if (status !== 'active') {
      if (changed && previous) {
        this._sayEnd(status);
      }
      return;
    }
    if (changed || value < this._furthest.value - this._tolerance()) {
      this._furthest = known
        ? { value: value, percent: percent }
        : { value: this.min(), percent: 0 };

      if (!changed && this._fresh) {
        return;
      }

      this._fresh = true;
      this._say(this._announceOptions()?.start ? this.labelOptions().text : '');
      return;
    }
    if (!known) {
      return;
    }

    const text = this._progressMessage({ value: value, percent: percent });
    if (text) {
      this._say(text);
    }
  }

  /** The milestone and checkpoints passed since the furthest point of this task, which moves on. */
  private _progressMessage(now: { value: number; percent: number }): string {
    const { value, percent } = now;
    const options = this._announceOptions();
    const from = this._furthest;

    if (value > from.value) {
      this._fresh = false;
    }

    this._furthest = {
      value: Math.max(value, from.value),
      percent: Math.max(percent, from.percent),
    };

    if (!options) {
      return '';
    }

    const parts: string[] = [];
    if (crossesMilestone({ from: from.percent, to: percent, every: options.every })) {
      parts.push(this._valueText());
    }

    if (options.checkpoints) {
      const { reached } = this._stringsValue().checkpoint;
      const tolerance = this._tolerance();

      for (const { text, context } of this.checkpointViews()) {
        const point = context.value - tolerance;
        if (point > from.value && point <= value) {
          parts.push(fillTemplate({ template: reached, values: { label: text } }));
        }
      }
    }

    if (!parts.length) {
      return '';
    }

    return fillTemplate({
      template: this._stringsValue().announce.progress,
      values: {
        label: this.labelOptions().text,
        value: parts.join('. '),
      },
    });
  }

  /** Says how the task ended, or clears what was being said about it. */
  private _sayEnd(status: Exclude<KawaiProgressBarStatus, 'active'>): void {
    const text = fillTemplate({
      template: this._stringsValue().announce.end,
      values: {
        label: this.labelOptions().text,
        status: this.statusStrings()[status],
      },
    });
    this._say(this._announceOptions()?.end ? text : '');
  }

  /** Puts `text` in the status region, and takes it out again once it has been heard. */
  private _say(text: string): void {
    if (!this._regionReady) {
      this._waitingMessage = text;
      return;
    }

    clearTimeout(this._messageTimer);
    this.message.set(text);

    if (!text) {
      return;
    }

    this._startTimer({
      delay: MESSAGE_LIFETIME,
      run: () => {
        this.message.set('');
      },
    });
  }

  /** Outside the Angular zone: in apps with zone.js a pending timer keeps the app unstable. */
  private _startTimer(params: { delay: number; run: () => void }): void {
    const { delay, run } = params;
    this._messageTimer = this._ngZone.runOutsideAngular(() => setTimeout(run, delay));
  }

  /** {@link SAME_PLACE} on the `min`..`max` scale. */
  private _tolerance(): number {
    const { min, max } = this._scale();
    return Math.max(0, max - min) * SAME_PLACE;
  }

  /** Dev mode: empty names, values that can't be drawn, and checkpoints on top of each other. */
  private _warnAboutInputs(): void {
    if (isDevMode()) {
      effect(() => {
        if (this.labelOptions().text) {
          return;
        }
        console.warn('kawai-progress-bar: `label` has no text, so the bar has no accessible name.');
      });

      const namelessCheckpoint = computed<boolean>(() =>
        this.checkpoints().some(({ label }) => !label),
      );
      effect(() => {
        if (!namelessCheckpoint()) {
          return;
        }
        console.warn(
          'kawai-progress-bar: a checkpoint has no `label`, so it has no accessible name.',
        );
      });

      // Computed, so a bar that stays outside warns once, not on every new value.
      const emptyScale = computed<boolean>(() => !(this.max() > this.min()));
      const valueOutside = computed<boolean>(() => {
        const value = this.value();
        return !emptyScale() && value !== undefined && this._clamped() !== value;
      });
      const checkpointsOutside = computed<boolean>(
        () => !emptyScale() && this.checkpointViews().length < this.checkpoints().length,
      );

      effect(() => {
        if (!emptyScale()) {
          return;
        }
        console.warn('kawai-progress-bar: `max` must be above `min`; the bar stays empty.');
      });

      effect(() => {
        if (!valueOutside()) {
          return;
        }
        console.warn(
          'kawai-progress-bar: `value` is outside `min`..`max`, so the bar is drawn empty or full.',
        );
      });

      effect(() => {
        if (!checkpointsOutside()) {
          return;
        }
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
          if (ats.length < 2) {
            return;
          }

          const rail = this._rail().nativeElement;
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

  // #endregion Private methods
}

/** Whether two places along the track (0 to 1) are the same one. */
function samePlace(params: { a: number; b: number }): boolean {
  const { a, b } = params;
  return Math.abs(a - b) < SAME_PLACE;
}

/** Whether a fill (0 to 1) got to a place along the track. */
function gotTo(params: { filled: number; place: number }): boolean {
  const { filled, place } = params;
  return filled > place - SAME_PLACE;
}
