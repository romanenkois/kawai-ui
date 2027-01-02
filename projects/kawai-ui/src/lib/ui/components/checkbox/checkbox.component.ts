import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  isDevMode,
  linkedSignal,
  model,
  output,
  signal,
  untracked,
  viewChild,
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
import {
  CheckboxHostStyle,
  HOST_CHECKBOX_STYLE,
  withHostStyle,
} from '../../shared/checkbox/checkbox-host';
import type { KawaiDisabledStyle } from '../../shared/disabled/disabled.model';
import type { KawaiHaptics } from '../../shared/haptics/haptics.model';
import type { KawaiAppLookName, KawaiLook } from '../../shared/look/look.model';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import { KawaiCheckboxMarkDirective } from './checkbox-templates.directive';
import { KAWAI_CHECKBOX_DEFAULTS } from './checkbox.constant';
import {
  KawaiCheckboxError,
  KawaiCheckboxMarkState,
  KawaiCheckboxReadonlyStyle,
  KawaiCheckboxSize,
  KawaiCheckboxSizeOptions,
  KawaiCheckboxVariant,
  KawaiCheckboxVariantValues,
} from './checkbox.model';

/** The native attributes the checkbox takes as inputs and hands to its input. */
const NATIVE_ATTRIBUTES = ['aria-describedby'] as const;

let nextId = 0;

/**
 * One checkbox with its label: a choice that counts once a form is sent ("I accept the terms"),
 * a row of a list or table, or the box over them that shows "some chosen". For a setting that
 * takes effect at once, use `kawai-switch`. A native checkbox: a click on it or its label, Space
 * and Enter toggle it (Enter never submits a surrounding form, as on the switch).
 *
 * A form control: bind `[(value)]`, or use it with Signal Forms (`[formField]`), reactive forms
 * (`formControlName`) or `ngModel`, which all drive it through Angular's signal form-control
 * contract, with no `ControlValueAccessor`: they write `value` and set `disabled`, `required`,
 * `invalid`, `touched` and `errors`; Signal Forms also sets `readonly` from the schema. `touch`
 * fires, and a form marks the control touched, when focus leaves it, or on a click while focus
 * isn't on it (Safari and Firefox on macOS don't focus a clicked checkbox). `focus()` focuses the
 * checkbox, as Signal Forms' `focusBoundControl()` does.
 *
 * `indeterminate` draws a dash for "some chosen" over `value`, which stays `true` or `false`. A
 * click clears it and toggles `value`; the dash comes back while a one-way `[indeterminate]` is
 * still `true`. A box over a list, whose `all()` is `true` once every row that can be chosen is, and
 * there is at least one:
 *
 * ```html
 * <kawai-checkbox label="All" [value]="all()" [indeterminate]="some()" (valueChange)="chooseAll($event)" />
 * ```
 *
 * In a table, a box in a header cell names its column for screen readers, so put it outside the
 * table where you can, and name each row's box after its row (`{ text: 'Select Ocean', position:
 * 'hidden' }`).
 *
 * `label` takes the text or {@link KawaiLabelOptions}. It sits after the box, on one line with a
 * tooltip once it is cut off; `truncate: false` wraps it, for a sentence the user agrees to. It is
 * plain text: put a link beside the checkbox, in your own text, since screen readers don't say a
 * label holds one. `hint` and `error` are shown under it. `disabled` and `readonly` keep the
 * checkbox focusable and announced, but nothing toggles it. Replace the check and the dash with
 * `<ng-template kawaiCheckboxMark let-state>`. Configuration left out comes from
 * `provideKawaiDefaults()` levels, then `KAWAI_CHECKBOX_DEFAULTS`.
 */
@Component({
  selector: 'kawai-checkbox',
  styleUrl: './checkbox.component.scss',
  templateUrl: './checkbox.component.html',
  imports: [KawaiLabelDirective, NgTemplateOutlet],
  viewProviders: [
    {
      provide: HOST_STYLING,
      useFactory: (): HostStyling => inject(KawaiCheckboxComponent),
    },
  ],
  host: {
    '[style]': 'style()',
    '[class]': 'styling.hostClass()',
    '[class.label-start]': "labelOptions().position === 'start'",
    '[class.label-end]': "labelOptions().position === 'end'",
    '[class.marked]': 'markState() !== null',
    '[class.invalid]': 'invalidShown()',
    '[class.disabled]': 'disabled()',
    '[class.readonly]': 'readonly()',
    '[class.hollow]': "readonly() && readonlyStyleValue() === 'hollow'",
    '[class.mark-changed]': 'markChanged()',
    '(focusout)': 'leave($event)',
  },
})
export class KawaiCheckboxComponent<Look extends KawaiLook = KawaiAppLookName> {
  private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly _injector = inject(Injector);

