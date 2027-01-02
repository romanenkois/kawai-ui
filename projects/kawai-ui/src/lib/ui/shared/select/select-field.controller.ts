import {
  ElementRef,
  ModelSignal,
  OutputEmitterRef,
  Signal,
  afterRenderEffect,
  computed,
  effect,
  inject,
  isDevMode,
  signal,
  untracked,
} from '@angular/core';

import { KawaiDefaultsConfig, injectKawaiDefaults } from '../../../defaults/kawai-defaults';
import { warnAboutHostAria } from '../../../utils/control/host-aria';
import { readKey } from '../../../utils/list/read-key';
import { Typeahead, findByText, isTyping } from '../../../utils/list/typeahead';
import {
  KawaiDeepPartial,
  resolveOptionsChain,
  resolveValueChain,
} from '../../../utils/options/options';
import { firstTabStop, focusedElement } from '../../../utils/popup/popup-dom';
import { resolvePopupDismiss } from '../../../utils/popup/popup-options';
import { PARENT_POPUP, PopupController, PopupTrigger } from '../../../utils/popup/popup.controller';
import type { KawaiStyling } from '../../../utils/styling/styling';
import type {
  KawaiLabelDefaultsConfig,
  KawaiLabelOptions,
} from '../../directives/label/label.model';
import { marksRequired, resolveLabelChain } from '../../directives/label/label.util';
import type { FieldBoxComponent } from '../field/field-box.component';
import type {
  KawaiPopupAnchor,
  KawaiPopupDismissOptions,
  KawaiPopupPositionOptions,
  KawaiPopupRender,
  KawaiPopupSide,
} from '../popup/popup.model';
import type { SelectListComponent } from './select-list.component';
import { RowLookup } from './select-lookup';
import type {
  KawaiSelectCompare,
  KawaiSelectError,
  KawaiSelectMessagePosition,
  KawaiSelectOptionKey,
  KawaiSelectOptionOverflow,
  KawaiSelectReadonlyOpen,
  KawaiSelectUnknownValue,
} from './select.model';
import { SelectKeys, SelectRow, rowOf } from './select.util';

/** Stands for the label text in `strings.clear`. */
const LABEL_PLACEHOLDER = '{label}';

/** Dev mode looks for options that count as the same one only among the first of a long list. */
const CHECKED_FOR_TWINS = 200;

/** What closes the list. `scroll` only counts while focus isn't in it. */
const DISMISS: KawaiPopupDismissOptions = {
  outsideClick: true,
  escape: true,
  focusOut: true,
  scroll: true,
};

/** Where the list starts when it opens. */
type Start = 'chosen' | number;

/** The configuration both selects have, as a level of `provideKawaiDefaults()` sets it. */
interface SelectFieldConfig {
  label?: KawaiLabelDefaultsConfig;
  hintPosition?: KawaiSelectMessagePosition;
  errorPosition?: KawaiSelectMessagePosition;
  compare?: KawaiSelectCompare;
  unknownValue?: KawaiSelectUnknownValue;
  optionOverflow?: KawaiSelectOptionOverflow;
  readonlyOpen?: KawaiSelectReadonlyOpen;
  clearButton?: boolean | 'always';
  position?: KawaiPopupSide | KawaiDeepPartial<KawaiPopupPositionOptions>;
  render?: KawaiPopupRender;
  stopClicks?: boolean;
}

/** The same with every value filled in: the library defaults. */
interface SelectFieldDefaults extends Required<Omit<SelectFieldConfig, 'label' | 'position'>> {
  label: KawaiLabelOptions;
  position: KawaiPopupPositionOptions;
}

/** The text both selects write themselves. */
interface SelectFieldStrings {
  placeholder: string;
  clear: string;
  loading: string;
  empty: string;
}

