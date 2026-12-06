import { Component, Type, computed, input } from '@angular/core';
import { NgComponentOutlet } from '@angular/common';

import { injectKawaiDefaults } from '../../../defaults/kawai-defaults';
import { optionalBooleanAttribute } from '../../../utils/attributes';
import { resolveValueChain } from '../../../utils/options';
import { KAWAI_SPINNER_DEFAULTS } from './spinner.constant';
import { SpinnerBuiltInVariant, SpinnerDefaultsConfig, SpinnerVariant } from './spinner.model';

/**
 * An indeterminate loading indicator, sized from the surrounding font (`1em`) and drawn in
 * `currentColor`, so it fits next to or inside text without configuration. Size, color, speed
 * and the track's color come from the `--kawai-comp-spinner-*` tokens. Under reduced motion it
 * turns slower instead of stopping, so it still reads as "busy"; a breathing arc then stops
 * growing and shrinking.
 *
 * Its look is `variant` (a built-in style, or an app's own component) and `track` (a faint ring
 * behind it). Left out, both come from `provideKawaiDefaults()` levels, then
 * `KAWAI_SPINNER_DEFAULTS`, so an app sets its spinner once, the one in a loading `kawai-button`
 * included.
 *
 * Decorative by default: hidden from screen readers, for places that announce the busy state
 * themselves (a loading `kawai-button` announces its own status). Give it an `aria-label` when it
 * stands on its own (`<kawai-spinner aria-label="Loading results" />`); it then becomes a
 * `progressbar` named by that text. Bind it as `[aria-label]`, not `[attr.aria-label]`.
 */
@Component({
  selector: 'kawai-spinner',
  imports: [NgComponentOutlet],
  host: {
    '[attr.role]': "name() ? 'progressbar' : null",
    '[attr.aria-label]': 'name() || null',
    '[attr.aria-hidden]': "name() ? null : 'true'",
    '[class.breathing]': "builtIn() === 'breathing'",
    '[class.comet]': "builtIn() === 'comet'",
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
  /**
   * The look: `arc` (default), `breathing` or `comet`, or an app component class drawn instead.
   * See {@link SpinnerVariant}.
   */
  readonly variant = input<SpinnerVariant>();
  /** A faint full ring behind a built-in style. Default `false`. An app component ignores it. */
  readonly track = input<boolean | undefined, unknown>(undefined, {
    transform: optionalBooleanAttribute,
  });

  private readonly defaultLevels = injectKawaiDefaults();
  /** `provideKawaiDefaults()` levels above this spinner, app level first. */
  private readonly defaults = computed<readonly (SpinnerDefaultsConfig | undefined)[]>(() =>
    this.defaultLevels().map((level) => level.spinner),
  );

  /** The name, or `''` when there is none (blank counts as none). */
  protected readonly name = computed<string>(() => this.ariaLabel()?.trim() ?? '');
  private readonly variantValue = computed<SpinnerVariant>(() =>
    resolveValueChain(
      [...this.defaults().map((level) => level?.variant), this.variant()],
      KAWAI_SPINNER_DEFAULTS.variant,
    ),
  );
  /** The built-in style, or `null` while an app component is drawn instead. */
  protected readonly builtIn = computed<SpinnerBuiltInVariant | null>(() => {
    const variant = this.variantValue();
    return typeof variant === 'string' ? variant : null;
  });
  /** The app component drawn instead of a built-in style, or `null`. */
  protected readonly custom = computed<Type<unknown> | null>(() => {
    const variant = this.variantValue();
    return typeof variant === 'string' ? null : variant;
  });
  protected readonly trackValue = computed<boolean>(() =>
    resolveValueChain(
      [...this.defaults().map((level) => level?.track), this.track()],
      KAWAI_SPINNER_DEFAULTS.track,
    ),
  );
}
