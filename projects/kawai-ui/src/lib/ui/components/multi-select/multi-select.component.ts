import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  ElementRef,
  OnChanges,
  Signal,
  SimpleChanges,
  afterRenderEffect,
  booleanAttribute,
  computed,
  contentChild,
  effect,
  inject,
  input,
  isDevMode,
  linkedSignal,
  model,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';

import { injectKawaiDefaults } from '../../../defaults/kawai-defaults';
import { optionalBooleanAttribute } from '../../../utils/attributes';
import { warnAboutHostAria } from '../../../utils/host-aria';
import { HOST_MOTION } from '../../../utils/motion';
import { KawaiDeepPartial, resolveOptionsChain, resolveValueChain } from '../../../utils/options';
import { firstTabStop, focusedElement } from '../../../utils/popup/popup-dom';
import { resolvePopupDismiss } from '../../../utils/popup/popup-options';
import {
  PARENT_POPUP,
  PopupController,
  PopupTrigger,
  popupOf,
} from '../../../utils/popup/popup.controller';
import { injectKawaiStyling } from '../../../utils/styling';
import { KawaiLabelDirective } from '../../directives/label/label.directive';
import { KawaiLabelOptions } from '../../directives/label/label.model';
import { resolveLabelChain } from '../../directives/label/label.util';
import { KawaiTooltipDirective } from '../../directives/tooltip/tooltip.directive';
import { FieldBoxComponent } from '../../shared/field/field-box.component';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import {
  KawaiPopupAnchor,
  KawaiPopupDismissOptions,
  KawaiPopupPositionOptions,
  KawaiPopupRender,
  KawaiPopupSide,
} from '../../shared/popup/popup.model';
import { SelectListComponent } from '../../shared/select/select-list.component';
import { SELECT_POPUP } from '../../shared/select/select-popup';
import {
  KawaiSelectContentDirective,
  KawaiSelectEmptyDirective,
  KawaiSelectFooterDirective,
  KawaiSelectHeaderDirective,
  KawaiSelectIndicatorDirective,
  KawaiSelectOptionDirective,
  KawaiSelectPrefixDirective,
  KawaiSelectSuffixDirective,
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
} from '../../shared/select/select.model';
import {
  SelectKeys,
  SelectRow,
  SelectTypeahead,
  findByText,
  isTyping,
  plainText,
  readKey,
  rowOf,
} from '../../shared/select/select.util';
import { resolveStringsChain } from '../../shared/strings/strings.util';
import { KawaiMultiSelectValueDirective } from './multi-select-templates.directive';
import { KAWAI_MULTI_SELECT_DEFAULTS } from './multi-select.constant';
import {
  KawaiMultiSelectClearButton,
  KawaiMultiSelectDefaultsConfig,
  KawaiMultiSelectSize,
  KawaiMultiSelectSizeOptions,
  KawaiMultiSelectStrings,
  KawaiMultiSelectValueContext,
  KawaiMultiSelectVariant,
  KawaiMultiSelectVariantValues,
} from './multi-select.model';
import { RowLookup, ValueLookup } from './multi-select.util';

/** Stands for the label text in `strings.clear`. */
const LABEL_PLACEHOLDER = '{label}';

/** Dev mode looks for options that count as the same one only among the first of a long list. */
const CHECKED_FOR_TWINS = 200;

/** Stands for a number in `strings.count` and `strings.limit`. */
const COUNT_PLACEHOLDER = '{count}';

/** The most texts in the tooltip of a counted choice, which would else cover the page. */
const MAX_IN_TOOLTIP = 10;

/** Between the chosen texts in the field. */
const SEPARATOR = ', ';

/** What closes the list. `scroll` only counts while focus isn't in it. */
const DISMISS: KawaiPopupDismissOptions = {
  outsideClick: true,
  escape: true,
  focusOut: true,
  scroll: true,
};

/** One of the chosen: its value, and its option as last seen; `null` for one never seen. */
interface Chosen<T> {
  value: unknown;
  row: SelectRow<T> | null;
}

/** Where the list starts when it opens. */
type Start = 'chosen' | number;

let nextId = 0;

/**
 * A field that opens a list to choose any number of options from: tags, biomes, who gets a copy. To
 * choose one, use the select; for two or three that may always show, checkboxes.
 *
 * `options` are your own objects, or plain strings or numbers. Say which key is the text
 * (`optionLabel`) and which the value (`optionValue`), by name or with a function; without
 * `optionValue` a value is the whole option. The compiler checks the names, and the values' type
 * follows them.
 *
 * ```html
 * <kawai-multi-select label="Biomes" [options]="['Ocean', 'Desert']" [(value)]="biomes" />
 *
 * <kawai-multi-select
 *   label="Tracks"
 *   [options]="tracks"
 *   optionValue="id"
 *   optionLabel="name"
 *   [formField]="form.tracks"
 * />
 * ```
 *
 * The value is an array in the order the options were chosen, and an empty one while none is. Each
 * change emits a new array; yours is never changed. The list stays open while choosing. The field
 * shows the chosen texts with commas between them, on one line, and with more than `maxShown` how
 * many there are, with the texts in a tooltip. `maxLength` limits how many can be chosen.
 *
 * Two options with the same value are told apart by `optionId`. A chosen value is never dropped
 * because its option isn't in the list: an option seen before keeps its text, `knownOptions` gives
 * the text of one that never was, and else `unknownValue` says what shows.
 *
 * A form control: bind `[(value)]`, or use it with Signal Forms (`[formField]`), reactive forms
 * (`formControlName`) or `ngModel`, which all drive it through Angular's signal form-control
 * contract. Signal Forms' `required()` takes an empty array for a value, so add
 * `minLength(path, 1)` to ask for at least one. The error shows once the field is `touched` and
 * invalid, as on the text field. `focus()` focuses the field.
 *
 * For options from a server, set `loading` while they are on their way, and `hasMore` while there
 * are more: `loadMore` fires near the end of the list. Load them on the first `openChange` if you
 * like.
 *
 * Down, Up, Enter, Space and letters open the list; there, the arrows, Home, End, Page Up, Page Down
 * and typing move, Enter and Space choose an option or take it back, and Escape and Tab close it.
 *
 * Slots, each an `ng-template`: `kawaiMultiSelectValue` draws the choice, and the select's own do the
 * rest: `kawaiSelectOption` an option, `kawaiSelectIndicator` the arrow, `kawaiSelectPrefix` and
 * `kawaiSelectSuffix` sit in the field, `kawaiSelectHeader` and `kawaiSelectFooter` around the list,
 * `kawaiSelectEmpty` in an empty one, and `kawaiSelectContent` replaces the whole popup.
 * Configuration left out comes from `provideKawaiDefaults()` levels, then
 * `KAWAI_MULTI_SELECT_DEFAULTS`.
 */
