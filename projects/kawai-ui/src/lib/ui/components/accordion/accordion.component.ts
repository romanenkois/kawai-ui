import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  ElementRef,
  Injector,
  NgZone,
  OnChanges,
  SimpleChanges,
  afterNextRender,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  isDevMode,
  linkedSignal,
  model,
  viewChild,
} from '@angular/core';

import { injectKawaiDefaults } from '../../../defaults/kawai-defaults';
import { injectKawaiHaptics } from '../../../utils/control/haptics';
import { optionalBooleanAttribute } from '../../../utils/options/attributes';
import {
  KawaiDeepPartial,
  resolveOptionsChain,
  resolveValueChain,
} from '../../../utils/options/options';
import { HOST_STYLING, HostStyling } from '../../../utils/styling/host-styling';
import { injectKawaiStyling } from '../../../utils/styling/styling';
import { KawaiLabelDirective } from '../../directives/label/label.directive';
import { resolveHeadingChain } from '../../directives/label/label.util';
import type { KawaiHaptics } from '../../shared/haptics/haptics.model';
import { KawaiHeadingLevel } from '../../shared/heading/heading.model';
import type { KawaiAppLookName, KawaiLook } from '../../shared/look/look.model';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import {
  KawaiAccordionBodyDirective,
  KawaiAccordionHeadingDirective,
  KawaiAccordionIndicatorDirective,
} from './accordion-templates.directive';
import { KAWAI_ACCORDION_DEFAULTS } from './accordion.constant';
import {
  KawaiAccordionBodyLayout,
  KawaiAccordionDefaultsConfig,
  KawaiAccordionHeadingOptions,
  KawaiAccordionIndicatorOptions,
  KawaiAccordionIndicatorPosition,
  KawaiAccordionLayoutOptions,
  KawaiAccordionOverflow,
  KawaiAccordionSize,
  KawaiAccordionSizeOptions,
  KawaiAccordionTemplateContext,
  KawaiAccordionVariant,
  KawaiAccordionVariantValues,
} from './accordion.model';

let nextId = 0;

/**
 * Collapsible section with a header button inside a heading (`headingLevel`). Unbound, the
 * header button opens and closes it by itself; bind `[(expanded)]` to read or set the state, or
 * `[expanded]` with `(expandedChange)` to decide each press (see `expanded`). The body is an
 * `<ng-template kawaiAccordionBody>`; it renders on first expand, then stays so expanding and
 * collapsing can animate its height (instant with reduced motion).
 *
 * The expanded body is a `region` landmark named by the header button, unless `region` is off
 * (for pages with many accordions).
 *
 * `heading`, `indicator` and `layout` take a shorthand or an options object; see
 * {@link KawaiAccordionHeadingOptions}, {@link KawaiAccordionIndicatorOptions} and
 * {@link KawaiAccordionLayoutOptions}. Bordered and attached by default. Configuration inputs left
 * out come from `provideKawaiDefaults()` levels, then `KAWAI_ACCORDION_DEFAULTS`. Templates marked
 * `kawaiAccordionHeading` and `kawaiAccordionIndicator` replace the heading text and the chevron.
 */
@Component({
  selector: 'kawai-accordion',
  styleUrl: './accordion.component.scss',
  templateUrl: './accordion.component.html',
  imports: [NgTemplateOutlet, KawaiLabelDirective],
  viewProviders: [
    {
      provide: HOST_STYLING,
      useFactory: (): HostStyling => inject(KawaiAccordionComponent),
    },
  ],
  host: {
    '[style]': 'styling.style()',
    '[class]': 'styling.hostClass()',
    '[class.expanded]': 'expanded()',
    '[class.disabled]': 'disabled()',
    '[class.bordered]': 'layoutOptions().border',
    '[class.separated]': "layoutOptions().body === 'separated'",
    '[class.square-inner]': "layoutOptions().innerCorners === 'square'",
    '[class.has-looks]': 'styling.drawsLooks()',
  },
})
export class KawaiAccordionComponent<
  Look extends KawaiLook = KawaiAppLookName,
