import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  ElementRef,
  Injector,
  OnChanges,
  Signal,
  SimpleChanges,
  TemplateRef,
  afterNextRender,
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
  untracked,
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
import {
  CheckboxHostStyle,
  HOST_CHECKBOX_STYLE,
  checkboxStyleFrom,
} from '../../shared/checkbox/checkbox-host';
import type { KawaiDisabledStyle } from '../../shared/disabled/disabled.model';
import { FieldBoxComponent } from '../../shared/field/field-box.component';
import { FieldCounter, isCounterShown } from '../../shared/field/field.util';
import type { KawaiHaptics } from '../../shared/haptics/haptics.model';
import type { KawaiAppLookName, KawaiLook } from '../../shared/look/look.model';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import {
  KawaiPopupPositionOptions,
  KawaiPopupRender,
  KawaiPopupSide,
} from '../../shared/popup/popup.model';
import { SelectFieldController } from '../../shared/select/select-field.controller';
import { SelectFitDirective } from '../../shared/select/select-fit.directive';
import { SelectLimitTooltipDirective } from '../../shared/select/select-limit-tooltip.directive';
import { SelectListComponent } from '../../shared/select/select-list.component';
import { RowLookup, ValueLookup } from '../../shared/select/select-lookup';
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
} from '../../shared/select/select.model';
import type { SelectRow } from '../../shared/select/select.util';
import { resolveStringsChain } from '../../shared/strings/strings.util';
import { KawaiCheckboxComponent } from '../checkbox/checkbox.component';
import { KawaiMultiSelectValueDirective } from './multi-select-templates.directive';
import { KAWAI_MULTI_SELECT_DEFAULTS } from './multi-select.constant';
import {
  KawaiMultiSelectClearButton,
  KawaiMultiSelectClearScope,
  KawaiMultiSelectCounter,
  KawaiMultiSelectDefaultsConfig,
  KawaiMultiSelectMaxLengthBehavior,
  KawaiMultiSelectSelectAll,
  KawaiMultiSelectSelectAllOverflow,
  KawaiMultiSelectSize,
  KawaiMultiSelectSizeOptions,
  KawaiMultiSelectStrings,
  KawaiMultiSelectValueContext,
  KawaiMultiSelectValueOrder,
  KawaiMultiSelectVariant,
  KawaiMultiSelectVariantValues,
} from './multi-select.model';

/** Stand for how many are chosen, and for `maxLength`, in `strings`. */
const COUNT_PLACEHOLDER = '{count}';
const MAX_PLACEHOLDER = '{max}';

/** One of the chosen: its value, and its option as last seen; `null` for one never seen. */
interface Chosen<T> {
  value: unknown;
  row: SelectRow<T> | null;
}

/** What tells one of the chosen from the others. */
interface ChosenKey {
  value: unknown;
  /** `null` without one. */
  id: unknown;
}

/**
 * The colors each multi-select gives its "select all", for the provider below: a member of the class
 * would be public API.
 */
const selectAllStyles = new WeakMap<object, Signal<CheckboxHostStyle>>();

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
 * shows the chosen texts with commas between them, on one line, and once they don't fit how many
 * there are, with the texts in a tooltip. `maxLength` limits how many can be chosen, `selectAll` puts
 * a checkbox for all of them over the list, and `[multiple]="false"` turns it to at most one.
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
 * and typing move, Enter and Space choose an option or take it back, Ctrl+A all of them (with
 * `selectAll`), and Escape and Tab close it.
 *
 * Slots, each an `ng-template`: `kawaiMultiSelectValue` draws the choice, and the select's own do the
 * rest: `kawaiSelectOption` an option, `kawaiSelectIndicator` the arrow, `kawaiSelectPrefix` and
 * `kawaiSelectSuffix` sit in the field, `kawaiSelectHeader` and `kawaiSelectFooter` around the list,
 * `kawaiSelectEmpty` in an empty one, `kawaiSelectLoading` while more options are on their way, and
 * `kawaiSelectContent` replaces the whole popup.
 * Configuration left out comes from `provideKawaiDefaults()` levels, then
 * `KAWAI_MULTI_SELECT_DEFAULTS`.
 */