/** The inputs both selects have: a component gives itself. */
interface SelectFieldInputs<T> {
  readonly label: Signal<string | KawaiDeepPartial<KawaiLabelOptions>>;
  readonly options: Signal<readonly T[]>;
  readonly optionValue: Signal<KawaiSelectOptionKey<T, unknown> | undefined>;
  readonly optionLabel: Signal<KawaiSelectOptionKey<T, string> | undefined>;
  readonly optionId: Signal<KawaiSelectOptionKey<T, unknown> | undefined>;
  readonly optionDisabled: Signal<KawaiSelectOptionKey<T, boolean> | undefined>;
  readonly knownOptions: Signal<readonly T[]>;
  readonly open: ModelSignal<boolean>;
  readonly compare: Signal<KawaiSelectCompare | undefined>;
  readonly unknownValue: Signal<KawaiSelectUnknownValue | undefined>;
  readonly loading: Signal<boolean>;
  readonly placeholder: Signal<string | undefined>;
  readonly hint: Signal<string | undefined>;
  readonly hintPosition: Signal<KawaiSelectMessagePosition | undefined>;
  readonly error: Signal<string | undefined>;
  readonly errorPosition: Signal<KawaiSelectMessagePosition | undefined>;
  readonly errors: Signal<readonly KawaiSelectError[]>;
  readonly invalid: Signal<boolean>;
  readonly touched: Signal<boolean>;
  readonly required: Signal<boolean>;
  readonly readonly: Signal<boolean>;
  readonly disabled: Signal<boolean>;
  readonly readonlyOpen: Signal<KawaiSelectReadonlyOpen | undefined>;
  readonly optionOverflow: Signal<KawaiSelectOptionOverflow | undefined>;
  readonly clearButton: Signal<boolean | 'always' | undefined>;
  readonly position: Signal<
    KawaiPopupSide | KawaiDeepPartial<KawaiPopupPositionOptions> | undefined
  >;
  readonly render: Signal<KawaiPopupRender | undefined>;
  readonly stopClicks: Signal<boolean | undefined>;
  readonly ariaDescribedby: Signal<string | undefined>;
  readonly touch: OutputEmitterRef<void>;
}

/** The elements and components of the select's own template, and the slots that change it. */
interface SelectFieldParts {
  readonly fieldBox: Signal<FieldBoxComponent>;
  readonly trigger: Signal<ElementRef<HTMLButtonElement>>;
  readonly popupBox: Signal<ElementRef<HTMLElement>>;
  readonly surface: Signal<ElementRef<HTMLElement>>;
  readonly content: Signal<ElementRef<HTMLElement>>;
  readonly list: Signal<SelectListComponent | undefined>;
  readonly listRef: Signal<ElementRef<HTMLElement> | undefined>;
  /** `kawaiSelectContent`: the app's own popup, with no list. */
  readonly contentTemplate: Signal<unknown>;
}

/** What is chosen, as far as the field and its popup need to know. */
interface SelectFieldChoice<T> {
  /** The options of what is chosen, without the ones no option is known for. */
  readonly rows: Signal<readonly SelectRow<T>[]>;
  /** Where the list opens: the place of the first chosen option in it; `-1` for none. */
  readonly firstPlace: Signal<number>;
  /** No option is known for something chosen. */
  readonly hasUnknown: Signal<boolean>;
}

/**
 * The field of `kawai-select` and `kawai-multi-select`: its options as rows, its texts, the popup it
 * opens, the keyboard on it, where focus goes, when it is touched and what is announced. What is
 * chosen, and what choosing does, are the component's. Library internal.
 *
 * Create it in a field initializer. It reads the component's inputs off the component itself, and the
 * component's template and host call its methods.
 */
export class SelectFieldController<T, C extends SelectFieldConfig> {
  private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly _defaultLevels = injectKawaiDefaults();
  /** The popup the whole select sits in, if any: its list is nested in that one. */
  private readonly _outerPopup = inject(PARENT_POPUP, { optional: true });

  // #region Internal state

  private readonly _name: string;
  private readonly _own: (level: KawaiDefaultsConfig) => C | undefined;
  private readonly _defaults: SelectFieldDefaults;
  private readonly _inputs: SelectFieldInputs<T>;
  private readonly _parts: SelectFieldParts;
  private readonly _choice: SelectFieldChoice<T>;
  private readonly _strings: Signal<SelectFieldStrings>;
  private readonly _isDialog: Signal<boolean>;
  private readonly _listStatus: Signal<string> | undefined;
  private readonly _describedAlsoBy: Signal<string | null> | undefined;

  readonly triggerId: string;
  readonly listId: string;
  readonly hintId: string;
  readonly errorId: string;
  readonly readonlyId: string;