@Component({
  selector: 'kawai-multi-select',
  styleUrl: './multi-select.component.scss',
  templateUrl: './multi-select.component.html',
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
      useFactory: (): PopupController | null => popupOf(inject(KawaiMultiSelectComponent)),
    },
  ],
  viewProviders: [
    {
      provide: HOST_MOTION,
      useFactory: (): Signal<KawaiMotion | undefined> => inject(KawaiMultiSelectComponent).motion,
    },
  ],
  host: {
    '[style]': 'styling.style()',
    '[class]': 'styling.hostClass()',
    '[class.label-start]': "labelOptions().position === 'start'",
    '[class.disabled]': 'disabled()',
    '[class.readonly]': 'readonly()',
    '[class.opens]': 'opens()',
    '[class.invalid]': 'invalidShown()',
    '[class.side-top]': "popup.side() === 'top'",
    '[class.side-right]': "popup.side() === 'right'",
    '[class.side-bottom]': "popup.side() === 'bottom'",
    '[class.side-left]': "popup.side() === 'left'",
    '(mousedown)': 'labelPressed($event)',
    '(click)': 'clicked($event)',
    '(focusin)': 'enter($event)',
    '(focusout)': 'leave($event)',
  },
})
export class KawaiMultiSelectComponent<
  T,
  K extends KawaiSelectOptionKey<T, unknown> = never,
