import {
  Directive,
  ElementRef,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';

import { injectKawaiDefaults } from '../../../defaults/kawai-defaults';
import { KawaiDeepPartial, resolveOptionsChain } from '../../../utils/options/options';
import { TooltipController } from '../tooltip/tooltip.controller';
import { KawaiTooltipOptions } from '../tooltip/tooltip.model';
import { KAWAI_LABEL_DEFAULTS } from './label.constant';
import { KawaiLabelOptions } from './label.model';
import { labelTooltip } from './label.util';

/**
 * Makes its host a kawai label: writes the text, keeps it on one line with an ellipsis, shows
 * the full text in a tooltip while it is cut off, and aligns it. Every kawai-ui component
 * renders its label or heading with it, and apps use it to label their own controls the same
 * way:
 *
 * ```html
 * <label kawaiLabel="Email" for="email"></label>
 * <span id="range" [kawaiLabel]="{ text: 'Range', align: 'end' }"></span>
 * ```
 *
 * Takes the text alone or {@link KawaiLabelOptions}. The host keeps its own element and
 * semantics (`label for`, an `id` for `aria-labelledby`); the directive replaces its content
 * with the text. Options left out come from the `label` key of `provideKawaiDefaults()` levels
 * (nearest first), then `KAWAI_LABEL_DEFAULTS`.
 *
 * `required` shows the `requiredMark` (`*`) after the text, for the eyes only, so set `required`
 * on the field too:
 *
 * ```html
 * <label kawaiLabel="Email" for="email" required></label>
 * <input id="email" required />
 * ```
 *
 * `position` is for components that lay the label out next to a control; the directive itself
 * leaves its host where the app put it.
 *
 * Truncation is the `.kawai-label-truncate` rule in `kawai-theme.css`, which also makes the
 * host a block so it can clip. The tooltip opens on hover and, like `kawaiTooltip`, while the
 * labelled control has keyboard focus. The mark is drawn by the `[data-kawai-required-mark]` rules
 * there, so the host's text stays the label alone.
 */
@Directive({
  selector: '[kawaiLabel]',
  host: {
    '[class.kawai-label-truncate]': 'resolved().truncate',
    '[style.text-align]': 'resolved().align',
    '[style.justify-content]': 'besideMark() ? resolved().align : null',
    '[attr.data-kawai-required-mark]': 'mark()',
    '(mouseenter)': 'tooltip.scheduleShow()',
    '(mouseleave)': 'tooltip.scheduleHide()',
    '(focusin)': 'tooltip.showOnFocus()',
    '(focusout)': 'tooltip.hide()',
  },
})
export class KawaiLabelDirective {
  private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly _defaultLevels = injectKawaiDefaults();

  // #region Inputs

  /** Label text, or {@link KawaiLabelOptions}. */
  readonly options = input.required<string | KawaiDeepPartial<KawaiLabelOptions>>({
    alias: 'kawaiLabel',
  });
  /** The labelled control is required: the label shows its `requiredMark`. */
  readonly required = input<boolean, unknown>(false, { transform: booleanAttribute });

  // #endregion Inputs

  // #region Internal state

  /** What holds the text and cuts it off: an element beside the mark, else the host. */
  private readonly _textElement = signal<HTMLElement>(this._host);

  /** Full text while truncated. */
  protected readonly tooltip = new TooltipController({
    options: computed<KawaiDeepPartial<KawaiTooltipOptions> | null>(() =>
      labelTooltip(this.resolved()),
    ),
    clipped: this._textElement,
  });

  // #endregion Internal state

  // #region Derived state

  protected readonly resolved = computed<KawaiLabelOptions>(() =>
    resolveOptionsChain({
      levels: [...this._defaultLevels().map((level) => level.label), this.options()],
      defaults: KAWAI_LABEL_DEFAULTS,
      shorthandKey: 'text',
    }),
  );

  /** On its own, so another option changing doesn't write the same text again. */
  private readonly _text = computed<string>(() => this.resolved().text);
  /** The mark to show; `null` for none. */
  protected readonly mark = computed<string | null>(() => {
    const { text, requiredMark } = this.resolved();
    return this.required() && text && requiredMark ? requiredMark : null;
  });
  /** The text is cut off before the mark, so it needs an element of its own. */
  protected readonly besideMark = computed<boolean>(
    () => this.mark() !== null && this.resolved().truncate,
  );

  // #endregion Derived state

  // #region Lifecycle

  constructor() {
    // A static `required` is already on the host here; the input keeps its value. It belongs on the
    // field: HTML doesn't allow it on a label.
    this._host.removeAttribute('required');

    effect(() => {
      const beside = this.besideMark();
      const text = this._text();

      untracked(() => {
        if (beside === (this._textElement() === this._host)) {
          this._textElement.set(beside ? this._addTextElement() : this._host);
        }
        this._textElement().textContent = text;
      });
    });
  }

  // #endregion Lifecycle

  // #region Private methods

  private _addTextElement(): HTMLElement {
    const element = this._host.ownerDocument.createElement('span');
    element.className = 'kawai-label-text';

    this._host.textContent = '';
    this._host.appendChild(element);
    return element;
  }

  // #endregion Private methods
}
