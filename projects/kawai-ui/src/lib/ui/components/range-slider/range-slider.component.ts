import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  isDevMode,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';

import { injectKawaiDefaults } from '../../../defaults/kawai-defaults';
import { injectKawaiHaptics } from '../../../utils/control/haptics';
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
import type { KawaiDisabledStyle } from '../../shared/disabled/disabled.model';
import type { KawaiHaptics } from '../../shared/haptics/haptics.model';
import type { KawaiAppLookName, KawaiLook } from '../../shared/look/look.model';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import {
  KawaiSliderDisplayKind,
  KawaiSliderDisplayOptions,
  KawaiSliderEndLabels,
  KawaiSliderFormat,
  KawaiSliderHandleShape,
  KawaiSliderOrientation,
  KawaiSliderReadonlyStyle,
  KawaiSliderTickOptions,
} from '../../shared/slider/slider.model';
import { resolveStringsChain } from '../../shared/strings/strings.util';
import { KawaiRangeSliderHandleDirective } from './range-slider-templates.directive';
import {
  KAWAI_RANGE_SLIDER_DEFAULTS,
  KAWAI_RANGE_SLIDER_TICK_DEFAULTS,
} from './range-slider.constant';
import {
  KawaiRangeSliderCollision,
  KawaiRangeSliderDefaultsConfig,
  KawaiRangeSliderHandleContext,
  KawaiRangeSliderSize,
  KawaiRangeSliderSizeOptions,
  KawaiRangeSliderStrings,
  KawaiRangeSliderValue,
  KawaiRangeSliderVariant,
  KawaiRangeSliderVariantValues,
} from './range-slider.model';
import {
  RangeSliderScale,
  RangeSliderTick,
  decimalFormat,
  defaultLargeStep,
  fractionOf,
  gridAtOrAbove,
  gridAtOrBelow,
  gridTop,
  scaleDecimals,
  snapToScale,
  ticksOf,
  valueAt,
} from './range-slider.util';

/** Stands for the label text in `strings`. */
const LABEL_PLACEHOLDER = '{label}';

/** The native attributes the range slider takes as inputs and hands to its handles and fields. */
const NATIVE_ATTRIBUTES = ['aria-describedby'] as const;

/** The bounds and step when left out: those of a native range and of every slider library. */
const DEFAULT_FLOOR = 0;
const DEFAULT_CEILING = 100;
const DEFAULT_STEP = 1;

/** A press this close to a handle's centre, in px, is on it: half a 24px pointer target. */
const HANDLE_REACH = 12;
/** A touch drags once it has moved this far along the track, in px, and further than across it. */
const DRAG_SLOP = 4;
/** A touch that ends at most this far across the track, in px, without having dragged is a tap. */
const TAP_SLOP = 10;

/** Float error allowed when comparing distances between handles with `minGap`. */
const EPSILON = 1e-9;

/** One of the two handles. */
type Handle = 'start' | 'end';

/** How far each handle (or its field) goes. */
type Limits = Record<Handle, { min: number; max: number }>;

/** A change of the value by one handle, which may have pushed the other along. */
interface Move {
  handle: Handle;
  /** The range shown before, which `value` may have been off. */
  from: KawaiRangeSliderValue;
  to: KawaiRangeSliderValue;
}

/** A drag or press in progress. */
interface Gesture {
  pointerId: number;
  /**
   * The handle it moves; `null` while it grabbed both at once (they sit on one value) and hasn't
   * moved yet, as the direction decides which.
   */
  handle: Handle | null;
  /** `value` when it started: `valueCommit` fires only if it changed, and a cancel restores it. */
  start: KawaiRangeSliderValue;
  /** It began on a handle, so it never jumps. */
  onHandle: boolean;
  /**
   * From the handle's centre to where it was grabbed, as a share of the track, so the handle
   * doesn't jump to the pointer; 0 for a press on the track.
   */
  offset: number;
  /** Where it began, to tell a drag from a tap or a swipe that scrolls the page. */
  x: number;
  y: number;
  /** A touch moves nothing until it drags along the track or ends as a tap. */
  waiting: boolean;
}

/** A tick mark as drawn: its place, its value as text, and whether it is in the range. */
interface ShownTick extends RangeSliderTick {
  text: string;
  reached: boolean;
}

let nextId = 0;

/**
 * A labelled slider that picks a range, `start` to `end`, in `floor`..`ceiling` (decimals too),
 * with two handles: drag either, press the track to move the nearer one there, or use the keys on
 * the focused handle (arrows by `step`, Page Up / Down and Shift+arrow by `largeStep`, Home / End
 * to its limits; Left and Right swap in right-to-left text). Each handle is a visually hidden
 * native range input, named by `strings` ("Minimum {label}", "Maximum {label}"),
 * in a group named by the label. `collision` says whether a handle stops at the other or pushes it
 * along, `minGap` apart.
 *
 * A form control: bind `[(value)]` (a {@link KawaiRangeSliderValue}), or use it with Signal Forms
 * (`[formField]`), reactive forms or `ngModel`, which all drive it through Angular's signal
 * form-control contract: they write `value` and set `disabled`, `invalid` and `touched`; Signal
 * Forms also sets `readonly`. The bounds are `floor` and `ceiling`, not `min` and `max`, which
 * the contract keeps for bounds of the value's own type; forms never set them. `value` changes
 * live while dragging; `valueCommit` fires once a change is finished. `touch` fires when focus
 * leaves it. `focus()` focuses the start handle.
 *
 * `disabled` and `readonly` keep the handles focusable and announced, but nothing changes the
 * value. `format`, `display`, `tooltip`, `ticks`, `endLabels`, `orientation` and
 * `readonlyStyle` work as on `kawai-slider`. Configuration left out comes from
 * `provideKawaiDefaults()` levels (`rangeSlider`), then `KAWAI_RANGE_SLIDER_DEFAULTS`.
 */
