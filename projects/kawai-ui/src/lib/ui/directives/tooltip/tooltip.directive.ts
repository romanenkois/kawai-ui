import { Directive, input } from '@angular/core';

import type { KawaiAppLookName, KawaiLook } from '../../shared/look/look.model';
import { TooltipController } from './tooltip.controller';
import { KawaiTooltipInput } from './tooltip.model';

/**
 * Plain-text tooltip shown on hover (after `showDelay`) and on keyboard focus (at once). It stays
 * open while the pointer is over the host or the tooltip itself, and hides `hideDelay` after the
 * pointer leaves, and at once on blur, Escape and scroll. Takes the text alone
 * (`kawaiTooltip="Save"`), or {@link KawaiTooltipOptions} for look, position, delays and
 * truncation-only mode (`[kawaiTooltip]="{ text: text, onlyWhenTruncated: true }"`). `null` or
 * empty text turns it off. Options left out come from `provideKawaiDefaults()` levels, then
 * `KAWAI_TOOLTIP_DEFAULTS`.
 *
 * Keyboard reach: when the host can't take focus itself, the tooltip also opens while focus is
 * inside the host (the inner `<button>` of a `kawai-button`), or while the control that owns it
 * has keyboard focus: the button or link around it, the control of the `<label>` it is (in), or
 * the control it names through `aria-labelledby` (focus inside that control counts too, as in a
 * radio group). Only native controls and elements with a widget role (`radiogroup`, `listbox`,
 * `tablist`, `toolbar`, …) count: a section, dialog or form titled by the host doesn't. A
 * truncation-only host with no such control becomes a tab stop (`tabindex="0"`) for as long as
 * its text is clipped.
 *
 * Screen readers hear the tooltip as the description (`aria-describedby`) of the element they
 * are on: the focused element when focus is in or on the host or its control, otherwise the
 * host. Truncation-only tooltips repeat visible text, so they aren't linked.
 *
 * The tooltip opens on its preferred side (`position`), and on the opposite one when that side
 * lacks room or would cover the control the host labels. It is appended to <body> and opened as
 * a popover, so it sits in the top layer above everything else. It copies the host's nearest
 * `kawai-theme` and `kawai-contrast` values to match the subtree it came from.
 */
@Directive({
  selector: '[kawaiTooltip]',
  host: {
    '(mouseenter)': 'tooltip.scheduleShow()',
    '(mouseleave)': 'tooltip.scheduleHide()',
    '(focusin)': 'tooltip.showOnFocus()',
    '(focusout)': 'tooltip.hide()',
  },
})
export class KawaiTooltipDirective<Look extends KawaiLook = KawaiAppLookName> {
  // #region Inputs

  readonly options = input.required<string | KawaiTooltipInput<Look> | null>({
    alias: 'kawaiTooltip',
  });

  // #endregion Inputs

  // #region Internal state

  /** The behaviour itself, shared with other directives that show a tooltip on their host. */
  protected readonly tooltip = new TooltipController({ options: this.options });

  // #endregion Internal state
}
