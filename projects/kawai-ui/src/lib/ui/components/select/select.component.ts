import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  ElementRef,
  OnChanges,
  SimpleChanges,
  booleanAttribute,
  computed,
  contentChild,
  inject,
  input,
  linkedSignal,
  model,
  output,
  viewChild,
} from '@angular/core';

import { injectKawaiDefaults } from '../../../defaults/kawai-defaults';
import { injectKawaiHaptics } from '../../../utils/control/haptics';
import { plainText } from '../../../utils/list/read-key';
import { optionalBooleanAttribute } from '../../../utils/options/attributes';
import { KawaiDeepPartial } from '../../../utils/options/options';
import { PopupController, popupOf } from '../../../utils/popup/popup.controller';
import { HOST_STYLING, HostStyling } from '../../../utils/styling/host-styling';
import { injectKawaiStyling } from '../../../utils/styling/styling';
import { KawaiLabelDirective } from '../../directives/label/label.directive';
import { KawaiLabelOptions } from '../../directives/label/label.model';
import { KawaiTooltipDirective } from '../../directives/tooltip/tooltip.directive';
import type { KawaiDisabledStyle } from '../../shared/disabled/disabled.model';
import { FieldBoxComponent } from '../../shared/field/field-box.component';
import type { KawaiHaptics } from '../../shared/haptics/haptics.model';
import type { KawaiAppLookName, KawaiLook } from '../../shared/look/look.model';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import {
  KawaiPopupPositionOptions,
  KawaiPopupRender,
  KawaiPopupSide,
} from '../../shared/popup/popup.model';
import { SelectFieldController } from '../../shared/select/select-field.controller';
import { SelectListComponent } from '../../shared/select/select-list.component';
import { SELECT_POPUP } from '../../shared/select/select-popup';
import {
  KawaiSelectContentDirective,
  KawaiSelectEmptyDirective,
  KawaiSelectFooterDirective,
  KawaiSelectHeaderDirective,
  KawaiSelectIndicatorDirective,
  KawaiSelectLoadingDirective,
  KawaiSelectOptionDirective,
  KawaiSelectPrefixDirective,
  KawaiSelectSuffixDirective,
  KawaiSelectValueDirective,
} from '../../shared/select/select-templates.directive';
import {
  KawaiSelectAffixContext,
  KawaiSelectCompare,
  KawaiSelectContentContext,
  KawaiSelectError,
  KawaiSelectMessagePosition,
  KawaiSelectOptionKey,
  KawaiSelectOptionMark,
  KawaiSelectOptionOverflow,
  KawaiSelectOptionValue,
  KawaiSelectReadonlyOpen,
  KawaiSelectSectionContext,
  KawaiSelectUnknownValue,
  KawaiSelectValueContext,
} from '../../shared/select/select.model';
import { SelectRow, isSameValue } from '../../shared/select/select.util';
import { resolveStringsChain } from '../../shared/strings/strings.util';
import { KAWAI_SELECT_DEFAULTS } from './select.constant';
import {
  KawaiSelectClearButton,
  KawaiSelectDefaultsConfig,
  KawaiSelectSize,
  KawaiSelectSizeOptions,
  KawaiSelectStrings,
  KawaiSelectVariant,
  KawaiSelectVariantValues,
} from './select.model';

/** What is chosen: its value, and its option as last seen; `null` for one never seen. */
interface Chosen<T> {
  value: unknown;
  row: SelectRow<T> | null;
}

let nextId = 0;

