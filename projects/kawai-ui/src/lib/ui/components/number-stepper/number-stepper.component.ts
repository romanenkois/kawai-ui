import {
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  isDevMode,
  model,
  signal,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

import { injectKawaiDefaults } from '../../../defaults/kawai-defaults';
import { KawaiDeepPartial, resolveValueChain } from '../../../utils/options';
import { LabelDirective } from '../../directives/label/label.directive';
import { KawaiLabelOptions } from '../../directives/label/label.model';
import { resolveLabelChain } from '../../directives/label/label.util';
import { KAWAI_NUMBER_STEPPER_DEFAULTS } from './number-stepper.constant';

/** Stands for the label text in `decreaseLabel` and `increaseLabel`. */
const LABEL_PLACEHOLDER = '{label}';

let nextId = 0;

/**
 * A labelled integer field with − and + buttons. A form control: bind `[(value)]`, or use it
 * with Signal Forms (`[formField]`), reactive forms (`formControlName`) or `ngModel`. It
 * updates its own `value` on every step and on every typed whole number within `minValue`..`maxValue`,
 * and an emptied field sets `null`; anything else is left in the field until blur, which shows
 * `value` again. With no value, − and + both start at `minValue`.
 * The buttons use `aria-disabled` at the bounds so they keep focus while clicking. `disabled`
 * (or a disabled form control) keeps the field and buttons focusable too, but read-only. The
 * control is touched when focus leaves it.
 *
 * `label` takes the text or {@link KawaiLabelOptions}; it sits above the field, or beside it
 * with `position: 'start'`. `decreaseLabel` and `increaseLabel` name
 * the buttons, for translation. Configuration left out comes from `provideKawaiDefaults()`
 * levels, then `KAWAI_NUMBER_STEPPER_DEFAULTS`.
 */
@Component({
  selector: 'kawai-number-stepper',
  host: {
    '[class.label-start]': "labelOptions().position === 'start'",
    '[class.disabled]': 'blocked()',
    '(focusout)': 'leave($event)',
  },
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => NumberStepperComponent),
      multi: true,
    },
  ],
  imports: [LabelDirective],
  templateUrl: './number-stepper.component.html',
  styleUrl: './number-stepper.component.scss',
})
export class NumberStepperComponent implements ControlValueAccessor {
  /** Label text, or {@link KawaiLabelOptions}. Its text also names the field and buttons. */
  readonly label = input.required<string | KawaiDeepPartial<KawaiLabelOptions>>();
  /**
   * Accessible name of the − button; `{label}` is replaced with the label text. Default
   * `Decrease {label}`.
   */
  readonly decreaseLabel = input<string>();
  /**
   * Accessible name of the + button; `{label}` is replaced with the label text. Default
   * `Increase {label}`.
   */
  readonly increaseLabel = input<string>();
  /**
   * The current whole number, or `null` for an empty field. Two-way: `[(value)]`. Changes from
   * the field, the buttons and a form's `writeValue` all emit `valueChange`.
   */
  readonly value = model<number | null>(null);
  /**
   * The smallest value. Not `min`: Signal Forms owns a control's `min` and `max` (from the
   * schema's validators) and forbids binding them on a `[formField]`, so the stepper's own
   * limits have their own names. With Signal Forms, give the schema the same `min()` and `max()`
   * if the form should validate them too.
   */
  readonly minValue = input.required<number>();
  /** The largest value. Not `max`, for the same reason as `minValue`. */
  readonly maxValue = input.required<number>();
  /**
   * Nothing changes the value: the field is read-only and the buttons do nothing. Both stay
   * focusable (`aria-disabled`), so screen reader users still find the field and hear its value.
   */
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  /** Set by a form through `setDisabledState`. */
  private readonly formDisabled = signal<boolean>(false);
  protected readonly blocked = computed<boolean>(() => this.disabled() || this.formDisabled());
  protected readonly atMin = computed<boolean>(() => {
    const value = this.value();
    return value !== null && value <= this.minValue();
  });
  protected readonly atMax = computed<boolean>(() => {
    const value = this.value();
    return value !== null && value >= this.maxValue();
  });
  private onChange: (value: number | null) => void = () => undefined;
  private onTouched: () => void = () => undefined;

  private readonly defaultLevels = injectKawaiDefaults();
  protected readonly labelOptions = computed<KawaiLabelOptions>(() =>
    resolveLabelChain(
      this.defaultLevels(),
      (level) => level.numberStepper?.label,
      this.label(),
      KAWAI_NUMBER_STEPPER_DEFAULTS.label,
    ),
  );
  protected readonly decreaseName = computed<string>(() =>
    resolveValueChain(
      [
        ...this.defaultLevels().map((level) => level.numberStepper?.decreaseLabel),
        this.decreaseLabel(),
      ],
      KAWAI_NUMBER_STEPPER_DEFAULTS.decreaseLabel,
    ).replaceAll(LABEL_PLACEHOLDER, this.labelOptions().text),
  );
  protected readonly increaseName = computed<string>(() =>
    resolveValueChain(
      [
        ...this.defaultLevels().map((level) => level.numberStepper?.increaseLabel),
        this.increaseLabel(),
      ],
      KAWAI_NUMBER_STEPPER_DEFAULTS.increaseLabel,
    ).replaceAll(LABEL_PLACEHOLDER, this.labelOptions().text),
  );

  protected readonly inputId = `kawai-number-stepper-${nextId++}`;

  constructor() {
    if (isDevMode()) {
      effect(() => {
        if (this.labelOptions().text) return;
        console.warn(
          'kawai-number-stepper: `label` has no text, so the field and its buttons have no ' +
            'accessible name.',
        );
      });
    }
  }

  /** Forms: the value the form holds. Anything but a number empties the field. */
  writeValue(value: unknown): void {
    this.value.set(typeof value === 'number' ? value : null);
  }

  registerOnChange(onChange: (value: number | null) => void): void {
    this.onChange = onChange;
  }

  registerOnTouched(onTouched: () => void): void {
    this.onTouched = onTouched;
  }

  setDisabledState(disabled: boolean): void {
    this.formDisabled.set(disabled);
  }

  protected step(delta: number): void {
    const value = this.value();
    this.commit(value === null ? this.minValue() : value + delta);
  }

  protected typed(field: HTMLInputElement): void {
    // A partly typed number (`-`) reads as an empty value too; wait for the rest.
    if (field.validity.badInput) return;
    this.commit(field.value === '' ? null : field.valueAsNumber);
  }

  protected restore(field: HTMLInputElement): void {
    field.value = `${this.value() ?? ''}`;
  }

  /** Touched once focus leaves the whole control, not when it moves between its parts. */
  protected leave(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && this.host.nativeElement.contains(next)) return;
    this.onTouched();
  }

  private commit(value: number | null): void {
    if (this.blocked() || value === this.value()) return;
    if (
      value !== null &&
      !(Number.isInteger(value) && value >= this.minValue() && value <= this.maxValue())
    )
      return;
    this.value.set(value);
    this.onChange(value);
  }
}