> implements OnChanges {
  private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  private readonly _defaultLevels = injectKawaiDefaults();
  /** The popup the whole multi-select sits in, if any: its list is nested in that one. */
  private readonly _outerPopup = inject(PARENT_POPUP, { optional: true });

  // #region Inputs

  /**
   * Label text, or {@link KawaiLabelOptions}. Its text also names the field, its list and its
   * buttons. `position: 'border'` puts it in the top border, always on one line.
   */
  readonly label = input.required<string | KawaiDeepPartial<KawaiLabelOptions>>();
  /** What there is to choose from: your own objects, or plain strings or numbers. */
  readonly options = input.required<readonly T[]>();
  /**
   * What a value is: the name of an option's key, or a function. Left out, the whole option;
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
  /**
   * Which options can't be chosen or taken back: a key's name or a function. They can still be
   * reached. The clear button takes back a chosen one too.
   */
  readonly optionDisabled = input<KawaiSelectOptionKey<T, boolean>>();
  /**
   * Options that may be chosen but aren't in `options`, such as the saved ones of a list searched
   * on a server. Only their text is used; they never show in the list.
   */
  readonly knownOptions = input<readonly T[]>([]);
  /**
   * The chosen values, in the order they were chosen; empty for none. Two-way: `[(value)]`. Choosing,
   * taking back and clearing emit `valueChange` with a new array; a value set from outside (a binding
   * or a form) doesn't. A one-way `[value]` with no handler doesn't hold what is shown.
   */
  readonly value = model<readonly KawaiSelectOptionValue<T, K>[]>([]);
  /**
   * Whether the list is open. `[(open)]` keeps a parent's signal in step: to load the options on
   * first open, say. A bound `[open]` decides, as on the dropdown. A disabled multi-select doesn't open.
   */
  readonly open = model<boolean>(false);
  /**
   * When two values are the same one, without an `optionId`: `content` (default), `reference`, or
   * your own function. See {@link KawaiSelectCompare}.
   */
  readonly compare = input<KawaiSelectCompare>();
  /**
   * What shows for a chosen value no option is known for: the `value` itself (default; an object
   * can't), or nothing beside the texts of the others, and the `placeholder` with no others. Only
   * matters with `optionValue`: without it a value is an option, and shows as one.
   */
  readonly unknownValue = input<KawaiSelectUnknownValue>();
  /** Options are on their way: the list says so, below the ones already there. */
  readonly loading = input<boolean, unknown>(false, { transform: booleanAttribute });
  /** There are more options to load: `loadMore` fires near the end of the list. */
  readonly hasMore = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * The most that can be chosen; no limit when left out. At the limit the other options are disabled
   * until one is taken back; values set from outside are never cut. Say the limit in the `hint` too.
   * Signal Forms sets it from the schema's `maxLength()`, so don't bind it next to `[formField]`;
   * other apps bind `[maxLength]`. It can't block a form: that takes the form's own rule.
   */
  readonly maxLength = input<number | undefined>();
  /**
   * The most chosen texts the field shows (default 3). With more it says how many are chosen
   * (`strings.count`), and a tooltip has the first ten texts. `null` always shows the texts, cut off
   * where the field ends.
   */
  readonly maxShown = input<number | null>();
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
   * At least one must be chosen: screen readers say "required". There is no visible mark, so say it in
   * the label too. Forms set it from their required validator.
   */
  readonly required = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * The choice can't be changed, but it doesn't look disabled, and screen readers hear "read only".
   * The list doesn't open unless `readonlyOpen` says so. Signal Forms sets it from the schema's
   * `readonly()`.
   */
  readonly readonly = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * The list doesn't open, and the field looks muted. It stays focusable (`aria-disabled`), so
   * screen reader users still find it. Forms set it from the control's disabled state.
   */
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * Whether a read-only multi-select opens its list, for looking only: `never` (default), with the
   * `chosen` options, which may not all fit in the field, or with `all`.
   */
  readonly readonlyOpen = input<KawaiSelectReadonlyOpen>();
  /**
   * How the chosen options are marked in the list: `checkbox` (default) at the start, `check` at the
   * end, or `none`.
   */
  readonly optionMark = input<KawaiSelectOptionMark>();
  /**
   * Option texts wider than the list: `truncate` (default) to one line, with a tooltip, or `wrap`.
   * The list grows with its options first, up to `--kawai-comp-multi-select-list-max-width`.
   */
  readonly optionOverflow = input<KawaiSelectOptionOverflow>();
  /**
   * A clear button beside the arrow, shown while something is chosen. Default `false`; `true` leaves
   * it out of a `required` multi-select, `always` doesn't.
   */
  readonly clearButton = input<KawaiMultiSelectClearButton | undefined, unknown>(undefined, {
    transform: (value: unknown): KawaiMultiSelectClearButton | undefined =>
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
   * Keeps clicks on the multi-select and in its list from reaching the elements around it, such as a
   * table row that opens on click. Default `false`.
   */
  readonly stopClicks = input<boolean | undefined, unknown>(undefined, {
    transform: optionalBooleanAttribute,
  });
  /**
   * The text the multi-select writes itself, for translation ({@link KawaiMultiSelectStrings}): `placeholder`
   * (default `Choose…`), `clear`, the clear button's name (`Clear {label}`), `loading` (`Loading`),
   * `empty` (`Nothing to choose from`), `count`, the field with more than `maxShown` chosen
   * (`{count} chosen`), `limit`, heard at `maxLength` (`No more than {count}`), and `readonly`, heard
   * with a read-only field (`Read only`).
   * `{label}` is the label text.
   */
  readonly strings = input<KawaiDeepPartial<KawaiMultiSelectStrings>>();
  /** Native `aria-describedby`: ids of the app's own texts, read after the error and hint. */
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' });
  /**
   * The look of the field and its list: a name from `multiSelect.variants` in `provideKawaiDefaults()`.
   * Default `primary-hollow`. See {@link KawaiMultiSelectVariantRegistry}.
   */
  readonly variant = input<KawaiMultiSelectVariant>();
  /**
   * A name from `multiSelect.sizes` in `provideKawaiDefaults()`: `sm`, `md` (default) or `lg` built in.
   * See {@link KawaiMultiSelectSizeRegistry}.
   */
  readonly size = input<KawaiMultiSelectSize>();
  /**
   * How much the multi-select moves: `none`, `subtle` (default: the list fades, the arrow turns) or
   * `expressive`, where the list also grows from the field. Beats `multiSelect.motion` and the shared
   * `motion` key in `provideKawaiDefaults()`. See {@link KawaiMotion}.
   */
  readonly motion = input<KawaiMotion>();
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
  protected readonly valueTemplate = contentChild<KawaiMultiSelectValueDirective<T>>(
    KawaiMultiSelectValueDirective,
  );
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

  // #region Internal state

  private readonly _idBase = `kawai-multi-select-${nextId++}`;
  protected readonly triggerId = `${this._idBase}-trigger`;
  protected readonly listId = `${this._idBase}-list`;
  protected readonly hintId = `${this._idBase}-hint`;
  protected readonly errorId = `${this._idBase}-error`;
  protected readonly readonlyId = `${this._idBase}-readonly`;

  /** The word being typed, on the closed field and on into the list. */
  protected readonly typeahead = new SelectTypeahead();
  private _start: Start = 'chosen';

  /** A new error while focus is in the multi-select, for the live region. */
  private readonly _newError = signal<string>('');
  private _focusInside = false;
  /** The list had options when it last rendered. */
  private _hadOptions = false;
  /** Told a bound `open` that it can't be open now: once, as the parent may keep it `true`. */
  private _refused = false;
  /** The error the user has heard, announced or with the field on entering it. */
  private _heardError = '';

  /** The field as the popup knows it: a press anywhere on its box is inside. */
  private readonly _trigger: PopupTrigger;

  // #endregion Internal state

  // #region Derived state

  /** The variant's colors and the size's lengths, as private properties on the host. */
  protected readonly styling = injectKawaiStyling<
    KawaiMultiSelectVariantValues,
    KawaiMultiSelectSizeOptions
  >({
    component: 'multi-select',
    key: (level) => level.multiSelect,
    variant: this.variant,
    size: this.size,
    motion: this.motion,
    defaults: KAWAI_MULTI_SELECT_DEFAULTS,
  });
  /** `provideKawaiDefaults()` levels above this multi-select, app level first. */
  private readonly _defaults = computed<readonly (KawaiMultiSelectDefaultsConfig | undefined)[]>(
    () => this._defaultLevels().map((level) => level.multiSelect),
  );
  protected readonly labelOptions = computed<KawaiLabelOptions>(() => {
    const label = resolveLabelChain({
      levels: this._defaultLevels(),
      own: (level) => level.multiSelect?.label,
      input: this.label(),
      defaults: KAWAI_MULTI_SELECT_DEFAULTS.label,
    });
    // The border has room for one line only.
    return label.position === 'border' ? { ...label, truncate: true } : label;
  });
  protected readonly hintInBorder = computed<boolean>(
    () =>
      resolveValueChain({
        levels: [...this._defaults().map((level) => level?.hintPosition), this.hintPosition()],
        fallback: KAWAI_MULTI_SELECT_DEFAULTS.hintPosition,
      }) === 'border',
  );
  protected readonly errorInBorder = computed<boolean>(
    () =>
      resolveValueChain({
        levels: [...this._defaults().map((level) => level?.errorPosition), this.errorPosition()],
        fallback: KAWAI_MULTI_SELECT_DEFAULTS.errorPosition,
      }) === 'border',
  );
  private readonly _compareValue = computed<KawaiSelectCompare>(() =>
    resolveValueChain<KawaiSelectCompare>({
      levels: [...this._defaults().map((level) => level?.compare), this.compare()],
      fallback: KAWAI_MULTI_SELECT_DEFAULTS.compare,
    }),
  );
  private readonly _unknownValueMode = computed<KawaiSelectUnknownValue>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.unknownValue), this.unknownValue()],
      fallback: KAWAI_MULTI_SELECT_DEFAULTS.unknownValue,
    }),
  );
  protected readonly optionMarkValue = computed<KawaiSelectOptionMark>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.optionMark), this.optionMark()],
      fallback: KAWAI_MULTI_SELECT_DEFAULTS.optionMark,
    }),
  );
  protected readonly optionOverflowValue = computed<KawaiSelectOptionOverflow>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.optionOverflow), this.optionOverflow()],
      fallback: KAWAI_MULTI_SELECT_DEFAULTS.optionOverflow,
    }),
  );
  private readonly _maxShownValue = computed<number | null>(() =>
    resolveValueChain<number | null>({
      levels: [...this._defaults().map((level) => level?.maxShown), this.maxShown()],
      fallback: KAWAI_MULTI_SELECT_DEFAULTS.maxShown,
    }),
  );
  private readonly _readonlyOpenValue = computed<KawaiSelectReadonlyOpen>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.readonlyOpen), this.readonlyOpen()],
      fallback: KAWAI_MULTI_SELECT_DEFAULTS.readonlyOpen,
    }),
  );
  protected readonly hasClearButton = computed<boolean>(() => {
    const clearButton = resolveValueChain<KawaiMultiSelectClearButton>({
      levels: [...this._defaults().map((level) => level?.clearButton), this.clearButton()],
      fallback: KAWAI_MULTI_SELECT_DEFAULTS.clearButton,
    });
    return clearButton === 'always' || (clearButton && !this.required());
  });
  protected readonly stringsValue = computed<KawaiMultiSelectStrings>(() =>
    resolveStringsChain({
      levels: this._defaultLevels(),
      component: 'multiSelect',
      own: (level) => level.multiSelect?.strings,
      input: this.strings(),
      defaults: KAWAI_MULTI_SELECT_DEFAULTS.strings,
    }),
  );
  protected readonly clearName = computed<string>(() =>
    this.stringsValue().clear.replaceAll(LABEL_PLACEHOLDER, this.labelOptions().text),
  );
  protected readonly renderValue = computed<KawaiPopupRender>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.render), this.render()],
      fallback: KAWAI_MULTI_SELECT_DEFAULTS.render,
    }),
  );
  private readonly _positionOptions = computed<KawaiPopupPositionOptions>(() =>
    resolveOptionsChain({
      levels: [...this._defaults().map((level) => level?.position), this.position()],
      defaults: KAWAI_MULTI_SELECT_DEFAULTS.position,
      shorthandKey: 'side',
    }),
  );
  private readonly _dismissOptions = computed<KawaiPopupDismissOptions>(() =>
    resolvePopupDismiss({ levels: [], render: this.renderValue(), defaults: DISMISS }),
  );
  private readonly _stopClicks = computed<boolean>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.stopClicks), this.stopClicks()],
      fallback: KAWAI_MULTI_SELECT_DEFAULTS.stopClicks,
    }),
  );

  /** Reactive forms and `ngModel` write `null` for nothing (`reset()`), whatever the type says. */
  private readonly _values = computed<readonly unknown[]>(() => {
    const value: unknown = this.value();
    return Array.isArray(value) ? value : [];
  });

  private readonly _keys = computed<SelectKeys<T>>(() => ({
    value: this.optionValue(),
    label: this.optionLabel(),
    id: this.optionId(),
    disabled: this.optionDisabled(),
  }));
  private readonly _rows = computed<readonly SelectRow<T>[]>(() => {
    const keys = this._keys();
    return this.options().map((option) => rowOf({ option: option, keys: keys }));
  });
  private readonly _listed = computed<RowLookup<T>>(
    () => new RowLookup<T>({ rows: this._rows(), compare: this._compareValue() }),
  );
  private readonly _known = computed<RowLookup<T>>(() => {
    const keys = this._keys();
    return new RowLookup<T>({
      rows: this.knownOptions().map((option) => rowOf({ option: option, keys: keys })),
      compare: this._compareValue(),
    });
  });
  /**
   * What is chosen, one for each value. A value that stays remembers its option: which one of two
   * with that value was clicked, and its text once it is in neither list any more.
   */
  private readonly _chosen = linkedSignal<
    { values: readonly unknown[]; listed: RowLookup<T>; known: RowLookup<T> },
    readonly Chosen<T>[]
  >({
    source: () => ({ values: this._values(), listed: this._listed(), known: this._known() }),
    computation: ({ values, listed, known }, previous) => {
      const before = this._lookupOf(previous?.value ?? []);
      const kept = new Set<Chosen<T>>();
      const taken = new Set<unknown>();

      return values.map((value) => {
        const last = before.find(this._keyOf(value), (each) => !kept.has(each));
        if (last) {
          kept.add(last);
        }
        const row = this._rowFor({
          value: value,
          last: last,
          listed: listed,
          known: known,
          taken: taken,
        });
        if (row?.id !== undefined) {
          taken.add(row.id);
        }
        return { value: value, row: row };
      });
    },
  });
  /** The options in the list: a read-only multi-select may show only the chosen ones. */
  protected readonly shownRows = computed<readonly SelectRow<T>[]>(() => {
    if (!this.readonly() || this._readonlyOpenValue() === 'all') {
      return this._rows();
    }
    return this._chosen().flatMap(({ row }) => (row ? [row] : []));
  });
  private readonly _shownOptions = computed<readonly T[]>(() =>
    this.shownRows().map(({ option }) => option),
  );
  /** The places of the chosen options in the list. */
  protected readonly selectedPlaces = computed<ReadonlySet<number>>(() => {
    const rows = this.shownRows();
    const places = new Map<SelectRow<T>, number>(rows.map((row, index) => [row, index]));
    const shown = new RowLookup<T>({ rows: rows, compare: this._compareValue() });

    return new Set<number>(
      this._chosen().flatMap(({ value, row }) => {
        const found = shown.find({ value: value, id: row?.id ?? this._idOfValue(value) });
        const place = found ? places.get(found) : undefined;
        return place === undefined ? [] : [place];
      }),
    );
  });
  /** Where the list opens: the first chosen option in it; `-1` for none. */
  private readonly _firstPlace = computed<number>(() => {
    const places = this.selectedPlaces();
    return this.shownRows().findIndex((_row, index) => places.has(index));
  });
  /** The chosen texts, or what stands for one no option is known for. */
  private readonly _texts = computed<readonly string[]>(() =>
    this._chosen()
      .map(({ value, row }) => {
        if (row) {
          return row.label;
        }
        return this._unknownValueMode() === 'value' ? plainText(value) : '';
      })
      .filter(Boolean),
  );
  protected readonly allTexts = computed<string>(() => this._texts().join(SEPARATOR));
  /** More are chosen than the field shows: it counts them. */
  protected readonly counted = computed<boolean>(
    () => this._texts().length > (this._maxShownValue() ?? Infinity),
  );
  /** What the field shows: the texts, or how many there are. Empty for nothing. */
  protected readonly valueText = computed<string>(() =>
    this.counted()
      ? this.stringsValue().count.replaceAll(COUNT_PLACEHOLDER, String(this._texts().length))
      : this.allTexts(),
  );
  protected readonly tooltipText = computed<string>(() => {
    const texts = this._texts();
    return this.counted() && texts.length > MAX_IN_TOOLTIP
      ? [...texts.slice(0, MAX_IN_TOOLTIP), '…'].join(SEPARATOR)
      : this.allTexts();
  });
  /** `null` while the placeholder shows. */
  protected readonly valueContext = computed<KawaiMultiSelectValueContext<T> | null>(() => {
    const chosen = this._chosen();
    const options = chosen.flatMap(({ row }) => (row ? [row.option] : []));
    if (options.length === 0 && !this.valueText()) {
      return null;
    }
    return {
      $implicit: options,
      options: options,
      values: chosen.map(({ value }) => value),
      text: this.valueText(),
    };
  });
  protected readonly placeholderText = computed<string>(
    () => this.placeholder() ?? this.stringsValue().placeholder,
  );
  protected readonly affixContext = computed<KawaiSelectAffixContext>(() => ({
    $implicit: this._values(),
    value: this._values(),
    disabled: this.disabled(),
    readonly: this.readonly(),
  }));
  protected readonly sectionContext = computed<KawaiSelectSectionContext<T>>(() => ({
    $implicit: this._shownOptions(),
    options: this._shownOptions(),
  }));
  protected readonly contentContext = computed<KawaiSelectContentContext<T>>(() => ({
    $implicit: this._shownOptions(),
    options: this._shownOptions(),
    isSelected: this._isSelected,
    toggle: this._toggle,
    close: this._close,
  }));

  /** `disabled` or `readonly`: nothing may change the value. */
  protected readonly blocked = computed<boolean>(() => this.disabled() || this.readonly());
  /** Whether the list may open. */
  protected readonly opens = computed<boolean>(
    () => !this.disabled() && (!this.readonly() || this._readonlyOpenValue() !== 'never'),
  );
  protected readonly canClear = computed<boolean>(
    () => !this.blocked() && this._chosen().length > 0,
  );
  /** `maxLength` are chosen: no more can be. */
  protected readonly full = computed<boolean>(
    () => !this.blocked() && this._chosen().length >= (this.maxLength() ?? Infinity),
  );
  /** The options as the list takes them: at the limit, only the chosen ones can be pressed. */
  protected readonly listRows = computed<readonly SelectRow<T>[]>(() => {
    const rows = this.shownRows();
    if (!this.full()) {
      return rows;
    }
    const places = this.selectedPlaces();
    return rows.map((row, index) =>
      row.disabled || places.has(index) ? row : { ...row, disabled: true },
    );
  });
  /** Invalid, as seen and heard: once `touched`. */
  protected readonly invalidShown = computed<boolean>(
    () => this.touched() && (this.invalid() || !!this.error()),
  );
  /** The error shown now; empty for none. */
  protected readonly errorText = computed<string>(() => {
    if (!this.invalidShown()) {
      return '';
    }
    const own = this.error();
    if (own) {
      return own;
    }
    return this.errors().find(({ message }) => message)?.message ?? '';
  });
  protected readonly describedBy = computed<string | null>(
    () =>
      [
        this.errorText() && this.errorId,
        this.hint() && this.hintId,
        this.ariaDescribedby(),
        this.readonly() && this.readonlyId,
      ]
        .filter(Boolean)
        .join(' ') || null,
  );

  /** Opening, closing, placing, dismissing and focus: what every popup shares. */
  protected readonly popup = new PopupController({
    component: this,
    name: 'kawai-multi-select',
    boxId: `${this._idBase}-popup`,
    open: this.open,
    mayOpen: this.opens,
    anchor: computed<KawaiPopupAnchor>(() => this._fieldBox().frame()),
    position: this._positionOptions,
    dismiss: this._dismissOptions,
    render: this.renderValue,
    stopClicks: this._stopClicks,
    styles: this.styling.style,
    box: this._popupBox,
    content: this._content,
    layers: (): readonly HTMLElement[] => [
      this._surface().nativeElement,
      this._content().nativeElement,
    ],
    scroller: this._listRef,
    initialFocus: (): HTMLElement => this._firstFocus(),
    givesAnchorWidth: true,
  });
  protected readonly isOpen = computed<boolean>(() => this.popup.state() === 'open');
  /** A `listbox` may hold only options, so with anything else in it the popup is a dialog. */
  protected readonly isDialog = computed<boolean>(
    () => !!this.contentTemplate() || !!this.header() || !!this.footer(),
  );
  /** What the field says it opened: the list, or the popup when the list isn't all of it. */
  protected readonly controls = computed<string | null>(() => {
    if (!this.isOpen()) {
      return null;
    }
    return this.isDialog() || this.shownRows().length === 0 ? this.popup.boxId : this.listId;
  });
  /** What the live region says: how the open list is doing, or a new error. */
  protected readonly announcement = computed<string>(() => {
    if (!this.isOpen()) {
      return this._newError();
    }
    if (this.contentTemplate()) {
      return '';
    }
    if (this.loading()) {
      return this.stringsValue().loading;
    }
    if (this.shownRows().length === 0) {
      return this.stringsValue().empty;
    }
    return this.full()
      ? this.stringsValue().limit.replaceAll(COUNT_PLACEHOLDER, String(this.maxLength()))
      : '';
  });

  // #endregion Derived state

  // #region Lifecycle

  constructor() {
    // A static attribute is already on the host here; its input keeps the value.
    const host = this._elementRef.nativeElement;
    host.removeAttribute('aria-describedby');

    const frame = (): HTMLElement => this._fieldBox().frame().nativeElement;
    this._trigger = {
      get host(): HTMLElement {
        return frame();
      },
      parent: this._outerPopup,
      element: (): HTMLElement => this._triggerRef().nativeElement,
      setExpanded: (expanded): void => {
        this._triggerRef().nativeElement.setAttribute('aria-expanded', String(expanded));
      },
    };
    this.popup.register(this._trigger);

    // Disabled or read-only while open, or opened by a binding while it may not: `open` turns
    // false. A parent that keeps it `true` isn't told again; the list just doesn't show.
    effect(() => {
      const isOpen = this.open();
      if (this.opens()) {
        this._refused = false;
        return;
      }
      if (isOpen && !this._refused) {
        this._refused = true;
        untracked(() => {
          this.popup.hide();
        });
      }
    });

    // An error that appears or changes while the user is in the multi-select.
    effect(() => {
      const error = this.errorText();
      untracked(() => {
        if (this._focusInside && error !== this._heardError) {
          this._newError.set(error);
        }
        this._heardError = error;
      });
    });

    // The options came or went: the focus follows to where it can be.
    afterRenderEffect(() => {
      const hadOptions = this._hadOptions;
      this._hadOptions = this.shownRows().length > 0;
      if (!this.isOpen() || this.contentTemplate()) {
        return;
      }
      untracked(() => {
        this._keepFocus({ hadOptions: hadOptions });
      });
    });

    // Closed with the focus still in the list (a press outside that moved it nowhere): browsers
    // drop such a focus without a word.
    afterRenderEffect(() => {
      if (this.popup.state() !== 'closed') {
        return;
      }
      untracked(() => {
        const focused = focusedElement(host);
        if (this._focusInside && !(focused && host.contains(focused))) {
          this._left();
        }
      });
    });

    this._warnInDevMode();
  }

  /** Keeps the value last bound from outside: from then on it decides (see `open`). */
  ngOnChanges(changes: SimpleChanges): void {
    if ('open' in changes) {
      this._refused = false;
      this.popup.bindOpen(this.open());
    }
  }

  // #endregion Lifecycle

  // #region Public methods

  /** Opens the list at the first chosen option and moves focus into it. Not while it is disabled. */
  show(): void {
    if (!this._mayOpen()) {
      return;
    }
    this._start = 'chosen';
    this.popup.show();
  }

  /** Closes the list. Focus in it goes back to the field. */
  hide(): void {
    this.popup.hide();
  }

  /** Moves focus to the field: e.g. to the first invalid one after a failed submit. */
  focus(options?: FocusOptions): void {
    this._triggerRef().nativeElement.focus(options);
  }

  // #endregion Public methods

  // #region Template methods

  /** A press on the field: opens the list, or closes it. */
  protected press(): void {
    const trigger = this._triggerRef().nativeElement;
    // The press itself moves no focus: Safari on macOS wouldn't focus a clicked button. No ring: it
    // was the mouse.
    if (focusedElement(trigger) !== trigger && !this.popup.hasFocus()) {
      trigger.focus({ preventScroll: true, focusVisible: false });
    }
    if (this.isOpen() || this._mayOpen()) {
      this._start = 'chosen';
      this.popup.press(this._trigger);
    }
  }

  protected triggerKeyed(event: KeyboardEvent): void {
    if (event.repeat && (event.key === 'Enter' || event.key === ' ')) {
      // Held down: it would open the list and close it in turns.
      event.preventDefault();
      return;
    }

    if (this.open()) {
      this._openTriggerKeyed(event);
      return;
    }
    const start = this._startFor(event);
    if (start === null) {
      return;
    }
    event.preventDefault();
    if (this._mayOpen()) {
      this._start = start;
      this.popup.press(this._trigger);
    }
  }

  /** Keys for the whole popup, and for the list while the focus is on the popup itself. */
  protected contentKeyed(event: KeyboardEvent): void {
    if (event.altKey && event.key === 'ArrowUp') {
      event.preventDefault();
      this.popup.hide();
      return;
    }
    if (event.target === event.currentTarget) {
      this._list()?.keyed(event);
    }
  }

  protected pick(index: number): void {
    this._toggleRow(this.shownRows()[index]);
  }

  protected clear(): void {
    if (!this.canClear()) {
      return;
    }
    // First, as the button disappears with the choice.
    this.popup.hide();
    this.focus({ preventScroll: true });
    this.value.set([]);
  }

  /** The multi-select's own label takes no focus from it, or its error would flash while pressed. */
  protected labelPressed(event: Event): void {
    if (this._isOwnLabel(event)) {
      event.preventDefault();
    }
  }

  /** A click on the label focuses the field, as a native select's does, and doesn't open it. */
  protected clicked(event: Event): void {
    if (this._isOwnLabel(event)) {
      event.preventDefault();
      this.focus({ preventScroll: true });
    }
    this.popup.clicked(event);
  }

  protected enter(event: FocusEvent): void {
    if (!this._focusInside) {
      this._focusInside = true;
      // Heard now, as part of the field's description.
      this._heardError = this.errorText();
    }

    // Tab went on from the list to the clear button, which is on the field: out of the popup.
    const target = event.target instanceof Node ? event.target : null;
    const isInPopup = this._popupBox().nativeElement.contains(target);
    if (this.isOpen() && !isInPopup && target !== this._triggerRef().nativeElement) {
      this.popup.dismiss('focus-out');
    }
  }

  /** Touched once focus leaves the whole control, not when it moves between its parts. */
  protected leave(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && this._elementRef.nativeElement.contains(next)) {
      return;
    }
    this._left();
  }

  // #endregion Template methods

  // #region Private methods

  private readonly _isSelected = (option: T): boolean => {
    const row = rowOf({ option: option, keys: this._keys() });
    return this._chosen().some((chosen) => this._isRowOf({ chosen: chosen, row: row }));
  };

  private readonly _toggle = (option: T): void => {
    const row = rowOf({ option: option, keys: this._keys() });
    if (!this.blocked() && !row.disabled) {
      this._toggleRow(row);
    }
  };

  private readonly _close = (): void => {
    this.popup.hide();
  };

  /** Chooses an option, after the others and up to the limit, or takes it back. The list stays open. */
  private _toggleRow(row: SelectRow<T>): void {
    const chosen = this._chosen();
    const others = chosen.filter((each) => !this._isRowOf({ chosen: each, row: row }));
    const isTakenBack = others.length < chosen.length;
    if (!isTakenBack && this.full()) {
      return;
    }
    const next = isTakenBack ? others : [...chosen, { value: row.value, row: row }];

    // Which options they are, also when another one has the same value.
    this._chosen.set(next);
    this.value.set(next.map(({ value }) => value as KawaiSelectOptionValue<T, K>));
  }

  /** The option of a chosen value; `last` is what it was before, if it was there. */
  private _rowFor(params: {
    value: unknown;
    last: Chosen<T> | null;
    listed: RowLookup<T>;
    known: RowLookup<T>;
    taken: ReadonlySet<unknown>;
  }): SelectRow<T> | null {
    const { value, last, listed, known, taken } = params;

    const wanted = { value: value, id: last?.row?.id ?? this._idOfValue(value), taken: taken };
    const found = listed.find(wanted) ?? known.find(wanted);
    if (found) {
      return found;
    }
    // Read again, as its text may follow the app's language.
    const remembered = last?.row ? rowOf({ option: last.row.option, keys: this._keys() }) : null;
    const own = this._rowOfValue(value);
    // A new object for the same option is newer than what is remembered.
    return last?.value === value ? (remembered ?? own) : (own ?? remembered);
  }

  private _isRowOf(params: { chosen: Chosen<T>; row: SelectRow<T> }): boolean {
    const { chosen, row } = params;

    const id = chosen.row?.id ?? this._idOfValue(chosen.value);
    const lookup = new RowLookup<T>({ rows: [row], compare: this._compareValue() });
    return lookup.find({ value: chosen.value, id: id }) !== null;
  }

  /** The chosen ones by what tells their values apart. */
  private _lookupOf(chosen: readonly Chosen<T>[]): ValueLookup<Chosen<T>> {
    return new ValueLookup<Chosen<T>>({
      entries: chosen,
      keyOf: ({ value }) => this._keyOf(value),
      compare: this._valuesHaveIds() ? 'content' : this._compareValue(),
    });
  }

  /** What tells a value apart: the id of a whole option, else the value. */
  private _keyOf(value: unknown): unknown {
    return this._idOfValue(value) ?? value;
  }

  /** Whether a value is a whole option that carries its id. */
  private _valuesHaveIds(): boolean {
    return this.optionId() !== undefined && this.optionValue() === undefined;
  }

  private _idOfValue(value: unknown): unknown {
    const key = this.optionId();
    if (key === undefined || !this._valuesHaveIds() || value === null || value === undefined) {
      return undefined;
    }
    return readKey({ option: value as T, key: key });
  }

  /** A value that is a whole option is its own row, wherever it came from. */
  private _rowOfValue(value: unknown): SelectRow<T> | null {
    if (this.optionValue() !== undefined || value === null || value === undefined) {
      return null;
    }
    const row = rowOf({ option: value as T, keys: this._keys() });
    return row.label ? row : null;
  }

  /** Also asks the button itself: a `<fieldset disabled>` around it disables it too. */
  private _mayOpen(): boolean {
    return this.opens() && !this._triggerRef().nativeElement.matches(':disabled');
  }

  /** Where a key on the closed field opens the list; `null` for one that doesn't. */
  private _startFor(event: KeyboardEvent): Start | null {
    if (isTyping({ event: event, typeahead: this.typeahead })) {
      const found = findByText({
        rows: this.shownRows(),
        text: this.typeahead.add(event.key),
        active: this._firstPlace(),
      });
      return found === -1 ? 'chosen' : found;
    }
    if (event.ctrlKey || event.metaKey) {
      return null;
    }

    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp':
        return 'chosen';
      case 'Home':
        return event.altKey ? null : 0;
      case 'End':
        return event.altKey ? null : Infinity;
      default:
        return null;
    }
  }

  /** The focus is back on the field while the list is open (Shift+Tab out of it). */
  private _openTriggerKeyed(event: KeyboardEvent): void {
    if (event.altKey && event.key === 'ArrowUp') {
      event.preventDefault();
      this.popup.hide();
      return;
    }
    if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
      event.preventDefault();
      this._list()?.current()?.focus({ preventScroll: true });
    }
  }

  /** Brings the list to where it starts. Returns what gets the focus when it opens. */
  private _firstFocus(): HTMLElement {
    const start = this._start;
    this._start = 'chosen';

    const content = this._content().nativeElement;
    if (this.contentTemplate()) {
      return firstTabStop(content) ?? content;
    }
    return this._list()?.start(start === 'chosen' ? this._firstPlace() : start) ?? content;
  }

  /**
   * With no options the focus is on the popup itself; it goes to the options once they come, and
   * back when they go. Focus anywhere else, on a control in the header say, stays, and so does one
   * on the popup from a press on an empty part of it: more options must not scroll the list.
   */
  private _keepFocus(params: { hadOptions: boolean }): void {
    const content = this._content().nativeElement;
    const focused = focusedElement(content);

    if (focused === content && !params.hadOptions) {
      this._list()?.start(this._firstPlace())?.focus({ preventScroll: true });
      return;
    }
    if (focused === null && this._focusInside) {
      (this._list()?.current() ?? content).focus({ preventScroll: true });
    }
  }

  private _left(): void {
    this._focusInside = false;
    this._newError.set('');
    this.typeahead.clear();
    this.touch.emit();
  }

  private _isOwnLabel(event: Event): boolean {
    const label = event.target instanceof Element ? event.target.closest('label') : null;
    return label !== null && label.htmlFor === this.triggerId;
  }

  private _warnInDevMode(): void {
    if (isDevMode()) {
      const name = (): string => `kawai-multi-select "${this.labelOptions().text}"`;

      effect(() => {
        if (!this.labelOptions().text) {
          console.warn(
            'kawai-multi-select: `label` has no text, so the field has no accessible name.',
          );
        }
      });
      effect(() => {
        const rows = this._rows();
        const keys = { optionValue: this.optionValue(), optionId: this.optionId() };
        if (rows.length === 0) {
          return;
        }
        if (rows.some(({ label }) => !label)) {
          console.warn(
            `${untracked(name)}: an option has no text. Say which key it is with \`optionLabel\`, or ` +
              'give a function.',
          );
        }
        for (const [input, key] of Object.entries(keys)) {
          const isMissing =
            key !== undefined &&
            rows.every(({ option }) => readKey({ option: option, key: key }) === undefined);
          if (isMissing) {
            console.warn(`${untracked(name)}: no option has what \`${input}\` reads.`);
          }
        }
      });
      effect(() => {
        const rows = this._rows().slice(0, CHECKED_FOR_TWINS);
        if (this.optionId() !== undefined) {
          return;
        }
        const lookup = new RowLookup<T>({ rows: rows, compare: this._compareValue() });
        const hasTwins = rows.some(
          (row) => lookup.find({ value: row.value, id: undefined }) !== row,
        );
        if (hasTwins) {
          console.warn(
            `${untracked(name)}: two options count as the same one, so only the first is ever marked. ` +
              'Say what tells them apart with `optionId`.',
          );
        }
      });
      effect(() => {
        const isKnown = this._chosen().every(({ row }) => row !== null);
        if (isKnown || this.loading() || this._unknownValueMode() !== 'value') {
          return;
        }
        console.warn(
          `${untracked(name)}: no option is known for one of its values, so the value itself ` +
            'shows. Hand its option over in `knownOptions`, or set `unknownValue="placeholder"`.',
        );
      });
      effect(() => {
        if (!this.invalidShown() || this.errorText() || this.ariaDescribedby()) {
          return;
        }
        console.warn(
          `${untracked(name)}: it is shown as invalid with no text saying why. Bind \`error\`, give ` +
            'the Signal Forms error a `message`, or link your own text with `aria-describedby`.',
        );
      });
      warnAboutHostAria({
        host: this._elementRef.nativeElement,
        selector: 'kawai-multi-select',
        inputs: ['aria-describedby'],
        target: 'field',
      });
    }
  }

  // #endregion Private methods
}
