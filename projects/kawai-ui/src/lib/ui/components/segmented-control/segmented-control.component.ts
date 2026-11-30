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
import { warnAboutHostAria } from '../../../utils/host-aria';
import { KawaiDeepPartial, resolveValueChain } from '../../../utils/options';
import { LabelDirective } from '../../directives/label/label.directive';
import { TooltipDirective } from '../../directives/tooltip/tooltip.directive';
import { KawaiLabelOptions } from '../../directives/label/label.model';
import { resolveLabelChain } from '../../directives/label/label.util';
import { KAWAI_SEGMENTED_CONTROL_DEFAULTS } from './segmented-control.constant';
import {
  SegmentedControlArrowKeys,
  SegmentedControlSemantics,
  SegmentedOption,
} from './segmented-control.model';

/** The native attributes the control takes as inputs and hands to its group of options. */
const NATIVE_ATTRIBUTES = ['aria-describedby'] as const;

let nextId = 0;

/**
 * A labelled row of mutually exclusive options, one button per option. A form control: bind
 * `[(value)]`, or use it with Signal Forms (`[formField]`), reactive forms (`formControlName`)
 * or `ngModel`, which all drive it through Angular's signal form-control contract (`value`,
 * `disabled`, `touch`), with no `ControlValueAccessor`. Selecting an option sets its own `value`
 * and emits `valueChange`. `touch` fires, and a form marks the control touched, when focus leaves
 * it. `focus()` focuses the selected option (else the first), as Signal Forms'
 * `focusBoundControl()` does.
 *
 * `semantics` says what the options are to screen readers: toggle buttons in a group (default,
 * every option a Tab stop) or radio buttons in a radio group (one Tab stop). Enter or Space
 * selects an option. `arrowKeys` says whether Left and Right (swapped in right-to-left layouts)
 * select the neighbouring option (default) or only move focus there; Home and End go to the
 * first and last; they stop at the ends. Selecting the selected option again does nothing, or
 * clears the value (`null`) with `deselectable`. `disabled` (which forms set too), on the whole
 * control or on one option, keeps the options focusable (`aria-disabled`) but stops them
 * changing the value.
 *
 * `label` takes the text or {@link KawaiLabelOptions} and sits above the options, or beside
 * them with `position: 'start'`. `aria-describedby` (e.g. the id of the app's error message)
 * reaches the group. Configuration left out (`label` options, `semantics`, `arrowKeys`) comes
 * from `provideKawaiDefaults()` levels, then `KAWAI_SEGMENTED_CONTROL_DEFAULTS`. Option labels
 * stay on one line, with a tooltip on hover and keyboard focus when truncated.
 */
@Component({
  selector: 'kawai-segmented-control',
  host: {
    '[class.label-start]': "labelOptions().position === 'start'",
    '[class.disabled]': 'disabled()',
    '(focusout)': 'leave($event)',
  },
  imports: [LabelDirective, TooltipDirective],
  templateUrl: './segmented-control.component.html',
  styleUrl: './segmented-control.component.scss',
})
export class SegmentedControlComponent<T extends string> {
  /** Label text, or {@link KawaiLabelOptions}. Its text also names the group of options. */
  readonly label = input.required<string | KawaiDeepPartial<KawaiLabelOptions>>();
  readonly options = input.required<SegmentedOption<T>[]>();
  /**
   * The selected option's value, or `null` for none: then no option is selected. Two-way:
   * `[(value)]`. Selecting emits `valueChange`: the selected option, or `null` when
   * `deselectable` and the user pressed the selected one. A value set from outside (a binding or
   * a form) doesn't emit.
   */
  readonly value = model<T | null>(null);
  /**
   * Pressing the selected option clears the value: `valueChange` emits `null`. Default
   * `false`: pressing it does nothing. Set on the instance only, not through
   * `provideKawaiDefaults()`, so `null` never reaches a parent that isn't written for it.
   */
  readonly deselectable = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * `toggle` (toggle buttons, default) or `radio` (radio buttons, one Tab stop). See
   * {@link SegmentedControlSemantics}.
   */
  readonly semantics = input<SegmentedControlSemantics>();
  /**
   * `select` (default): arrow keys select the neighbouring option; `focus`: they only move focus.
   * See {@link SegmentedControlArrowKeys}.
   */
  readonly arrowKeys = input<SegmentedControlArrowKeys>();
  /**
   * No option can be selected; they stay focusable (`aria-disabled`) and the selected one stays
   * selected. One option alone is disabled through its own `disabled`. Forms set it from the
   * control's disabled state.
   */
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  /** Native `aria-describedby` of the group of options, e.g. the id of the app's error text. */
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' });
  /**
   * Focus has left the whole control (not just moved between its options). Forms listen to it to
   * mark the control touched.
   */
  readonly touch = output<void>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly defaultLevels = injectKawaiDefaults();
  protected readonly labelOptions = computed<KawaiLabelOptions>(() =>
    resolveLabelChain(
      this.defaultLevels(),
      (level) => level.segmentedControl?.label,
      this.label(),
      KAWAI_SEGMENTED_CONTROL_DEFAULTS.label,
    ),
  );
  protected readonly radio = computed<boolean>(
    () =>
      resolveValueChain(
        [
          ...this.defaultLevels().map((level) => level.segmentedControl?.semantics),
          this.semantics(),
        ],
        KAWAI_SEGMENTED_CONTROL_DEFAULTS.semantics,
      ) === 'radio',
  );
  private readonly arrowKeysValue = computed<SegmentedControlArrowKeys>(() =>
    resolveValueChain(
      [...this.defaultLevels().map((level) => level.segmentedControl?.arrowKeys), this.arrowKeys()],
      KAWAI_SEGMENTED_CONTROL_DEFAULTS.arrowKeys,
    ),
  );
  /** The option that is the group's one Tab stop with radio semantics: the selected, else the first. */
  protected readonly tabStop = computed<number>(() =>
    Math.max(
      this.options().findIndex((option) => option.value === this.value()),
      0,
    ),
  );

