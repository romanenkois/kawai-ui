import { Component, computed, input } from '@angular/core';

/**
 * An indeterminate loading indicator: a rotating arc, sized from the surrounding font (`1em`) and
 * drawn in `currentColor`, so it fits next to or inside text without configuration. Size, color
 * and speed come from the `--kawai-comp-spinner-*` tokens. Under reduced motion it turns slower
 * instead of stopping, so it still reads as "busy".
 *
 * Decorative by default: hidden from screen readers, for places that announce the busy state
 * themselves (a loading `kawai-button` announces its own status). Give it a `label` when it
 * stands on its own; it then becomes a `progressbar` named by that text.
 *
 * Has no configuration inputs, so it has no `provideKawaiDefaults()` key.
 */
@Component({
  selector: 'kawai-spinner',
  host: {
    '[attr.role]': "labelText() ? 'progressbar' : null",
    '[attr.aria-label]': 'labelText() || null',
    '[attr.aria-hidden]': "labelText() ? null : 'true'",
  },
  templateUrl: './spinner.component.html',
  styleUrl: './spinner.component.scss',
})
export class SpinnerComponent {
  /**
   * Accessible name when the spinner stands on its own ("Loading results"). Leave it out where
   * the surrounding control announces the busy state; the spinner is then hidden from screen
   * readers.
   */
  readonly label = input<string>();

  protected readonly labelText = computed<string>(() => this.label()?.trim() ?? '');
}