@Component({
  selector: 'kawai-multi-select',
  styleUrl: './multi-select.component.scss',
  templateUrl: './multi-select.component.html',
  imports: [
    FieldBoxComponent,
    KawaiCheckboxComponent,
    KawaiLabelDirective,
    KawaiTooltipDirective,
    NgTemplateOutlet,
    SelectFitDirective,
    SelectLimitTooltipDirective,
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
      provide: HOST_STYLING,
      useFactory: (): HostStyling => inject(KawaiMultiSelectComponent),
    },
    {
      provide: HOST_CHECKBOX_STYLE,
      useFactory: (): Signal<CheckboxHostStyle> | undefined =>
        selectAllStyles.get(inject(KawaiMultiSelectComponent)),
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
    '[class.border-text]': 'field.hasBorderText() || mayCount()',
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
export class KawaiMultiSelectComponent<
  T,
  K extends KawaiSelectOptionKey<T, unknown> = never,
  Look extends KawaiLook = KawaiAppLookName,
> implements OnChanges {
  private readonly _injector = inject(Injector);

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
   * reached. "Select all" leaves them alone, and the clear button does unless `clearScope` says
   * `all`.
   */
  readonly optionDisabled = input<KawaiSelectOptionKey<T, boolean>>();
  /**
   * Options that may be chosen but aren't in `options`, such as the saved ones of a list searched
   * on a server. Only their text is used; they never show in the list.
   */
  readonly knownOptions = input<readonly T[]>([]);
  /**
   * The chosen values, in the order they were chosen (or see `valueOrder`); empty for none. Two-way:
   * `[(value)]`. Choosing, taking back and clearing emit `valueChange` with a new array; a value set
   * from outside (a binding or a form) doesn't. A one-way `[value]` with no handler doesn't hold what
   * is shown.
   */
  readonly value = model<readonly KawaiSelectOptionValue<T, K>[]>([]);
  /**
   * Whether the list is open. `[(open)]` keeps a parent's signal in step: to load the options on
   * first open, say. A bound `[open]` decides, as on the dropdown. A disabled multi-select doesn't
   * open.
   */
  readonly open = model<boolean>(false);
  /**
   * When two values are the same one, without an `optionId`: `content` (default), `reference`, or
   * your own function. See {@link KawaiSelectCompare}.
   */
  readonly compare = input<KawaiSelectCompare>();
  /**
   * What shows for a chosen value no option is known for: the `value` itself (default), or nothing
   * beside the texts of the others, and the `placeholder` with no others. An object can't show as
   * itself: with only such ones the field says how many are chosen. Only matters with `optionValue`:
   * without it a value is an option, and shows as one.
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
   * `false`: at most one can be chosen, for a field that is sometimes for one, sometimes for
   * several. The value stays an array. Choosing another takes the old one's place, `maxLength` and
   * "select all" mean nothing, and the options have a check at the end instead of checkboxes. The
   * list stays open: call `hide()` on `valueChange` to close it. If several are chosen when it turns
   * `false`, the value is cut to its first at once, and `valueChange` emits that. Default `true`. Set
   * on the instance only. For a field that is always for one, use the select.
   */
  readonly multiple = input<boolean, unknown>(true, { transform: booleanAttribute });
  /**
   * Only with `[multiple]="false"`: choosing the chosen option again takes it back. Default `false`:
   * it does nothing. With several an option is always taken back like that. Set on the instance only.
   */
  readonly deselectable = input<boolean, unknown>(false, { transform: booleanAttribute });
  /** Where a new choice goes: the end of the value (`chosen`, default), or where the list has it. */
  readonly valueOrder = input<KawaiMultiSelectValueOrder>();
  /**
   * The most that can be chosen; no limit when left out. At the limit the other options are disabled
   * until one is taken back, unless `maxLengthBehavior` says otherwise; values set from outside are
   * never cut. A `counter` in the border says how many are chosen, and a tooltip on the others why
   * they can't be (`limitTooltip`). Signal Forms sets it from the schema's `maxLength()`, so don't
   * bind it next to `[formField]`; other apps bind `[maxLength]`. It can't block a form: that takes
   * the form's own rule.
   */
  readonly maxLength = input<number | undefined>();
  /**
   * At `maxLength`: `stop` (default) disables the other options, `allow` lets more be chosen, and a
   * form's rule then says the value is invalid.
   */
  readonly maxLengthBehavior = input<KawaiMultiSelectMaxLengthBehavior>();
  /**
   * With a `maxLength`, when the counter (`2/3`) appears: once this many are chosen
   * (`[counter]="2"`), or this share of the limit (`counter="75%"`), and always over the limit. `0`
   * (default) shows it from the start, `null` never.
   */
  readonly counter = input<KawaiMultiSelectCounter | null>();
  /**
   * A tooltip that says why an option can't be chosen at `maxLength` (`strings.limit`), when the mouse
   * or the keyboard is on it, or when it is pressed. Default `true`. Screen readers hear it with each
   * of those options either way.
   */
  readonly limitTooltip = input<boolean | undefined, unknown>(undefined, {
    transform: optionalBooleanAttribute,
  });
  /**
   * A checkbox over the list that chooses every option, or takes them back: a dash in it says that
   * only some are chosen. Ctrl+A (or ⌘A) in the list presses it. Disabled options are left alone,
   * and so are choices that aren't in the list. `true` is `shown`; default `false`. See
   * {@link KawaiMultiSelectSelectAll}. For buttons of your own: `chooseAll()`, `chooseNone()`,
   * `toggleAll()`, `allChosen` and `canToggleAll`.
   */
  readonly selectAll = input<boolean | KawaiMultiSelectSelectAll | undefined, unknown>(undefined, {
    transform: (value: unknown): boolean | KawaiMultiSelectSelectAll | undefined =>
      value === 'shown' || value === 'all' || value === 'both'
        ? value
        : optionalBooleanAttribute(value),
  });
  /**
   * "Select all" with more options than `maxLength` has room for: `fill` (default) chooses the first
   * ones up to the limit, and pressed again takes them back; `disable` turns the checkbox off. With
   * `maxLengthBehavior="allow"` it always chooses all.
   */
  readonly selectAllOverflow = input<KawaiMultiSelectSelectAllOverflow>();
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
   * At least one must be chosen: the label shows its `requiredMark` (`*`), and screen readers say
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
   * Whether a read-only multi-select opens its list, for looking only: `never` (default), with the
   * `chosen` options, which may not all fit in the field, or with `all`.
   */
  readonly readonlyOpen = input<KawaiSelectReadonlyOpen>();
  /**
   * How the chosen options are marked in the list: `checkbox` (default) at the start, `check` at the
   * end (the default with `[multiple]="false"`), or `none`.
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
   * What the clear button takes back: every choice whose option isn't disabled (`enabled`, default),
   * or `all`. A saved choice whose option was disabled later can then only be taken back with `all`.
   */
  readonly clearScope = input<KawaiMultiSelectClearScope>();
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
   * The text the multi-select writes itself, for translation ({@link KawaiMultiSelectStrings}):
   * `placeholder` (default `Choose…`), `clear`, the clear button's name (`Clear {label}`), `loading`
   * (`Loading`), `empty` (`Nothing to choose from`), `selected`, the field once the texts don't fit
   * (`{count} selected`), `separator` between the texts (`, `), `counter`, heard for the counter
   * (`{count} of {max} selected`), `limit`, why no more can be chosen (`You have already selected
   * {count} of {max}`), `selectAll`, the checkbox over the list (`Select all`), `selectAllLimit`, why
   * it is off (`No more than {max}`), and `readonly`, heard with a read-only field (`Read only`).
   * `{label}` is the label text.
   */
  readonly strings = input<KawaiDeepPartial<KawaiMultiSelectStrings>>();
  /** Native `aria-describedby`: ids of the app's own texts, read after the error and hint. */
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' });
  /**
   * What the multi-select is made of: `plain`, `raised`, `glass` or a look of the app's own,
   * defined under `looks` in `provideKawaiDefaults()`. Default `plain`. See
   * {@link KawaiLookRegistry}.
   */
  readonly look = input<Look>();
  /**
   * The colors: a variant its look has. Default `primary`. See
   * {@link KawaiMultiSelectVariantRegistry}.
   */
  readonly variant = input<KawaiMultiSelectVariant<Look>>();
  /**
   * A name from `multiSelect.sizes` in `provideKawaiDefaults()`: `sm`, `md` (default) or `lg` built
   * in. See {@link KawaiMultiSelectSizeRegistry}.
   */
  readonly size = input<KawaiMultiSelectSize>();
  /**
   * What fades while it is disabled: `control` (default), or `all`, the label too. Beats
   * `multiSelect.disabledStyle` and the shared `disabledStyle` key in `provideKawaiDefaults()`. See
   * {@link KawaiDisabledStyle}.
   */
  readonly disabledStyle = input<KawaiDisabledStyle>();
  /**
   * How much the multi-select moves: `none`, `subtle` (default: the list fades, the arrow turns) or
   * `expressive`, where the list also grows from the field, a disabled option shakes when it is
   * pressed, "Loading" breathes, and the checkboxes fade when `multiple` changes. Beats
   * `multiSelect.motion` and the shared `motion` key in `provideKawaiDefaults()`. See
   * {@link KawaiMotion}.
   */
  readonly motion = input<KawaiMotion>();
  /**
   * What the user feels on a phone when they change the choice: `false` (default), `true` for the
   * browser's vibration, or your own. Plays `select` and `deselect`, once for "select all" and the
   * clear button; nothing for opening the list, or for `chooseAll()`, `chooseNone()` and
   * `toggleAll()`. Beats `multiSelect.haptics` and the shared `haptics` key in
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
  protected readonly valueTemplate = contentChild<KawaiMultiSelectValueDirective<T>>(
    KawaiMultiSelectValueDirective,
  );
  /** The select's slot, which has no effect here: only for a warning. */
  private readonly _singleValueTemplate =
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

  private readonly _textsFit = viewChild<SelectFitDirective>(SelectFitDirective);
  private readonly _allRef = viewChild<KawaiCheckboxComponent, ElementRef<HTMLElement>>(
    KawaiCheckboxComponent,
    { read: ElementRef },
  );

  // #endregion Queries

  // #region Derived state

  /** The variant's colors and the size's lengths, as private properties on the host. */
  protected readonly styling = injectKawaiStyling<
    KawaiMultiSelectVariantValues,
    KawaiMultiSelectSizeOptions
  >({
    component: 'multi-select',
    key: 'multiSelect',
    look: this.look,
    variant: this.variant,
    size: this.size,
    motion: this.motion,
    disabledStyle: this.disabledStyle,
    defaults: KAWAI_MULTI_SELECT_DEFAULTS,
  });
  /** Plays the haptic of a user's action; see {@link injectKawaiHaptics}. */
  private readonly _playHaptic = injectKawaiHaptics({
    key: (level) => level.multiSelect,
    haptics: this.haptics,
    defaults: KAWAI_MULTI_SELECT_DEFAULTS,
  });
  protected readonly optionMarkValue = computed<KawaiSelectOptionMark>(() =>
    this.field.resolve({
      own: (config) => config.optionMark,
      input: this.optionMark(),
      // Checkboxes promise several.
      fallback: this.multiple() ? KAWAI_MULTI_SELECT_DEFAULTS.optionMark : 'check',
    }),
  );
  private readonly _clearScopeValue = computed<KawaiMultiSelectClearScope>(() =>
    this.field.resolve({
      own: (config) => config.clearScope,
      input: this.clearScope(),
      fallback: KAWAI_MULTI_SELECT_DEFAULTS.clearScope,
    }),
  );
  private readonly _valueOrderValue = computed<KawaiMultiSelectValueOrder>(() =>
    this.field.resolve({
      own: (config) => config.valueOrder,
      input: this.valueOrder(),
      fallback: KAWAI_MULTI_SELECT_DEFAULTS.valueOrder,
    }),
  );
  private readonly _maxLengthBehaviorValue = computed<KawaiMultiSelectMaxLengthBehavior>(() =>
    this.field.resolve({
      own: (config) => config.maxLengthBehavior,
      input: this.maxLengthBehavior(),
      fallback: KAWAI_MULTI_SELECT_DEFAULTS.maxLengthBehavior,
    }),
  );
  private readonly _counterValue = computed<KawaiMultiSelectCounter | null>(() =>
    this.field.resolve<KawaiMultiSelectCounter | null>({
      own: (config) => config.counter,
      input: this.counter(),
      fallback: KAWAI_MULTI_SELECT_DEFAULTS.counter,
    }),
  );
  protected readonly limitTooltipValue = computed<boolean>(() =>
    this.field.resolve({
      own: (config) => config.limitTooltip,
      input: this.limitTooltip(),
      fallback: KAWAI_MULTI_SELECT_DEFAULTS.limitTooltip,
    }),
  );
  private readonly _selectAllValue = computed<boolean | KawaiMultiSelectSelectAll>(() =>
    this.field.resolve<boolean | KawaiMultiSelectSelectAll>({
      own: (config) => config.selectAll,
      input: this.selectAll(),
      fallback: KAWAI_MULTI_SELECT_DEFAULTS.selectAll,
    }),
  );
  private readonly _selectAllOverflowValue = computed<KawaiMultiSelectSelectAllOverflow>(() =>
    this.field.resolve({
      own: (config) => config.selectAllOverflow,
      input: this.selectAllOverflow(),
      fallback: KAWAI_MULTI_SELECT_DEFAULTS.selectAllOverflow,
    }),
  );
  protected readonly stringsValue = computed<KawaiMultiSelectStrings>(() =>
    resolveStringsChain({
      levels: this._defaultLevels(),
      component: 'multiSelect',
      own: (level) => level.multiSelect?.strings,
      input: this.strings(),
      defaults: KAWAI_MULTI_SELECT_DEFAULTS.strings,
    }),
  );

  /** Reactive forms and `ngModel` write `null` for nothing (`reset()`), whatever the type says. */
  private readonly _values = computed<readonly unknown[]>(() => {
    const value: unknown = this.value();
    return Array.isArray(value) ? value : [];
  });

  private readonly _listed = computed<RowLookup<T>>(
    () => new RowLookup<T>({ rows: this.field.rows(), compare: this.field.compare() }),
  );
  private readonly _known = computed<RowLookup<T>>(
    () => new RowLookup<T>({ rows: this.field.knownRows(), compare: this.field.compare() }),
  );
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
  private readonly _chosenRows = computed<readonly SelectRow<T>[]>(() =>
    this._chosen().flatMap(({ row }) => (row ? [row] : [])),
  );
  /** The options in the list, to find a chosen one's place by. Not made anew on each choice. */
  private readonly _shown = computed<{
    lookup: RowLookup<T>;
    places: ReadonlyMap<SelectRow<T>, number>;
  }>(() => {
    const rows = this.field.shownRows();
    return {
      lookup: new RowLookup<T>({ rows: rows, compare: this.field.compare() }),
      places: new Map<SelectRow<T>, number>(rows.map((row, index) => [row, index])),
    };
  });
  /** The places of the chosen options in the list. */
  protected readonly selectedPlaces = computed<ReadonlySet<number>>(() => {
    const places = this._chosen().map((chosen) => this._placeOf(chosen));
    return new Set<number>(places.filter((place) => place !== null));
  });
  /** What is chosen, to find an option in: by its id where that is known, else by its value. */
  private readonly _chosenLookups = computed<{
    byId: ValueLookup<ChosenKey>;
    byValue: ValueLookup<ChosenKey>;
  }>(() => {
    const keys = this._chosen().map(({ value, row }) => ({
      value: value,
      id: row?.id ?? this.field.idOfValue(value) ?? null,
    }));

    return {
      byId: new ValueLookup<ChosenKey>({
        entries: keys.filter(({ id }) => id !== null),
        keyOf: ({ id }): unknown => id,
        compare: 'content',
      }),
      byValue: new ValueLookup<ChosenKey>({
        entries: keys.filter(({ id }) => id === null),
        keyOf: ({ value }): unknown => value,
        compare: this.field.compare(),
      }),
    };
  });
  /** Where the list opens: the first chosen option in it; `-1` for none. */
  private readonly _firstPlace = computed<number>(() => {
    const places = this.selectedPlaces();
    return this.field.shownRows().findIndex((_row, index) => places.has(index));
  });
  /** How many more may be chosen. */
  private readonly _room = computed<number>(() => {
    const limit = this.maxLength();
    return limit === undefined || this._maxLengthBehaviorValue() === 'allow'
      ? Infinity
      : Math.max(limit - this._chosen().length, 0);
  });
  /** The limit is reached: no more can be chosen. */
  protected readonly full = computed<boolean>(
    () => !this.field.blocked() && this.multiple() && this._room() === 0,
  );
  /** The options that could be chosen but for the limit. */
  protected readonly limitedPlaces = computed<ReadonlySet<number>>(() => {
    if (!this.full()) {
      return new Set<number>();
    }
    const places = this.selectedPlaces();
    const limited = this.field
      .shownRows()
      .flatMap((row, index) => (row.disabled || places.has(index) ? [] : [index]));
    return new Set<number>(limited);
  });
  /** Why those can't be chosen. */
  protected readonly limitText = computed<string>(() => this._counted(this.stringsValue().limit));

  /** Whether the counter shows, now or with more chosen: its space is there from the start. */
  protected readonly mayCount = computed<boolean>(
    () => this.multiple() && this.maxLength() !== undefined && this._counterValue() !== null,
  );
  protected readonly shownCounter = computed<FieldCounter | null>(() => {
    const count = this._chosen().length;
    const max = this.maxLength();
    if (
      !this.multiple() ||
      !isCounterShown({ count: count, max: max, start: this._counterValue() })
    ) {
      return null;
    }
    return {
      count: count,
      max: max ?? 0,
      id: `${this.field.triggerId}-counter`,
      text: this._counted(this.stringsValue().counter),
    };
  });

  /** The options "select all" acts on: not disabled, and one of those that count as the same one. */
  private readonly _choosableRows = computed<readonly SelectRow<T>[]>(() => {
    const { lookup } = this._shown();
    return this.field
      .shownRows()
      .filter((row) => !row.disabled && lookup.find({ value: row.value, id: row.id }) === row);
  });
  private readonly _missingRows = computed<readonly SelectRow<T>[]>(() =>
    this._choosableRows().filter((row) => !this._isChosen(row)),
  );
  /**
   * Whether every one of `options` is chosen, a disabled one too; `mixed` for only some of them. For
   * a "select all" of your own.
   */
  readonly allChosen = computed<boolean | 'mixed'>(() => {
    // Not the shown ones: a read-only list may hold only what is chosen.
    const rows = this.field.rows();
    const count = rows.filter((row) => this._isChosen(row)).length;
    return count > 0 && (count === rows.length || 'mixed');
  });
  /**
   * Whether `toggleAll()` would change anything: not while disabled or read-only, without options
   * that can be chosen, or where `selectAllOverflow` is `disable` and not all of them fit.
   */
  readonly canToggleAll = computed<boolean>(() => {
    if (this.field.blocked() || !this.multiple() || this._isAllOverLimit()) {
      return false;
    }
    const missing = this._missingRows().length;
    return (missing > 0 && this._room() > 0) || missing < this._choosableRows().length;
  });
  /** "Select all" is there: over the library's own list, while it can change something. */
  protected readonly hasSelectAll = computed<boolean>(
    () =>
      this._selectAllValue() !== false &&
      this.multiple() &&
      !this.field.blocked() &&
      !this.contentTemplate(),
  );
  /** Too many for `maxLength`, with `selectAllOverflow: 'disable'`. */
  private readonly _isAllOverLimit = computed<boolean>(
    () => this._selectAllOverflowValue() === 'disable' && this._missingRows().length > this._room(),
  );
  /**
   * The text that says why "select all" is off; `null` when the limit isn't why. It also is when
   * choices that can't be taken back here (not in the list, or disabled) leave no room.
   */
  protected readonly allLimitId = computed<string | null>(() =>
    !this.canToggleAll() && this._missingRows().length > this._room()
      ? `${this.field.listId}-all-limit`
      : null,
  );
  protected readonly allLimitText = computed<string>(() =>
    this._counted(this.stringsValue().selectAllLimit),
  );
  /** Every option that can be chosen is. */
  private readonly _isAllTaken = computed<boolean>(
    () => this._choosableRows().length > 0 && this._missingRows().length === 0,
  );
  /**
   * What "select all" shows under its dash. The checkbox turns itself over when pressed, so this
   * follows it, and then says again what is so.
   */
  protected readonly allBox = linkedSignal<boolean>(() => this._isAllTaken());

  /** A `listbox` may hold only options, so with anything else in it the popup is a dialog. */
  protected readonly isDialog = computed<boolean>(
    () => !!this.contentTemplate() || !!this.header() || !!this.footer() || this.hasSelectAll(),
  );

  /** The field, its popup, keyboard and focus: what both selects share. */
  protected readonly field: SelectFieldController<T, KawaiMultiSelectDefaultsConfig> =
    new SelectFieldController<T, KawaiMultiSelectDefaultsConfig>({
      component: this,
      name: 'kawai-multi-select',
      id: nextId++,
      own: (level) => level.multiSelect,
      defaults: KAWAI_MULTI_SELECT_DEFAULTS,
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
        firstPlace: this._firstPlace,
        hasUnknown: computed<boolean>(() => this._chosen().some(({ row }) => row === null)),
      },
      isDialog: this.isDialog,
      listStatus: computed<string>(() => (this.full() ? this.limitText() : '')),
      describedAlsoBy: computed<string | null>(() => this.shownCounter()?.id ?? null),
    });

  /** The chosen texts, or what stands for one no option is known for. */
  private readonly _texts = computed<readonly string[]>(() =>
    this._chosen()
      .map(({ value, row }) => {
        if (row) {
          return row.label;
        }
        return this.field.unknownValue() === 'value' ? plainText(value) : '';
      })
      .filter(Boolean),
  );
  protected readonly allTexts = computed<string>(() =>
    this._texts().join(this.stringsValue().separator),
  );
  /**
   * The field says how many are chosen: their texts don't fit, or none of them has one. A single
   * text that doesn't fit is cut off instead, since "1 selected" would say less.
   */
  protected readonly counted = computed<boolean>(() => {
    const count = this._chosen().length;
    if (this._texts().length === 0) {
      return count > 0 && this.field.unknownValue() === 'value';
    }
    return count > 1 && this._textsFit()?.fits() === false;
  });
  /** What the field shows: the texts, or how many are chosen. Empty for the placeholder. */
  protected readonly valueText = computed<string>(() =>
    this.counted()
      ? this.stringsValue().selected.replaceAll(COUNT_PLACEHOLDER, String(this._chosen().length))
      : this.allTexts(),
  );
  /** `null` while the placeholder shows. */
  protected readonly valueContext = computed<KawaiMultiSelectValueContext<T> | null>(() => {
    const options = this._chosenRows().map(({ option }) => option);
    if (options.length === 0 && !this.valueText()) {
      return null;
    }
    return {
      $implicit: options,
      options: options,
      values: this._chosen().map(({ value }) => value),
      text: this.allTexts(),
    };
  });
  /** `kawaiMultiSelectValue`, once there is an option for it to draw. */
  protected readonly drawnValue = computed<TemplateRef<unknown> | null>(() =>
    this._chosenRows().length > 0 ? (this.valueTemplate()?.template ?? null) : null,
  );
  protected readonly affixContext = computed<KawaiSelectAffixContext>(() => ({
    $implicit: this._values(),
    value: this._values(),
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
  /** What stays when the clear button is pressed. */
  private readonly _keptByClear = computed<readonly Chosen<T>[]>(() =>
    this._clearScopeValue() === 'all' ? [] : this._chosen().filter(({ row }) => row?.disabled),
  );
  protected readonly canClear = computed<boolean>(
    () => !this.field.blocked() && this._chosen().length > this._keptByClear().length,
  );
  /** The options as the list takes them: at the limit, only the chosen ones can be pressed. */
  protected readonly listRows = computed<readonly SelectRow<T>[]>(() => {
    const rows = this.field.shownRows();
    const limited = this.limitedPlaces();
    return limited.size === 0
      ? rows
      : rows.map((row, index) => (limited.has(index) ? { ...row, disabled: true } : row));
  });

  // #endregion Derived state

  // #region Lifecycle

  constructor() {
    // The value always fits the mode, also one set from outside.
    effect(() => {
      if (!this.multiple() && this._values().length > 1) {
        untracked(() => {
          this._setChosen(this._chosen().slice(0, 1));
        });
      }
    });

    selectAllStyles.set(
      this,
      computed<CheckboxHostStyle>(() =>
        checkboxStyleFrom({ component: 'multi-select', style: this.styling.style() }),
      ),
    );

    if (isDevMode()) {
      effect(() => {
        if (this._singleValueTemplate()) {
          console.warn(
            'kawai-multi-select: `kawaiSelectValue` draws the choice of a `kawai-select`, and has no ' +
              'effect here. Use `kawaiMultiSelectValue`, which gets a list of options.',
          );
        }
      });
    }
  }

  /** Keeps the value last bound from outside: from then on it decides (see `open`). */
  ngOnChanges(changes: SimpleChanges): void {
    if ('open' in changes) {
      this.field.bindOpen();
    }
  }

  // #endregion Lifecycle

  // #region Public methods

  /** Opens the list at the first chosen option and moves focus into it. Not while it is disabled. */
  show(): void {
    this.field.show();
  }

  /** Closes the list. Focus in it goes back to the field. */
  hide(): void {
    this.field.popup.hide();
  }

  /** Moves focus to the field: e.g. to the first invalid one after a failed submit. */
  focus(options?: FocusOptions): void {
    this.field.focus(options);
  }

  /**
   * Chooses every option in the list that isn't disabled, after what is chosen (or see
   * `valueOrder`): for a button of your own, in the popup or anywhere. Emits `valueChange` once. At
   * `maxLength` it does as `selectAllOverflow` says. Nothing while disabled or read-only, or with
   * `[multiple]="false"`.
   */
  chooseAll(): void {
    if (!this.canToggleAll()) {
      return;
    }
    const added = this._missingRows()
      .slice(0, this._room())
      .map((row) => ({ value: row.value, row: row }));
    if (added.length > 0) {
      this._setChosen(this._inOrder([...this._chosen(), ...added]));
    }
  }

  /**
   * Takes back every choice in the list whose option isn't disabled. Choices that aren't in the list
   * stay: set `value` to drop those too. Nothing while disabled or read-only.
   */
  chooseNone(): void {
    if (this.field.blocked()) {
      return;
    }
    const chosen = this._chosen();
    const rows = this.field.shownRows();
    const kept = chosen.filter((each) => {
      const place = this._placeOf(each);
      return place === null || rows[place].disabled;
    });
    if (kept.length < chosen.length) {
      this._setChosen(kept);
    }
  }

  /**
   * What pressing "select all" does: chooses all, or takes them back once there is nothing to add,
   * all being chosen or `maxLength` reached.
   */
  toggleAll(): void {
    if (!this.canToggleAll()) {
      return;
    }
    if (this._missingRows().length > 0 && this._room() > 0) {
      this.chooseAll();
    } else {
      this.chooseNone();
    }
  }

  // #endregion Public methods

  // #region Template methods

  protected pick(index: number): void {
    this._toggleRow(this.field.shownRows()[index]);
  }

  /** The "select all" checkbox was pressed, and shows `box` by itself now. */
  protected pressAll(box: boolean): void {
    const before = this._chosen().length;
    this.toggleAll();
    this.allBox.set(box);
    afterNextRender(
      () => {
        this.allBox.set(this._isAllTaken());
      },
      { injector: this._injector },
    );
    this._playChange(before);
  }

  /** Ctrl+A (⌘A) on the options presses "select all"; in a text field of the app's it is the text's. */
  protected popupKeyed(event: KeyboardEvent): void {
    const isCtrlA =
      event.key.toLowerCase() === 'a' &&
      (event.ctrlKey || event.metaKey) &&
      !event.altKey &&
      !event.shiftKey;
    if (!isCtrlA || !this.hasSelectAll() || !this._isOnList(event)) {
      this.field.contentKeyed(event);
      return;
    }

    event.preventDefault();
    if (!event.repeat) {
      const before = this._chosen().length;
      this.toggleAll();
      this._playChange(before);
    }
  }

  protected clear(): void {
    if (!this.canClear()) {
      return;
    }
    // First, as the button disappears with the choice.
    this.hide();
    this.focus({ preventScroll: true });
    this._setChosen(this._keptByClear());
    this._playHaptic('deselect');
  }

  // #endregion Template methods

  // #region Private methods

  private readonly _isSelected = (option: T): boolean => this._isChosen(this.field.rowOf(option));

  private readonly _toggle = (option: T): void => {
    const row = this.field.rowOf(option);
    if (!this.field.blocked() && !row.disabled) {
      this._toggleRow(row);
    }
  };

  private readonly _close = (): void => {
    this.hide();
  };

  private _isChosen(row: SelectRow<T>): boolean {
    const { byId, byValue } = this._chosenLookups();
    const { id, value } = row;

    const hasId = id !== undefined && id !== null;
    return (hasId && byId.find(id) !== null) || byValue.find(value) !== null;
  }

  /** A text with how many are chosen, and may be. */
  private _counted(text: string): string {
    return text
      .replaceAll(COUNT_PLACEHOLDER, String(this._chosen().length))
      .replaceAll(MAX_PLACEHOLDER, String(this.maxLength()));
  }

  /** Chooses an option, up to the limit, or takes it back. The list stays open. */
  private _toggleRow(row: SelectRow<T>): void {
    if (this._isChosen(row)) {
      if (this.multiple() || this.deselectable()) {
        this._takeBack(row);
        this._playHaptic('deselect');
      }
      return;
    }

    const added = { value: row.value, row: row };
    if (!this.multiple()) {
      this._setChosen([added]);
      this._playHaptic('select');
      return;
    }
    if (!this.full()) {
      this._setChosen(this._inOrder([...this._chosen(), added]));
      this._playHaptic('select');
    }
  }

  /** The haptic of "select all", given how many were chosen `before`: one for all of them. */
  private _playChange(before: number): void {
    const after = this._chosen().length;
    if (after !== before) {
      this._playHaptic(after > before ? 'select' : 'deselect');
    }
  }

  private _takeBack(row: SelectRow<T>): void {
    const lookup = new RowLookup<T>({ rows: [row], compare: this.field.compare() });
    const others = this._chosen().filter(({ value, row: known }) => {
      const id = known?.id ?? this.field.idOfValue(value);
      return lookup.find({ value: value, id: id }) === null;
    });
    this._setChosen(others);
  }

  /** Which options they are, also when another one has the same value; then the value. */
  private _setChosen(chosen: readonly Chosen<T>[]): void {
    this._chosen.set(chosen);
    this.value.set(chosen.map(({ value }) => value as KawaiSelectOptionValue<T, K>));
  }

  /** `valueOrder`, for a value the user just added to. */
  private _inOrder(chosen: readonly Chosen<T>[]): readonly Chosen<T>[] {
    if (this._valueOrderValue() === 'chosen') {
      return chosen;
    }
    const last = this.field.shownRows().length;
    return chosen
      .map((each) => ({ each: each, place: this._placeOf(each) ?? last }))
      .sort((first, second) => first.place - second.place)
      .map(({ each }) => each);
  }

  /** The place of a chosen option in the list; `null` for one that isn't in it. */
  private _placeOf(chosen: Chosen<T>): number | null {
    const { lookup, places } = this._shown();
    const { value, row } = chosen;

    const found = lookup.find({ value: value, id: row?.id ?? this.field.idOfValue(value) });
    return found ? (places.get(found) ?? null) : null;
  }

  /** A key on an option, on the popup itself, or on "select all". */
  private _isOnList(event: KeyboardEvent): boolean {
    const target = event.target instanceof Element ? event.target : null;
    return (
      target === event.currentTarget ||
      !!this._listRef()?.nativeElement.contains(target) ||
      !!this._allRef()?.nativeElement.contains(target)
    );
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

    const id = last?.row?.id ?? this.field.idOfValue(value);
    const wanted = { value: value, id: id, taken: taken };
    const found = listed.find(wanted) ?? known.find(wanted);
    if (found) {
      return found;
    }
    // Read again, as its text may follow the app's language.
    const remembered = last?.row ? this.field.rowOf(last.row.option) : null;
    const own = this.field.rowOfValue(value);
    // A new object for the same option is newer than what is remembered.
    return last?.value === value ? (remembered ?? own) : (own ?? remembered);
  }

  /** The chosen ones by what tells their values apart. */
  private _lookupOf(chosen: readonly Chosen<T>[]): ValueLookup<Chosen<T>> {
    return new ValueLookup<Chosen<T>>({
      entries: chosen,
      keyOf: ({ value }) => this._keyOf(value),
      compare: this.field.valuesHaveIds() ? 'content' : this.field.compare(),
    });
  }

  /** What tells a value apart: the id of a whole option, else the value. */
  private _keyOf(value: unknown): unknown {
    return this.field.idOfValue(value) ?? value;
  }

  // #endregion Private methods
}