/**
 * A field that opens a list to choose one option from: a country, a category, a preset. For a few
 * short options that fit side by side, use the segmented control.
 *
 * `options` are your own objects, or plain strings or numbers. Say which key is the text
 * (`optionLabel`) and which the value (`optionValue`), by name or with a function; without
 * `optionValue` the value is the whole option. The compiler checks the names, and the value's type
 * follows them.
 *
 * ```html
 * <kawai-select label="Biome" [options]="['Ocean', 'Desert']" [(value)]="biome" />
 *
 * <kawai-select
 *   label="Track"
 *   [options]="tracks"
 *   optionValue="id"
 *   optionLabel="name"
 *   [formField]="form.track"
 * />
 * ```
 *
 * Two options with the same value are told apart by `optionId`. A chosen value is never dropped
 * because its option isn't in the list: an option seen before keeps its text, `knownOptions` gives
 * the text of one that never was, and else `unknownValue` says what shows.
 *
 * A form control: bind `[(value)]`, or use it with Signal Forms (`[formField]`), reactive forms
 * (`formControlName`) or `ngModel`, which all drive it through Angular's signal form-control
 * contract. The value is `null` while nothing is chosen. The error shows once the field is
 * `touched` and invalid, as on the text field. `focus()` focuses the field.
 *
 * For options from a server, set `loading` while they are on their way, and `hasMore` while there
 * are more: `loadMore` fires near the end of the list. Load them on the first `openChange` if you
 * like.
 *
 * Down, Up, Enter, Space and letters open the list; there, the arrows, Home, End, Page Up, Page Down
 * and typing move, Enter and Space choose, and Escape and Tab close it without choosing.
 *
 * Slots, each an `ng-template`: `kawaiSelectOption` and `kawaiSelectValue` draw an option and the
 * choice, `kawaiSelectIndicator` the arrow, `kawaiSelectPrefix` and `kawaiSelectSuffix` sit in the
 * field, `kawaiSelectHeader` and `kawaiSelectFooter` around the list, `kawaiSelectEmpty` in an empty
 * one, `kawaiSelectLoading` while more options are on their way, and `kawaiSelectContent` replaces the
 * whole popup. Configuration left out comes from `provideKawaiDefaults()` levels, then
 * `KAWAI_SELECT_DEFAULTS`.
 */
@Component({
  selector: 'kawai-select',
  styleUrl: './select.component.scss',
  templateUrl: './select.component.html',
  imports: [
    FieldBoxComponent,
    KawaiLabelDirective,
    KawaiTooltipDirective,
    NgTemplateOutlet,
    SelectListComponent,
  ],
  providers: [
    {
      provide: SELECT_POPUP,
      useFactory: (): PopupController | null => popupOf(inject(KawaiSelectComponent)),
    },
  ],
  viewProviders: [
    {
      provide: HOST_STYLING,
      useFactory: (): HostStyling => inject(KawaiSelectComponent),
    },
  ],
  host: {
    '[style]': 'styling.style()',
    '[class]': 'styling.hostClass()',
    '[class.label-start]': "field.labelOptions().position === 'start'",
    '[class.disabled]': 'disabled()',
    '[class.readonly]': 'readonly()',
    '[class.opens]': 'field.opens()',
    '[class.invalid]': 'field.invalidShown()',
    '[class.border-text]': 'field.hasBorderText()',
    '[class.side-top]': "field.popup.side() === 'top'",
    '[class.side-right]': "field.popup.side() === 'right'",
    '[class.side-bottom]': "field.popup.side() === 'bottom'",
    '[class.side-left]': "field.popup.side() === 'left'",
    '(mousedown)': 'field.labelPressed($event)',
    '(click)': 'field.clicked($event)',
    '(focusin)': 'field.enter($event)',
    '(focusout)': 'field.leave($event)',
  },
})
export class KawaiSelectComponent<
  T,
  K extends KawaiSelectOptionKey<T, unknown> = never,
  Look extends KawaiLook = KawaiAppLookName,
