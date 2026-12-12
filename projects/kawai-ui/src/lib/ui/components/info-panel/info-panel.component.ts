import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  TemplateRef,
  computed,
  contentChildren,
  effect,
  input,
  isDevMode,
  output,
} from '@angular/core';

import { injectKawaiDefaults } from '../../../defaults/kawai-defaults';
import { optionalBooleanAttribute } from '../../../utils/attributes';
import { resolveValueChain } from '../../../utils/options';
import { injectKawaiStyling } from '../../../utils/styling';
import { KawaiHeadingLevel } from '../../shared/heading/heading.model';
import { ButtonComponent } from '../button/button.component';
import { InfoPanelCellDirective } from './info-panel-templates.directive';
import { InfoPanelTextDirective } from './info-panel-text.directive';
import { KAWAI_INFO_PANEL_DEFAULTS } from './info-panel.constant';
import {
  InfoItem,
  InfoLink,
  InfoPanelCellTemplateContext,
  InfoPanelLinksOverflow,
  InfoPanelSize,
  InfoPanelSizeOptions,
  InfoPanelVariant,
  InfoPanelVariantValues,
  InfoTableItem,
} from './info-panel.model';
import { InfoPanelTableView, missingCellTemplates, tableView } from './info-panel.util';

/**
 * Renders a list of typed info items: titles, text, label/value fields, tables and buttons.
 * Stateless: the parent owns `items` and reacts to `linkClicked`, which emits the clicked
 * {@link InfoLink} with the app's own value type `T`, inferred from `items`.
 *
 * Table columns set their alignment, and can render their cells with a projected
 * `<ng-template kawaiInfoPanelCell="name">` ({@link InfoTableColumn}).
 * Links and button items are small outlined `kawai-button`s (`primary-hollow`, `sm`), as wide as
 * their text and cut off to one line. The panel sets their variant, size, width and overflow, so
 * `button` defaults for those don't reach them; the values of those entries
 * (`button.variants['primary-hollow']`, `button.sizes.sm`) and the `--kawai-comp-button-*`
 * tokens do (scope the tokens to the panel to style only its buttons, and the buttons in its cell
 * templates).
 * All text truncates to one line and shows its full value in a tooltip when cut off; cut-off
 * text is also a tab stop, so the keyboard can open that tooltip, unless `truncatedTabStops` is
 * `false`.
 *
 * `linksOverflow` sets how wide link lists behave for every field that doesn't set its own,
 * `titleLevel` the heading level of titles, and `truncatedTabStops` whether cut-off text is a tab
 * stop; left out, they come from `provideKawaiDefaults()` levels, then
 * `KAWAI_INFO_PANEL_DEFAULTS`.
 */
@Component({
  selector: 'kawai-info-panel',
  styleUrl: './info-panel.component.scss',
  templateUrl: './info-panel.component.html',
  imports: [NgTemplateOutlet, ButtonComponent, InfoPanelTextDirective],
  host: {
    '[style]': 'styling.style()',
    '[class]': 'styling.variantClass()',
  },
})
export class InfoPanelComponent<T = string | null> {
  private readonly _defaultLevels = injectKawaiDefaults();

  // #region Inputs

  /** What to show. Type it as `InfoItem<T>[]` to type the link values `linkClicked` emits. */
  readonly items = input.required<InfoItem<T>[]>();
  /** How link lists too wide for their field behave, unless the field sets its own. */
  readonly linksOverflow = input<InfoPanelLinksOverflow>();
  /**
   * Level of the heading element `title` items render: `3` renders `<h3>`. Set it to fit the
   * page outline where the panel sits. Default `3`.
   */
  readonly titleLevel = input<KawaiHeadingLevel>();
  /**
   * Whether cut-off text (titles, text, field labels and values, table cells) becomes a tab stop
   * so the keyboard can open its tooltip. Default `true`. `false` saves a Tab press per cut-off
   * cell in dense tables, but keyboard users who can see then can't read that text (WCAG 2.1.1);
   * screen readers still read it in full. Hover keeps working.
   */
  readonly truncatedTabStops = input<boolean | undefined, unknown>(undefined, {
    transform: optionalBooleanAttribute,
  });
  /**
   * The look: a name from `infoPanel.variants` in `provideKawaiDefaults()`. Default `tertiary`. See
   * {@link KawaiInfoPanelVariants}.
   */
  readonly variant = input<InfoPanelVariant>();
  /**
   * A name from `infoPanel.sizes` in `provideKawaiDefaults()`: `sm`, `md` (default) or `lg` built in.
   * See {@link KawaiInfoPanelSizes}.
   */
  readonly size = input<InfoPanelSize>();
  readonly linkClicked = output<InfoLink<T>>();

  // #endregion Inputs

  // #region Queries

  private readonly _cellTemplates = contentChildren<InfoPanelCellDirective>(InfoPanelCellDirective);

  // #endregion Queries

  // #region Derived state

  /** The variant's colors and the size's lengths, as private properties on the host. */
  protected readonly styling = injectKawaiStyling<InfoPanelVariantValues, InfoPanelSizeOptions>({
    component: 'info-panel',
    key: (level) => level.infoPanel,
    variant: this.variant,
    size: this.size,
    defaults: KAWAI_INFO_PANEL_DEFAULTS,
  });
  private readonly _templatesByName = computed<
    ReadonlyMap<string, TemplateRef<InfoPanelCellTemplateContext>>
  >(() => new Map(this._cellTemplates().map((cell) => [cell.name(), cell.template])));
  /** Every table item, resolved for rendering: column alignment and cell templates. */
  protected readonly tableViews = computed<ReadonlyMap<InfoTableItem, InfoPanelTableView>>(
    () =>
      new Map(
        this.items().flatMap((item) =>
          item.type === 'table'
            ? [[item, tableView({ table: item, templates: this._templatesByName() })] as const]
            : [],
        ),
      ),
  );
  /** The panel-level links overflow; a field's own `linksOverflow` still wins. */
  protected readonly linksOverflowValue = computed<InfoPanelLinksOverflow>(() =>
    resolveValueChain({
      levels: [
        ...this._defaultLevels().map((level) => level.infoPanel?.linksOverflow),
        this.linksOverflow(),
      ],
      fallback: KAWAI_INFO_PANEL_DEFAULTS.linksOverflow,
    }),
  );
  protected readonly truncatedTabStopsValue = computed<boolean>(() =>
    resolveValueChain({
      levels: [
        ...this._defaultLevels().map((level) => level.infoPanel?.truncatedTabStops),
        this.truncatedTabStops(),
      ],
      fallback: KAWAI_INFO_PANEL_DEFAULTS.truncatedTabStops,
    }),
  );
  protected readonly titleLevelValue = computed<KawaiHeadingLevel>(() =>
    resolveValueChain({
      levels: [
        ...this._defaultLevels().map((level) => level.infoPanel?.titleLevel),
        this.titleLevel(),
      ],
      fallback: KAWAI_INFO_PANEL_DEFAULTS.titleLevel,
    }),
  );

  // #endregion Derived state

  // #region Lifecycle

  constructor() {
    if (isDevMode()) {
      effect(() => {
        const missing = missingCellTemplates({
          items: this.items(),
          names: new Set(this._templatesByName().keys()),
        });
        if (!missing.length) {
          return;
        }
        console.warn(
          `kawai-info-panel: no <ng-template kawaiInfoPanelCell> named ${missing
            .map((name) => `\`${name}\``)
            .join(', ')}; those columns show their text.`,
        );
      });
    }
  }

  // #endregion Lifecycle
}