  /** The word being typed, on the closed field and on into the list. */
  readonly typeahead = new Typeahead();
  private _start: Start = 'chosen';
  /** A press on the field is opening the list: what gets the focus shows no ring. */
  private _pressed = false;
  /**
   * Space was pressed in the list: when choosing closed it, the key's release lands on the field,
   * which must not open again.
   */
  private _spaceHeld = false;

  /** A new error while focus is in the select, for the live region. */
  private readonly _newError = signal<string>('');
  private _focusInside = false;
  /** The list had options when it last rendered. */
  private _hadOptions = false;
  /** Told a bound `open` that it can't be open now: once, as the parent may keep it `true`. */
  private _refused = false;
  /** The error the user has heard, announced or with the field on entering it. */
  private _heardError = '';

  /** Opening, closing, placing, dismissing and focus: what every popup shares. */
  readonly popup: PopupController;
  /** The field as the popup knows it: a press anywhere on its box is inside. */
  private readonly _trigger: PopupTrigger;

  // #endregion Internal state

  // #region Derived state

  readonly labelOptions = computed<KawaiLabelOptions>(() => {
    const label = resolveLabelChain({
      levels: this._defaultLevels(),
      own: (level) => this._own(level)?.label,
      input: this._inputs.label(),
      defaults: this._defaults.label,
    });
    // The border has room for one line only.
    return label.position === 'border' ? { ...label, truncate: true } : label;
  });
  /** The label shows its required mark. */
  readonly labelRequired = computed<boolean>(() =>
    marksRequired({
      label: this.labelOptions(),
      required: this._inputs.required(),
      locked: this._inputs.disabled() || this._inputs.readonly(),
    }),
  );
  readonly hintInBorder = computed<boolean>(
    () =>
      this.resolve({
        own: (config) => config.hintPosition,
        input: this._inputs.hintPosition(),
        fallback: this._defaults.hintPosition,
      }) === 'border',
  );
  readonly errorInBorder = computed<boolean>(
    () =>
      this.resolve({
        own: (config) => config.errorPosition,
        input: this._inputs.errorPosition(),
        fallback: this._defaults.errorPosition,
      }) === 'border',
  );
  readonly compare = computed<KawaiSelectCompare>(() =>
    this.resolve<KawaiSelectCompare>({
      own: (config) => config.compare,
      input: this._inputs.compare(),
      fallback: this._defaults.compare,
    }),
  );
  readonly unknownValue = computed<KawaiSelectUnknownValue>(() =>
    this.resolve({
      own: (config) => config.unknownValue,
      input: this._inputs.unknownValue(),
      fallback: this._defaults.unknownValue,
    }),
  );
  readonly optionOverflow = computed<KawaiSelectOptionOverflow>(() =>
    this.resolve({
      own: (config) => config.optionOverflow,
      input: this._inputs.optionOverflow(),
      fallback: this._defaults.optionOverflow,
    }),
  );
  private readonly _readonlyOpen = computed<KawaiSelectReadonlyOpen>(() =>
    this.resolve({
      own: (config) => config.readonlyOpen,
      input: this._inputs.readonlyOpen(),
      fallback: this._defaults.readonlyOpen,
    }),
  );
  private readonly _hasClearButton = computed<boolean>(() => {
    const clearButton = this.resolve<boolean | 'always'>({
      own: (config) => config.clearButton,
      input: this._inputs.clearButton(),
      fallback: this._defaults.clearButton,
    });
    return clearButton === 'always' || (clearButton && !this._inputs.required());
  });
  /** The clear button's name; `null` for no button. */
  readonly clearName = computed<string | null>(() =>
    this._hasClearButton()
      ? this._strings().clear.replaceAll(LABEL_PLACEHOLDER, this.labelOptions().text)
      : null,
  );
  readonly render = computed<KawaiPopupRender>(() =>
    this.resolve({
      own: (config) => config.render,
      input: this._inputs.render(),
      fallback: this._defaults.render,
    }),
  );
  private readonly _position = computed<KawaiPopupPositionOptions>(() =>
    resolveOptionsChain({
      levels: [
        ...this._defaultLevels().map((level) => this._own(level)?.position),
        this._inputs.position(),
      ],
      defaults: this._defaults.position,
      shorthandKey: 'side',
    }),
  );
  private readonly _dismiss = computed<KawaiPopupDismissOptions>(() =>
    resolvePopupDismiss({ levels: [], render: this.render(), defaults: DISMISS }),
  );
  private readonly _stopClicks = computed<boolean>(() =>
    this.resolve({
      own: (config) => config.stopClicks,
      input: this._inputs.stopClicks(),
      fallback: this._defaults.stopClicks,
    }),
  );
  readonly placeholder = computed<string>(
    () => this._inputs.placeholder() ?? this._strings().placeholder,
  );