> implements OnChanges {
  private readonly _defaultLevels = injectKawaiDefaults();

  // #region Inputs

  /**
   * Label text, or {@link KawaiLabelOptions}. Its text also names the field, its list and its
   * buttons. `position: 'border'` puts it in the top border, always on one line.
   */
  readonly label = input.required<string | KawaiDeepPartial<KawaiLabelOptions>>();
  /** What there is to choose from: your own objects, or plain strings or numbers. */
  readonly options = input.required<readonly T[]>();
  /**
   * What the value is: the name of an option's key, or a function. Left out, the whole option;
   * an option's own `value` key is never guessed.
   */
  readonly optionValue = input<K>();
  /** An option's text: a key's name or a function. Objects need it; plain options are their own. */
  readonly optionLabel = input<KawaiSelectOptionKey<T, string>>();
  /**
   * What makes it the same option: a key's name or a function. Needed when two options can have the
   * same value (only the one clicked is marked), and when the value is a whole option whose other
   * fields may change.
   */
  readonly optionId = input<KawaiSelectOptionKey<T, unknown>>();
  /** Which options can't be chosen: a key's name or a function. They can still be reached. */
  readonly optionDisabled = input<KawaiSelectOptionKey<T, boolean>>();
  /**
   * Options that may be chosen but aren't in `options`, such as the saved one of a list searched
   * on a server. Only their text is used; they never show in the list.
   */
  readonly knownOptions = input<readonly T[]>([]);
  /**
   * The chosen value; `null` for none. Two-way: `[(value)]`. Choosing, clearing and taking the
   * choice back (`deselectable`) emit `valueChange`; a value set from outside (a binding or a form)
   * doesn't. A one-way `[value]` with no handler doesn't hold what is shown.
   */
  readonly value = model<KawaiSelectOptionValue<T, K> | null>(null);
  /**
   * Whether the list is open. `[(open)]` keeps a parent's signal in step: to load the options on
   * first open, say. A bound `[open]` decides, as on the dropdown. A disabled select doesn't open.
   */
  readonly open = model<boolean>(false);
  /**
   * When two values are the same one, without an `optionId`: `content` (default), `reference`, or
   * your own function. See {@link KawaiSelectCompare}.
   */
  readonly compare = input<KawaiSelectCompare>();
  /**
   * What shows for a chosen value no option is known for: the `value` itself (default; an object
   * can't, so then the placeholder), or the `placeholder`. Only matters with `optionValue`: without
   * it the value is an option, and shows as one.
   */
  readonly unknownValue = input<KawaiSelectUnknownValue>();
  /**
   * Options are on their way: the list says so, with a spinner, below the ones already there. Set it
   * while your app waits for them; the list never loads anything itself.
   */
  readonly loading = input<boolean, unknown>(false, { transform: booleanAttribute });
  /** There are more options to load: `loadMore` fires near the end of the list. */
  readonly hasMore = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * Choosing the chosen option again takes it back: `valueChange` emits `null`. Default `false`: it
   * only closes the list. Set on the instance only, not through `provideKawaiDefaults()`, so `null`
   * never reaches a parent that isn't written for it.
   */
  readonly deselectable = input<boolean, unknown>(false, { transform: booleanAttribute });
  /** Shown while nothing is chosen, in place of `strings.placeholder`. */
  readonly placeholder = input<string>();
  /** Short help: "Where the planet's water ends up". */
  readonly hint = input<string>();
  /** Where the hint goes: in the bottom border, or `below` the box. Default `border`. */
  readonly hintPosition = input<KawaiSelectMessagePosition>();
  /**
   * The app's own error text. It wins over the messages in `errors`, and makes the field invalid
   * by itself. Shown once `touched`.
   */
  readonly error = input<string>();
  /**
   * Where the error goes: in the bottom border, where it takes the place of a hint there (screen
   * readers still get both), or `below` the box. Default `border`.
   */
  readonly errorPosition = input<KawaiSelectMessagePosition>();
  /**
   * The form's errors. Forms set it; the first `message` is shown while the field is invalid.
   * Only Signal Forms errors carry one: with reactive forms and `ngModel`, bind `error`.
   */
  readonly errors = input<readonly KawaiSelectError[]>([]);
  /**
   * The value is invalid, shown once `touched`. Forms set it from the control's validity. Give it
   * a text too (`error`): a red border alone isn't enough.
   */
  readonly invalid = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * The user has been through the field: only then is it shown and heard as invalid. Forms set it
   * (and write `false` at the start). Default `true`, so an `error` bound by hand shows at once.
   */
  readonly touched = input<boolean, unknown>(true, { transform: booleanAttribute });
  /**
   * Something must be chosen: the label shows its `requiredMark` (`*`), and screen readers say
   * "required". Forms set it from their required validator.
   */
  readonly required = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * The choice can't be changed, but it doesn't look disabled, and screen readers hear "read only".
   * The list doesn't open unless `readonlyOpen` says so. Signal Forms sets it from the schema's
   * `readonly()`.
   */
  readonly readonly = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * The list doesn't open, and the field looks faded. It stays focusable (`aria-disabled`), so
   * screen reader users still find it. Forms set it from the control's disabled state.
   */
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * Whether a read-only select opens its list, for looking only: `never` (default), with the
   * `chosen` option, whose drawing may say more than the field, or with `all`.
   */
  readonly readonlyOpen = input<KawaiSelectReadonlyOpen>();
  /**
   * How the chosen option is marked in the list: `check` (default) at the end, `checkbox` at the
   * start, or `none`.
   */
  readonly optionMark = input<KawaiSelectOptionMark>();
  /**
   * Option texts wider than the list: `truncate` (default) to one line, with a tooltip, or `wrap`.
   * The list grows with its options first, up to `--kawai-comp-select-list-max-width`.
   */
  readonly optionOverflow = input<KawaiSelectOptionOverflow>();
  /**
   * A clear button beside the arrow, shown while something is chosen. Default `false`; `true` leaves
   * it out of a `required` select, `always` doesn't.
   */
  readonly clearButton = input<KawaiSelectClearButton | undefined, unknown>(undefined, {
    transform: (value: unknown): KawaiSelectClearButton | undefined =>
      value === 'always' ? value : optionalBooleanAttribute(value),
  });
  /**
   * The preferred side of the list (`top`, `right`, `bottom` or `left`), or
   * {@link KawaiPopupPositionOptions}. Default: below, lined up with the field's start edge.
   */
  readonly position = input<KawaiPopupSide | KawaiDeepPartial<KawaiPopupPositionOptions>>();
  /**
   * Where the list is drawn: `top-layer` (default) above everything, `inline` in the page's own
   * stacking, `contained` inside its scroll container. See {@link KawaiPopupRender}.
   */
  readonly render = input<KawaiPopupRender>();
  /**
   * Keeps clicks on the select and in its list from reaching the elements around it, such as a
   * table row that opens on click. Default `false`.
   */
  readonly stopClicks = input<boolean | undefined, unknown>(undefined, {
    transform: optionalBooleanAttribute,
  });
  /**
   * The text the select writes itself, for translation ({@link KawaiSelectStrings}): `placeholder`
   * (default `Choose…`), `clear`, the clear button's name (`Clear {label}`), `loading` (`Loading`),
   * `empty` (`Nothing to choose from`) and `readonly`, heard with a read-only field (`Read only`).
   * `{label}` is the label text.
   */
  readonly strings = input<KawaiDeepPartial<KawaiSelectStrings>>();
  /** Native `aria-describedby`: ids of the app's own texts, read after the error and hint. */
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' });
  /**
   * What the select is made of: `plain`, `raised`, `glass` or a look of the app's own, defined
   * under `looks` in `provideKawaiDefaults()`. Default `plain`. See {@link KawaiLookRegistry}.
   */
  readonly look = input<Look>();
  /**
   * The colors: a variant its look has. Default `primary`. See
   * {@link KawaiSelectVariantRegistry}.
   */
  readonly variant = input<KawaiSelectVariant<Look>>();
  /**
   * A name from `select.sizes` in `provideKawaiDefaults()`: `sm`, `md` (default) or `lg` built in.
   * See {@link KawaiSelectSizeRegistry}.
   */
  readonly size = input<KawaiSelectSize>();
  /**
   * What fades while it is disabled: `control` (default), or `all`, the label too. Beats
   * `select.disabledStyle` and the shared `disabledStyle` key in `provideKawaiDefaults()`. See
   * {@link KawaiDisabledStyle}.
   */
  readonly disabledStyle = input<KawaiDisabledStyle>();
  /**
   * How much the select moves: `none`, `subtle` (default: the list fades, the arrow turns) or
   * `expressive`, where the list also grows from the field, a disabled option shakes when it is
   * pressed, and "Loading" breathes. Beats `select.motion` and the shared `motion` key in
   * `provideKawaiDefaults()`. See {@link KawaiMotion}.
   */
  readonly motion = input<KawaiMotion>();
  /**
   * What the user feels on a phone when they change the choice: `false` (default), `true` for the
   * browser's vibration, or your own. Plays `select`, and `deselect` when the choice is cleared;
   * nothing for opening the list. Beats `select.haptics` and the shared `haptics` key in
   * `provideKawaiDefaults()`. See {@link KawaiHaptics}.
   */
  readonly haptics = input<KawaiHaptics>();
  /**
   * The end of the list is near while `hasMore` and not `loading`: load the next options. Once for
   * the options there. If `loading` ended without new ones (the request failed), again only when the
   * user scrolls or moves on down the list, or opens it again.
   */
  readonly loadMore = output<void>();
  /**
   * Focus has left the whole control, its list included. Forms listen to it to mark the control
   * touched.
   */
  readonly touch = output<void>();

  // #endregion Inputs

  // #region Queries

  protected readonly optionTemplate = contentChild<KawaiSelectOptionDirective<T>>(
    KawaiSelectOptionDirective,
  );
  protected readonly valueTemplate =
    contentChild<KawaiSelectValueDirective<T>>(KawaiSelectValueDirective);
  protected readonly indicator = contentChild<KawaiSelectIndicatorDirective>(
    KawaiSelectIndicatorDirective,
  );
  protected readonly prefix = contentChild<KawaiSelectPrefixDirective>(KawaiSelectPrefixDirective);
  protected readonly suffix = contentChild<KawaiSelectSuffixDirective>(KawaiSelectSuffixDirective);
  protected readonly header = contentChild<KawaiSelectHeaderDirective<T>>(
    KawaiSelectHeaderDirective,
  );
  protected readonly footer = contentChild<KawaiSelectFooterDirective<T>>(
    KawaiSelectFooterDirective,
  );
  protected readonly empty = contentChild<KawaiSelectEmptyDirective>(KawaiSelectEmptyDirective);
  protected readonly loadingSlot = contentChild<KawaiSelectLoadingDirective>(
    KawaiSelectLoadingDirective,
  );
  protected readonly contentTemplate = contentChild<KawaiSelectContentDirective<T>>(
    KawaiSelectContentDirective,
  );
  private readonly _fieldBox = viewChild.required<FieldBoxComponent>(FieldBoxComponent);
  private readonly _triggerRef = viewChild.required<ElementRef<HTMLButtonElement>>('trigger');
  private readonly _popupBox = viewChild.required<ElementRef<HTMLElement>>('popupBox');
  private readonly _surface = viewChild.required<ElementRef<HTMLElement>>('surface');
  private readonly _content = viewChild.required<ElementRef<HTMLElement>>('content');
  private readonly _list = viewChild<SelectListComponent>(SelectListComponent);
  private readonly _listRef = viewChild<SelectListComponent, ElementRef<HTMLElement>>(
    SelectListComponent,
    { read: ElementRef },
  );

  // #endregion Queries

  // #region Derived state

  /** The variant's colors and the size's lengths, as private properties on the host. */
  protected readonly styling = injectKawaiStyling<KawaiSelectVariantValues, KawaiSelectSizeOptions>(
    {
      component: 'select',
      key: 'select',
      look: this.look,
      variant: this.variant,
      size: this.size,
      motion: this.motion,
      disabledStyle: this.disabledStyle,
      defaults: KAWAI_SELECT_DEFAULTS,
    },
  );
  /** Plays the haptic of a user's action; see {@link injectKawaiHaptics}. */
  private readonly _playHaptic = injectKawaiHaptics({
    key: (level) => level.select,
    haptics: this.haptics,
    defaults: KAWAI_SELECT_DEFAULTS,
  });
  protected readonly optionMarkValue = computed<KawaiSelectOptionMark>(() =>
    this.field.resolve({
      own: (config) => config.optionMark,
      input: this.optionMark(),
      fallback: KAWAI_SELECT_DEFAULTS.optionMark,
    }),
  );
  protected readonly stringsValue = computed<KawaiSelectStrings>(() =>
    resolveStringsChain({
      levels: this._defaultLevels(),
      component: 'select',
      own: (level) => level.select?.strings,
      input: this.strings(),
      defaults: KAWAI_SELECT_DEFAULTS.strings,
    }),
  );

  /**
   * What is chosen; `null` for nothing, an empty string no option has included. While the value
   * stays the same it remembers its option: which one of two with that value was clicked, and its
   * text once it is in neither list any more.
   */
  private readonly _chosen = linkedSignal<
    { value: unknown; rows: readonly SelectRow<T>[]; known: readonly SelectRow<T>[] },
    Chosen<T> | null
  >({
    source: () => ({
      value: this.value(),
      rows: this.field.rows(),
      known: this.field.knownRows(),
    }),
    computation: ({ value, rows, known }, previous) => {
      const last = previous?.value ?? null;
      const kept = last && this._isSame({ first: last.value, second: value }) ? last.row : null;

      const listed =
        this._find({ rows: rows, value: value, id: kept?.id }) ??
        this._find({ rows: known, value: value, id: kept?.id });
      // Read again, as its text may follow the app's language.
      const remembered = kept && this.field.rowOf(kept.option);
      const own = this.field.rowOfValue(value);
      // A new object for the same option is newer than what is remembered.
      const isNew = last?.value !== value;
      const row = listed ?? (isNew ? (own ?? remembered) : (remembered ?? own));

      const isNothing = value === null || value === undefined || value === '';
      return row || !isNothing ? { value: value, row: row } : null;
    },
  });
  private readonly _chosenRows = computed<readonly SelectRow<T>[]>(() => {
    const row = this._chosen()?.row;
    return row ? [row] : [];
  });
  /** The place of the chosen option in the list; `-1` for none. */
  private readonly _selectedPlace = computed<number>(() => {
    const chosen = this._chosen();
    if (!chosen) {
      return -1;
    }
    const rows = this.field.shownRows();
    const row = this._find({ rows: rows, value: chosen.value, id: chosen.row?.id });
    return row ? rows.indexOf(row) : -1;
  });
  /** The same for the list, which takes any number of them. */
  protected readonly selectedPlaces = computed<ReadonlySet<number>>(() => {
    const place = this._selectedPlace();
    return new Set<number>(place === -1 ? [] : [place]);
  });
  /** A `listbox` may hold only options, so with anything else in it the popup is a dialog. */
  protected readonly isDialog = computed<boolean>(
    () => !!this.contentTemplate() || !!this.header() || !!this.footer(),
  );

  /** The field, its popup, keyboard and focus: what both selects share. */
  protected readonly field: SelectFieldController<T, KawaiSelectDefaultsConfig> =
    new SelectFieldController<T, KawaiSelectDefaultsConfig>({
      component: this,
      name: 'kawai-select',
      id: nextId++,
      own: (level) => level.select,
      defaults: KAWAI_SELECT_DEFAULTS,
      styling: this.styling,
      strings: this.stringsValue,
      parts: {
        fieldBox: this._fieldBox,
        trigger: this._triggerRef,
        popupBox: this._popupBox,
        surface: this._surface,
        content: this._content,
        list: this._list,
        listRef: this._listRef,
        contentTemplate: this.contentTemplate,
      },
      choice: {
        rows: this._chosenRows,
        firstPlace: this._selectedPlace,
        hasUnknown: computed<boolean>(() => this._chosen()?.row === null),
      },
      isDialog: this.isDialog,
    });

  /** The chosen option's text, or what stands for one no option is known for. Empty for nothing. */
  protected readonly valueText = computed<string>(() => {
    const chosen = this._chosen();
    if (!chosen) {
      return '';
    }
    if (chosen.row) {
      return chosen.row.label;
    }
    return this.field.unknownValue() === 'value' ? plainText(chosen.value) : '';
  });
  /** `null` while the placeholder shows. */
  protected readonly valueContext = computed<KawaiSelectValueContext<T> | null>(() => {
    const chosen = this._chosen();
    if (!chosen || (!chosen.row && !this.valueText())) {
      return null;
    }
    const option = chosen.row?.option ?? null;
    return { $implicit: option, option: option, value: chosen.value };
  });
  protected readonly affixContext = computed<KawaiSelectAffixContext>(() => ({
    $implicit: this.value(),
    value: this.value(),
    disabled: this.disabled(),
    readonly: this.readonly(),
  }));
  protected readonly sectionContext = computed<KawaiSelectSectionContext<T>>(() => ({
    $implicit: this.field.shownOptions(),
    options: this.field.shownOptions(),
  }));
  protected readonly contentContext = computed<KawaiSelectContentContext<T>>(() => ({
    $implicit: this.field.shownOptions(),
    options: this.field.shownOptions(),
    isSelected: this._isSelected,
    toggle: this._toggle,
    close: this._close,
  }));
  protected readonly canClear = computed<boolean>(() => {
    const value = this.value();
    return (
      !this.field.blocked() && this._chosen() !== null && value !== null && value !== undefined
    );
  });

  // #endregion Derived state

  // #region Lifecycle

  /** Keeps the value last bound from outside: from then on it decides (see `open`). */
  ngOnChanges(changes: SimpleChanges): void {
    if ('open' in changes) {
      this.field.bindOpen();
    }
  }

  // #endregion Lifecycle

  // #region Public methods

  /** Opens the list at the chosen option and moves focus into it. Not while it is disabled. */
  show(): void {
    this.field.show();
  }

  /** Closes the list without choosing. Focus in it goes back to the field. */
  hide(): void {
    this.field.popup.hide();
  }

  /** Moves focus to the field: e.g. to the first invalid one after a failed submit. */
  focus(options?: FocusOptions): void {
    this.field.focus(options);
  }

  // #endregion Public methods

  // #region Template methods

  protected pick(index: number): void {
    this._choose(this.field.shownRows()[index]);
  }

  protected clear(): void {
    if (!this.canClear()) {
      return;
    }
    // First, as the button disappears with the choice.
    this.hide();
    this.focus({ preventScroll: true });
    this.value.set(null);
    this._playHaptic('deselect');
  }

  // #endregion Template methods

  // #region Private methods

  private readonly _isSelected = (option: T): boolean => {
    const chosen = this._chosen();
    const row = this.field.rowOf(option);
    return (
      chosen !== null &&
      this._find({ rows: [row], value: chosen.value, id: chosen.row?.id }) !== null
    );
  };

  private readonly _toggle = (option: T): void => {
    const row = this.field.rowOf(option);
    if (!this.field.blocked() && !row.disabled) {
      this._choose(row);
    }
  };

  private readonly _close = (): void => {
    this.hide();
  };

  private _choose(row: SelectRow<T>): void {
    // First, so focus is back on the field by the time the app hears of it.
    this.hide();
    if (this._isSelected(row.option)) {
      if (this.deselectable()) {
        this.value.set(null);
        this._playHaptic('deselect');
      }
      return;
    }
    // Which option it was, also when the one chosen before has the same value.
    this._chosen.set({ value: row.value, row: row });
    this.value.set(row.value as KawaiSelectOptionValue<T, K>);
    this._playHaptic('select');
  }

  /** The row of a value: by its id where there is one, else by the value. */
  private _find(params: {
    rows: readonly SelectRow<T>[];
    value: unknown;
    id: unknown;
  }): SelectRow<T> | null {
    const { rows, value } = params;

    const id = params.id ?? this.field.idOfValue(value);
    if (id !== undefined && id !== null) {
      return (
        rows.find((row) => isSameValue({ first: row.id, second: id, compare: 'content' })) ?? null
      );
    }
    return rows.find((row) => this._isSame({ first: row.value, second: value })) ?? null;
  }

  private _isSame(params: { first: unknown; second: unknown }): boolean {
    const { first, second } = params;

    const firstId = this.field.idOfValue(first);
    const secondId = this.field.idOfValue(second);
    if (firstId !== undefined && secondId !== undefined) {
      return isSameValue({ first: firstId, second: secondId, compare: 'content' });
    }
    return isSameValue({ first: first, second: second, compare: this.field.compare() });
  }

  // #endregion Private methods
}