@Component({
  selector: 'kawai-range-slider',
  styleUrl: './range-slider.component.scss',
  templateUrl: './range-slider.component.html',
  imports: [KawaiLabelDirective, NgTemplateOutlet],
  viewProviders: [
    {
      provide: HOST_STYLING,
      useFactory: (): HostStyling => inject(KawaiRangeSliderComponent),
    },
  ],
  host: {
    '[style]': 'styling.style()',
    '[class]': 'styling.hostClass()',
    '[class.label-start]': "labelOptions().position === 'start'",
    '[class.vertical]': "orientationValue() === 'vertical'",
    '[class.disabled]': 'disabled()',
    '[class.readonly]': 'readonly()',
    '[class.readonly-locked]': "readonly() && readonlyStyleValue() === 'locked'",
    '[class.readonly-hollow]': "readonly() && readonlyStyleValue() === 'hollow'",
    '[class.readonly-track]': "readonly() && readonlyStyleValue() === 'track'",
    '[class.dragging]': 'dragging() !== null',
    '[class.jumping]': 'jumping()',
    '[class.tooltip-dismissed]': 'tooltipDismissed()',
    '[class.pointer-focus]': 'pointerFocus()',
    '[class.handle-square]': "handleClass() === 'square'",
    '[class.handle-bar]': "handleClass() === 'bar'",
    '[class.handle-diamond]': "handleClass() === 'diamond'",
    '[class.handle-custom]': "handleClass() === 'custom'",
    '[class.pointing]': 'pointingShape() !== null',
    '[class.opposite]': "pointingShape() !== null && handleShape().endsWith('-opposite')",
    '[class.display-top]': "displayOptions()?.position === 'top'",
    '[class.display-bottom]': "displayOptions()?.position === 'bottom'",
    '[class.display-end]': "displayOptions()?.position === 'end'",
    '[class.end-labels-below]': "endLabelsValue() === 'below'",
    '[class.end-labels-beside]': "endLabelsValue() === 'beside'",
    '(focusout)': 'leave($event)',
  },
})
export class KawaiRangeSliderComponent<Look extends KawaiLook = KawaiAppLookName> {
  private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly _defaultLevels = injectKawaiDefaults();

  // #region Inputs