  private readonly _keys = computed<SelectKeys<T>>(() => ({
    value: this._inputs.optionValue(),
    label: this._inputs.optionLabel(),
    id: this._inputs.optionId(),
    disabled: this._inputs.optionDisabled(),
  }));
  /** The options, read. */
  readonly rows = computed<readonly SelectRow<T>[]>(() => {
    const keys = this._keys();
    return this._inputs.options().map((option) => rowOf({ option: option, keys: keys }));
  });
  /** `knownOptions`, read. */
  readonly knownRows = computed<readonly SelectRow<T>[]>(() => {
    const keys = this._keys();
    return this._inputs.knownOptions().map((option) => rowOf({ option: option, keys: keys }));
  });
  /** The options in the list: a read-only select may show only what is chosen. */
  readonly shownRows = computed<readonly SelectRow<T>[]>(() =>
    !this._inputs.readonly() || this._readonlyOpen() === 'all' ? this.rows() : this._choice.rows(),
  );
  readonly shownOptions = computed<readonly T[]>(() =>
    this.shownRows().map(({ option }) => option),
  );

  /** `disabled` or `readonly`: nothing may change the value. */
  readonly blocked = computed<boolean>(() => this._inputs.disabled() || this._inputs.readonly());
  /** Whether the list may open. */
  readonly opens = computed<boolean>(
    () =>
      !this._inputs.disabled() && (!this._inputs.readonly() || this._readonlyOpen() !== 'never'),
  );
  /** Invalid, as seen and heard: once `touched`. */
  readonly invalidShown = computed<boolean>(
    () => this._inputs.touched() && (this._inputs.invalid() || !!this._inputs.error()),
  );
  /** The error shown now; empty for none. */
  readonly errorText = computed<string>(() => {
    if (!this.invalidShown()) {
      return '';
    }
    const own = this._inputs.error();
    if (own) {
      return own;
    }
    return this._inputs.errors().find(({ message }) => message)?.message ?? '';
  });
  /** Whether a text is in the bottom border now: the list opens past it. */
  readonly hasBorderText = computed<boolean>(
    () =>
      (this.hintInBorder() && !!this._inputs.hint()) ||
      (this.errorInBorder() && !!this.errorText()),
  );
  readonly describedBy = computed<string | null>(
    () =>
      [
        this.errorText() && this.errorId,
        this._inputs.hint() && this.hintId,
        this._inputs.ariaDescribedby(),
        this._inputs.readonly() && this.readonlyId,
        this._describedAlsoBy?.(),
      ]
        .filter(Boolean)
        .join(' ') || null,
  );

  readonly isOpen = computed<boolean>(() => this.popup.state() === 'open');
  /** What the field says it opened: the list, or the popup when the list isn't all of it. */
  readonly controls = computed<string | null>(() => {
    if (!this.isOpen()) {
      return null;
    }
    return this._isDialog() || this.shownRows().length === 0 ? this.popup.boxId : this.listId;
  });
  /**
   * What the live region says: a new error, also while the list is open (a multi-select's stays open
   * while its value changes), else how the open list is doing.
   */
  readonly announcement = computed<string>(() => {
    const newError = this._newError();
    if (newError || !this.isOpen()) {
      return newError;
    }
    if (this._parts.contentTemplate()) {
      return '';
    }
    if (this._inputs.loading()) {
      return this._strings().loading;
    }
    if (this.shownRows().length === 0) {
      return this._strings().empty;
    }
    return this._listStatus?.() ?? '';
  });

  // #endregion Derived state

  // #region Lifecycle

