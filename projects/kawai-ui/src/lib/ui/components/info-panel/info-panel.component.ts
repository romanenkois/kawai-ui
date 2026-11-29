import { Component, computed, input, output } from '@angular/core';

import { injectKawaiDefaults } from '../../../defaults/kawai-defaults';
import { optionalBooleanAttribute } from '../../../utils/attributes';
import { resolveValueChain } from '../../../utils/options';
import { TooltipDirective } from '../../directives/tooltip/tooltip.directive';
import { KawaiHeadingLevel } from '../../shared/heading/heading.model';
import { InfoPanelTextDirective } from './info-panel-text.directive';
import { KAWAI_INFO_PANEL_DEFAULTS } from './info-panel.constant';
import { InfoItem, InfoLink, InfoPanelLinksOverflow } from './info-panel.model';

/**
 * Renders a list of typed info items: titles, text, label/value fields, tables and buttons.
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
  imports: [TooltipDirective, InfoPanelTextDirective],
  templateUrl: './info-panel.component.html',
  styleUrl: './info-panel.component.scss',
})
export class InfoPanelComponent {
  readonly items = input.required<InfoItem[]>();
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
  readonly linkClicked = output<InfoLink>();

  private readonly defaultLevels = injectKawaiDefaults();
  /** The panel-level links overflow; a field's own `linksOverflow` still wins. */
  protected readonly linksOverflowValue = computed<InfoPanelLinksOverflow>(() =>
    resolveValueChain(
      [
        ...this.defaultLevels().map((level) => level.infoPanel?.linksOverflow),
        this.linksOverflow(),
      ],
      KAWAI_INFO_PANEL_DEFAULTS.linksOverflow,
    ),
  );
  protected readonly truncatedTabStopsValue = computed<boolean>(() =>
    resolveValueChain(
      [
        ...this.defaultLevels().map((level) => level.infoPanel?.truncatedTabStops),
        this.truncatedTabStops(),
      ],
      KAWAI_INFO_PANEL_DEFAULTS.truncatedTabStops,
    ),
  );
  protected readonly titleLevelValue = computed<KawaiHeadingLevel>(() =>
    resolveValueChain(
      [...this.defaultLevels().map((level) => level.infoPanel?.titleLevel), this.titleLevel()],
      KAWAI_INFO_PANEL_DEFAULTS.titleLevel,
    ),
  );
}
