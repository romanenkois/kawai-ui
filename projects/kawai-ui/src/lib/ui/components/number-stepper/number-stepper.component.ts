import { DOCUMENT } from '@angular/common';
import {
  Component,
  ElementRef,
  afterRenderEffect,
  booleanAttribute,
  computed,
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
import { touchAfterClick } from '../../../utils/control/touch';
import { KawaiDeepPartial } from '../../../utils/options/options';
import { HOST_STYLING, HostStyling } from '../../../utils/styling/host-styling';
import { injectKawaiStyling } from '../../../utils/styling/styling';
import { KawaiLabelDirective } from '../../directives/label/label.directive';
import { KawaiLabelOptions } from '../../directives/label/label.model';
import { marksRequired, resolveLabelChain } from '../../directives/label/label.util';
import type { KawaiDisabledStyle } from '../../shared/disabled/disabled.model';
import type { KawaiHaptics } from '../../shared/haptics/haptics.model';
import type { KawaiAppLookName, KawaiLook } from '../../shared/look/look.model';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import { resolveStringsChain } from '../../shared/strings/strings.util';
import { KAWAI_NUMBER_STEPPER_DEFAULTS } from './number-stepper.constant';
import {
  KawaiNumberStepperSize,
  KawaiNumberStepperSizeOptions,
  KawaiNumberStepperStrings,
  KawaiNumberStepperVariant,
  KawaiNumberStepperVariantValues,
} from './number-stepper.model';

/** Stands for the label text in `strings`. */
const LABEL_PLACEHOLDER = '{label}';

/** The native attributes the stepper takes as inputs and hands to its field. */
const NATIVE_ATTRIBUTES = ['aria-describedby'] as const;

let nextId = 0;

/** One roll of the shown value, from the old number to the new one. */
interface NumberStepperRoll {
  id: number;
  from: number;
  to: number;
  /** The value went up: the new one rolls in from below. */
  up: boolean;
}

/**
 * A labelled integer field with − and + buttons. A form control: bind `[(value)]`, or use it
 * with Signal Forms (`[formField]`), reactive forms (`formControlName`) or `ngModel`, which all
 * drive it through Angular's signal form-control contract, with no `ControlValueAccessor`: they
 * write `value` and set `disabled`, `required`, `invalid` and `touched`; Signal Forms also sets
 * `min`, `max` and `readonly` from the schema. `touch` fires, and a form marks the control
 * touched, when focus leaves it, or on a click of − or + while focus isn't inside (Safari and
 * Firefox on macOS don't focus a clicked button). Screen readers hear "invalid entry" only once
 * it is touched. `focus()` focuses the field, as Signal Forms' `focusBoundControl()` does.
 *
 * It updates its own `value` on every step and on every typed whole number within `min`..`max`,
 * and an emptied field sets `null`; anything else is left in the field until blur, which shows
 * `value` again. With no value, − and + start at 0, or the nearest limit when 0 is outside them;
 * a value outside the limits, or not whole, steps to the nearest whole number inside them.
 * The buttons use `aria-disabled` at the limits so they keep focus while clicking. `disabled`
 * and `readonly` keep the field and buttons focusable, but nothing changes the value; only
 * `disabled` looks faded.
 *
 * `label` takes the text or {@link KawaiLabelOptions}; it sits above the field, or beside it
 * with `position: 'start'`. `strings` names
 * the buttons, for translation. `aria-describedby` (e.g. the id of the app's error message)
 * reaches the field. Configuration left out comes from `provideKawaiDefaults()` levels, then
 * `KAWAI_NUMBER_STEPPER_DEFAULTS`.
 */
@Component({
  selector: 'kawai-number-stepper',
  styleUrl: './number-stepper.component.scss',
  templateUrl: './number-stepper.component.html',
  imports: [KawaiLabelDirective],
  viewProviders: [
    {
      provide: HOST_STYLING,
      useFactory: (): HostStyling => inject(KawaiNumberStepperComponent),
    },
  ],
  host: {
    '[style]': 'styling.style()',
    '[class]': 'styling.hostClass()',
    '[class.label-start]': "labelOptions().position === 'start'",
    '[class.disabled]': 'disabled()',
    '[class.readonly]': 'readonly()',
    '[class.rolling]': 'rolls().length > 0',
    '(focusout)': 'leave($event)',
  },
})
export class KawaiNumberStepperComponent<Look extends KawaiLook = KawaiAppLookName> {
  private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly _document = inject(DOCUMENT);

  private readonly _defaultLevels = injectKawaiDefaults();

  // #region Inputs

  /** Label text, or {@link KawaiLabelOptions}. Its text also names the field and buttons. */
  readonly label = input.required<string | KawaiDeepPartial<KawaiLabelOptions>>();
  /**
   * The text the stepper writes itself, for translation ({@link KawaiNumberStepperStrings}): the
   * accessible names of the − and + buttons, where `{label}` is replaced with the label text.
   * Default `Decrease {label}` and `Increase {label}`.
   */
  readonly strings = input<KawaiDeepPartial<KawaiNumberStepperStrings>>();
  /**
   * The current whole number, or `null` for an empty field. Two-way: `[(value)]`. Changes from
   * the field and the buttons emit `valueChange`; a value set from outside (a binding or a form)
   * doesn't. A one-way `[value]` with no handler doesn't hold what is shown: the user's change
   * still shows.
   */
  readonly value = model<number | null>(null);
  /**
   * The smallest value; none when left out. Signal Forms sets it from the schema's `min()`, so
   * don't bind it next to `[formField]` (Angular forbids that); other apps bind `[min]`.
   */
  readonly min = input<number | undefined>();
  /** The largest value; none when left out. Signal Forms sets it from the schema's `max()`. */
  readonly max = input<number | undefined>();
  /**
   * The field must have a value: the label shows its `requiredMark` (`*`), and screen readers say
   * "required". Forms set it from their required validator. It doesn't validate by itself.
   */
  readonly required = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * The value is invalid: screen readers say "invalid entry", once `touched`. Forms set it from
   * the control's validity. Link the error text with `aria-describedby`.
   */
  readonly invalid = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * The user has been through the control: only then do screen readers hear `invalid`, so an
   * empty required stepper isn't read as "invalid entry" before anyone has used it. Forms set it
   * (and write `false` at the start). Default `true`, so an app that binds `[invalid]` by hand
   * without `[touched]` has it heard at once.
   */
  readonly touched = input<boolean, unknown>(true, { transform: booleanAttribute });
  /**
   * Nothing changes the value, but the stepper doesn't look disabled: the field is read-only and
   * the buttons do nothing, and screen readers say "read only". Signal Forms sets it from the
   * schema's `readonly()`.
   */
  readonly readonly = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * Nothing changes the value: the field is read-only and the buttons do nothing. Both stay
   * focusable (`aria-disabled`), so screen reader users still find the field and hear its value.
   * Forms set it from the control's disabled state.
   */
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  /** Native `aria-describedby` of the field, e.g. the id of the app's error or hint text. */
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' });
  /**
   * What the number stepper is made of: `plain`, `raised`, `glass` or a look of the app's own,
   * defined under `looks` in `provideKawaiDefaults()`. Default `plain`. See
   * {@link KawaiLookRegistry}.
   */
  readonly look = input<Look>();
  /**
   * The colors: a variant its look has. Default `primary`. See
   * {@link KawaiNumberStepperVariantRegistry}.
   */
  readonly variant = input<KawaiNumberStepperVariant<Look>>();
  /**
   * A name from `numberStepper.sizes` in `provideKawaiDefaults()`: `sm`, `md` (default) or `lg` built in.
   * See {@link KawaiNumberStepperSizeRegistry}.
   */
  readonly size = input<KawaiNumberStepperSize>();
  /**
   * What fades while it is disabled: `control` (default), or `all`, the label too. Beats
   * `numberStepper.disabledStyle` and the shared `disabledStyle` key in `provideKawaiDefaults()`. See
   * {@link KawaiDisabledStyle}.
   */
  readonly disabledStyle = input<KawaiDisabledStyle>();
  /**
   * How much the number stepper moves: `none`, `subtle` (default) or `expressive`. Beats
   * `numberStepper.motion` and the shared `motion` key in `provideKawaiDefaults()`. See
   * {@link KawaiMotion}.
   */
  readonly motion = input<KawaiMotion>();
  /**
   * What the user feels on a phone when they step it: `false` (default), `true` for the browser's
   * vibration, or your own. Plays `step`, and `limit` for the step that lands on `min` or `max`;
   * nothing while typing or past a limit. Beats `numberStepper.haptics` and the shared `haptics`
   * key in `provideKawaiDefaults()`. See {@link KawaiHaptics}.
   */
  readonly haptics = input<KawaiHaptics>();
  /**
   * Focus has left the whole control (not just moved between its parts). Forms listen to it to
   * mark the control touched.
   */
  readonly touch = output<void>();

  // #endregion Inputs

  // #region Queries

  private readonly _field = viewChild<ElementRef<HTMLInputElement>>('field');
  private readonly _rollOverlay = viewChild<ElementRef<HTMLElement>>('rollOverlay');

  // #endregion Queries

  // #region Internal state

  protected readonly inputId = `kawai-number-stepper-${nextId++}`;
  /** The value's roll while it runs (`motion: 'expressive'`), else `null`. */
  protected readonly roll = signal<NumberStepperRoll | null>(null);

  /** Counts the rolls, so a new one is a new element and its animation starts over. */
  private _rollCount = 0;
  /** The key last pressed in the field was an arrow, so the change it makes is a step. */
  private _arrowKey = false;

  // #endregion Internal state

  // #region Derived state

  /** The variant's colors and the size's lengths, as private properties on the host. */
  protected readonly styling = injectKawaiStyling<
    KawaiNumberStepperVariantValues,
    KawaiNumberStepperSizeOptions
  >({
    component: 'number-stepper',
    key: 'numberStepper',
    look: this.look,
    variant: this.variant,
    size: this.size,
    motion: this.motion,
    disabledStyle: this.disabledStyle,
    defaults: KAWAI_NUMBER_STEPPER_DEFAULTS,
  });
  /** Plays the haptic of a user's action; see {@link injectKawaiHaptics}. */
  private readonly _playHaptic = injectKawaiHaptics({
    key: (level) => level.numberStepper,
    haptics: this.haptics,
    defaults: KAWAI_NUMBER_STEPPER_DEFAULTS,
  });
  /** The running roll as a list, so each new one renders anew. */
  protected readonly rolls = computed<readonly NumberStepperRoll[]>(() => {
    const roll = this.roll();
    return roll && this.styling.motion() === 'expressive' ? [roll] : [];
  });
  /** `disabled` or `readonly`: nothing may change the value. */
  protected readonly blocked = computed<boolean>(() => this.disabled() || this.readonly());
  /** What screen readers hear: `invalid`, once `touched`. */
  protected readonly invalidHeard = computed<boolean>(() => this.invalid() && this.touched());
  private readonly _lower = computed<number>(() => this.min() ?? -Infinity);
  private readonly _upper = computed<number>(() => this.max() ?? Infinity);
  protected readonly atMin = computed<boolean>(() => {
    const value = this.value();
    return value !== null && value <= this._lower();
  });
  protected readonly atMax = computed<boolean>(() => {
    const value = this.value();
    return value !== null && value >= this._upper();
  });
  protected readonly labelOptions = computed<KawaiLabelOptions>(() =>
    resolveLabelChain({
      levels: this._defaultLevels(),
      own: (level) => level.numberStepper?.label,
      input: this.label(),
      defaults: KAWAI_NUMBER_STEPPER_DEFAULTS.label,
    }),
  );
  /** The label shows its required mark. */
  protected readonly labelRequired = computed<boolean>(() =>
    marksRequired({
      label: this.labelOptions(),
      required: this.required(),
      locked: this.disabled() || this.readonly(),
    }),
  );
  private readonly _stringsValue = computed<KawaiNumberStepperStrings>(() =>
    resolveStringsChain({
      levels: this._defaultLevels(),
      component: 'numberStepper',
      own: (level) => level.numberStepper?.strings,
      input: this.strings(),
      defaults: KAWAI_NUMBER_STEPPER_DEFAULTS.strings,
    }),
  );
  protected readonly decreaseName = computed<string>(() =>
    this._stringsValue().decrease.replaceAll(LABEL_PLACEHOLDER, this.labelOptions().text),
  );
  protected readonly increaseName = computed<string>(() =>
    this._stringsValue().increase.replaceAll(LABEL_PLACEHOLDER, this.labelOptions().text),
  );

  // #endregion Derived state

  // #region Lifecycle

  constructor() {
    // Static attributes are already on the host here; their inputs keep the values.
    const host = this._elementRef.nativeElement;
    for (const name of NATIVE_ATTRIBUTES) {
      host.removeAttribute(name);
    }

    // A roll ends on `animationend`. App CSS that turns animations off never sends it, and the
    // overlay would stay over the field's own text: with no animation running, it ends at once.
    afterRenderEffect({
      read: () => {
        const roll = this.rolls().at(0);
        const overlay = this._rollOverlay()?.nativeElement;
        // Missing in engines without the Web Animations API (and in jsdom).
        if (!roll || !overlay || typeof overlay.getAnimations !== 'function') {
          return;
        }
        if (!overlay.getAnimations({ subtree: true }).length) {
          this.rolled(roll.id);
        }
      },
    });
    // A value set from outside mid-roll (a form reset) shows at once, and a roll that stops
    // showing as motion leaves `expressive` never replays when it comes back.
    effect(() => {
      const roll = this.roll();
      if (roll && (this.value() !== roll.to || this.styling.motion() !== 'expressive')) {
        this.roll.set(null);
      }
    });

    if (isDevMode()) {
      effect(() => {
        if (this.labelOptions().text) {
          return;
        }
        console.warn(
          'kawai-number-stepper: `label` has no text, so the field and its buttons have no ' +
            'accessible name.',
        );
      });
      warnAboutHostAria({
        host: host,
        selector: 'kawai-number-stepper',
        inputs: NATIVE_ATTRIBUTES,
        target: 'field',
      });
    }
  }

  // #endregion Lifecycle

  // #region Public methods

  /** Moves focus to the field: e.g. to the first invalid field after a failed submit. */
  focus(options?: FocusOptions): void {
    this._field()?.nativeElement.focus(options);
  }

  // #endregion Public methods

  // #region Template methods

  /** A click of − (`-1`) or + (`1`): a step, then `touch` (see {@link touchAfterClick}). */
  protected clicked(delta: number): void {
    const changed = this._step(delta);
    touchAfterClick({ host: this._elementRef.nativeElement, touch: this.touch });
    if (changed) {
      this._playStep();
    }
  }

  /** Arrow keys step the native field; see {@link typed}. */
  protected keyed(event: KeyboardEvent): void {
    this._arrowKey = event.key === 'ArrowUp' || event.key === 'ArrowDown';
  }

  protected typed(field: HTMLInputElement): void {
    const arrowKey = this._arrowKey;
    this._arrowKey = false;

    // A partly typed number (`-`) reads as an empty value too; wait for the rest.
    if (field.validity.badInput) {
      return;
    }

    const previous = this.value();
    const changed = this._commit(field.value === '' ? null : field.valueAsNumber);
    if (!arrowKey) {
      return;
    }
    this._roll({ from: previous, to: this.value() });
    if (changed) {
      this._playStep();
    }
  }

  /** A roll ended or was cancelled; a newer one may already run. */
  protected rolled(id: number): void {
    if (this.roll()?.id === id) {
      this.roll.set(null);
    }
  }

  protected restore(field: HTMLInputElement): void {
    field.value = `${this.value() ?? ''}`;
  }

  /** Touched once focus leaves the whole control, not when it moves between its parts. */
  protected leave(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && this._elementRef.nativeElement.contains(next)) {
      return;
    }
    this.touch.emit();
  }

  // #endregion Template methods

  // #region Private methods

  /** One step down (`-1`) or up (`1`); whether the value changed. */
  private _step(delta: number): boolean {
    if ((delta < 0 && this.atMin()) || (delta > 0 && this.atMax())) {
      return false;
    }

    const value = this.value();
    let next: number;
    if (value === null) {
      next = 0;
    } else if (Number.isInteger(value)) {
      next = value + delta;
    } else {
      next = delta > 0 ? Math.ceil(value) : Math.floor(value);
    }

    const changed = this._commit(this._clamp(next));
    this._roll({ from: value, to: this.value() });
    return changed;
  }

  /**
   * Starts the value's roll after a step by the buttons or the arrow keys, never while the user
   * types. Only with `motion: 'expressive'` and without reduced motion, where it would never end.
   */
  private _roll(params: { from: number | null; to: number | null }): void {
    const { from, to } = params;
    if (from === null || to === null || from === to || this.styling.motion() !== 'expressive') {
      return;
    }

    // `matchMedia` is missing on the server and in jsdom.
    const view = this._document.defaultView;
    if (
      !view ||
      typeof view.matchMedia !== 'function' ||
      view.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return;
    }

    this.roll.set({ id: ++this._rollCount, from: from, to: to, up: to > from });
  }

  /** The nearest whole number within the limits. */
  private _clamp(value: number): number {
    return Math.min(Math.max(value, Math.ceil(this._lower())), Math.floor(this._upper()));
  }

  /** Sets the value, when it may be set; whether it changed. */
  private _commit(value: number | null): boolean {
    if (this.blocked() || value === this.value()) {
      return false;
    }
    if (
      value !== null &&
      !(Number.isInteger(value) && value >= this._lower() && value <= this._upper())
    ) {
      return false;
    }
    this.value.set(value);
    return true;
  }

  /** The haptic of a step, by the buttons or the arrow keys: `limit` where it can't go on. */
  private _playStep(): void {
    const value = this.value();
    const atLimit =
      value !== null && (value === this._clamp(-Infinity) || value === this._clamp(Infinity));
    this._playHaptic(atLimit ? 'limit' : 'step');
  }

  // #endregion Private methods
}