  constructor(params: {
    /** The component: its inputs, and what the popup's own triggers find it by. */
    component: SelectFieldInputs<T>;
    /** Its selector: `kawai-select`. */
    name: string;
    /** A number of its own among the components of that name, for the ids. */
    id: number;
    /** Its key in a level of `provideKawaiDefaults()`. */
    own: (level: KawaiDefaultsConfig) => C | undefined;
    defaults: SelectFieldDefaults;
    styling: KawaiStyling;
    strings: Signal<SelectFieldStrings>;
    parts: SelectFieldParts;
    choice: SelectFieldChoice<T>;
    /** A `listbox` may hold only options, so with anything else in it the popup is a dialog. */
    isDialog: Signal<boolean>;
    /** Heard while the list is open and has options: a limit reached, say. */
    listStatus?: Signal<string>;
    /** The id of a text of the component's own that says more about the field. */
    describedAlsoBy?: Signal<string | null>;
  }) {
    this._name = params.name;
    this._own = params.own;
    this._defaults = params.defaults;
    this._inputs = params.component;
    this._parts = params.parts;
    this._choice = params.choice;
    this._strings = params.strings;
    this._isDialog = params.isDialog;
    this._listStatus = params.listStatus;
    this._describedAlsoBy = params.describedAlsoBy;

    const idBase = `${params.name}-${params.id}`;
    this.triggerId = `${idBase}-trigger`;
    this.listId = `${idBase}-list`;
    this.hintId = `${idBase}-hint`;
    this.errorId = `${idBase}-error`;
    this.readonlyId = `${idBase}-readonly`;

    // A static attribute is already on the host here; its input keeps the value.
    this._host.removeAttribute('aria-describedby');

    this.popup = new PopupController({
      component: params.component,
      name: params.name,
      boxId: `${idBase}-popup`,
      open: this._inputs.open,
      mayOpen: this.opens,
      anchor: computed<KawaiPopupAnchor>(() => this._parts.fieldBox().frame()),
      position: this._position,
      dismiss: this._dismiss,
      render: this.render,
      stopClicks: this._stopClicks,
      styles: params.styling.style,
      box: this._parts.popupBox,
      content: this._parts.content,
      layers: (): readonly HTMLElement[] => [
        this._parts.surface().nativeElement,
        this._parts.content().nativeElement,
      ],
      scroller: this._parts.listRef,
      initialFocus: (): HTMLElement => this._firstFocus(),
      hidesFirstRing: (): boolean => this._openedByMouse(),
      givesAnchorWidth: true,
    });
    this._trigger = this._popupTrigger();
    this.popup.register(this._trigger);

    this._refuseToOpen();
    this._hearNewErrors();
    this._followFocus();
    this._warnInDevMode();
  }

  // #endregion Lifecycle

  // #region Public methods

  /** One configuration value: the input, else the nearest level that sets it, else the library's. */
  resolve<V>(params: { own: (config: C) => V | undefined; input: V | undefined; fallback: V }): V {
    const { own, input, fallback } = params;

    return resolveValueChain<V>({
      levels: [
        ...this._defaultLevels().map((level) => {
          const config = this._own(level);
          return config && own(config);
        }),
        input,
      ],
      fallback: fallback,
    });
  }

  /** The component's `ngOnChanges`: keeps the `open` last bound from outside, which decides. */
  bindOpen(): void {
    this._refused = false;
    this.popup.bindOpen(this._inputs.open());
  }

  /** Opens the list at the chosen option and moves focus into it. Not while it is disabled. */
  show(): void {
    if (!this._mayOpen()) {
      return;
    }
    this._start = 'chosen';
    this.popup.show();
  }

  focus(options?: FocusOptions): void {
    this._parts.trigger().nativeElement.focus(options);
  }

  /** An option as the list has it. */
  rowOf(option: T): SelectRow<T> {
    return rowOf({ option: option, keys: this._keys() });
  }

  /** A value that is a whole option is its own row, wherever it came from. */
  rowOfValue(value: unknown): SelectRow<T> | null {
    if (this._inputs.optionValue() !== undefined || value === null || value === undefined) {
      return null;
    }
    const row = this.rowOf(value as T);
    return row.label ? row : null;
  }

  /** Whether a value is a whole option that carries its id. */
  valuesHaveIds(): boolean {
    return this._inputs.optionId() !== undefined && this._inputs.optionValue() === undefined;
  }

  idOfValue(value: unknown): unknown {
    const key = this._inputs.optionId();
    if (key === undefined || !this.valuesHaveIds() || value === null || value === undefined) {
      return undefined;
    }
    return readKey({ item: value as T, key: key });
  }

