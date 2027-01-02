import {
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  isDevMode,
  model,
  output,
  viewChildren,
} from '@angular/core';

import { injectKawaiDefaults } from '../../../defaults/kawai-defaults';
import { injectKawaiHaptics } from '../../../utils/control/haptics';
import { warnAboutHostAria } from '../../../utils/control/host-aria';
import { touchAfterClick } from '../../../utils/control/touch';
import { KawaiDeepPartial, resolveValueChain } from '../../../utils/options/options';
import { HOST_STYLING, HostStyling } from '../../../utils/styling/host-styling';
import { injectKawaiStyling } from '../../../utils/styling/styling';
import { KawaiLabelDirective } from '../../directives/label/label.directive';
import { KawaiLabelOptions } from '../../directives/label/label.model';
import { marksRequired, resolveLabelChain } from '../../directives/label/label.util';
import { KawaiTooltipDirective } from '../../directives/tooltip/tooltip.directive';
import type { KawaiDisabledStyle } from '../../shared/disabled/disabled.model';
import type { KawaiHaptics } from '../../shared/haptics/haptics.model';
import type { KawaiAppLookName, KawaiLook } from '../../shared/look/look.model';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import { KAWAI_SEGMENTED_CONTROL_DEFAULTS } from './segmented-control.constant';
import {
  KawaiSegmentedControlArrowKeys,
  KawaiSegmentedControlOption,
  KawaiSegmentedControlOptionAlign,
  KawaiSegmentedControlOrientation,
  KawaiSegmentedControlSemantics,
  KawaiSegmentedControlSize,
  KawaiSegmentedControlSizeOptions,
  KawaiSegmentedControlVariant,
  KawaiSegmentedControlVariantValues,
} from './segmented-control.model';

/** The native attributes the control takes as inputs and hands to its group of options. */
const NATIVE_ATTRIBUTES = ['aria-describedby'] as const;

let nextId = 0;

/**
 * A labelled row (or, with `orientation: 'vertical'`, column) of mutually exclusive options,
 * one button per option. A form control: bind
 * `[(value)]`, or use it with Signal Forms (`[formField]`), reactive forms (`formControlName`)
 * or `ngModel`, which all drive it through Angular's signal form-control contract (`value`,
 * `disabled`, `required`, `invalid`, `touched`, `touch`), with no `ControlValueAccessor`.
 * Selecting an option sets its own `value` and emits `valueChange`. `touch` fires, and a form
 * marks the control touched, when focus leaves it, or on a click of an option while focus isn't
 * inside (Safari and Firefox on macOS don't focus a clicked button). `focus()` focuses the
 * selected option (else the first), as Signal Forms' `focusBoundControl()` does.
 *
 * `semantics` says what the options are to screen readers: radio buttons in a radio group (one
 * Tab stop; the default) or toggle buttons in a group (every option a Tab stop; the default with
 * `deselectable`, since only a toggle button promises that pressing it again unpresses it).
 * `required` and `invalid` (which forms set too) reach the group; `invalid` only once
 * `touched`, and `required` only as a radio group. Enter or Space selects an option.
 * `arrowKeys` says whether Left and Right (swapped in right-to-left layouts), or Up and Down in
 * a vertical control, select the neighbouring option (default) or only move focus there; Home
 * and End go to the first and last; they stop at the ends. Selecting the selected option again does nothing, or
 * clears the value (`null`) with `deselectable`. `disabled` (which forms set too), on the whole
 * control or on one option, keeps the options focusable (`aria-disabled`) but stops them
 * changing the value.
 *
 * `label` takes the text or {@link KawaiLabelOptions} and sits above the options, or beside
 * them with `position: 'start'` (in a vertical control, level with the first option whatever
 * its padding or size). `--kawai-comp-segmented-control-option-min-size` sets the options'
 * minimum height in either orientation (default: none in a row, 24px in a column).
 * `optionAlign` places each option's text: centred in a row, at the start in a column, unless
 * set. `aria-describedby` (e.g. the id of the app's error message)
 * reaches the group. Configuration left out (`label` options, `semantics`, `arrowKeys`,
 * `orientation`, `optionAlign`) comes
 * from `provideKawaiDefaults()` levels, then `KAWAI_SEGMENTED_CONTROL_DEFAULTS`. Option labels
 * stay on one line, with a tooltip on hover and keyboard focus when truncated.
 */
