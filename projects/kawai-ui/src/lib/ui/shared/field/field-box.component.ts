import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  ElementRef,
  TemplateRef,
  afterNextRender,
  booleanAttribute,
  computed,
  input,
  output,
  signal,
  viewChild,
} from '@angular/core';

import type { KawaiStyling } from '../../../utils/styling/styling';
import { KawaiLabelDirective } from '../../directives/label/label.directive';
import { KawaiLabelOptions } from '../../directives/label/label.model';
import { FieldGapsDirective } from './field-gaps.directive';
import { FieldMessageDirective } from './field-message.directive';
import { FieldCounter, setsLook } from './field.util';

/** Parts of the box that take a press themselves; a press on anything else is the control's. */
const INTERACTIVE =
  'a[href], button, input, select, textarea, label, summary, [tabindex], [contenteditable]';

/**
 * Library internal, not exported: the box of a field, for the components that look like one (the
 * text field, the select). It draws the border with the label, the hint and the error in it, the
 * messages below, and inside it the prefix, the control, the suffix and the clear button. The
 * control is the projected content, one element with `grid-column: 2`.
 *
 * It holds no state: its component decides what shows, links the ids to the control, and gives it
 * colors and lengths through `_field.scss`. A label outside the border is the component's too.
 */
@Component({
  selector: 'kawai-field-box',
  styleUrl: './field-box.component.scss',
  templateUrl: './field-box.component.html',
  imports: [FieldGapsDirective, FieldMessageDirective, KawaiLabelDirective, NgTemplateOutlet],
  host: {
    '[class.has-looks]': 'hasLooks()',
    '[class.frosted]': 'frosted()',
    '[class.lifted]': '!frosted() && lifted()',
    '[class.expressive]': "styling().motion() === 'expressive'",
    '[class.rendered]': 'rendered()',
  },
})
export class FieldBoxComponent {
  // #region Inputs

  /** The component's name in its private properties (`text-field`). */
  readonly component = input.required<string>();
  /** The component's resolved variant, size and motion. */
  readonly styling = input.required<KawaiStyling>();

  /** The label, drawn here only with `position: 'border'`. */
  readonly label = input.required<KawaiLabelOptions>();
  /** The label in the border shows its required mark. */
  readonly labelRequired = input<boolean>(false);
  /** The id of the control the label names. */
  readonly controlId = input.required<string>();
  /**
   * Changes whenever the control becomes another element: the label is then made anew, so its
   * tooltip follows the focus of the new one.
   */
  readonly controlKey = input<unknown>();

  readonly hint = input<string>();
  readonly hintId = input.required<string>();
  readonly hintInBorder = input.required<boolean>();
  /** The error shown now; empty for none. */
  readonly errorText = input.required<string>();
  readonly errorId = input.required<string>();
  readonly errorInBorder = input.required<boolean>();
  /**
   * Whether the texts in the bottom border have their space below the box. Not to follow the
   * texts themselves, so nothing moves when an error appears.
   */
  readonly borderSpace = input.required<boolean>();
  /** At the end of the bottom border: how much of a limit is used. */
  readonly counter = input<FieldCounter | null>(null);

  readonly prefix = input<TemplateRef<unknown> | null>(null);
  readonly suffix = input<TemplateRef<unknown> | null>(null);
  /** The context of `prefix` and `suffix`. */
  readonly context = input<object | null>(null);
  /** The clear button's accessible name; `null` for no button. */
  readonly clearName = input<string | null>(null);
  /** Whether there is something to clear: the button keeps its space while there isn't. */
  readonly canClear = input<boolean, unknown>(false, { transform: booleanAttribute });
  /** After the clear button: the text field's show button, the select's arrow. */
  readonly after = input<TemplateRef<unknown> | null>(null);

  /** A press on the box outside the control, its buttons and the app's interactive parts. */
  readonly pressed = output<void>();
  readonly cleared = output<void>();

  // #endregion Inputs

  // #region Queries

  /** The box with its border: what a popup of the field opens next to. */
  readonly frame = viewChild.required<ElementRef<HTMLElement>>('frame');

  // #endregion Queries

  // #region Internal state

  /**
   * True after the first render, so only messages that appear later fade in
   * (`motion: 'expressive'`), not the ones there from the start.
   */
  protected readonly rendered = signal<boolean>(false);

  // #endregion Internal state

  // #region Derived state

  /** Whether the variant draws a gradient border in some state, so its gaps are measured. */
  protected readonly gradientBorder = computed<boolean>(() =>
    setsLook({
      style: this.styling().style(),
      component: this.component(),
      look: 'border-gradient',
    }),
  );
  /**
   * Whether the variant blurs behind the box in some state: the texts in the border then get the
   * box's background and blur too.
   */
  protected readonly frosted = computed<boolean>(() =>
    setsLook({
      style: this.styling().style(),
      component: this.component(),
      look: 'backdrop-filter',
    }),
  );
  /**
   * Whether the variant gives the box a shadow in some state. Without a blur, the texts in the
   * border then sit on a patch of the box's background.
   */
  protected readonly lifted = computed<boolean>(() =>
    setsLook({ style: this.styling().style(), component: this.component(), look: 'shadow' }),
  );
  protected readonly hasLooks = computed<boolean>(
    () => this.gradientBorder() || this.frosted() || this.lifted(),
  );
  /** Whether an error in the border has the place of a hint there. */
  protected readonly hintReplaced = computed<boolean>(
    () => this.errorInBorder() && this.errorText() !== '',
  );

  // #endregion Derived state

  // #region Lifecycle

  constructor() {
    afterNextRender(() => {
      this.rendered.set(true);
    });
  }

  // #endregion Lifecycle

  // #region Template methods

  /**
   * A press on the box outside the control. On one of the field's own buttons it doesn't take
   * focus from the control; the app's interactive parts are left alone; anywhere else it is the
   * control's, unless it only opens the browser's menu (another button, Ctrl on macOS).
   */
  protected press(params: { event: MouseEvent; box: HTMLElement }): void {
    const { event, box } = params;

    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('[data-kawai-field-button]')) {
      event.preventDefault();
      return;
    }

    const interactive = target?.closest(INTERACTIVE);
    if (interactive && box.contains(interactive)) {
      return;
    }

    event.preventDefault();
    if (event.button === 0 && !event.ctrlKey) {
      this.pressed.emit();
    }
  }

  // #endregion Template methods
}