  // #endregion Public methods

  // #region Template methods

  /** A press on the field: opens the list, or closes it. */
  press(): void {
    const trigger = this._parts.trigger().nativeElement;
    // The press itself moves no focus: Safari on macOS wouldn't focus a clicked button. No ring: it
    // was the mouse.
    if (focusedElement(trigger) !== trigger && !this.popup.hasFocus()) {
      trigger.focus({ preventScroll: true, focusVisible: false });
    }
    if (this.isOpen() || this._mayOpen()) {
      this._start = 'chosen';
      this._pressed = !this.isOpen();
      this.popup.press(this._trigger);
    }
  }

  triggerKeyed(event: KeyboardEvent): void {
    this._spaceHeld = false;
    if (event.repeat && (event.key === 'Enter' || event.key === ' ')) {
      // Held down: it would open the list and close it, or choose, in turns.
      event.preventDefault();
      return;
    }

    if (this._inputs.open()) {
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
      this._pressed = false; // a press before it may have opened nothing (the app keeps it closed)
      this.popup.press(this._trigger);
    }
  }

  triggerReleased(event: KeyboardEvent): void {
    if (event.key === ' ' && this._spaceHeld) {
      event.preventDefault();
    }
    this._spaceHeld = false;
  }

  /** Keys for the whole popup, and for the list while the focus is on the popup itself. */
  contentKeyed(event: KeyboardEvent): void {
    if (event.altKey && event.key === 'ArrowUp') {
      event.preventDefault();
      this.popup.hide();
      return;
    }
    this._spaceHeld = event.key === ' ';
    if (event.target === event.currentTarget) {
      this._parts.list()?.keyed(event);
    }
  }

  /** The select's own label takes no focus from it, or its error would flash while pressed. */
  labelPressed(event: Event): void {
    if (this._isOwnLabel(event)) {
      event.preventDefault();
    }
  }

  /** A click on the label focuses the field, as a native select's does, and doesn't open it. */
  clicked(event: Event): void {
    if (this._isOwnLabel(event)) {
      event.preventDefault();
      this.focus({ preventScroll: true });
    }
    this.popup.clicked(event);
  }

  enter(event: FocusEvent): void {
    if (!this._focusInside) {
      this._focusInside = true;
      // Heard now, as part of the field's description.
      this._heardError = this.errorText();
    }

    // Tab went on from the list to the clear button, which is on the field: out of the popup.
    const target = event.target instanceof Node ? event.target : null;
    const isInPopup = this._parts.popupBox().nativeElement.contains(target);
    if (this.isOpen() && !isInPopup && target !== this._parts.trigger().nativeElement) {
      this.popup.dismiss('focus-out');
    }
  }