  private readonly _defaultLevels = injectKawaiDefaults();
  /** The colors of the component whose template this checkbox is in, if that gives any. */
  private readonly _hostStyle = inject(HOST_CHECKBOX_STYLE, { optional: true });

  // #region Inputs

  /** Label text, or {@link KawaiLabelOptions}. Its text also names the checkbox. */
  readonly label = input.required<string | KawaiDeepPartial<KawaiLabelOptions>>();
  /**
   * Whether the checkbox is on. Two-way: `[(value)]`. Only a toggle by the user emits
   * `valueChange`; a value set from outside (a binding or a form) doesn't. A one-way `[value]` with
   * no handler doesn't hold what is shown: the user's toggle still shows. A `null` from a form
   * reset shows as off.
   */
  readonly value = model<boolean>(false);
  /**
   * "Some chosen": a dash over `value`, which screen readers hear as "mixed" or "partially
   * checked". Only your app sets it; it is never part of a form's value, and `required` still
   * looks at `value`.
   *
   * A click clears it and toggles the `value` under it, so `false` there chooses all and `true`
   * clears all. When a one-way `[indeterminate]` is still `true` once your app has rendered (a row
   * that can't be chosen keeps the list at "some"), the dash comes back. Two-way
   * (`[(indeterminate)]`) it stays cleared.
   */
  readonly indeterminate = input<boolean>(false);
  /** Short help, shown under the label: "You can change this later". */
  readonly hint = input<string>();
  /**
   * The app's own error text. It wins over the messages in `errors`, and makes the checkbox
   * invalid by itself. Shown under the label once `touched`.
   */
  readonly error = input<string>();
  /**
   * The form's errors. Forms set it; the first `message` is shown while the checkbox is invalid.
   * Only Signal Forms errors carry one: with reactive forms and `ngModel`, bind `error`.
   */
  readonly errors = input<readonly KawaiCheckboxError[]>([]);
  /**
   * Nothing changes the value, and it looks faded. It stays focusable (`aria-disabled`), so
   * screen reader users still find it and hear its state. Forms set it from the control's
   * disabled state.
   */
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * Nothing changes the value, but the checkbox doesn't look disabled: `readonlyStyle` says how it
   * looks. It stays focusable. Signal Forms sets it from the schema's `readonly()`.
   */
  readonly readonly = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * The checkbox must be on: the label shows its `requiredMark` (`*`), and screen readers say
   * "required". Signal Forms sets it from the schema's `required()`, which counts `false` as
   * empty. Reactive forms set it only from `Validators.required`, which a checkbox always passes, and
   * overwrite what you bind; `Validators.requiredTrue` validates without setting it, so give the
   * control both. It doesn't validate by itself.
   */
  readonly required = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * The value is invalid, shown (the box's border) and heard once `touched`. Forms set it from the
   * control's validity.
   */
  readonly invalid = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * The user has been through the control: only then does an error show. Forms set it (and write
   * `false` at the start). Default `true`, so an app that binds `[invalid]` or `error` by hand
   * without `[touched]` has it shown at once.
   */
  readonly touched = input<boolean, unknown>(true, { transform: booleanAttribute });
  /**
   * How a read-only checkbox stands apart: `locked` (default: flat gray, with no outline) or `hollow`
   * (no fill, dashed while empty). Best set once for the app with
   * `provideKawaiDefaults()`, so all checkboxes agree.
   */
  readonly readonlyStyle = input<KawaiCheckboxReadonlyStyle>();
  /** Native `aria-describedby` of the checkbox, read after its own error and hint. */
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' });
  /**
   * What the checkbox is made of: `plain`, `raised`, `glass` or a look of the app's own, defined
   * under `looks` in `provideKawaiDefaults()`. Default `plain`. See {@link KawaiLookRegistry}.
   */
  readonly look = input<Look>();
  /**
   * The colors: a variant its look has. Default `primary`. See
   * {@link KawaiCheckboxVariantRegistry}.
   */
  readonly variant = input<KawaiCheckboxVariant<Look>>();
  /**
   * A name from `checkbox.sizes` in `provideKawaiDefaults()`: `sm`, `md` (default) or `lg` built
   * in. See {@link KawaiCheckboxSizeRegistry}.
   */
  readonly size = input<KawaiCheckboxSize>();
  /**
   * What fades while it is disabled: `control` (default), or `all`, the label too. Beats
   * `checkbox.disabledStyle` and the shared `disabledStyle` key in `provideKawaiDefaults()`. See
   * {@link KawaiDisabledStyle}.
   */
  readonly disabledStyle = input<KawaiDisabledStyle>();
  /**
   * How much the checkbox moves: `none`, `subtle` (default) or `expressive`. Beats
   * `checkbox.motion` and the shared `motion` key in `provideKawaiDefaults()`. See
   * {@link KawaiMotion}.
   */
  readonly motion = input<KawaiMotion>();
  /**
   * What the user feels on a phone when they toggle it: `false` (default), `true` for the
   * browser's vibration, or your own. Plays `on` and `off`. Beats `checkbox.haptics` and the
   * shared `haptics` key in `provideKawaiDefaults()`. See {@link KawaiHaptics}.
   */
  readonly haptics = input<KawaiHaptics>();
  /**
   * The user cleared "some chosen": always `false`, before `valueChange`. The dash coming back
   * doesn't emit.
   */
  readonly indeterminateChange = output<boolean>();
  /**
   * Focus has left the checkbox, or a click didn't focus it. Forms listen to it to mark the
   * control touched.
   */
  readonly touch = output<void>();

  // #endregion Inputs

  // #region Queries

  protected readonly markTemplate = contentChild<KawaiCheckboxMarkDirective>(
    KawaiCheckboxMarkDirective,
  );
  private readonly _field = viewChild<ElementRef<HTMLInputElement>>('field');

  // #endregion Queries

  // #region Internal state

  private readonly _id = nextId++;
  protected readonly inputId = `kawai-checkbox-${this._id}`;
  protected readonly hintId = `kawai-checkbox-${this._id}-hint`;
  protected readonly errorId = `kawai-checkbox-${this._id}-error`;
  /**
   * Whether the mark has changed since the first render: the `expressive` drawing of it waits for
   * this, so a box that starts out on doesn't play it on page load. A value that arrives after that
   * render does play it, `ngModel`'s first one included: it can't be told from a later change.
   */
  protected readonly markChanged = signal<boolean>(false);
  /** Set after the first render, for {@link markChanged}. */
  private _rendered = false;

  // #endregion Internal state

  // #region Derived state

  /** Whether the dash shows: `indeterminate`, until a click clears it. */
  protected readonly dash = linkedSignal<boolean>(() => this.indeterminate());
  /** The variant's colors and the size's lengths, as private properties on the host. */
  protected readonly styling = injectKawaiStyling<
    KawaiCheckboxVariantValues,
    KawaiCheckboxSizeOptions
  >({
    component: 'checkbox',
    key: 'checkbox',
    look: this.look,
    variant: this.variant,
    size: this.size,
    motion: this.motion,
    disabledStyle: this.disabledStyle,
    defaults: KAWAI_CHECKBOX_DEFAULTS,
  });
  /** Plays the haptic of a user's action; see {@link injectKawaiHaptics}. */
  private readonly _playHaptic = injectKawaiHaptics({
    key: (level) => level.checkbox,
    haptics: this.haptics,
    defaults: KAWAI_CHECKBOX_DEFAULTS,
  });
  protected readonly style = computed<CheckboxHostStyle>(() => {
    const own = this.styling.style();
    const host = this._hostStyle?.();
    return host ? withHostStyle({ own: own, host: host }) : own;
  });
  protected readonly labelOptions = computed<KawaiLabelOptions>(() =>
    resolveLabelChain({
      levels: this._defaultLevels(),
      own: (level) => level.checkbox?.label,
      input: this.label(),
      defaults: KAWAI_CHECKBOX_DEFAULTS.label,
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
  protected readonly readonlyStyleValue = computed<KawaiCheckboxReadonlyStyle>(() =>
    resolveValueChain({
      levels: [
        ...this._defaultLevels().map((level) => level.checkbox?.readonlyStyle),
        this.readonlyStyle(),
      ],
      fallback: KAWAI_CHECKBOX_DEFAULTS.readonlyStyle,
    }),
  );
  /** What the box shows; `null` while it is empty. */
  protected readonly markState = computed<KawaiCheckboxMarkState | null>(() => {
    if (this.dash()) {
      return 'indeterminate';
    }
    return this.value() ? 'checked' : null;
  });
  /** Invalid, as seen and heard: once `touched`. */
  protected readonly invalidShown = computed<boolean>(
    () => this.touched() && (this.invalid() || !!this.error()),
  );
  /** The error shown now; empty for none. */
  protected readonly errorText = computed<string>(() => {
    if (!this.invalidShown()) {
      return '';
    }
    const own = this.error();
    if (own) {
      return own;
    }
    return this.errors().find(({ message }) => message)?.message ?? '';
  });
  protected readonly describedBy = computed<string | null>(
    () =>
      [this.errorText() && this.errorId, this.hint() && this.hintId, this.ariaDescribedby()]
        .filter(Boolean)
        .join(' ') || null,
  );

  // #endregion Derived state

  // #region Lifecycle

  constructor() {
    // Static attributes are already on the host here; their inputs keep the values.
    const host = this._elementRef.nativeElement;
    for (const name of NATIVE_ATTRIBUTES) {
      host.removeAttribute(name);
    }

    // A click changes both native properties by itself, so a template binding would miss a state
    // put back before the next render (a form that refuses the toggle): this runs on every write.
    afterRenderEffect({
      write: () => {
        const field = this._field()?.nativeElement;
        const value = this.value();
        const dash = this.dash();
        if (!field) {
          return;
        }
        field.checked = value;
        field.indeterminate = dash;
      },
    });

    effect(() => {
      this.markState();
      if (this._rendered && !untracked(this.markChanged)) {
        this.markChanged.set(true);
      }
    });
    afterNextRender(() => {
      this._rendered = true;
    });

    if (isDevMode()) {
      effect(() => {
        if (this.labelOptions().text) {
          return;
        }
        console.warn(
          'kawai-checkbox: `label` has no text, so the checkbox has no accessible name.',
        );
      });
      warnAboutHostAria({
        host: host,
        selector: 'kawai-checkbox',
        inputs: NATIVE_ATTRIBUTES,
        target: 'checkbox',
      });
    }
  }

  // #endregion Lifecycle

  // #region Public methods

  /** Moves focus to the checkbox: e.g. to the first invalid field after a failed submit. */
  focus(options?: FocusOptions): void {
    this._field()?.nativeElement.focus(options);
  }

  // #endregion Public methods

  // #region Template methods

  /**
   * Every toggle comes through here: a click on the checkbox or its label, Space, and Enter. A
   * blocked one is cancelled, which puts the native checkbox back as it was, dash included.
   */
  protected clicked(params: { event: MouseEvent; field: HTMLInputElement }): void {
    const { event, field } = params;

    const blocked = this.disabled() || this.readonly();
    const on = field.checked;

    if (blocked) {
      event.preventDefault();
    } else {
      // The dash first: a `valueChange` handler that sets it again has the last word.
      this._clearDash();
      this.value.set(on);
    }
    touchAfterClick({ host: this._elementRef.nativeElement, touch: this.touch });

    if (!blocked) {
      this._playHaptic(on ? 'on' : 'off');
    }
  }

  /** Enter toggles like Space, instead of submitting a surrounding form; held down, only once. */
  protected enter(params: { event: Event; field: HTMLInputElement }): void {
    const { event, field } = params;

    event.preventDefault();
    if (event instanceof KeyboardEvent && event.repeat) {
      return;
    }
    field.click();
  }

  /**
   * Pressing the label takes focus off a focused checkbox until the click gives it back, which would
   * mark it touched, and flash its error, while the button is held. So focus stays; the click still
   * comes.
   */
  protected pressLabel(params: { event: MouseEvent; field: HTMLInputElement }): void {
    const { event, field } = params;

    if (field.matches(':focus')) {
      event.preventDefault();
    }
  }

  /** Touched once focus leaves the checkbox. */
  protected leave(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && this._elementRef.nativeElement.contains(next)) {
      return;
    }
    this.touch.emit();
  }

  // #endregion Template methods

  // #region Private methods

  private _clearDash(): void {
    if (!this.dash()) {
      return;
    }
    this.dash.set(false);
    this.indeterminateChange.emit(false);

    // Once the parent has rendered, what it binds decides again: still `true`, the dash is back.
    afterNextRender(
      () => {
        this.dash.set(this.indeterminate());
      },
      { injector: this._injector },
    );
  }

  // #endregion Private methods
}