@Component({
  selector: 'kawai-segmented-control',
  styleUrl: './segmented-control.component.scss',
  templateUrl: './segmented-control.component.html',
  imports: [KawaiLabelDirective, KawaiTooltipDirective],
  viewProviders: [
    {
      provide: HOST_STYLING,
      useFactory: (): HostStyling => inject(KawaiSegmentedControlComponent),
    },
  ],
  host: {
    '[style]': 'styling.style()',
    '[class]': 'styling.hostClass()',
    '[class.label-start]': "labelOptions().position === 'start'",
    '[class.vertical]': "orientationValue() === 'vertical'",
    // The rows a column of options spans beside a start label (at least one, for the label).
    '[style.--_kawai-segmented-control-option-count]':
      "orientationValue() === 'vertical' ? options().length || 1 : null",
    '[class.disabled]': 'disabled()',
    '[style.--_kawai-segmented-control-anchor]': 'anchorName',
    '(focusout)': 'leave($event)',
  },
})
export class KawaiSegmentedControlComponent<
  T extends string,
  Look extends KawaiLook = KawaiAppLookName,
> {
  private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly _defaultLevels = injectKawaiDefaults();

  // #region Inputs

  /** Label text, or {@link KawaiLabelOptions}. Its text also names the group of options. */
  readonly label = input.required<string | KawaiDeepPartial<KawaiLabelOptions>>();
  readonly options = input.required<KawaiSegmentedControlOption<T>[]>();
  /**
   * The selected option's value, or `null` for none: then no option is selected. Two-way:
   * `[(value)]`. Selecting emits `valueChange`: the selected option, or `null` when
   * `deselectable` and the user pressed the selected one. A value set from outside (a binding or
   * a form) doesn't emit. A one-way `[value]` with no handler doesn't hold what is shown: the
   * user's choice still shows.
   */
  readonly value = model<T | null>(null);
  /**
   * Pressing the selected option clears the value: `valueChange` emits `null`. Default
   * `false`: pressing it does nothing. Set on the instance only, not through
   * `provideKawaiDefaults()`, so `null` never reaches a parent that isn't written for it.
   */
  readonly deselectable = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * `radio` (radio buttons, one Tab stop) or `toggle` (toggle buttons). Default `radio`, or
   * `toggle` with `deselectable`; a level of `provideKawaiDefaults()` that sets it wins over
   * that. See {@link KawaiSegmentedControlSemantics}.
   */
  readonly semantics = input<KawaiSegmentedControlSemantics>();
  /**
   * `select` (default): arrow keys select the neighbouring option; `focus`: they only move focus.
   * See {@link KawaiSegmentedControlArrowKeys}.
   */
  readonly arrowKeys = input<KawaiSegmentedControlArrowKeys>();
  /**
   * `horizontal` (default): the options in a row; `vertical`: in a column. See
   * {@link KawaiSegmentedControlOrientation}.
   */
  readonly orientation = input<KawaiSegmentedControlOrientation>();
  /**
   * Where each option's text sits: `start`, `center` or `end`. Default `center`, or `start` in
   * a `vertical` control; a level of `provideKawaiDefaults()` that sets it wins over that. See
   * {@link KawaiSegmentedControlOptionAlign}.
   */
  readonly optionAlign = input<KawaiSegmentedControlOptionAlign>();
  /**
   * No option can be selected; they stay focusable (`aria-disabled`) and the selected one stays
   * selected. One option alone is disabled through its own `disabled`. Forms set it from the
   * control's disabled state.
   */
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * A value must be chosen: screen readers say "required" on the group. Radio semantics only:
   * a group of toggle buttons has no way to say it, so its label has no mark either. Forms set it
   * from their required validator. It doesn't validate by itself.
   */
  readonly required = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * The value is invalid: screen readers say "invalid entry" on the group, once `touched`. Forms
   * set it from the control's validity. Link the error text with `aria-describedby`.
   */
  readonly invalid = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * The user has been through the control: only then do screen readers hear `invalid`, so a
   * required control with nothing chosen isn't read as "invalid entry" before anyone has used
   * it. Forms set it (and write `false` at the start). Default `true`, so an app that binds
   * `[invalid]` by hand without `[touched]` has it heard at once.
   */
  readonly touched = input<boolean, unknown>(true, { transform: booleanAttribute });
  /** Native `aria-describedby` of the group of options, e.g. the id of the app's error text. */
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' });
  /**
   * What the segmented control is made of: `plain`, `raised`, `glass` or a look of the app's own,
   * defined under `looks` in `provideKawaiDefaults()`. Default `plain`. See
   * {@link KawaiLookRegistry}.
   */
  readonly look = input<Look>();
  /**
   * The colors: a variant its look has. Default `primary`. See
   * {@link KawaiSegmentedControlVariantRegistry}.
   */
  readonly variant = input<KawaiSegmentedControlVariant<Look>>();
  /**
   * A name from `segmentedControl.sizes` in `provideKawaiDefaults()`: `sm`, `md` (default) or `lg` built in.
   * See {@link KawaiSegmentedControlSizeRegistry}.
   */
  readonly size = input<KawaiSegmentedControlSize>();
  /**
   * What fades while it is disabled: `control` (default), or `all`, the label too. Beats
   * `segmentedControl.disabledStyle` and the shared `disabledStyle` key in `provideKawaiDefaults()`. See
   * {@link KawaiDisabledStyle}.
   */
  readonly disabledStyle = input<KawaiDisabledStyle>();
  /**
   * How much the segmented control moves: `none`, `subtle` (default) or `expressive`. Beats
   * `segmentedControl.motion` and the shared `motion` key in `provideKawaiDefaults()`. See
   * {@link KawaiMotion}.
   */
  readonly motion = input<KawaiMotion>();
  /**
   * What the user feels on a phone when they choose an option: `false` (default), `true` for the
   * browser's vibration, or your own. Plays `select`, and `deselect` when a `deselectable` choice
   * is cleared. Beats `segmentedControl.haptics` and the shared `haptics` key in
   * `provideKawaiDefaults()`. See {@link KawaiHaptics}.
   */
  readonly haptics = input<KawaiHaptics>();
  /**
   * Focus has left the whole control (not just moved between its options). Forms listen to it to
   * mark the control touched.
   */
  readonly touch = output<void>();

  // #endregion Inputs

  // #region Queries

  private readonly _buttons = viewChildren<ElementRef<HTMLButtonElement>>('optionButton');

  // #endregion Queries

  // #region Internal state

  /** The checked option's anchor name, for the sliding highlight. Unique to this control. */
  protected readonly anchorName = `--kawai-segmented-control-${nextId}-checked`;
  protected readonly labelId = `kawai-segmented-control-${nextId++}-label`;

  // #endregion Internal state

  // #region Derived state

  /** The variant's colors and the size's lengths, as private properties on the host. */
  protected readonly styling = injectKawaiStyling<
    KawaiSegmentedControlVariantValues,
    KawaiSegmentedControlSizeOptions
  >({
    component: 'segmented-control',
    key: 'segmentedControl',
    look: this.look,
    variant: this.variant,
    size: this.size,
    motion: this.motion,
    disabledStyle: this.disabledStyle,
    defaults: KAWAI_SEGMENTED_CONTROL_DEFAULTS,
  });
  /** Plays the haptic of a user's action; see {@link injectKawaiHaptics}. */
  private readonly _playHaptic = injectKawaiHaptics({
    key: (level) => level.segmentedControl,
    haptics: this.haptics,
    defaults: KAWAI_SEGMENTED_CONTROL_DEFAULTS,
  });
  protected readonly labelOptions = computed<KawaiLabelOptions>(() =>
    resolveLabelChain({
      levels: this._defaultLevels(),
      own: (level) => level.segmentedControl?.label,
      input: this.label(),
      defaults: KAWAI_SEGMENTED_CONTROL_DEFAULTS.label,
    }),
  );
  protected readonly radio = computed<boolean>(
    () =>
      resolveValueChain({
        levels: [
          ...this._defaultLevels().map((level) => level.segmentedControl?.semantics),
          this.semantics(),
        ],
        // Depends on the instance: only a toggle button promises to unpress.
        fallback: this.deselectable() ? 'toggle' : KAWAI_SEGMENTED_CONTROL_DEFAULTS.semantics,
      }) === 'radio',
  );
  /** The label shows its required mark. */
  protected readonly labelRequired = computed<boolean>(() =>
    marksRequired({
      label: this.labelOptions(),
      required: this.radio() && this.required(),
      locked: this.disabled(),
    }),
  );
  /** What screen readers hear: `invalid`, once `touched`. */
  protected readonly invalidHeard = computed<boolean>(() => this.invalid() && this.touched());
  private readonly _arrowKeysValue = computed<KawaiSegmentedControlArrowKeys>(() =>
    resolveValueChain({
      levels: [
        ...this._defaultLevels().map((level) => level.segmentedControl?.arrowKeys),
        this.arrowKeys(),
      ],
      fallback: KAWAI_SEGMENTED_CONTROL_DEFAULTS.arrowKeys,
    }),
  );
  protected readonly orientationValue = computed<KawaiSegmentedControlOrientation>(() =>
    resolveValueChain({
      levels: [
        ...this._defaultLevels().map((level) => level.segmentedControl?.orientation),
        this.orientation(),
      ],
      fallback: KAWAI_SEGMENTED_CONTROL_DEFAULTS.orientation,
    }),
  );
  protected readonly optionAlignValue = computed<KawaiSegmentedControlOptionAlign>(() =>
    resolveValueChain({
      levels: [
        ...this._defaultLevels().map((level) => level.segmentedControl?.optionAlign),
        this.optionAlign(),
      ],
      // Depends on the instance: a column reads like a list.
      fallback:
        this.orientationValue() === 'vertical'
          ? 'start'
          : KAWAI_SEGMENTED_CONTROL_DEFAULTS.optionAlign,
    }),
  );
  /** The option that is the group's one Tab stop with radio semantics: the selected, else the first. */
  protected readonly tabStop = computed<number>(() =>
    Math.max(
      this.options().findIndex((option) => option.value === this.value()),
      0,
    ),
  );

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
          'kawai-segmented-control: `label` has no text, so the group of options has no accessible name.',
        );
      });
      warnAboutHostAria({
        host: host,
        selector: 'kawai-segmented-control',
        inputs: NATIVE_ATTRIBUTES,
        target: 'group of options',
      });
    }
  }

  // #endregion Lifecycle

  // #region Public methods

  /**
   * Moves focus to the selected option, else the first: e.g. to the first invalid field after a
   * failed submit.
   */
  focus(options?: FocusOptions): void {
    this._buttons().at(this.tabStop())?.nativeElement.focus(options);
  }

  // #endregion Public methods

  // #region Template methods

  protected choose(option: KawaiSegmentedControlOption<T>): void {
    touchAfterClick({ host: this._elementRef.nativeElement, touch: this.touch });

    if (this.disabled() || option.disabled) {
      return;
    }

    const next = option.value !== this.value() ? option.value : null;
    if (next === null && !this.deselectable()) {
      return;
    }

    this.value.set(next);
    this._playHaptic(next === null ? 'deselect' : 'select');
  }

  /** Touched once focus leaves the whole control, not when it moves between options. */
  protected leave(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && this._elementRef.nativeElement.contains(next)) {
      return;
    }
    this.touch.emit();
  }

  /**
   * Left/Right go to the neighbouring option, in the direction they point on screen, and Up/Down
   * to the previous/next one: both pairs with radio semantics, otherwise only the pair along the
   * orientation (Left/Right in a row, Up/Down in a column). Home/End go to the first/last. With `arrowKeys: 'select'` they
   * select it too, skipping disabled options. Keys with a modifier (Alt+Left is the browser's
   * Back) are left to the browser.
   */
  protected moveFocus(params: { event: KeyboardEvent; index: number }): void {
    const { event, index } = params;

    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) {
      return;
    }

    const buttons = this._buttons().map((button) => button.nativeElement);
    const current = buttons.at(index);
    if (!current) {
      return;
    }

    const forward = getComputedStyle(current).direction === 'rtl' ? -1 : 1;
    const vertical = this.orientationValue() === 'vertical';

    let step: number;
    let from = index;
    switch (event.key) {
      case 'ArrowRight':
        if (vertical && !this.radio()) {
          return;
        }
        step = forward;
        break;
      case 'ArrowLeft':
        if (vertical && !this.radio()) {
          return;
        }
        step = -forward;
        break;
      case 'ArrowDown':
        if (!vertical && !this.radio()) {
          return;
        }
        step = 1;
        break;
      case 'ArrowUp':
        if (!vertical && !this.radio()) {
          return;
        }
        step = -1;
        break;
      case 'Home':
        step = 1;
        from = -1;
        break;
      case 'End':
        step = -1;
        from = buttons.length;
        break;
      default:
        return;
    }

    // Also at the ends, so the page doesn't scroll instead.
    event.preventDefault();

    const selects = this._arrowKeysValue() === 'select' && !this.disabled();
    const options = this.options();

    let target = from + step;
    // Selecting skips options that can't be selected.
    while (selects && options.at(target)?.disabled && target >= 0 && target < buttons.length) {
      target += step;
    }

    const option = target >= 0 ? options.at(target) : undefined;
    if (!option || (selects && option.disabled)) {
      return;
    }

    buttons.at(target)?.focus();
    if (selects && option.value !== this.value()) {
      this.value.set(option.value);
      this._playHaptic('select');
    }
  }

  // #endregion Template methods
}