  private readonly buttons = viewChildren<ElementRef<HTMLButtonElement>>('optionButton');

  protected readonly labelId = `kawai-segmented-control-${nextId++}-label`;

  constructor() {
    // Static attributes are already on the host here; their inputs keep the values.
    const host = this.host.nativeElement;
    for (const name of NATIVE_ATTRIBUTES) host.removeAttribute(name);

    if (isDevMode()) {
      effect(() => {
        if (this.labelOptions().text) return;
        console.warn(
          'kawai-segmented-control: `label` has no text, so the group of options has no accessible name.',
        );
      });
      warnAboutHostAria(host, 'kawai-segmented-control', NATIVE_ATTRIBUTES, 'group of options');
    }
  }

  /**
   * Moves focus to the selected option, else the first: e.g. to the first invalid field after a
   * failed submit.
   */
  focus(options?: FocusOptions): void {
    this.buttons().at(this.tabStop())?.nativeElement.focus(options);
  }

  protected choose(option: SegmentedOption<T>): void {
    if (this.disabled() || option.disabled) return;
    const next = option.value !== this.value() ? option.value : null;
    if (next === null && !this.deselectable()) return;
    this.value.set(next);
  }

  /** Touched once focus leaves the whole control, not when it moves between options. */
  protected leave(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && this.host.nativeElement.contains(next)) return;
    this.touch.emit();
  }

  /**
   * Left/Right go to the neighbouring option, in the direction they point on screen (Up/Down
   * too, with radio semantics); Home/End to the first/last. With `arrowKeys: 'select'` they
   * select it too, skipping disabled options. Keys with a modifier (Alt+Left is the browser's
   * Back) are left to the browser.
   */
  protected moveFocus(event: KeyboardEvent, index: number): void {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const buttons = this.buttons().map((button) => button.nativeElement);
    const current = buttons.at(index);
    if (!current) return;
    const forward = getComputedStyle(current).direction === 'rtl' ? -1 : 1;
    let step: number;
    let from = index;
    switch (event.key) {
      case 'ArrowRight':
        step = forward;
        break;
      case 'ArrowLeft':
        step = -forward;
        break;
      case 'ArrowDown':
        if (!this.radio()) return;
        step = 1;
        break;
      case 'ArrowUp':
        if (!this.radio()) return;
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
    const selects = this.arrowKeysValue() === 'select' && !this.disabled();
    const options = this.options();
    let target = from + step;
    // Selecting skips options that can't be selected.
    while (selects && options.at(target)?.disabled && target >= 0 && target < buttons.length) {
      target += step;
    }
    const option = target >= 0 ? options.at(target) : undefined;
    if (!option || (selects && option.disabled)) return;
    buttons.at(target)?.focus();
    if (selects && option.value !== this.value()) this.value.set(option.value);
  }
}