  /** Label text, or {@link KawaiLabelOptions}. Names the group, and each handle through its name. */
  readonly label = input.required<string | KawaiDeepPartial<KawaiLabelOptions>>();
  /**
   * The text the range slider writes itself, for translation ({@link KawaiRangeSliderStrings}):
   * the accessible names of the handles and their fields, where `{label}` is replaced with the
   * label text. Default `Minimum {label}` and `Maximum {label}`.
   */
  readonly strings = input<KawaiDeepPartial<KawaiRangeSliderStrings>>();
  /**
   * The range: `{ start, end }`. Two-way: `[(value)]`. A new object on every change, live while
   * dragging; a value set from outside doesn't emit. Shown on the scale (each end at the nearest
   * step within the bounds, in order), so `floor` to `ceiling` when none is bound, but kept as it
   * is until the user changes it. A one-way `[value]` with no handler doesn't hold what is
   * shown: the user's change still shows.
   */
  readonly value = model<KawaiRangeSliderValue>({ start: -Infinity, end: Infinity });
  /** The smallest value, at the start of the track (the bottom when vertical). Default `0`. */
  readonly floor = input<number | undefined>();
  /**
   * The largest value. Default `100`. Reached only when it is a whole number of steps from
   * `floor`; otherwise the last step below it is.
   */
  readonly ceiling = input<number | undefined>();
  /** The distance between values, counted from `floor`; decimals allowed (`0.05`). Default `1`. */
  readonly step = input<number | undefined>();
  /**
   * How far Page Up / Down and Shift+arrow move. Default: a tenth of the range, as a whole number
   * of steps.
   */
  readonly largeStep = input<number | undefined>();
  /** The smallest distance between `start` and `end`. Default `0`: they may meet. */
  readonly minGap = input<number | undefined>();
  /**
   * Nothing changes the value, and it looks faded. The handles stay focusable (`aria-disabled`).
   * Forms set it from the control's disabled state.
   */
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * Nothing changes the value, but it doesn't look disabled: `readonlyStyle` says how it looks.
   * Signal Forms sets it from the schema's `readonly()`.
   */
  readonly readonly = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * The value is invalid: screen readers say "invalid" on each handle, once `touched`. Forms set
   * it from the control's validity. Link the error text with `aria-describedby`.
   */
  readonly invalid = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * The user has been through the control: only then do screen readers hear `invalid`. Forms
   * set it. Default `true`, so an app that binds `[invalid]` by hand has it heard at once.
   */
  readonly touched = input<boolean, unknown>(true, { transform: booleanAttribute });
  /**
   * What a handle dragged into the other does: `block` (default) stops it, `push` moves the other
   * along. A typed number always pushes. See {@link KawaiRangeSliderCollision}.
   */
  readonly collision = input<KawaiRangeSliderCollision>();
  /**
   * How every value is written: the display, tooltips, tick and end labels, and what screen
   * readers hear. Default (or `null`): the number with as many decimals as `step`.
   */
  readonly format = input<KawaiSliderFormat | null>();
  /**
   * The range next to the track: `text` (default; "3 – 6"), `field` (two boxes to type into), or
   * {@link KawaiSliderDisplayOptions} for its place; `null` for none.
   */
  readonly display = input<
    KawaiSliderDisplayKind | KawaiDeepPartial<KawaiSliderDisplayOptions> | null
  >();
  /** Each value above its handle while dragging or keyboard-focused; Escape hides it. Default `false`. */
  readonly tooltip = input<boolean | undefined, unknown>(undefined, {
    transform: optionalBooleanAttribute,
  });
  /** Tick marks: `steps`, a list of values, or {@link KawaiSliderTickOptions}; `null` (default) for none. */
  readonly ticks = input<'steps' | number[] | KawaiDeepPartial<KawaiSliderTickOptions> | null>();
  /** The formatted `floor` and `ceiling` at the track's ends: `below` or `beside`; `null` (default). */
  readonly endLabels = input<KawaiSliderEndLabels | null>();
  /**
   * Both handles' shape: `circle` (default), `square`, `bar` or `diamond` on the line, or
   * `triangle` or `pin` pointing at it from above
   * (`triangle-opposite`, `pin-opposite`: from below). A `kawaiRangeSliderHandle` template replaces it.
   */
  readonly handle = input<KawaiSliderHandleShape>();
  /** How a read-only range slider looks: `locked` (default: gray), `hollow`, `normal` or `track`. */
  readonly readonlyStyle = input<KawaiSliderReadonlyStyle>();
  /**
   * `horizontal` (default) or `vertical`: a column with `floor` at the bottom, its track as long
   * as `--kawai-comp-range-slider-track-length` (default 12rem).
   */
  readonly orientation = input<KawaiSliderOrientation>();
  /** Native `aria-describedby` of both handles and fields, e.g. the id of the app's error text. */
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' });
  /**
   * The range once a change is finished: the pointer let go (also outside), a key pressed, a
   * field left or Enter pressed. Not when it didn't change, nor when it is set from outside.
   */
  readonly valueCommit = output<KawaiRangeSliderValue>();
  /**
   * What the range slider is made of: `plain`, `raised`, `glass` or a look of the app's own,
   * defined under `looks` in `provideKawaiDefaults()`. Default `plain`. See
   * {@link KawaiLookRegistry}.
   */
  readonly look = input<Look>();
  /**
   * The colors: a variant its look has. Default `primary`. See
   * {@link KawaiRangeSliderVariantRegistry}.
   */
  readonly variant = input<KawaiRangeSliderVariant<Look>>();
  /**
   * A name from `rangeSlider.sizes` in `provideKawaiDefaults()`: `sm`, `md` (default) or `lg` built in.
   * See {@link KawaiRangeSliderSizeRegistry}.
   */
  readonly size = input<KawaiRangeSliderSize>();
  /**
   * What fades while it is disabled: `control` (default), or `all`, the label too. Beats
   * `rangeSlider.disabledStyle` and the shared `disabledStyle` key in `provideKawaiDefaults()`. See
   * {@link KawaiDisabledStyle}.
   */
  readonly disabledStyle = input<KawaiDisabledStyle>();
  /**
   * How much the range slider moves: `none`, `subtle` (default) or `expressive`. Beats
   * `rangeSlider.motion` and the shared `motion` key in `provideKawaiDefaults()`. See
   * {@link KawaiMotion}.
   */
  readonly motion = input<KawaiMotion>();
  /**
   * What the user feels on a phone when they move a handle: `false` (default), `true` for the
   * browser's vibration, or your own. Plays `step` on every step, and `limit` at the ends of the
   * track: `{ step: 0 }` keeps only the ends. Nothing for a typed value. Beats
   * `rangeSlider.haptics` and the shared `haptics` key in `provideKawaiDefaults()`. See
   * {@link KawaiHaptics}.
   */
  readonly haptics = input<KawaiHaptics>();
  /** Focus has left the whole control. Forms listen to it to mark the control touched. */
  readonly touch = output<void>();

  // #endregion Inputs

  // #region Queries

  private readonly _startInput = viewChild<ElementRef<HTMLInputElement>>('startInput');
  private readonly _endInput = viewChild<ElementRef<HTMLInputElement>>('endInput');
  protected readonly handleTemplate = contentChild<KawaiRangeSliderHandleDirective>(
    KawaiRangeSliderHandleDirective,
  );

  // #endregion Queries

  // #region Internal state

