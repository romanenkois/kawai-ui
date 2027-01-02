import { NgComponentOutlet } from '@angular/common';
import {
  Component,
  InjectionToken,
  Injector,
  Signal,
  Type,
  computed,
  inject,
  input,
} from '@angular/core';

import { injectKawaiDefaults } from '../../../defaults/kawai-defaults';
import { optionalBooleanAttribute } from '../../../utils/options/attributes';
import { resolveValueChain } from '../../../utils/options/options';
import { HOST_STYLING, HostStyling } from '../../../utils/styling/host-styling';
import { injectKawaiStyling } from '../../../utils/styling/styling';
import type { KawaiAppLookName, KawaiLook } from '../../shared/look/look.model';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import { KAWAI_SPINNER_DEFAULTS } from './spinner.constant';
import {
  KawaiSpinnerBuiltInShape,
  KawaiSpinnerDefaultsConfig,
  KawaiSpinnerShape,
  KawaiSpinnerSize,
  KawaiSpinnerSizeOptions,
  KawaiSpinnerVariant,
  KawaiSpinnerVariantValues,
} from './spinner.model';

/**
 * Set in the injector of an app component a spinner draws, so a `kawai-spinner` inside that
 * component (or inside a loading `kawai-button` there) skips app components from the defaults
 * levels. Without it, an app component set as the default that contains `<kawai-spinner />` would
 * draw itself again and again, forever.
 */
const INSIDE_APP_SPINNER = new InjectionToken<boolean>('INSIDE_APP_SPINNER');

/**
 * The motion level of the `kawai-spinner` that draws an app component as its shape (see
 * {@link KawaiSpinnerShape}): its `motion` input (which a loading `kawai-button` or `kawai-switch`
 * sets to its own level), else `spinner.motion` and the shared `motion` key. The spinner's
 * stylesheet can't reach into the app component, so the component reads this and stands still
 * under `none`:
 *
 * ```ts
 * protected readonly motion = inject(KAWAI_SPINNER_MOTION);
 * // In its `host`: '[class.still]': "motion() === 'none'", and in its styles,
 * // `:host(.still) * { animation: none; }`.
 * ```
 *
 * Provided only to the shape's component and what it contains.
 */
export const KAWAI_SPINNER_MOTION = new InjectionToken<Signal<KawaiMotion>>('KAWAI_SPINNER_MOTION');

/**
 * An indeterminate loading indicator. With the default `current` variant and `md` size it is
 * sized from the surrounding font (`1em`) and drawn in `currentColor`, so it fits next to or
 * inside text without configuration. Its colors (the ghost's included) come from `variant`, its
 * size from `size`; the `--kawai-comp-spinner-size`, `-motion-duration` and `-motion-easing`
 * tokens override the size, the speed and the breathing arc's easing. Under reduced motion every
 * look moves slower instead of stopping, so it still reads as "busy"; a breathing arc then stops
 * growing and shrinking.
 *
 * Its drawing is `shape` (a built-in style, or an app's own component) and `ghost` (a faint copy
 * of the shape behind it). Left out, these and `variant` and `size` come from
 * `provideKawaiDefaults()` levels, then `KAWAI_SPINNER_DEFAULTS`, so an app sets its spinner once.
 * The spinner in a loading `kawai-button` or `kawai-switch` follows `shape` and `ghost` too, but
 * always uses `current` and `md`, so it matches its host.
 *
 * Decorative by default: hidden from screen readers, for places that announce the busy state
 * themselves (a loading `kawai-button` announces its own status). Give it an `aria-label` when it
 * stands on its own (`<kawai-spinner aria-label="Loading results" />`); it then becomes a
 * `progressbar` named by that text. Bind it as `[aria-label]`, not `[attr.aria-label]`.
 */
@Component({
  selector: 'kawai-spinner',
  styleUrl: './spinner.component.scss',
  templateUrl: './spinner.component.html',
  imports: [NgComponentOutlet],
  viewProviders: [
    {
      provide: HOST_STYLING,
      useFactory: (): HostStyling => inject(KawaiSpinnerComponent),
    },
  ],
  host: {
    '[style]': 'styling.style()',
    '[class]': 'styling.hostClass()',
    '[attr.role]': "name() ? 'progressbar' : null",
    '[attr.aria-label]': 'name() || null',
    '[attr.aria-hidden]': "name() ? null : 'true'",
    '[class.breathing]': "builtIn() === 'breathing'",
    '[class.comet]': "builtIn() === 'comet'",
  },
})
export class KawaiSpinnerComponent<Look extends KawaiLook = KawaiAppLookName> {
  private readonly _injector = inject(Injector);

  private readonly _defaultLevels = injectKawaiDefaults();
  /** Whether this spinner sits inside an app component another spinner draws. */
  private readonly _insideAppSpinner = inject(INSIDE_APP_SPINNER, { optional: true }) ?? false;

  // #region Inputs

