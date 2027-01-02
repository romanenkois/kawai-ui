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
  KawaiSliderHandleContext,
  KawaiSliderHandleShape,
  KawaiSliderOrientation,
  KawaiSliderReadonlyStyle,
  KawaiSliderTickOptions,
} from '../../shared/slider/slider.model';
import { KawaiSliderHandleDirective } from './slider-templates.directive';
import { KAWAI_SLIDER_DEFAULTS, KAWAI_SLIDER_TICK_DEFAULTS } from './slider.constant';
import {
  KawaiSliderDefaultsConfig,
  KawaiSliderSize,
  KawaiSliderSizeOptions,
  KawaiSliderVariant,
  KawaiSliderVariantValues,
} from './slider.model';
import {
  SliderScale,
  SliderTick,
  decimalFormat,
  decimalsOf,
  defaultLargeStep,
  fractionOf,
  gridTop,
  snapToScale,
  ticksOf,
  valueAt,
} from './slider.util';

/** The native attributes the slider takes as inputs and hands to its handle and field. */
const NATIVE_ATTRIBUTES = ['aria-describedby'] as const;

/** The bounds and step when left out: those of a native range and of every slider library. */
const DEFAULT_MIN = 0;
const DEFAULT_MAX = 100;
const DEFAULT_STEP = 1;

/** A press this close to a handle's centre, in px, is on it: half a 24px pointer target. */
const HANDLE_REACH = 12;
/** A touch drags once it has moved this far along the track, in px, and further than across it. */
const DRAG_SLOP = 4;
/** A touch that ends at most this far across the track, in px, without having dragged is a tap. */
const TAP_SLOP = 10;