> implements OnChanges {
  private readonly _injector = inject(Injector);
  private readonly _ngZone = inject(NgZone);

  private readonly _defaultLevels = injectKawaiDefaults();

  // #region Inputs

  /** Heading text, or {@link KawaiAccordionHeadingOptions}. Optional with a heading template. */
  readonly heading = input<string | KawaiDeepPartial<KawaiAccordionHeadingOptions>>();
  /**
   * Level of the heading element around the header button: `2` renders `<h2>`. Set it to fit
   * the page outline where the accordion sits. Default `2`.
   */
  readonly headingLevel = input<KawaiHeadingLevel>();
  /** Indicator position, {@link KawaiAccordionIndicatorOptions}, or `null` for no indicator. */
  readonly indicator = input<
    KawaiAccordionIndicatorPosition | KawaiDeepPartial<KawaiAccordionIndicatorOptions> | null
  >();
  /** Body layout (`attached` or `separated`), or {@link KawaiAccordionLayoutOptions}. */
  readonly layout = input<
    KawaiAccordionBodyLayout | KawaiDeepPartial<KawaiAccordionLayoutOptions>
  >();
  /**
   * Whether the body is shown. A press of the header button toggles it (unless `disabled`) and
   * emits `expandedChange`, so `[(expanded)]` keeps a parent's signal in step. Default `false`.
   *
   * Without a binding, the accordion keeps the state itself. A bound `[expanded]` decides: when
   * the parent doesn't follow a press (a one-way `[expanded]` with no handler, or a handler that
   * refuses, such as keeping one section of a group open), the accordion goes back to the bound
   * value and emits it in `expandedChange`, so ignore a change equal to your own value. A parent
   * that follows later (after a save) shows it once it binds the new value.
   */
  readonly expanded = model<boolean>(false);
  /** What the body does with content wider than the accordion. Default `hidden`. */
  readonly overflow = input<KawaiAccordionOverflow>();
  /**
   * Whether the expanded body is a `region` landmark named by the header button, as the ARIA
   * accordion pattern suggests. Default `true`. Set it to `false` where many accordions can be
   * open at once, so they don't crowd the landmark list; the heading still structures the page.
   */
  readonly region = input<boolean | undefined, unknown>(undefined, {
    transform: optionalBooleanAttribute,
  });
  /**
   * The header button can't toggle: it stays focusable (`aria-disabled`) and the body keeps its
   * current state. State, not configuration: no `provideKawaiDefaults()` key.
   */
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * What the accordion is made of: `plain`, `raised`, `glass` or a look of the app's own, defined
   * under `looks` in `provideKawaiDefaults()`. Default `plain`. See {@link KawaiLookRegistry}.
   */
  readonly look = input<Look>();
  /**
   * The colors: a variant its look has. Default `primary`. See
   * {@link KawaiAccordionVariantRegistry}.
   */
  readonly variant = input<KawaiAccordionVariant<Look>>();
  /**
   * A name from `accordion.sizes` in `provideKawaiDefaults()`: `sm`, `md` (default) or `lg` built in.
   * See {@link KawaiAccordionSizeRegistry}.
   */
  readonly size = input<KawaiAccordionSize>();
  /**
   * How much the accordion moves: `none`, `subtle` (default) or `expressive`. Beats
   * `accordion.motion` and the shared `motion` key in `provideKawaiDefaults()`. See
   * {@link KawaiMotion}.
   */
  readonly motion = input<KawaiMotion>();
  /**
   * What the user feels on a phone when they open or close it: `false` (default), `true` for the
   * browser's vibration, or your own. Plays `open` and `close`. Beats `accordion.haptics` and the
   * shared `haptics` key in `provideKawaiDefaults()`. See {@link KawaiHaptics}.
   */
  readonly haptics = input<KawaiHaptics>();

  // #endregion Inputs

  // #region Queries

  protected readonly bodyTemplate = contentChild.required<KawaiAccordionBodyDirective>(
    KawaiAccordionBodyDirective,
  );
  protected readonly headingTemplate = contentChild<KawaiAccordionHeadingDirective>(
    KawaiAccordionHeadingDirective,
  );
  protected readonly indicatorTemplate = contentChild<KawaiAccordionIndicatorDirective>(
    KawaiAccordionIndicatorDirective,
  );
  private readonly _label = viewChild.required<ElementRef<HTMLElement>>('label');

  // #endregion Queries

  // #region Internal state

  /** False until the first expand, then stays true so collapsing can animate. */
  protected readonly bodyRendered = linkedSignal<boolean, boolean>({
    source: this.expanded,
    computation: (expanded, previous) => expanded || (previous?.value ?? false),
  });
  protected readonly buttonId = `kawai-accordion-${nextId}-button`;
  protected readonly bodyId = `kawai-accordion-${nextId++}-body`;

  /** The value last bound from outside; `undefined` while nothing binds `expanded`. */
  private _boundExpanded: boolean | undefined;
  /** A press the parent hasn't answered with a new bound value yet. */
  private _pressPending = false;

  // #endregion Internal state

  // #region Derived state

  /** The variant's colors and the size's lengths, as private properties on the host. */
  protected readonly styling = injectKawaiStyling<
    KawaiAccordionVariantValues,
    KawaiAccordionSizeOptions
  >({
    component: 'accordion',
    key: 'accordion',
    look: this.look,
    variant: this.variant,
    size: this.size,
    motion: this.motion,
    defaults: KAWAI_ACCORDION_DEFAULTS,
  });
  /** Plays the haptic of a user's action; see {@link injectKawaiHaptics}. */
  private readonly _playHaptic = injectKawaiHaptics({
    key: (level) => level.accordion,
    haptics: this.haptics,
    defaults: KAWAI_ACCORDION_DEFAULTS,
  });
  /** `provideKawaiDefaults()` levels above this accordion, app level first. */
  private readonly _defaults = computed<readonly (KawaiAccordionDefaultsConfig | undefined)[]>(() =>
    this._defaultLevels().map((level) => level.accordion),
  );
  protected readonly headingOptions = computed<KawaiAccordionHeadingOptions>(() =>
    resolveHeadingChain({
      levels: this._defaultLevels(),
      own: (level) => level.accordion?.heading,
      input: this.heading(),
      defaults: KAWAI_ACCORDION_DEFAULTS.heading,
    }),
  );
  protected readonly headingLevelValue = computed<KawaiHeadingLevel>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.headingLevel), this.headingLevel()],
      fallback: KAWAI_ACCORDION_DEFAULTS.headingLevel,
    }),
  );
  protected readonly indicatorOptions = computed<KawaiAccordionIndicatorOptions | null>(() =>
    resolveOptionsChain({
      levels: [...this._defaults().map((level) => level?.indicator), this.indicator()],
      // A custom indicator isn't rotated unless some level sets `rotate`.
      defaults: { ...KAWAI_ACCORDION_DEFAULTS.indicator, rotate: !this.indicatorTemplate() },
      shorthandKey: 'position',
    }),
  );
  protected readonly layoutOptions = computed<KawaiAccordionLayoutOptions>(() =>
    resolveOptionsChain({
      levels: [...this._defaults().map((level) => level?.layout), this.layout()],
      defaults: KAWAI_ACCORDION_DEFAULTS.layout,
      shorthandKey: 'body',
    }),
  );
  protected readonly overflowValue = computed<KawaiAccordionOverflow>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.overflow), this.overflow()],
      fallback: KAWAI_ACCORDION_DEFAULTS.overflow,
    }),
  );
  protected readonly bodyScrolls = computed<boolean>(() => this.overflowValue() === 'scroll');
  private readonly _regionValue = computed<boolean>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.region), this.region()],
      fallback: KAWAI_ACCORDION_DEFAULTS.region,
    }),
  );
  /**
   * The body's role: a `region` while expanded (unless `region` is off), else a named `group`
   * while it scrolls, since a scrolling body is a tab stop and needs a name. Named by the button.
   */
  protected readonly bodyRole = computed<'region' | 'group' | null>(() => {
    if (this.expanded() && this._regionValue()) {
      return 'region';
    }
    return this.bodyScrolls() ? 'group' : null;
  });
  /** With a heading template, the heading text labels the button; otherwise its content does. */
  protected readonly buttonLabel = computed<string | null>(() => {
    const { text } = this.headingOptions();
    return this.headingTemplate() && text ? text : null;
  });
  protected readonly context = computed<KawaiAccordionTemplateContext>(() => ({
    $implicit: this.expanded(),
    expanded: this.expanded(),
  }));

  // #endregion Derived state

  // #region Lifecycle

  constructor() {
    if (isDevMode()) {
      afterRenderEffect(() => {
        if (this.buttonLabel() || this._label().nativeElement.textContent.trim()) {
          return;
        }
        console.warn(
          'kawai-accordion: the header button has no accessible name. Pass `heading` text when ' +
            'the heading template has no text of its own.',
        );
      });
    }
  }

  /**
   * Keeps the value last bound from outside. A new bound value answers a pending press, whether
   * it follows the press (`[(expanded)]`, an accepting handler) or not.
   */
  ngOnChanges(changes: SimpleChanges): void {
    if (!('expanded' in changes)) {
      return;
    }
    this._boundExpanded = this.expanded();
    this._pressPending = false;
  }

  // #endregion Lifecycle

  // #region Template methods

  protected toggle(): void {
    if (this.disabled()) {
      return;
    }

    const open = !this.expanded();
    this.expanded.set(open);

    if (this._boundExpanded !== undefined) {
      // Bound: once the parent has rendered, go back to its value unless it bound a new one.
      this._pressPending = true;
      afterNextRender(
        () => {
          this._restoreBoundValue();
        },
        { injector: this._injector },
      );
    }

    this._playHaptic(open ? 'open' : 'close');
  }

  // #endregion Template methods

  // #region Private methods

  private _restoreBoundValue(): void {
    if (!this._pressPending || this._boundExpanded === undefined) {
      return;
    }
    this._pressPending = false;
    if (this.expanded() === this._boundExpanded) {
      return;
    }
    // Render hooks run outside Angular's zone; an app that has one expects `expandedChange` in it.
    const bound = this._boundExpanded;
    this._ngZone.run(() => {
      this.expanded.set(bound);
    });
  }

  // #endregion Private methods
}