  /** Touched once focus leaves the whole control, not when it moves between its parts. */
  leave(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && this._host.contains(next)) {
      return;
    }
    this._left();
  }

  // #endregion Template methods

  // #region Private methods

  private _popupTrigger(): PopupTrigger {
    const frame = (): HTMLElement => this._parts.fieldBox().frame().nativeElement;
    const trigger = (): HTMLElement => this._parts.trigger().nativeElement;

    return {
      get host(): HTMLElement {
        return frame();
      },
      parent: this._outerPopup,
      element: trigger,
      setExpanded: (expanded): void => {
        trigger().setAttribute('aria-expanded', String(expanded));
      },
    };
  }

  /**
   * Disabled or read-only while open, or opened by a binding while it may not: `open` turns false.
   * A parent that keeps it `true` isn't told again; the list just doesn't show.
   */
  private _refuseToOpen(): void {
    effect(() => {
      const isOpen = this._inputs.open();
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
  }

  /** An error that appears or changes while the user is in the select. */
  private _hearNewErrors(): void {
    effect(() => {
      const error = this.errorText();
      untracked(() => {
        if (this._focusInside && error !== this._heardError) {
          this._newError.set(error);
        }
        this._heardError = error;
      });
    });
  }

  private _followFocus(): void {
    // The options came or went: the focus follows to where it can be.
    afterRenderEffect(() => {
      const hadOptions = this._hadOptions;
      this._hadOptions = this.shownRows().length > 0;
      if (!this.isOpen() || this._parts.contentTemplate()) {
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
        const focused = focusedElement(this._host);
        if (this._focusInside && !(focused && this._host.contains(focused))) {
          this._left();
        }
      });
    });
  }

  /** Also asks the button itself: a `<fieldset disabled>` around it disables it too. */
  private _mayOpen(): boolean {
    return this.opens() && !this._parts.trigger().nativeElement.matches(':disabled');
  }

  /** Where a key on the closed field opens the list; `null` for one that doesn't. */
  private _startFor(event: KeyboardEvent): Start | null {
    if (isTyping({ event: event, typeahead: this.typeahead })) {
      const found = findByText({
        rows: this.shownRows(),
        text: this.typeahead.add(event.key),
        active: this._choice.firstPlace(),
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
      this._parts.list()?.current()?.focus({ preventScroll: true });
    }
  }

  /** Whether the opening that is under way came from a press on the field. */
  private _openedByMouse(): boolean {
    const pressed = this._pressed;
    this._pressed = false;
    return pressed;
  }

  /** Brings the list to where it starts. Returns what gets the focus when it opens. */
  private _firstFocus(): HTMLElement {
    const start = this._start;
    this._start = 'chosen';

    const content = this._parts.content().nativeElement;
    if (this._parts.contentTemplate()) {
      return firstTabStop(content) ?? content;
    }
    const place = start === 'chosen' ? this._choice.firstPlace() : start;
    return this._parts.list()?.start(place) ?? content;
  }

  /**
   * With no options the focus is on the popup itself; it goes to the options once they come, and
   * back when they go. Focus anywhere else, on a control in the header say, stays, and so does one
   * on the popup from a press on an empty part of it: more options must not scroll the list.
   */
  private _keepFocus(params: { hadOptions: boolean }): void {
    const content = this._parts.content().nativeElement;
    const list = this._parts.list();
    const focused = focusedElement(content);

    if (focused === content && !params.hadOptions) {
      list?.start(this._choice.firstPlace())?.focus({ preventScroll: true });
      return;
    }
    if (focused === null && this._focusInside) {
      (list?.current() ?? content).focus({ preventScroll: true });
    }
  }

  private _left(): void {
    this._focusInside = false;
    this._newError.set('');
    this.typeahead.clear();
    this._inputs.touch.emit();
  }

  private _isOwnLabel(event: Event): boolean {
    const label = event.target instanceof Element ? event.target.closest('label') : null;
    return label !== null && label.htmlFor === this.triggerId;
  }

  private _warnInDevMode(): void {
    if (isDevMode()) {
      const name = (): string => `${this._name} "${this.labelOptions().text}"`;

      effect(() => {
        if (!this.labelOptions().text) {
          console.warn(
            `${this._name}: \`label\` has no text, so the field has no accessible name.`,
          );
        }
      });
      effect(() => {
        const rows = this.rows();
        const keys = {
          optionValue: this._inputs.optionValue(),
          optionId: this._inputs.optionId(),
        };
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
            rows.every(({ option }) => readKey({ item: option, key: key }) === undefined);
          if (isMissing) {
            console.warn(`${untracked(name)}: no option has what \`${input}\` reads.`);
          }
        }
      });
      effect(() => {
        const rows = this.rows().slice(0, CHECKED_FOR_TWINS);
        if (this._inputs.optionId() !== undefined) {
          return;
        }
        const lookup = new RowLookup<T>({ rows: rows, compare: this.compare() });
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
        const isShown = this._choice.hasUnknown() && this.unknownValue() === 'value';
        if (!isShown || this._inputs.loading()) {
          return;
        }
        console.warn(
          `${untracked(name)}: no option is known for a chosen value, so the value itself shows. ` +
            'Hand its option over in `knownOptions`, or set `unknownValue="placeholder"`.',
        );
      });
      effect(() => {
        if (!this.invalidShown() || this.errorText() || this._inputs.ariaDescribedby()) {
          return;
        }
        console.warn(
          `${untracked(name)}: it is shown as invalid with no text saying why. Bind \`error\`, give ` +
            'the Signal Forms error a `message`, or link your own text with `aria-describedby`.',
        );
      });
      warnAboutHostAria({
        host: this._host,
        selector: this._name,
        inputs: ['aria-describedby'],
        target: 'field',
      });
    }
  }

  // #endregion Private methods
}