/** A drag or press in progress. */
interface Gesture {
  pointerId: number;
  /** `value` when it started: `valueCommit` fires only if it changed, and a cancel restores it. */
  start: number;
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

/** A tick mark as drawn: its place, and its value as text for its label. */
interface ShownTick extends SliderTick {
  text: string;
}

let nextId = 0;

/**
 * A labelled slider that picks a number in `min`..`max` (decimals too) by dragging a handle along
 * a track, pressing the track, or the keys: arrows by `step`, Page Up / Down and Shift+arrow by
 * `largeStep`, Home / End to the ends (Left and Right swap in right-to-left text). The handle is a
 * visually hidden native range input, so touch screen readers can adjust it too.
 *
 * A form control: bind `[(value)]`, or use it with Signal Forms (`[formField]`), reactive forms
 * (`formControlName`) or `ngModel`, which all drive it through Angular's signal form-control
 * contract, with no `ControlValueAccessor`: they write `value` and set `disabled`, `invalid` and
 * `touched`; Signal Forms also sets `min`, `max` and `readonly` from the schema. `value` changes
 * live while dragging; `valueCommit` fires once a change is finished (the pointer let go, a key,
 * the typed field), for work too slow to redo on every move. `touch` fires, and a form marks the
 * control touched, when focus leaves it. `focus()` focuses the handle, as Signal Forms'
 * `focusBoundControl()` does.
 *
 * `disabled` and `readonly` keep the handle focusable and announced, but nothing changes the
 * value: `disabled` looks faded, `readonly` as `readonlyStyle` says.
 *
 * `label` takes the text or {@link KawaiLabelOptions}; it sits above the slider, or beside it
 * with `position: 'start'`. `format` writes every value shown or heard; `display` shows the value
 * as text or a field to type into, `tooltip` on the handle, `ticks` marks along the track and
 * `endLabels` the ends. `aria-describedby` (e.g. the id of the app's error message) reaches the
 * handle and the field. Configuration left out comes from `provideKawaiDefaults()` levels, then
 * `KAWAI_SLIDER_DEFAULTS`.
 */
@Component({
  selector: 'kawai-slider',
  styleUrl: './slider.component.scss',
  templateUrl: './slider.component.html',
  imports: [KawaiLabelDirective, NgTemplateOutlet],
  viewProviders: [
    {
      provide: HOST_STYLING,
      useFactory: (): HostStyling => inject(KawaiSliderComponent),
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
    '[class.dragging]': 'dragging()',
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
export class KawaiSliderComponent<Look extends KawaiLook = KawaiAppLookName> {
  private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly _defaultLevels = injectKawaiDefaults();

  // #region Inputs

  /** Label text, or {@link KawaiLabelOptions}. Its text also names the handle and the field. */
  readonly label = input.required<string | KawaiDeepPartial<KawaiLabelOptions>>();
  /**
   * The current value. Two-way: `[(value)]`. Dragging, keys and the field emit `valueChange` on
   * every change, live; a value set from outside (a binding or a form) doesn't. A value off the
   * scale is shown at the nearest step within `min`..`max` (so `min` when none is bound), but
   * stays as it is until the user changes it. A one-way `[value]` with no handler doesn't hold
   * what is shown: the user's change still shows.
   */
  readonly value = model<number>(DEFAULT_MIN);
  /**
   * The smallest value, at the start of the track (the bottom when vertical). Default `0`.
   * Signal Forms sets it from the schema's `min()`, so don't bind it next to `[formField]`
   * (Angular forbids that); other apps bind `[min]`.
   */
  readonly min = input<number | undefined>();
  /**
   * The largest value. Default `100`. Signal Forms sets it from the schema's `max()`. Reached
   * only when it is a whole number of steps from `min`; otherwise the last step below it is.
   */
  readonly max = input<number | undefined>();
  /** The distance between values, counted from `min`; decimals allowed (`0.05`). Default `1`. */
  readonly step = input<number | undefined>();
  /**
   * How far Page Up / Down and Shift+arrow move. Default: a tenth of the range, as a whole number
   * of steps.
   */
  readonly largeStep = input<number | undefined>();
  /**
   * Nothing changes the value, and it looks faded. The handle stays focusable (`aria-disabled`),
   * so screen reader users still find it and hear its value. Forms set it from the control's
   * disabled state.
   */
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * Nothing changes the value, but the slider doesn't look disabled: `readonlyStyle` says how it
   * looks. It stays focusable, and screen readers say "read only". Signal Forms sets it from the
   * schema's `readonly()`.
   */
  readonly readonly = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * The value is invalid: screen readers say "invalid", once `touched`. Forms set it from the
   * control's validity. Link the error text with `aria-describedby`.
   */
  readonly invalid = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * The user has been through the control: only then do screen readers hear `invalid`. Forms
   * set it (and write `false` at the start). Default `true`, so an app that binds `[invalid]` by
   * hand without `[touched]` has it heard at once.
   */
  readonly touched = input<boolean, unknown>(true, { transform: booleanAttribute });
  /**
   * How every value is written: the display, tooltip, tick and end labels, and what screen
   * readers hear. Default (or `null`): the number with as many decimals as `step`. The typed
   * field shows the raw number instead.
   */
  readonly format = input<KawaiSliderFormat | null>();
  /**
   * The value next to the track: `text` (default), `field` (a box to type into), or
   * {@link KawaiSliderDisplayOptions} for its place; `null` for none.
   */
  readonly display = input<
    KawaiSliderDisplayKind | KawaiDeepPartial<KawaiSliderDisplayOptions> | null
  >();
  /**
   * The value above the handle (beside it when vertical) while dragging or keyboard-focused;
   * Escape hides it. Default `false`.
   */
  readonly tooltip = input<boolean | undefined, unknown>(undefined, {
    transform: optionalBooleanAttribute,
  });
  /**
   * Tick marks: `steps` (one per step, thinned to at most 25), a list of values, or
   * {@link KawaiSliderTickOptions} (with `labels: true` for their values); `null` (default) for none.
   */
  readonly ticks = input<'steps' | number[] | KawaiDeepPartial<KawaiSliderTickOptions> | null>();
  /**
   * The formatted `min` and `max` at the track's ends: `below` or `beside` them; `null`
   * (default) for none.
   */
  readonly endLabels = input<KawaiSliderEndLabels | null>();
  /**
   * The handle's shape: `circle` (default), `square`, `bar` or `diamond` on the line, or
   * `triangle` or `pin` pointing at it from above
   * (`triangle-opposite`, `pin-opposite`: from below). A `kawaiSliderHandle` template replaces it.
   */
  readonly handle = input<KawaiSliderHandleShape>();
  /**
   * How a read-only slider looks: `locked` (default: gray), `hollow`,
   * `normal` or `track` (no handle). Best set
   * once for the app with `provideKawaiDefaults()`, so all sliders agree.
   */
  readonly readonlyStyle = input<KawaiSliderReadonlyStyle>();
  /**
   * `horizontal` (default) or `vertical`: a column with `min` at the bottom, its track as long
   * as `--kawai-comp-slider-track-length` (default 12rem).
   */
  readonly orientation = input<KawaiSliderOrientation>();
  /** Native `aria-describedby` of the handle and field, e.g. the id of the app's error text. */
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' });
  /**
   * The value once a change is finished: the pointer let go (also outside the slider), a key
   * pressed, the field left or Enter pressed. Not when the value didn't change, nor when it is
   * set from outside.
   */
  readonly valueCommit = output<number>();
  /**
   * What the slider is made of: `plain`, `raised`, `glass` or a look of the app's own, defined
   * under `looks` in `provideKawaiDefaults()`. Default `plain`. See {@link KawaiLookRegistry}.
   */
  readonly look = input<Look>();
  /**
   * The colors: a variant its look has. Default `primary`. See
   * {@link KawaiSliderVariantRegistry}.
   */
  readonly variant = input<KawaiSliderVariant<Look>>();
  /**
   * A name from `slider.sizes` in `provideKawaiDefaults()`: `sm`, `md` (default) or `lg` built in.
   * See {@link KawaiSliderSizeRegistry}.
   */
  readonly size = input<KawaiSliderSize>();
  /**
   * What fades while it is disabled: `control` (default), or `all`, the label too. Beats
   * `slider.disabledStyle` and the shared `disabledStyle` key in `provideKawaiDefaults()`. See
   * {@link KawaiDisabledStyle}.
   */
  readonly disabledStyle = input<KawaiDisabledStyle>();
  /**
   * How much the slider moves: `none`, `subtle` (default) or `expressive`. Beats
   * `slider.motion` and the shared `motion` key in `provideKawaiDefaults()`. See
   * {@link KawaiMotion}.
   */
  readonly motion = input<KawaiMotion>();
  /**
   * What the user feels on a phone when they move the handle: `false` (default), `true` for the
   * browser's vibration, or your own. Plays `step` on every step, and `limit` at the ends of the
   * track: `{ step: 0 }` keeps only the ends. Nothing for a typed value. Beats `slider.haptics`
   * and the shared `haptics` key in `provideKawaiDefaults()`. See {@link KawaiHaptics}.
   */
  readonly haptics = input<KawaiHaptics>();
  /**
   * Focus has left the whole control (not just moved between its parts). Forms listen to it to
   * mark the control touched.
   */
  readonly touch = output<void>();

  // #endregion Inputs

  // #region Queries

  private readonly _handleInput = viewChild<ElementRef<HTMLInputElement>>('handleInput');
  protected readonly handleTemplate = contentChild<KawaiSliderHandleDirective>(
    KawaiSliderHandleDirective,
  );

  // #endregion Queries

  // #region Internal state

  /** A drag is in progress: the handle follows the pointer, with no animation. */
  protected readonly dragging = signal<boolean>(false);
  /** The handle was sent to a pressed point on the track: that move animates. */
  protected readonly jumping = signal<boolean>(false);
  /**
   * A press focused the handle: no focus ring or tooltip until a key is pressed. Browsers count a
   * handle focused from code during a press as keyboard focus (`:focus-visible`).
   */
  protected readonly pointerFocus = signal<boolean>(false);
  /** Escape hid the tooltip, until the next key or press, or focus leaves the handle. */
  protected readonly tooltipDismissed = signal<boolean>(false);
  private _gesture: Gesture | null = null;
  /** `value` before a change a screen reader made through the native input, until `change`. */
  private _assistStart: { value: number } | null = null;
  private readonly _id = nextId++;
  protected readonly inputId = `kawai-slider-${this._id}`;
  protected readonly labelId = `kawai-slider-${this._id}-label`;

  // #endregion Internal state

  // #region Derived state

  /** The variant's colors and the size's lengths, as private properties on the host. */
  protected readonly styling = injectKawaiStyling<KawaiSliderVariantValues, KawaiSliderSizeOptions>(
    {
      component: 'slider',
      key: 'slider',
      look: this.look,
      variant: this.variant,
      size: this.size,
      motion: this.motion,
      disabledStyle: this.disabledStyle,
      defaults: KAWAI_SLIDER_DEFAULTS,
    },
  );
  /** Plays the haptic of a user's action; see {@link injectKawaiHaptics}. */
  private readonly _playHaptic = injectKawaiHaptics({
    key: (level) => level.slider,
    haptics: this.haptics,
    defaults: KAWAI_SLIDER_DEFAULTS,
  });
  /** `disabled` or `readonly`: nothing may change the value. */
  private readonly _blocked = computed<boolean>(() => this.disabled() || this.readonly());
  /** What screen readers hear: `invalid`, once `touched`. */
  protected readonly invalidHeard = computed<boolean>(() => this.invalid() && this.touched());
  protected readonly scale = computed<SliderScale>(() => {
    const min = this.min() ?? DEFAULT_MIN;
    const max = Math.max(this.max() ?? DEFAULT_MAX, min);
    const step = this.step() ?? DEFAULT_STEP;
    return { min: min, max: max, step: step > 0 ? step : DEFAULT_STEP };
  });
  /** The largest value the handle reaches: `max`, or the last step below it. */
  protected readonly top = computed<number>(() => gridTop(this.scale()));
  /** The value the handle shows: `value`, on the scale. */
  protected readonly shown = computed<number>(() =>
    snapToScale({ value: this.value(), scale: this.scale() }),
  );
  /** Where the handle sits along the track, 0 to 1. */
  protected readonly fraction = computed<number>(() =>
    fractionOf({ value: this.shown(), scale: this.scale() }),
  );
  private readonly _largeStepValue = computed<number>(() => {
    const largeStep = this.largeStep();
    return largeStep !== undefined && largeStep > 0 ? largeStep : defaultLargeStep(this.scale());
  });
  /** `provideKawaiDefaults()` levels above this slider, app level first. */
  private readonly _defaults = computed<readonly (KawaiSliderDefaultsConfig | undefined)[]>(() =>
    this._defaultLevels().map((level) => level.slider),
  );
  protected readonly labelOptions = computed<KawaiLabelOptions>(() =>
    resolveLabelChain({
      levels: this._defaultLevels(),
      own: (level) => level.slider?.label,
      input: this.label(),
      defaults: KAWAI_SLIDER_DEFAULTS.label,
    }),
  );
  protected readonly displayOptions = computed<KawaiSliderDisplayOptions | null>(() =>
    resolveOptionsChain({
      levels: [...this._defaults().map((level) => level?.display), this.display()],
      defaults: KAWAI_SLIDER_DEFAULTS.display,
      shorthandKey: 'kind',
    }),
  );
  protected readonly tooltipValue = computed<boolean>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.tooltip), this.tooltip()],
      fallback: KAWAI_SLIDER_DEFAULTS.tooltip,
    }),
  );
  private readonly _tickOptions = computed<KawaiSliderTickOptions | null>(() =>
    resolveOptionsChain({
      levels: [
        KAWAI_SLIDER_DEFAULTS.ticks,
        ...this._defaults().map((level) => level?.ticks),
        this.ticks(),
      ],
      defaults: KAWAI_SLIDER_TICK_DEFAULTS,
      shorthandKey: 'at',
    }),
  );
  protected readonly endLabelsValue = computed<KawaiSliderEndLabels | null>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.endLabels), this.endLabels()],
      fallback: KAWAI_SLIDER_DEFAULTS.endLabels,
    }),
  );
  protected readonly handleShape = computed<KawaiSliderHandleShape>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.handle), this.handle()],
      fallback: KAWAI_SLIDER_DEFAULTS.handle,
    }),
  );
  /** The handle drawn: a built-in shape, or `custom` for a template. */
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
  protected readonly handleContext = computed<KawaiSliderHandleContext>(() => ({
    $implicit: this.shown(),
    value: this.shown(),
    text: this.valueText(),
    dragging: this.dragging(),
    disabled: this.disabled(),
    readonly: this.readonly(),
  }));
  protected readonly readonlyStyleValue = computed<KawaiSliderReadonlyStyle>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.readonlyStyle), this.readonlyStyle()],
      fallback: KAWAI_SLIDER_DEFAULTS.readonlyStyle,
    }),
  );
  protected readonly orientationValue = computed<KawaiSliderOrientation>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.orientation), this.orientation()],
      fallback: KAWAI_SLIDER_DEFAULTS.orientation,
    }),
  );
  private readonly _formatValue = computed<KawaiSliderFormat>(
    () =>
      resolveValueChain({
        levels: [...this._defaults().map((level) => level?.format), this.format()],
        fallback: KAWAI_SLIDER_DEFAULTS.format,
      }) ?? decimalFormat(this.scale()),
  );
  /** The shown value as text: the display, tooltip and `aria-valuetext`. */
  protected readonly valueText = computed<string>(() => this._formatValue()(this.shown()));
  protected readonly minText = computed<string>(() => this._formatValue()(this.scale().min));
  protected readonly maxText = computed<string>(() => this._formatValue()(this.scale().max));
  protected readonly ticksShown = computed<ShownTick[]>(() => {
    const options = this._tickOptions();
    if (!options) {
      return [];
    }
    const format = this._formatValue();
    return ticksOf({ options: options, scale: this.scale() }).map((tick) => ({
      ...tick,
      text: format(tick.value),
    }));
  });
  protected readonly tickLabels = computed<boolean>(() => this._tickOptions()?.labels ?? false);
  /** The typed field's width in characters: the longest raw value on the scale. */
  protected readonly fieldChars = computed<number>(() => {
    const { min, step } = this.scale();
    const decimals = Math.max(decimalsOf(min), decimalsOf(step));
    return Math.max(...[min, this.top()].map((value) => value.toFixed(decimals).length));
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
        console.warn('kawai-slider: `label` has no text, so the slider has no accessible name.');
      });
      warnAboutHostAria({
        host: host,
        selector: 'kawai-slider',
        inputs: NATIVE_ATTRIBUTES,
        target: 'handle',
      });
    }
  }

  // #endregion Lifecycle

  // #region Public methods

  /** Moves focus to the handle: e.g. to the first invalid field after a failed submit. */
  focus(options?: FocusOptions): void {
    this._handleInput()?.nativeElement.focus(options);
  }

  // #endregion Public methods

  // #region Template methods

  /** A press on the track or handle: focus the handle, and move it there unless on it already. */
  protected pressed(params: { event: PointerEvent; rail: HTMLElement }): void {
    const { event, rail } = params;

    if (event.pointerType === 'mouse' && event.button !== 0) {
      return;
    }

    // One pointer at a time: a second finger never takes over a drag.
    if (this._gesture && this._gesture.pointerId !== event.pointerId) {
      return;
    }

    const handle = this._handleInput()?.nativeElement;
    // Inside a `<fieldset disabled>`: nothing at all. The input's own `disabled` is false there.
    if (!handle || handle.matches(':disabled')) {
      return;
    }

    // No text selection, and focus stays on the handle.
    event.preventDefault();
    handle.focus({ preventScroll: true });
    this.pointerFocus.set(true);
    this.tooltipDismissed.set(false);

    if (this._blocked()) {
      return;
    }

    const target = event.target;

    const place = this._placeOf({ event: event, rail: rail });
    const offset = place ? place.at - this.fraction() : 0;
    const onHandle =
      (target instanceof Element && target.closest('.handle') !== null) ||
      (place !== null && Math.abs(offset) * place.length <= HANDLE_REACH);

    const waiting = event.pointerType === 'touch';

    const zone = event.currentTarget;
    if (zone instanceof Element) {
      zone.setPointerCapture(event.pointerId);
    }

    this._gesture = {
      pointerId: event.pointerId,
      start: this.value(),
      onHandle: onHandle,
      offset: onHandle ? offset : 0,
      x: event.clientX,
      y: event.clientY,
      waiting: waiting,
    };

    if (waiting && !onHandle) {
      return;
    }

    this.dragging.set(true);
    if (!onHandle) {
      this.jumping.set(true);
      this._moveAndPlay({ event: event, rail: rail, gesture: this._gesture });
    }
  }

  protected moved(params: { event: PointerEvent; rail: HTMLElement }): void {
    const { event, rail } = params;

    const gesture = this._gestureOf(event);
    if (!gesture) {
      return;
    }

    if (gesture.waiting) {
      const { along, across } = this._travelOf({ event: event, gesture: gesture });
      if (along <= DRAG_SLOP || along <= across) {
        return;
      }

      gesture.waiting = false;
    }

    this.dragging.set(true);
    this.jumping.set(false);
    this._moveAndPlay({ event: event, rail: rail, gesture: gesture });
  }

  /** The pointer let go, also outside the slider (pointer capture): commit. */
  protected released(params: { event: PointerEvent; rail: HTMLElement }): void {
    const { event, rail } = params;

    const gesture = this._gestureOf(event);
    if (!gesture) {
      return;
    }

    const tapped = this._travelOf({ event: event, gesture: gesture }).across <= TAP_SLOP;
    let placed: number | null = null;
    if (gesture.waiting && !gesture.onHandle && tapped) {
      // A tap on the track: the handle goes there.
      this.jumping.set(true);
      placed = this._moveTo({ event: event, rail: rail, gesture: gesture });
    }

    this._endGesture();
    if (placed !== null) {
      this._playMove(placed);
    }
  }

  /** The browser took the pointer, to scroll the page: the value goes back, with no commit. */
  protected cancelled(event: PointerEvent): void {
    const gesture = this._gestureOf(event);
    if (!gesture) {
      return;
    }
    this._change(gesture.start);
    this._endGesture();
  }

  /** Capture was lost some other way: what was dragged so far counts. */
  protected captureLost(event: PointerEvent): void {
    if (this._gestureOf(event)) {
      this._endGesture();
    }
  }

  protected keyed(params: { event: KeyboardEvent; handle: HTMLInputElement }): void {
    const { event, handle } = params;

    if (event.altKey || event.ctrlKey || event.metaKey) {
      return;
    }

    if (event.key === 'Escape') {
      // Only while it shows, so Escape still closes a dialog around the slider.
      const shows = this.dragging() || !this.pointerFocus();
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
    const forward = !vertical && getComputedStyle(handle).direction === 'rtl' ? -1 : 1;
    const shown = this.shown();

    let next: number;
    switch (event.key) {
      case 'ArrowRight':
        next = shown + by * forward;
        break;
      case 'ArrowLeft':
        next = shown - by * forward;
        break;
      case 'ArrowUp':
        next = shown + by;
        break;
      case 'ArrowDown':
        next = shown - by;
        break;
      case 'PageUp':
        next = shown + large;
        break;
      case 'PageDown':
        next = shown - large;
        break;
      case 'Home':
        next = this.scale().min;
        break;
      case 'End':
        next = this.top();
        break;
      default:
        return;
    }

    // Also at the ends and while blocked, so the page doesn't scroll instead.
    event.preventDefault();
    this.jumping.set(false);
    this.tooltipDismissed.set(false);
    this.pointerFocus.set(false);

    if (this._blocked()) {
      return;
    }

    const snapped = snapToScale({ value: next, scale: this.scale() });
    if (this._change(snapped)) {
      this.valueCommit.emit(snapped);
      this._playMove(snapped);
    }
  }

  /**
   * The native input changed without a key we handle: a screen reader's adjust action (swipe up
   * or down). Blocked, it is put back.
   */
  protected assisted(handle: HTMLInputElement): void {
    if (this._blocked()) {
      handle.value = `${this.shown()}`;
      return;
    }
    this._assistStart ??= { value: this.value() };
    const next = snapToScale({ value: handle.valueAsNumber, scale: this.scale() });
    if (this._change(next)) {
      this._playMove(next);
    }
  }

  /** The end of a screen reader's adjustment. */
  protected assistedEnd(): void {
    const start = this._assistStart;
    this._assistStart = null;
    if (start && start.value !== this.value()) {
      this.valueCommit.emit(this.shown());
    }
  }

  /**
   * The typed field is left or Enter is pressed: a number goes to the nearest step within the
   * bounds; an empty or bad entry, and any while blocked, shows the value again. The number
   * already shown isn't an edit: a `value` off the scale stays as it is when the field is only
   * tabbed through.
   */
  protected typed(field: HTMLInputElement): void {
    const typedValue = field.valueAsNumber;
    if (Number.isFinite(typedValue) && typedValue !== this.shown()) {
      const next = snapToScale({ value: typedValue, scale: this.scale() });
      if (this._change(next)) {
        this.valueCommit.emit(next);
      }
    }
    field.value = `${this.shown()}`;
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
   * Moves the handle to the pointer's place along the rail, less where it was grabbed. Returns the
   * new value when it changed.
   */
  private _moveTo(params: {
    event: PointerEvent;
    rail: HTMLElement;
    gesture: Gesture;
  }): number | null {
    const { event, rail, gesture } = params;

    const place = this._placeOf({ event: event, rail: rail });
    if (!place) {
      return null;
    }

    const next = valueAt({ fraction: place.at - gesture.offset, scale: this.scale() });
    return this._change(next) ? next : null;
  }

  /** Moves the handle, like {@link _moveTo}, and plays its haptic. */
  private _moveAndPlay(params: { event: PointerEvent; rail: HTMLElement; gesture: Gesture }): void {
    const placed = this._moveTo(params);
    if (placed !== null) {
      this._playMove(placed);
    }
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

  /** The drag or press this pointer event belongs to, if any. */
  private _gestureOf(event: PointerEvent): Gesture | null {
    return this._gesture?.pointerId === event.pointerId ? this._gesture : null;
  }

  private _endGesture(): void {
    const gesture = this._gesture;
    this._gesture = null;
    this.dragging.set(false);
    if (gesture && gesture.start !== this.value()) {
      this.valueCommit.emit(this.shown());
    }
  }

  /** Sets the value; whether it changed. */
  private _change(next: number): boolean {
    if (this._blocked() || next === this.value()) {
      return false;
    }
    this.value.set(next);
    return true;
  }

  /** The haptic of a move to `value`: `limit` at either end of the track. */
  private _playMove(value: number): void {
    const atEnd = value <= this.scale().min || value >= this.top();
    this._playHaptic(atEnd ? 'limit' : 'step');
  }

  // #endregion Private methods
}