  /**
   * Native `aria-label`: the accessible name when the spinner stands on its own ("Loading
   * results"). Never shown. Leave it out where the surrounding control announces the busy state;
   * the spinner is then hidden from screen readers.
   */
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });
  /**
   * The shape: a built-in style (`arc` by default, see {@link KawaiSpinnerBuiltInShape}), or an app
   * component class drawn instead. See {@link KawaiSpinnerShape}.
   */
  readonly shape = input<KawaiSpinnerShape>();
  /**
   * A faint copy of the shape behind it: the full ring behind the ring styles, every dot, bar,
   * spoke or cell dimmed behind the others. Default `false`. An app component ignores it.
   */
  readonly ghost = input<boolean | undefined, unknown>(undefined, {
    transform: optionalBooleanAttribute,
  });
  /**
   * What the spinner is made of: `plain`, `raised`, `glass` or a look of the app's own, defined
   * under `looks` in `provideKawaiDefaults()`. Default `plain`. See {@link KawaiLookRegistry}.
   */
  readonly look = input<Look>();
  /**
   * The colors: a variant its look has. Default `current`. See
   * {@link KawaiSpinnerVariantRegistry}.
   */
  readonly variant = input<KawaiSpinnerVariant<Look>>();
  /**
   * A name from `spinner.sizes` in `provideKawaiDefaults()`: `sm`, `md` (default) or `lg` built in.
   * See {@link KawaiSpinnerSizeRegistry}.
   */
  readonly size = input<KawaiSpinnerSize>();
  /**
   * How much the spinner moves: `none`, `subtle` (default) or `expressive`. Beats
   * `spinner.motion` and the shared `motion` key in `provideKawaiDefaults()`. See
   * {@link KawaiMotion}.
   */
  readonly motion = input<KawaiMotion>();

  // #endregion Inputs

  // #region Internal state

  /**
   * The injector an app component is created with: this spinner's, plus the marker and the
   * motion above (a factory: `styling` is set up after this field).
   */
  protected readonly appComponentInjector = Injector.create({
    parent: this._injector,
    providers: [
      { provide: INSIDE_APP_SPINNER, useValue: true },
      { provide: KAWAI_SPINNER_MOTION, useFactory: (): Signal<KawaiMotion> => this.styling.motion },
    ],
  });
  /** The three dots or bars, each a step later than the one before. */
  protected readonly threeSteps: readonly number[] = [0, 1, 2];
  /** The 3×3 grid's cells, row by row, each holding its diagonal (row + column). */
  protected readonly cellSteps: readonly number[] = [0, 1, 2, 1, 2, 3, 2, 3, 4];
  /** The eight spokes, clockwise from the top. */
  protected readonly spokeSteps: readonly number[] = [0, 1, 2, 3, 4, 5, 6, 7];
  /** The ripple's two rings, the second half a ripple later. */
  protected readonly rippleSteps: readonly number[] = [0, 1];

  // #endregion Internal state

  // #region Derived state

  /** The variant's colors and the size's lengths, as private properties on the host. */
  protected readonly styling = injectKawaiStyling<
    KawaiSpinnerVariantValues,
    KawaiSpinnerSizeOptions
  >({
    component: 'spinner',
    key: 'spinner',
    look: this.look,
    variant: this.variant,
    size: this.size,
    motion: this.motion,
    defaults: KAWAI_SPINNER_DEFAULTS,
  });
  /** `provideKawaiDefaults()` levels above this spinner, app level first. */
  private readonly _defaults = computed<readonly (KawaiSpinnerDefaultsConfig | undefined)[]>(() =>
    this._defaultLevels().map((level) => level.spinner),
  );
  /** The name, or `''` when there is none (blank counts as none). */
  protected readonly name = computed<string>(() => this.ariaLabel()?.trim() ?? '');
  /**
   * Inside an app component another spinner draws, app components from the defaults levels are
   * skipped, so the nearest built-in style above applies (an instance input still wins).
   */
  private readonly _shapeValue = computed<KawaiSpinnerShape>(() =>
    resolveValueChain({
      levels: [
        ...this._defaults().map((level) =>
          this._insideAppSpinner && typeof level?.shape !== 'string' ? undefined : level?.shape,
        ),
        this.shape(),
      ],
      fallback: KAWAI_SPINNER_DEFAULTS.shape,
    }),
  );
  /** The built-in style, or `null` while an app component is drawn instead. */
  protected readonly builtIn = computed<KawaiSpinnerBuiltInShape | null>(() => {
    const shape = this._shapeValue();
    return typeof shape === 'string' ? shape : null;
  });
  /** The app component drawn instead of a built-in style, or `null`. */
  protected readonly custom = computed<Type<unknown> | null>(() => {
    const shape = this._shapeValue();
    return typeof shape === 'string' ? null : shape;
  });
  protected readonly ghostValue = computed<boolean>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.ghost), this.ghost()],
      fallback: KAWAI_SPINNER_DEFAULTS.ghost,
    }),
  );

  // #endregion Derived state

  // #region Template methods

  /** A spoke's SVG transform: an eighth of a turn per step, around the center. */
  protected spokeRotation(step: number): string {
    return `rotate(${step * 45} 8 8)`;
  }

  // #endregion Template methods
}
