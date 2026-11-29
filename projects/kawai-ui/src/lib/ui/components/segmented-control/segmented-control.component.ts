import {
  Component,
  ElementRef,
  booleanAttribute,
  computed,
  effect,
  input,
  isDevMode,
  output,
  viewChildren,
} from '@angular/core';

import { injectKawaiDefaults } from '../../../defaults/kawai-defaults';
import { KawaiDeepPartial } from '../../../utils/options';
import { LabelDirective } from '../../directives/label/label.directive';
import { TooltipDirective } from '../../directives/tooltip/tooltip.directive';
import { KawaiLabelOptions } from '../../directives/label/label.model';
import { resolveLabelChain } from '../../directives/label/label.util';
import { KAWAI_SEGMENTED_CONTROL_DEFAULTS } from './segmented-control.constant';
import { SegmentedOption } from './segmented-control.model';

let nextId = 0;

/**
 * A labelled row of mutually exclusive options, one button per option. Stateless: the parent
 * owns `value` and reacts to `valueChange`; the pressed button always follows `value`, also
 * when the parent turns a change down.
 *
 * Every option is a Tab stop, and Enter or Space selects it. Left and Right move focus to the
 * neighbouring option without selecting it (swapped in right-to-left layouts), Home and End to
 * the first and last; they stop at the ends. Pressing the selected option again does nothing,
 * or clears the value (`null`) with `deselectable`. `disabled`, on the whole control or on one
 * option, keeps the options focusable (`aria-disabled`) but stops them changing the value.
 *
 * `label` takes the text or {@link KawaiLabelOptions} and sits above the options, or beside
 * them with `position: 'start'`; options left out come from
 * `provideKawaiDefaults()` levels, then `KAWAI_SEGMENTED_CONTROL_DEFAULTS`. Option labels stay
 * on one line, with a tooltip on hover and keyboard focus when truncated.
 */
@Component({
  selector: 'kawai-segmented-control',
  host: { '[class.label-start]': "labelOptions().position === 'start'" },
  imports: [LabelDirective, TooltipDirective],
  templateUrl: './segmented-control.component.html',
  styleUrl: './segmented-control.component.scss',
})
export class SegmentedControlComponent<T extends string> {
  /** Label text, or {@link KawaiLabelOptions}. Its text also names the group of options. */
  readonly label = input.required<string | KawaiDeepPartial<KawaiLabelOptions>>();
  readonly options = input.required<SegmentedOption<T>[]>();
  /** The selected option's value, or `null` for none: then no option is pressed. */
  readonly value = input.required<T | null>();
  /**
   * Pressing the selected option clears the value: `valueChange` emits `null`. Default
   * `false`: pressing it does nothing. Set on the instance only, not through
   * `provideKawaiDefaults()`, so `null` never reaches a parent that isn't written for it.
   */
  readonly deselectable = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * No option can be pressed; they stay focusable (`aria-disabled`) and the pressed one stays
   * pressed. One option alone is disabled through its own `disabled`.
   */
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  /** The option the user pressed, or `null` when `deselectable` and they pressed the selected one. */
  readonly valueChange = output<T | null>();

  private readonly defaultLevels = injectKawaiDefaults();
  protected readonly labelOptions = computed<KawaiLabelOptions>(() =>
    resolveLabelChain(
      this.defaultLevels(),
      (level) => level.segmentedControl?.label,
      this.label(),
      KAWAI_SEGMENTED_CONTROL_DEFAULTS.label,
    ),
  );

  private readonly buttons = viewChildren<ElementRef<HTMLButtonElement>>('optionButton');

  protected readonly labelId = `kawai-segmented-control-${nextId++}-label`;

  constructor() {
    if (isDevMode()) {
      effect(() => {
        if (this.labelOptions().text) return;
        console.warn(
          'kawai-segmented-control: `label` has no text, so the group of options has no accessible name.',
        );
      });
    }
  }

  protected choose(option: SegmentedOption<T>): void {
    if (this.disabled() || option.disabled) return;
    const { value } = option;
    if (value !== this.value()) this.valueChange.emit(value);
    else if (this.deselectable()) this.valueChange.emit(null);
  }

  /**
   * Left/Right focus the neighbouring option, in the direction they point on screen; Home/End
   * the first/last. Focus only: selecting stays with Enter and Space. Keys with a modifier
   * (Alt+Left is the browser's Back) are left to the browser.
   */
  protected moveFocus(event: KeyboardEvent, index: number): void {
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    const buttons = this.buttons().map((button) => button.nativeElement);
    const current = buttons.at(index);
    if (!current) return;
    const forward = getComputedStyle(current).direction === 'rtl' ? -1 : 1;
    let target: number;
    switch (event.key) {
      case 'ArrowRight':
        target = index + forward;
        break;
      case 'ArrowLeft':
        target = index - forward;
        break;
      case 'Home':
        target = 0;
        break;
      case 'End':
        target = buttons.length - 1;
        break;
      default:
        return;
    }
    // Also at the ends, so the page doesn't scroll instead.
    event.preventDefault();
    buttons.at(Math.min(Math.max(target, 0), buttons.length - 1))?.focus();
  }
}
