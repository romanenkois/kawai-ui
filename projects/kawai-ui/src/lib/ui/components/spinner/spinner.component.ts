import { Component, computed, input } from '@angular/core';

/**
 * An indeterminate loading indicator: a rotating arc, sized from the surrounding font (`1em`) and
 * drawn in `currentColor`, so it fits next to or inside text without configuration. Size, color
 * and speed come from the `--kawai-comp-spinner-*` tokens. Under reduced motion it turns slower
 * instead of stopping, so it still reads as "busy".
 *
 * Decorative by default: hidden from screen readers, for places that announce the busy state
 * themselves (a loading `kawai-button` announces its own status). Give it an `aria-label` when it
 * stands on its own (`<kawai-spinner aria-label="Loading results" />`); it then becomes a
 * `progressbar` named by that text. Bind it as `[aria-label]`, not `[attr.aria-label]`.
 *
 * Has no configuration inputs, so it has no `provideKawaiDefaults()` key.
 */
@Component({
  selector: 'kawai-spinner',
  host: {
    '[attr.role]': "name() ? 'progressbar' : null",
    '[attr.aria-label]': 'name() || null',
    '[attr.aria-hidden]': "name() ? null : 'true'",
  },
  templateUrl: './spinner.component.html',
  styleUrl: './spinner.component.scss',
})
export class SpinnerComponent {
  /**
   * Native `aria-label`: the accessible name when the spinner stands on its own ("Loading
   * results"). Never shown. Leave it out where the surrounding control announces the busy state;
   * the spinner is then hidden from screen readers.
   */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });

  /** The name, or `''` when there is none (blank counts as none). */
  protected readonly name = computed<string>(() => this.ariaLabel()?.trim() ?? '');
}