  /** The handle being dragged (`both` while it isn't decided yet), or `null`. */
  protected readonly dragging = signal<Handle | 'both' | null>(null);
  /** A handle was sent to a pressed point on the track: that move animates. */
  protected readonly jumping = signal<boolean>(false);
  /**
   * A press focused the handle: no focus ring or tooltip until a key is pressed. Browsers count a
   * handle focused from code during a press as keyboard focus (`:focus-visible`).
   */
  protected readonly pointerFocus = signal<boolean>(false);
  /** Escape hid the tooltips, until the next key or press, or focus leaves the handle. */
  protected readonly tooltipDismissed = signal<boolean>(false);
  private _gesture: Gesture | null = null;
  /** `value` before a change a screen reader made through a native input, until `change`. */
  private _assistStart: { value: KawaiRangeSliderValue } | null = null;
  private readonly _id = nextId++;
  protected readonly startId = `kawai-range-slider-${this._id}-start`;
  protected readonly endId = `kawai-range-slider-${this._id}-end`;
  protected readonly labelId = `kawai-range-slider-${this._id}-label`;

  // #endregion Internal state

  // #region Derived state

  /** The variant's colors and the size's lengths, as private properties on the host. */
  protected readonly styling = injectKawaiStyling<
    KawaiRangeSliderVariantValues,
    KawaiRangeSliderSizeOptions
  >({
    component: 'range-slider',
    key: 'rangeSlider',
    look: this.look,
    variant: this.variant,
    size: this.size,
    motion: this.motion,
    disabledStyle: this.disabledStyle,
    defaults: KAWAI_RANGE_SLIDER_DEFAULTS,
  });
  /** Plays the haptic of a user's action; see {@link injectKawaiHaptics}. */
  private readonly _playHaptic = injectKawaiHaptics({
    key: (level) => level.rangeSlider,
    haptics: this.haptics,
    defaults: KAWAI_RANGE_SLIDER_DEFAULTS,
  });
  /** `disabled` or `readonly`: nothing may change the value. */
  private readonly _blocked = computed<boolean>(() => this.disabled() || this.readonly());
  /** What screen readers hear: `invalid`, once `touched`. */
  protected readonly invalidHeard = computed<boolean>(() => this.invalid() && this.touched());
  protected readonly scale = computed<RangeSliderScale>(() => {
    const floor = this.floor() ?? DEFAULT_FLOOR;
    const ceiling = Math.max(this.ceiling() ?? DEFAULT_CEILING, floor);
    const step = this.step() ?? DEFAULT_STEP;
    return { floor: floor, ceiling: ceiling, step: step > 0 ? step : DEFAULT_STEP };
  });
  /** The largest value a handle reaches: `ceiling`, or the last step below it. */
  protected readonly top = computed<number>(() => gridTop(this.scale()));
  private readonly _gap = computed<number>(() => Math.max(0, this.minGap() ?? 0));
  /** The range the handles show: `value`, on the scale and in order. */
  protected readonly shown = computed<KawaiRangeSliderValue>(() => {
    const value = this.value() as KawaiRangeSliderValue | null;
    const scale = this.scale();

    const start = snapToScale({ value: value?.start ?? -Infinity, scale: scale });
    const end = snapToScale({ value: value?.end ?? Infinity, scale: scale });

    return start <= end ? { start: start, end: end } : { start: end, end: start };
  });
  protected readonly startAt = computed<number>(() =>
    fractionOf({ value: this.shown().start, scale: this.scale() }),
  );
  protected readonly endAt = computed<number>(() =>
    fractionOf({ value: this.shown().end, scale: this.scale() }),
  );
  /** The limits of each native handle: the other handle's value (`block`) or the bounds (`push`). */
  protected readonly limits = computed<Limits>(() =>
    this._limitsWith(this._collisionValue() === 'push'),
  );
  /** The limits of each typed field: a typed number always pushes. */
  protected readonly fieldLimits = computed<Limits>(() => this._limitsWith(true));
  private readonly _largeStepValue = computed<number>(() => {
    const largeStep = this.largeStep();
    return largeStep !== undefined && largeStep > 0 ? largeStep : defaultLargeStep(this.scale());
  });
  /** `provideKawaiDefaults()` levels above this range slider, app level first. */
  private readonly _defaults = computed<readonly (KawaiRangeSliderDefaultsConfig | undefined)[]>(
    () => this._defaultLevels().map((level) => level.rangeSlider),
  );
  protected readonly labelOptions = computed<KawaiLabelOptions>(() =>
    resolveLabelChain({
      levels: this._defaultLevels(),
      own: (level) => level.rangeSlider?.label,
      input: this.label(),
      defaults: KAWAI_RANGE_SLIDER_DEFAULTS.label,
    }),
  );
  private readonly _stringsValue = computed<KawaiRangeSliderStrings>(() =>
    resolveStringsChain({
      levels: this._defaultLevels(),
      component: 'rangeSlider',
      own: (level) => level.rangeSlider?.strings,
      input: this.strings(),
      defaults: KAWAI_RANGE_SLIDER_DEFAULTS.strings,
    }),
  );
  protected readonly startName = computed<string>(() =>
    this._stringsValue().startHandle.replaceAll(LABEL_PLACEHOLDER, this.labelOptions().text),
  );
  protected readonly endName = computed<string>(() =>
    this._stringsValue().endHandle.replaceAll(LABEL_PLACEHOLDER, this.labelOptions().text),
  );
  protected readonly displayOptions = computed<KawaiSliderDisplayOptions | null>(() =>
    resolveOptionsChain({
      levels: [...this._defaults().map((level) => level?.display), this.display()],
      defaults: KAWAI_RANGE_SLIDER_DEFAULTS.display,
      shorthandKey: 'kind',
    }),
  );
  protected readonly tooltipValue = computed<boolean>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.tooltip), this.tooltip()],
      fallback: KAWAI_RANGE_SLIDER_DEFAULTS.tooltip,
    }),
  );
  private readonly _tickOptions = computed<KawaiSliderTickOptions | null>(() =>
    resolveOptionsChain({
      levels: [
        KAWAI_RANGE_SLIDER_DEFAULTS.ticks,
        ...this._defaults().map((level) => level?.ticks),
        this.ticks(),
      ],
      defaults: KAWAI_RANGE_SLIDER_TICK_DEFAULTS,
      shorthandKey: 'at',
    }),
  );
  protected readonly endLabelsValue = computed<KawaiSliderEndLabels | null>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.endLabels), this.endLabels()],
      fallback: KAWAI_RANGE_SLIDER_DEFAULTS.endLabels,
    }),
  );
  protected readonly handleShape = computed<KawaiSliderHandleShape>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.handle), this.handle()],
      fallback: KAWAI_RANGE_SLIDER_DEFAULTS.handle,
    }),
  );
  /** The handles drawn: a built-in shape, or `custom` for a template. */
  protected readonly handleClass = computed<KawaiSliderHandleShape | 'custom'>(() =>
    this.handleTemplate() ? 'custom' : this.handleShape(),
  );
  /** The drawn shape that points at the line from beside it, whichever side; `null` for others. */
  protected readonly pointingShape = computed<'triangle' | 'pin' | null>(() => {
    switch (this.handleClass()) {
      case 'triangle':
      case 'triangle-opposite':
        return 'triangle';
      case 'pin':
      case 'pin-opposite':
        return 'pin';
      default:
        return null;
    }
  });
  protected readonly handleContexts = computed<Record<Handle, KawaiRangeSliderHandleContext>>(
    () => {
      const { start, end } = this.shown();
      const dragging = this.dragging();
      const base = { disabled: this.disabled(), readonly: this.readonly() };
      return {
        start: {
          ...base,
          $implicit: start,
          value: start,
          text: this.startText(),
          dragging: dragging === 'start',
          handle: 'start',
        },
        end: {
          ...base,
          $implicit: end,
          value: end,
          text: this.endText(),
          dragging: dragging === 'end',
          handle: 'end',
        },
      };
    },
  );
  protected readonly readonlyStyleValue = computed<KawaiSliderReadonlyStyle>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.readonlyStyle), this.readonlyStyle()],
      fallback: KAWAI_RANGE_SLIDER_DEFAULTS.readonlyStyle,
    }),
  );
  protected readonly orientationValue = computed<KawaiSliderOrientation>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.orientation), this.orientation()],
      fallback: KAWAI_RANGE_SLIDER_DEFAULTS.orientation,
    }),
  );
  private readonly _collisionValue = computed<KawaiRangeSliderCollision>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.collision), this.collision()],
      fallback: KAWAI_RANGE_SLIDER_DEFAULTS.collision,
    }),
  );
  private readonly _formatValue = computed<KawaiSliderFormat>(
    () =>
      resolveValueChain({
        levels: [...this._defaults().map((level) => level?.format), this.format()],
        fallback: KAWAI_RANGE_SLIDER_DEFAULTS.format,
      }) ?? decimalFormat(this.scale()),
  );
  protected readonly startText = computed<string>(() => this._formatValue()(this.shown().start));
  protected readonly endText = computed<string>(() => this._formatValue()(this.shown().end));
  protected readonly floorText = computed<string>(() => this._formatValue()(this.scale().floor));
  protected readonly ceilingText = computed<string>(() =>
    this._formatValue()(this.scale().ceiling),
  );
  protected readonly ticksShown = computed<ShownTick[]>(() => {
    const options = this._tickOptions();
    if (!options) {
      return [];
    }

    const format = this._formatValue();
    const { start, end } = this.shown();

    return ticksOf({ options: options, scale: this.scale() }).map((tick) => ({
      ...tick,
      text: format(tick.value),
      reached: tick.value >= start && tick.value <= end,
    }));
  });
  protected readonly tickLabels = computed<boolean>(() => this._tickOptions()?.labels ?? false);
  /** Each typed field's width in characters: the longest raw value on the scale. */
  protected readonly fieldChars = computed<number>(() => {
    const decimals = scaleDecimals(this.scale());
    return Math.max(
      ...[this.scale().floor, this.top()].map((value) => value.toFixed(decimals).length),
    );
  });

  // #endregion Derived state

  // #region Lifecycle

  constructor() {
    // Static attributes are already on the host here; their inputs keep the values.
    const host = this._elementRef.nativeElement;
    for (const name of NATIVE_ATTRIBUTES) {
      host.removeAttribute(name);
    }

    if (isDevMode()) {
      effect(() => {
        if (this.labelOptions().text) {
          return;
        }
        console.warn(
          'kawai-range-slider: `label` has no text, so the group and its handles have no ' +
            'accessible name.',
        );
      });
      warnAboutHostAria({
        host: host,
        selector: 'kawai-range-slider',
        inputs: NATIVE_ATTRIBUTES,
        target: 'handles',
      });
    }
  }

  // #endregion Lifecycle

  // #region Public methods

  /** Moves focus to the start handle: e.g. to the first invalid field after a failed submit. */
  focus(options?: FocusOptions): void {
    this._startInput()?.nativeElement.focus(options);
  }

  // #endregion Public methods

  // #region Template methods

  /**
   * A press on the track or a handle: focus that handle (on the track, the nearer one) and, on the
   * track, move it there.
   */
  protected pressed(params: { event: PointerEvent; rail: HTMLElement }): void {
    const { event, rail } = params;

    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }

    // One pointer at a time: a second finger never takes over a drag.
    if (this._gesture && this._gesture.pointerId !== event.pointerId) {
      return;
    }

    const start = this._startInput()?.nativeElement;
    // Inside a `<fieldset disabled>`: nothing at all. The input's own `disabled` is false there.
    if (!start || start.matches(':disabled')) {
      return;
    }

    event.preventDefault();
    this.tooltipDismissed.set(false);

    const place = this._placeOf({ event: event, rail: rail });
    const grabbed = this._grabbedAt({ target: event.target, place: place });
    const value = place && valueAt({ fraction: place.at, scale: this.scale() });
    const { start: low, end: high } = this.shown();

    let handle: Handle | null;
    if (grabbed) {
      handle = low === high ? null : grabbed;
    } else {
      handle = value === null ? 'start' : this._nearest(value);
    }

    this._inputOf(handle ?? grabbed ?? 'start')?.focus({ preventScroll: true });
    this.pointerFocus.set(true);

    if (this._blocked()) {
      return;
    }

    const waiting = event.pointerType === 'touch';

    const zone = event.currentTarget;
    if (zone instanceof Element) {
      zone.setPointerCapture(event.pointerId);
    }

    const grabbedPlace = grabbed === 'end' ? this.endAt() : this.startAt();
    this._gesture = {
      pointerId: event.pointerId,
      handle: handle,
      start: this.value(),
      onHandle: grabbed !== null,
      offset: grabbed && place ? place.at - grabbedPlace : 0,
      x: event.clientX,
      y: event.clientY,
      waiting: waiting,
    };

    if (waiting && !grabbed) {
      return;
    }

    this.dragging.set(handle ?? 'both');
    if (!grabbed && handle && value !== null) {
      this.jumping.set(true);
      this._moveAndPlay({ handle: handle, target: value });
    }
  }

  protected moved(params: { event: PointerEvent; rail: HTMLElement }): void {
    const { event, rail } = params;

    const gesture = this._gestureOf(event);
    if (!gesture) {
      return;
    }

    const place = this._placeOf({ event: event, rail: rail });
    if (!place) {
      return;
    }

    const value = valueAt({ fraction: place.at - gesture.offset, scale: this.scale() });

    if (gesture.waiting) {
      const { along, across } = this._travelOf({ event: event, gesture: gesture });
      if (along <= DRAG_SLOP || along <= across) {
        return;
      }

      gesture.waiting = false;
      if (!gesture.onHandle) {
        // A touch on the track drags the nearer handle.
        gesture.handle = this._nearest(value);
        this._inputOf(gesture.handle)?.focus({ preventScroll: true });
        this.pointerFocus.set(true);
      }
    }

    if (!gesture.handle) {
      // Both handles on one value: the direction of the first move picks one.
      const { start } = this.shown();
      if (value === start) {
        return;
      }

      gesture.handle = value < start ? 'start' : 'end';
      this._inputOf(gesture.handle)?.focus({ preventScroll: true });
      this.pointerFocus.set(true);
    }

    this.dragging.set(gesture.handle);
    this.jumping.set(false);
    this._moveAndPlay({ handle: gesture.handle, target: value });
  }

  /** The pointer let go, also outside the slider (pointer capture): commit. */
  protected released(params: { event: PointerEvent; rail: HTMLElement }): void {
    const { event, rail } = params;

    const gesture = this._gestureOf(event);
    if (!gesture) {
      return;
    }

    const tapped = this._travelOf({ event: event, gesture: gesture }).across <= TAP_SLOP;
    let move: Move | null = null;
    if (gesture.waiting && !gesture.onHandle && tapped) {
      // A tap on the track: the nearer handle goes there.
      const place = this._placeOf({ event: event, rail: rail });
      if (place) {
        const value = valueAt({ fraction: place.at, scale: this.scale() });
        const handle = this._nearest(value);

        this._inputOf(handle)?.focus({ preventScroll: true });
        this.pointerFocus.set(true);
        this.jumping.set(true);
        move = this._move({ handle: handle, target: value });
      }
    }

    this._endGesture();
    if (move) {
      this._playMove(move);
    }
  }

  /** The browser took the pointer, to scroll the page: the value goes back, with no commit. */
  protected cancelled(event: PointerEvent): void {
    const gesture = this._gestureOf(event);
    if (!gesture) {
      return;
    }
    if (!this._blocked() && !sameRange({ a: gesture.start, b: this.value() })) {
      this.value.set(gesture.start);
    }
    this._endGesture();
  }

  /** Capture was lost some other way: what was dragged so far counts. */
  protected captureLost(event: PointerEvent): void {
    if (this._gestureOf(event)) {
      this._endGesture();
    }
  }

  protected keyed(params: { event: KeyboardEvent; handle: Handle; input: HTMLInputElement }): void {
    const { event, handle, input } = params;

    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    if (event.key === 'Escape') {
      // Only while one shows, so Escape still closes a dialog around the slider.
      const shows = this.dragging() !== null || !this.pointerFocus();
      if (this.tooltipValue() && shows && !this.tooltipDismissed()) {
        event.preventDefault();
        this.tooltipDismissed.set(true);
      }
      return;
    }

    const { step } = this.scale();
    const large = this._largeStepValue();
    const by = event.shiftKey ? large : step;
    const vertical = this.orientationValue() === 'vertical';
    const forward = !vertical && getComputedStyle(input).direction === 'rtl' ? -1 : 1;
    const current = this.shown()[handle];
    const limits = this.limits()[handle];

    let next: number;
    switch (event.key) {
      case 'ArrowRight':
        next = current + by * forward;
        break;
      case 'ArrowLeft':
        next = current - by * forward;
        break;
      case 'ArrowUp':
        next = current + by;
        break;
      case 'ArrowDown':
        next = current - by;
        break;
      case 'PageUp':
        next = current + large;
        break;
      case 'PageDown':
        next = current - large;
        break;
      case 'Home':
        next = limits.min;
        break;
      case 'End':
        next = limits.max;
        break;
      default:
        return;
    }

    // Also at the limits and while blocked, so the page doesn't scroll instead.
    event.preventDefault();
    this.jumping.set(false);
    this.tooltipDismissed.set(false);
    this.pointerFocus.set(false);

    if (this._blocked()) {
      return;
    }

    const move = this._move({ handle: handle, target: next });
    if (move) {
      this.valueCommit.emit(move.to);
      this._playMove(move);
    }
  }

  /**
   * A native handle changed without a key we handle: a screen reader's adjust action. Blocked, it
   * is put back.
   */
  protected assisted(params: { handle: Handle; input: HTMLInputElement }): void {
    const { handle, input } = params;

    if (this._blocked()) {
      input.value = `${this.shown()[handle]}`;
      return;
    }
    this._assistStart ??= { value: this.value() };
    this._moveAndPlay({ handle: handle, target: input.valueAsNumber });
  }

  /** The end of a screen reader's adjustment. */
  protected assistedEnd(): void {
    const start = this._assistStart;
    this._assistStart = null;
    if (start && !sameRange({ a: start.value, b: this.value() })) {
      this.valueCommit.emit(this.shown());
    }
  }

  /**
   * A typed field is left or Enter is pressed: a number goes to the nearest step, pushing the
   * other end along whatever `collision` says, so a new range can be typed in any order. An empty
   * or bad entry, and any while blocked, shows the value again. The number already shown isn't an
   * edit: a `value` off the scale stays as it is when the field is only tabbed through.
   */
  protected typed(params: { handle: Handle; field: HTMLInputElement }): void {
    const { handle, field } = params;

    const typedValue = field.valueAsNumber;
    if (Number.isFinite(typedValue) && typedValue !== this.shown()[handle]) {
      const move = this._move({ handle: handle, target: typedValue, push: true });
      if (move) {
        this.valueCommit.emit(move.to);
      }
    }
    field.value = `${this.shown()[handle]}`;
  }

  /** Touched once focus leaves the whole control, not when it moves between its parts. */
  protected leave(event: FocusEvent): void {
    this.pointerFocus.set(false);
    this.tooltipDismissed.set(false);

    const next = event.relatedTarget;
    if (next instanceof Node && this._elementRef.nativeElement.contains(next)) {
      return;
    }

    this.touch.emit();
  }

  // #endregion Template methods

  // #region Private methods

  /**
   * Moves one handle towards `target`: stopped `minGap` from the other, or pushing it along with
   * `push` (by default what `collision` says). Returns the move when the value changed.
   */
  private _move(params: { handle: Handle; target: number; push?: boolean }): Move | null {
    const { handle, target, push = this._collisionValue() === 'push' } = params;

    if (this._blocked()) {
      return null;
    }

    const scale = this.scale();
    const top = this.top();
    const gap = this._gap();
    const from = this.shown();
    let { start, end } = from;

    const wanted = snapToScale({ value: target, scale: scale });
    if (handle === 'start') {
      const limit = push ? top - gap : end - gap;
      if (limit < scale.floor - EPSILON) {
        return null;
      }

      start = Math.min(wanted, gridAtOrBelow({ limit: limit, scale: scale }));
      if (push && end - start < gap - EPSILON) {
        end = gridAtOrAbove({ limit: start + gap, scale: scale });
      }
    } else {
      const limit = push ? scale.floor + gap : start + gap;
      if (limit > top + EPSILON) {
        return null;
      }

      end = Math.max(wanted, gridAtOrAbove({ limit: limit, scale: scale }));
      if (push && end - start < gap - EPSILON) {
        start = gridAtOrBelow({ limit: end - gap, scale: scale });
      }
    }

    const next = { start: start, end: end };
    if (sameRange({ a: this.value(), b: next })) {
      return null;
    }

    this.value.set(next);
    return { handle: handle, from: from, to: next };
  }

  /** Moves one handle, like {@link _move}, and plays its haptic. */
  private _moveAndPlay(params: { handle: Handle; target: number }): void {
    const move = this._move(params);
    if (move) {
      this._playMove(move);
    }
  }

  /**
   * The haptic of a move: `limit` when the handle, or the one it pushed along, is at either end of
   * the track. Stopped by the other handle it is a `step`, and two that move play once.
   */
  private _playMove(move: Move): void {
    const { handle, from, to } = move;

    const other: Handle = handle === 'start' ? 'end' : 'start';
    const moved = to[other] === from[other] ? [to[handle]] : [to[handle], to[other]];
    const atEnd = moved.some((value) => value <= this.scale().floor || value >= this.top());
    this._playHaptic(atEnd ? 'limit' : 'step');
  }

  /** The handle nearer to `value`; past either end, that end's handle. */
  private _nearest(value: number): Handle {
    const { start, end } = this.shown();
    if (value <= start) {
      return 'start';
    }
    if (value >= end) {
      return 'end';
    }
    return value - start <= end - value ? 'start' : 'end';
  }

  /**
   * The limits of each end, `minGap` from the other end, or from the bounds with `push`. On the
   * grid of steps, as a native input counts its steps from its `min`; and never past the value
   * shown, or the input would hold another one.
   */
  private _limitsWith(push: boolean): Limits {
    const scale = this.scale();
    const { floor, ceiling } = scale;
    const { start, end } = this.shown();
    const gap = this._gap();

    const startMax = gridAtOrBelow({ limit: (push ? this.top() : end) - gap, scale: scale });
    const endMin = gridAtOrAbove({ limit: (push ? floor : start) + gap, scale: scale });

    return {
      start: { min: floor, max: Math.max(startMax, start) },
      end: { min: Math.min(endMin, end), max: ceiling },
    };
  }

  /** Where the pointer is along the rail (0 at its start) and the rail's length; `null` without one. */
  private _placeOf(params: {
    event: PointerEvent;
    rail: HTMLElement;
  }): { at: number; length: number } | null {
    const { event, rail } = params;

    const box = rail.getBoundingClientRect();

    if (this.orientationValue() === 'vertical') {
      if (box.height <= 0) {
        return null;
      }
      return { at: (box.bottom - event.clientY) / box.height, length: box.height };
    }

    if (box.width <= 0) {
      return null;
    }

    const at = (event.clientX - box.left) / box.width;
    const rtl = getComputedStyle(rail).direction === 'rtl';

    return { at: rtl ? 1 - at : at, length: box.width };
  }

  /** How far a gesture has moved from where it began, along the track and across it, in px. */
  private _travelOf(params: { event: PointerEvent; gesture: Gesture }): {
    along: number;
    across: number;
  } {
    const { event, gesture } = params;

    const x = Math.abs(event.clientX - gesture.x);
    const y = Math.abs(event.clientY - gesture.y);
    return this.orientationValue() === 'vertical'
      ? { along: y, across: x }
      : { along: x, across: y };
  }

  /**
   * The handle a press is on, if any: the nearer one when it is on a drawn handle or within reach
   * of one's centre. A template may draw its handle anywhere, so there the one drawn counts.
   */
  private _grabbedAt(params: {
    target: EventTarget | null;
    place: { at: number; length: number } | null;
  }): Handle | null {
    const { target, place } = params;

    const drawn = this._handleOf(target);
    if (!place || (drawn && this.handleTemplate())) {
      return drawn;
    }

    const toStart = Math.abs(place.at - this.startAt());
    const toEnd = Math.abs(place.at - this.endAt());
    if (!drawn && Math.min(toStart, toEnd) * place.length > HANDLE_REACH) {
      return null;
    }

    if (toStart === toEnd) {
      return drawn ?? 'start';
    }

    return toStart < toEnd ? 'start' : 'end';
  }

  /** Which handle an event target is on, if any. */
  private _handleOf(target: EventTarget | null): Handle | null {
    if (!(target instanceof Element)) {
      return null;
    }
    const handle = target.closest<HTMLElement>('.handle')?.dataset['handle'];
    return handle === 'start' || handle === 'end' ? handle : null;
  }

  private _inputOf(handle: Handle): HTMLInputElement | undefined {
    return (handle === 'start' ? this._startInput() : this._endInput())?.nativeElement;
  }

  /** The drag or press this pointer event belongs to, if any. */
  private _gestureOf(event: PointerEvent): Gesture | null {
    return this._gesture?.pointerId === event.pointerId ? this._gesture : null;
  }

  private _endGesture(): void {
    const gesture = this._gesture;
    this._gesture = null;
    this.dragging.set(null);
    if (gesture && !sameRange({ a: gesture.start, b: this.value() })) {
      this.valueCommit.emit(this.shown());
    }
  }

  // #endregion Private methods
}

/** Whether two values are the same range. A form may write `null`. */
function sameRange(params: {
  a: KawaiRangeSliderValue | null;
  b: KawaiRangeSliderValue | null;
}): boolean {
  const { a, b } = params;
  return a === b || (a !== null && b !== null && a.start === b.start && a.end === b.end);
}
