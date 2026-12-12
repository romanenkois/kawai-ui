import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  ElementRef,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  input,
  isDevMode,
  linkedSignal,
  output,
  viewChild,
} from '@angular/core';

import { injectKawaiDefaults } from '../../../defaults/kawai-defaults';
import { optionalBooleanAttribute } from '../../../utils/attributes';
import { KawaiDeepPartial, resolveOptionsChain, resolveValueChain } from '../../../utils/options';
import { injectKawaiStyling } from '../../../utils/styling';
import { LabelDirective } from '../../directives/label/label.directive';
import { resolveHeadingChain } from '../../directives/label/label.util';
import { KawaiHeadingLevel } from '../../shared/heading/heading.model';
import {
  AccordionBodyDirective,
  AccordionHeadingDirective,
  AccordionIndicatorDirective,
} from './accordion-templates.directive';
import { KAWAI_ACCORDION_DEFAULTS } from './accordion.constant';
import {
  AccordionBodyLayout,
  AccordionDefaultsConfig,
  AccordionHeadingOptions,
  AccordionIndicatorOptions,
  AccordionIndicatorPosition,
  AccordionLayoutOptions,
  AccordionOverflow,
  AccordionSize,
  AccordionSizeOptions,
  AccordionTemplateContext,
  AccordionVariant,
  AccordionVariantValues,
} from './accordion.model';

let nextId = 0;

/**
 * Collapsible section with a header button inside a heading (`headingLevel`). Stateless: the
 * parent owns `expanded` and updates it from `expandedChange` (so `[(expanded)]` works). The body is an `<ng-template kawaiAccordionBody>`; it renders on first expand,
 * then stays so expanding and collapsing can animate its height (instant with reduced motion).
 *
 * The expanded body is a `region` landmark named by the header button, unless `region` is off
 * (for pages with many accordions).
 *
 * `heading`, `indicator` and `layout` take a shorthand or an options object; see
 * {@link AccordionHeadingOptions}, {@link AccordionIndicatorOptions} and
 * {@link AccordionLayoutOptions}. Bordered and attached by default. Configuration inputs left
 * out come from `provideKawaiDefaults()` levels, then `KAWAI_ACCORDION_DEFAULTS`. Templates marked
 * `kawaiAccordionHeading` and `kawaiAccordionIndicator` replace the heading text and the chevron.
 */
@Component({
  selector: 'kawai-accordion',
  styleUrl: './accordion.component.scss',
  templateUrl: './accordion.component.html',
  imports: [NgTemplateOutlet, LabelDirective],
  host: {
    '[style]': 'styling.style()',
    '[class]': 'styling.variantClass()',
    '[class.expanded]': 'expanded()',
    '[class.disabled]': 'disabled()',
    '[class.bordered]': 'layoutOptions().border',
    '[class.separated]': "layoutOptions().body === 'separated'",
    '[class.square-inner]': "layoutOptions().innerCorners === 'square'",
  },
})
export class AccordionComponent {
  private readonly _defaultLevels = injectKawaiDefaults();

  // #region Inputs

  /** Heading text, or {@link AccordionHeadingOptions}. Optional with a heading template. */
  readonly heading = input<string | KawaiDeepPartial<AccordionHeadingOptions>>();
  /**
   * Level of the heading element around the header button: `2` renders `<h2>`. Set it to fit
   * the page outline where the accordion sits. Default `2`.
   */
  readonly headingLevel = input<KawaiHeadingLevel>();
  /** Indicator position, {@link AccordionIndicatorOptions}, or `null` for no indicator. */
  readonly indicator = input<
    AccordionIndicatorPosition | KawaiDeepPartial<AccordionIndicatorOptions> | null
  >();
  /** Body layout (`attached` or `separated`), or {@link AccordionLayoutOptions}. */
  readonly layout = input<AccordionBodyLayout | KawaiDeepPartial<AccordionLayoutOptions>>();
  /** Whether the body is shown. Owned by the parent: bind `[(expanded)]`, or update it yourself. */
  readonly expanded = input.required<boolean>();
  /** What the body does with content wider than the accordion. Default `hidden`. */
  readonly overflow = input<AccordionOverflow>();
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
   * The look: a name from `accordion.variants` in `provideKawaiDefaults()`. Default `tertiary`. See
   * {@link KawaiAccordionVariants}.
   */
  readonly variant = input<AccordionVariant>();
  /**
   * A name from `accordion.sizes` in `provideKawaiDefaults()`: `sm`, `md` (default) or `lg` built in.
   * See {@link KawaiAccordionSizes}.
   */
  readonly size = input<AccordionSize>();
  /** The value `expanded` should take after a press of the header button. */
  readonly expandedChange = output<boolean>();

  // #endregion Inputs

  // #region Queries

  protected readonly bodyTemplate =
    contentChild.required<AccordionBodyDirective>(AccordionBodyDirective);
  protected readonly headingTemplate =
    contentChild<AccordionHeadingDirective>(AccordionHeadingDirective);
  protected readonly indicatorTemplate = contentChild<AccordionIndicatorDirective>(
    AccordionIndicatorDirective,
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

  // #endregion Internal state

  // #region Derived state

  /** The variant's colors and the size's lengths, as private properties on the host. */
  protected readonly styling = injectKawaiStyling<AccordionVariantValues, AccordionSizeOptions>({
    component: 'accordion',
    key: (level) => level.accordion,
    variant: this.variant,
    size: this.size,
    defaults: KAWAI_ACCORDION_DEFAULTS,
  });
  /** `provideKawaiDefaults()` levels above this accordion, app level first. */
  private readonly _defaults = computed<readonly (AccordionDefaultsConfig | undefined)[]>(() =>
    this._defaultLevels().map((level) => level.accordion),
  );
  protected readonly headingOptions = computed<AccordionHeadingOptions>(() =>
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
  protected readonly indicatorOptions = computed<AccordionIndicatorOptions | null>(() =>
    resolveOptionsChain({
      levels: [...this._defaults().map((level) => level?.indicator), this.indicator()],
      // A custom indicator isn't rotated unless some level sets `rotate`.
      defaults: { ...KAWAI_ACCORDION_DEFAULTS.indicator, rotate: !this.indicatorTemplate() },
      shorthandKey: 'position',
    }),
  );
  protected readonly layoutOptions = computed<AccordionLayoutOptions>(() =>
    resolveOptionsChain({
      levels: [...this._defaults().map((level) => level?.layout), this.layout()],
      defaults: KAWAI_ACCORDION_DEFAULTS.layout,
      shorthandKey: 'body',
    }),
  );
  protected readonly overflowValue = computed<AccordionOverflow>(() =>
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
  protected readonly context = computed<AccordionTemplateContext>(() => ({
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

  // #endregion Lifecycle

  // #region Template methods

  protected toggle(): void {
    if (this.disabled()) {
      return;
    }
    this.expandedChange.emit(!this.expanded());
  }

  // #endregion Template methods
}
