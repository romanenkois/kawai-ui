import { DOCUMENT, NgTemplateOutlet } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  DestroyRef,
  ElementRef,
  Signal,
  afterNextRender,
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
import { injectKawaiStyling } from '../../../utils/styling';
import { KawaiLabelDirective } from '../../directives/label/label.directive';
import { KawaiLabelOptions } from '../../directives/label/label.model';
import { resolveLabelChain } from '../../directives/label/label.util';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import { resolveStringsChain } from '../../shared/strings/strings.util';
import { TextFieldFadeDirective } from './text-field-fade.directive';
import { TextFieldGapsDirective } from './text-field-gaps.directive';
import { TextFieldMessageDirective } from './text-field-message.directive';
import {
  KawaiTextFieldPrefixDirective,
  KawaiTextFieldSuffixDirective,
} from './text-field-templates.directive';
import { KAWAI_TEXT_FIELD_DEFAULTS } from './text-field.constant';
import {
  KawaiTextFieldAtMaxLength,
  KawaiTextFieldCounter,
  KawaiTextFieldDefaultsConfig,
  KawaiTextFieldError,
  KawaiTextFieldMessagePosition,
  KawaiTextFieldOverflowMode,
  KawaiTextFieldOverflowOptions,
  KawaiTextFieldSize,
  KawaiTextFieldSizeOptions,
  KawaiTextFieldStrings,
  KawaiTextFieldTemplateContext,
  KawaiTextFieldType,
  KawaiTextFieldVariant,
  KawaiTextFieldVariantValues,
} from './text-field.model';
import {
  counterThreshold,
  joinMessages,
  pastedOnOneLine,
  submitImplicitly,
  textOrEmpty,
  withoutLineBreaks,
} from './text-field.util';

/** Stands for the label text in `strings.clear` and `strings.password`. */
const LABEL_PLACEHOLDER = '{label}';
/** Stands for the number of characters in `strings.counter`. */
const COUNT_PLACEHOLDER = '{count}';

/** How long typing must pause before the counter and a new error are announced. */
const TYPING_PAUSE_MS = 1000;

/** The native attributes the field takes as inputs and hands to its native element. */
const NATIVE_ATTRIBUTES = [
  'type',
  'placeholder',
  'autocomplete',
  'inputmode',
  'enterkeyhint',
  'autocapitalize',
  'spellcheck',
  'name',
  'aria-describedby',
] as const;

/** Parts of the box that take a press themselves; a press on anything else focuses the field. */
const INTERACTIVE =
  'a[href], button, input, select, textarea, label, summary, [tabindex], [contenteditable]';

type NativeField = HTMLInputElement | HTMLTextAreaElement;

let nextId = 0;

/**
 * A labelled field for typed text: names, ids, searches, passwords, notes. It renders the native
 * element itself, an `<input>`, or a `<textarea>` when it grows or takes line breaks, with the
 * label, hint, error and character counter linked to it.
 *
 * Text wider than the box scrolls sideways, faded at a side where it goes on, except near the
 * caret (`--kawai-comp-text-field-fade-size: 0px` turns that off). With `overflow="grow"` it wraps and the field gets
 * taller, up to `overflow.maxLines`; Enter still submits the form and pasted line breaks become
 * spaces. `lineBreaks` makes it a text area: Enter starts a new line. Some screen readers say
 * "multi line" for both. Changing `overflow`, `lineBreaks` or `type` on a live field may swap the
 * native element, which loses the cursor and the undo history.
 *
 * A form control: bind `[(value)]`, or use it with Signal Forms (`[formField]`), reactive forms
 * (`formControlName`) or `ngModel`, which all drive it through Angular's signal form-control
 * contract, with no `ControlValueAccessor`. The error shows, and screen readers hear "invalid
 * entry", once the field is `touched` and invalid: `invalid` is set, there is an `error`, or the
 * text is longer than `maxLength`. Its text is `error`, else the first `message` among the form's
 * `errors` (Signal Forms only). A new error is announced at once only while focus is in the field.
 * `focus()` focuses the native element, as Signal Forms' `focusBoundControl()` does; `select()`
 * also selects its text.
 *
 * Hint and error sit in the bottom border on one line, where the error takes the hint's place, or
 * below the box (`hintPosition`, `errorPosition`). Text cut off in the border shows in full in a
 * tooltip on hover and while the field has focus.
 *
 * `ng-template[kawaiTextFieldPrefix]` and `ng-template[kawaiTextFieldSuffix]` put the app's own
 * icons, text or buttons inside the box. `clearButton` adds a clear button; `type="password"` has
 * a show/hide button, and hides the password again when the form is submitted or reset. Set
 * `autocomplete` on passwords (`current-password` or `new-password`).
 *
 * `disabled` and `readonly` keep the field focusable, but nothing changes the value. Enter has no
 * output: put the field in a `<form>` and listen for its submit. Configuration left out comes
 * from `provideKawaiDefaults()` levels, then `KAWAI_TEXT_FIELD_DEFAULTS`.
 */
@Component({
  selector: 'kawai-text-field',
  styleUrl: './text-field.component.scss',
  templateUrl: './text-field.component.html',
  imports: [
    KawaiLabelDirective,
    NgTemplateOutlet,
    TextFieldFadeDirective,
    TextFieldGapsDirective,
    TextFieldMessageDirective,
  ],
  viewProviders: [
    {
      provide: HOST_MOTION,
      useFactory: (): Signal<KawaiMotion | undefined> => inject(KawaiTextFieldComponent).motion,
    },
  ],
  host: {
    '[style]': 'styling.style()',
    '[class]': 'styling.hostClass()',
    '[class.label-start]': "labelOptions().position === 'start'",
    '[class.disabled]': 'disabled()',
    '[class.readonly]': 'readonly()',
    '[class.invalid]': 'invalidShown()',
    '[class.grow]': 'multiline()',
    '[class.rendered]': 'rendered()',
    '[class.frosted]': 'frosted()',
    '[class.has-looks]': 'styling.drawsLooks()',
    '[style.--_kawai-text-field-min-lines]': 'multiline() ? overflowOptions().minLines : null',
    '[style.--_kawai-text-field-max-lines]': 'multiline() ? overflowOptions().maxLines : null',
    '(focusin)': 'enter()',
    '(focusout)': 'leave($event)',
  },
})
export class KawaiTextFieldComponent {
  private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly _document = inject(DOCUMENT);
  private readonly _changeDetectorRef = inject(ChangeDetectorRef);

  private readonly _defaultLevels = injectKawaiDefaults();

  // #region Inputs

  /**
   * Label text, or {@link KawaiLabelOptions}. Its text also names the field and its buttons.
   * `position: 'border'` puts it in the top border, always on one line.
   */
  readonly label = input.required<string | KawaiDeepPartial<KawaiLabelOptions>>();
  /**
   * The text. Two-way: `[(value)]`. Typing, pasting and clearing emit `valueChange`; a value set
   * from outside (a binding or a form) doesn't. A `null` from a form reset shows as empty. A
   * one-way `[value]` with no handler doesn't hold what is shown: the user's typing still shows.
   */
  readonly value = model<string>('');
  /** Short help for filling the field in: "For example 07-mb". */
  readonly hint = input<string>();
  /** Where the hint goes: in the bottom border, or `below` the box. Default `border`. */
  readonly hintPosition = input<KawaiTextFieldMessagePosition>();
  /**
   * The app's own error text. It wins over the messages in `errors`, and makes the field invalid
   * by itself. Shown once `touched`.
   */
  readonly error = input<string>();
  /**
   * Where the error goes: in the bottom border, where it takes the place of a hint there (screen
   * readers still get both), or `below` the box. Default `border`.
   */
  readonly errorPosition = input<KawaiTextFieldMessagePosition>();
  /**
   * The form's errors. Forms set it; the first `message` is shown while the field is invalid.
   * Only Signal Forms errors carry one: with reactive forms and `ngModel`, bind `error`.
   */
  readonly errors = input<readonly KawaiTextFieldError[]>([]);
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
   * The field must be filled in: screen readers say "required". There is no visible mark, so say
   * it in the label too. Forms set it from their required validator.
   */
  readonly required = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * Nothing changes the text, but it doesn't look disabled, and screen readers say "read only".
   * Signal Forms sets it from the schema's `readonly()`.
   */
  readonly readonly = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * Nothing changes the text, and it looks muted. It stays focusable (`aria-disabled`), so screen
   * reader users still find it and hear its text. Forms set it from the control's disabled state.
   */
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * Native `type`. Default `text`, the only one that can grow. A shown password is hidden again
   * when the field is `disabled`. A `<fieldset disabled>` only draws dots over it, and screen
   * readers may still read it, so disable the field itself where that matters.
   */
  readonly type = input<KawaiTextFieldType>('text');
  /**
   * What text wider than the box does: `scroll` sideways (default), or `grow`: wrap while the
   * field gets taller. Or {@link KawaiTextFieldOverflowOptions}. Types other than `text` always scroll.
   */
  readonly overflow = input<
    KawaiTextFieldOverflowMode | KawaiDeepPartial<KawaiTextFieldOverflowOptions>
  >();
  /**
   * A text area: Enter starts a new line, and the field grows whatever `overflow.mode` says
   * (`minLines` and `maxLines` still apply). Only for `type="text"`. Set on the instance only, not
   * through `provideKawaiDefaults()`, so line breaks never reach a value not meant to have them.
   */
  readonly lineBreaks = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * The most characters; none when left out. Counted as JavaScript and forms do (`.length`), so an
   * emoji is several. Signal Forms sets it from the schema's `maxLength()`, so don't bind it next
   * to `[formField]`; other apps bind `[maxLength]`. It can't block a form: that takes the form's
   * own rule.
   */
  readonly maxLength = input<number | undefined>();
  /**
   * At `maxLength`: `allow` (default) lets the text get longer, and the field is then invalid;
   * `stop` stops typing, and cuts off pasted text.
   */
  readonly atMaxLength = input<KawaiTextFieldAtMaxLength>();
  /**
   * With a `maxLength`, when the character counter appears: once this many characters are there
   * (`[counter]="120"`), or this share of the limit (`counter="75%"`), and always when the text is
   * too long. `0` (default): always; `null`: never.
   */
  readonly counter = input<KawaiTextFieldCounter | null>();
  /** A clear button, shown while there is text that can be edited. Default `false`. */
  readonly clearButton = input<boolean | undefined, unknown>(undefined, {
    transform: optionalBooleanAttribute,
  });
  /** The show/hide button of a `type="password"` field. Default `true`. */
  readonly passwordButton = input<boolean | undefined, unknown>(undefined, {
    transform: optionalBooleanAttribute,
  });
  /**
   * The text the field writes itself, for translation ({@link KawaiTextFieldStrings}): `clear`,
   * the clear button's name (default `Clear {label}`); `counter`, what screen readers hear for the
   * counter, where `{count}` is replaced (default `Characters left: {count}` and
   * `Characters over the limit: {count}`); `password`, the show/hide button's names (`show`,
   * `hide`) and what is heard after using it (`shown`, `hidden`). `{label}` is the label text.
   */
  readonly strings = input<KawaiDeepPartial<KawaiTextFieldStrings>>();
  /** Native `placeholder`. It disappears on typing, so help belongs in `hint`. */
  readonly placeholder = input<string>();
  /** Native `autocomplete`, e.g. `current-password` or `new-password` on passwords. */
  readonly autocomplete = input<string>();
  /** Native `inputmode`: which on-screen keyboard opens. */
  readonly inputmode = input<string>();
  /** Native `enterkeyhint`: what the Enter key of an on-screen keyboard says. */
  readonly enterkeyhint = input<string>();
  /** Native `autocapitalize`. `off` for passwords unless set. */
  readonly autocapitalize = input<string>();
  /** Native `spellcheck`. `false` for passwords unless set. */
  readonly spellcheck = input<boolean | undefined, unknown>(undefined, {
    transform: optionalBooleanAttribute,
  });
  /** Native `name`. Signal Forms sets it. */
  readonly name = input<string>('');
  /** Native `aria-describedby`: ids of the app's own texts, read after the error and hint. */
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' });
  /**
   * The look: a name from `textField.variants` in `provideKawaiDefaults()`. Default `primary-hollow`. See
   * {@link KawaiTextFieldVariantRegistry}.
   */
  readonly variant = input<KawaiTextFieldVariant>();
  /**
   * A name from `textField.sizes` in `provideKawaiDefaults()`: `sm`, `md` (default) or `lg` built in.
   * See {@link KawaiTextFieldSizeRegistry}.
   */
  readonly size = input<KawaiTextFieldSize>();
  /**
   * How much the text field moves: `none`, `subtle` (default) or `expressive`. Beats
   * `textField.motion` and the shared `motion` key in `provideKawaiDefaults()`. See
   * {@link KawaiMotion}.
   */
  readonly motion = input<KawaiMotion>();
  /**
   * Focus has left the whole control (not just moved between its parts). Forms listen to it to
   * mark the control touched.
   */
  readonly touch = output<void>();

  // #endregion Inputs

  // #region Queries

  protected readonly prefix = contentChild<KawaiTextFieldPrefixDirective>(
    KawaiTextFieldPrefixDirective,
  );
  protected readonly suffix = contentChild<KawaiTextFieldSuffixDirective>(
    KawaiTextFieldSuffixDirective,
  );
  private readonly _field = viewChild<ElementRef<NativeField>>('field');

  // #endregion Queries

  // #region Internal state

  /**
   * Whether the password is readable. Back to hidden whenever the button that shows it goes or
   * the field is disabled.
   */
  protected readonly passwordVisible = linkedSignal<boolean, boolean>({
    source: () => this.hasPasswordButton() && !this.disabled(),
    computation: () => false,
  });
  /**
   * True after the first render, so only messages that appear later fade in
   * (`motion: 'expressive'`), not the ones there from the start.
   */
  protected readonly rendered = signal<boolean>(false);
  /** Whether the user is typing: from a key press until the pause after it. */
  private readonly _typing = signal<boolean>(false);
  /** {@link _counterText} in the field's description: it stands still while the user types. */
  protected readonly counterDescription = linkedSignal<{ typing: boolean; text: string }, string>({
    source: () => ({ typing: this._typing(), text: this._counterText() }),
    computation: ({ typing, text }, previous) => (typing && previous ? previous.value : text),
  });
  private readonly _idBase = `kawai-text-field-${nextId++}`;
  protected readonly inputId = `${this._idBase}-input`;
  protected readonly hintId = `${this._idBase}-hint`;
  protected readonly errorId = `${this._idBase}-error`;
  protected readonly counterId = `${this._idBase}-counter`;

  // Announcements, only while focus is in the field.
  /** The text of the live region. */
  protected readonly announcement = signal<string>('');
  private _focusInside = false;
  /** The error the user has heard, announced or with the field on entering it. */
  private _heardError = '';
  private _pauseTimer?: ReturnType<typeof setTimeout>;

  // #endregion Internal state

  // #region Derived state

  /** The variant's colors and the size's lengths, as private properties on the host. */
  protected readonly styling = injectKawaiStyling<
    KawaiTextFieldVariantValues,
    KawaiTextFieldSizeOptions
  >({
    component: 'text-field',
    key: (level) => level.textField,
    variant: this.variant,
    size: this.size,
    motion: this.motion,
    defaults: KAWAI_TEXT_FIELD_DEFAULTS,
  });
  /** Whether the variant draws a gradient border in some state, so its gaps are measured. */
  protected readonly gradientBorder = computed<boolean>(() =>
    this._setsLook('--_kawai-text-field-variant-border-gradient'),
  );
  /**
   * Whether the variant blurs behind the box in some state: the texts in the border then get the
   * box's background and blur too.
   */
  protected readonly frosted = computed<boolean>(() =>
    this._setsLook('--_kawai-text-field-variant-backdrop-filter'),
  );
  /** `provideKawaiDefaults()` levels above this field, app level first. */
  private readonly _defaults = computed<readonly (KawaiTextFieldDefaultsConfig | undefined)[]>(() =>
    this._defaultLevels().map((level) => level.textField),
  );
  protected readonly labelOptions = computed<KawaiLabelOptions>(() => {
    const label = resolveLabelChain({
      levels: this._defaultLevels(),
      own: (level) => level.textField?.label,
      input: this.label(),
      defaults: KAWAI_TEXT_FIELD_DEFAULTS.label,
    });
    // The border has room for one line only.
    return label.position === 'border' ? { ...label, truncate: true } : label;
  });
  protected readonly hintInBorder = computed<boolean>(
    () =>
      resolveValueChain({
        levels: [...this._defaults().map((level) => level?.hintPosition), this.hintPosition()],
        fallback: KAWAI_TEXT_FIELD_DEFAULTS.hintPosition,
      }) === 'border',
  );
  protected readonly errorInBorder = computed<boolean>(
    () =>
      resolveValueChain({
        levels: [...this._defaults().map((level) => level?.errorPosition), this.errorPosition()],
        fallback: KAWAI_TEXT_FIELD_DEFAULTS.errorPosition,
      }) === 'border',
  );
  protected readonly overflowOptions = computed<KawaiTextFieldOverflowOptions>(() =>
    resolveOptionsChain({
      levels: [...this._defaults().map((level) => level?.overflow), this.overflow()],
      defaults: KAWAI_TEXT_FIELD_DEFAULTS.overflow,
      shorthandKey: 'mode',
    }),
  );
  private readonly _atMaxLengthValue = computed<KawaiTextFieldAtMaxLength>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.atMaxLength), this.atMaxLength()],
      fallback: KAWAI_TEXT_FIELD_DEFAULTS.atMaxLength,
    }),
  );
  private readonly _counterValue = computed<KawaiTextFieldCounter | null>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.counter), this.counter()],
      fallback: KAWAI_TEXT_FIELD_DEFAULTS.counter,
    }),
  );
  private readonly _stringsValue = computed<KawaiTextFieldStrings>(() =>
    resolveStringsChain({
      levels: this._defaultLevels(),
      component: 'textField',
      own: (level) => level.textField?.strings,
      input: this.strings(),
      defaults: KAWAI_TEXT_FIELD_DEFAULTS.strings,
    }),
  );
  protected readonly hasClearButton = computed<boolean>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.clearButton), this.clearButton()],
      fallback: KAWAI_TEXT_FIELD_DEFAULTS.clearButton,
    }),
  );
  protected readonly clearName = computed<string>(() =>
    this._withLabel(this._stringsValue().clear),
  );
  protected readonly hasPasswordButton = computed<boolean>(
    () =>
      this.type() === 'password' &&
      resolveValueChain({
        levels: [...this._defaults().map((level) => level?.passwordButton), this.passwordButton()],
        fallback: KAWAI_TEXT_FIELD_DEFAULTS.passwordButton,
      }),
  );

  /** `disabled` or `readonly`: nothing may change the value. */
  protected readonly blocked = computed<boolean>(() => this.disabled() || this.readonly());
  /** Whether the native element is a `<textarea>`. Follows the settings, never the text. */
  protected readonly multiline = computed<boolean>(
    () => this.type() === 'text' && (this.lineBreaks() || this.overflowOptions().mode === 'grow'),
  );
  /** The value as text: forms write `null` on a reset. */
  private readonly _text = computed<string>(() => textOrEmpty(this.value()));
  /** What the native element holds. Without `lineBreaks` a growing field shows none. */
  protected readonly shownText = computed<string>(() =>
    this.multiline() && !this.lineBreaks() ? withoutLineBreaks(this._text()) : this._text(),
  );
  /**
   * The invisible copy that gives a growing field its height. The zero-width space keeps the
   * height of an empty last line.
   */
  protected readonly copyText = computed<string>(
    () => `${this.shownText() || (this.placeholder() ?? '')}\u200b`,
  );
  protected readonly nativeType = computed<KawaiTextFieldType>(() =>
    this.passwordVisible() ? 'text' : this.type(),
  );
  protected readonly nativeMaxLength = computed<number | null>(() =>
    this._atMaxLengthValue() === 'stop' ? (this.maxLength() ?? null) : null,
  );
  protected readonly autocapitalizeValue = computed<string | null>(
    () => this.autocapitalize() ?? (this.type() === 'password' ? 'off' : null),
  );
  protected readonly spellcheckValue = computed<boolean | null>(
    () => this.spellcheck() ?? (this.type() === 'password' ? false : null),
  );
  protected readonly canClear = computed<boolean>(() => !this.blocked() && this._text() !== '');
  protected readonly passwordButtonName = computed<string>(() => {
    const { show, hide } = this._stringsValue().password;
    return this._withLabel(this.passwordVisible() ? hide : show);
  });
  protected readonly context = computed<KawaiTextFieldTemplateContext>(() => ({
    $implicit: this._text(),
    value: this._text(),
    disabled: this.disabled(),
    readonly: this.readonly(),
  }));

  protected readonly length = computed<number>(() => this._text().length);
  protected readonly tooLong = computed<boolean>(
    () => this.length() > (this.maxLength() ?? Infinity),
  );
  protected readonly counterShown = computed<boolean>(() => {
    const maxLength = this.maxLength();
    const counter = this._counterValue();
    if (maxLength === undefined || counter === null) {
      return false;
    }
    return (
      this.tooLong() ||
      this.length() >= counterThreshold({ counter: counter, maxLength: maxLength })
    );
  });
  /** What screen readers hear for the counter; empty while it isn't shown. */
  private readonly _counterText = computed<string>(() => {
    if (!this.counterShown()) {
      return '';
    }
    const { left, over } = this._stringsValue().counter;
    const count = (this.maxLength() ?? 0) - this.length();
    return (count < 0 ? over : left).replaceAll(COUNT_PLACEHOLDER, `${Math.abs(count)}`);
  });
  /** Invalid, as seen and heard: once `touched`. */
  protected readonly invalidShown = computed<boolean>(
    () => this.touched() && (this.invalid() || !!this.error() || this.tooLong()),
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
  /** Whether an error in the border has the place of a hint there. */
  protected readonly hintReplaced = computed<boolean>(
    () => this.errorInBorder() && this.errorText() !== '',
  );
  /**
   * Whether the texts in the bottom border have their space below the box. It doesn't follow the
   * texts themselves, so nothing moves when an error appears.
   */
  protected readonly borderSpace = computed<boolean>(
    () =>
      this.hintInBorder() ||
      this.errorInBorder() ||
      (this.maxLength() !== undefined && this._counterValue() !== null),
  );
  protected readonly describedBy = computed<string | null>(
    () =>
      [
        this.errorText() && this.errorId,
        this.hint() && this.hintId,
        this.ariaDescribedby(),
        this.counterShown() && this.counterId,
      ]
        .filter(Boolean)
        .join(' ') || null,
  );

  // #endregion Derived state

  // #region Lifecycle

  constructor() {
    // Static attributes are already on the host here; their inputs keep the values.
    const host = this._elementRef.nativeElement;
    for (const name of NATIVE_ATTRIBUTES) {
      host.removeAttribute(name);
    }

    const destroyRef = inject(DestroyRef);
    destroyRef.onDestroy(() => {
      clearTimeout(this._pauseTimer);
    });

    // An error that appears or changes while the user is in the field.
    effect(() => {
      const error = this.errorText();
      untracked(() => {
        if (!error) {
          // Emptied, so the same error is announced again when it comes back. Any other message
          // (the password's) stays.
          if (this._heardError && this.announcement().startsWith(this._heardError)) {
            this.announcement.set('');
          }
          this._heardError = '';
          return;
        }
        if (this._focusInside && error !== this._heardError) {
          this._announceAfterPause();
        }
      });
    });

    // Reads `value` itself: a form that takes back what was typed sets the text that was rendered
    // last, so neither `shownText` nor the template's binding sees a change.
    afterRenderEffect({
      write: () => {
        this.value();
        this._syncNative();
      },
    });

    afterNextRender(() => {
      this.rendered.set(true);

      const root = host.getRootNode();
      const view = this._document.defaultView;

      const onSubmit = (event: Event): void => {
        if (this._isOwnForm(event)) {
          this._setPasswordVisible(false);
        }
      };

      const onReset = (event: Event): void => {
        if (!this._isOwnForm(event)) {
          return;
        }
        this._setPasswordVisible(false);
        // The browser empties the native element after this event: show `value` again. (Not a
        // `value` attribute, as it would put passwords in the markup.)
        setTimeout(() => {
          this._syncNative();
        });
      };

      const onPageShow = (event: PageTransitionEvent): void => {
        if (event.persisted) {
          this._setPasswordVisible(false);
        }
      };

      // Captured, so the password is hidden before the app and the browser handle the event, and
      // a browser doesn't save it as ordinary text.
      root.addEventListener('submit', onSubmit, { capture: true });
      root.addEventListener('reset', onReset, { capture: true });
      view?.addEventListener('pageshow', onPageShow);
      destroyRef.onDestroy(() => {
        root.removeEventListener('submit', onSubmit, { capture: true });
        root.removeEventListener('reset', onReset, { capture: true });
        view?.removeEventListener('pageshow', onPageShow);
      });
    });

    if (isDevMode()) {
      effect(() => {
        if (this.labelOptions().text) {
          return;
        }
        console.warn('kawai-text-field: `label` has no text, so the field has no accessible name.');
      });
      effect(() => {
        if (!this.lineBreaks() || this.type() === 'text') {
          return;
        }
        console.warn(
          `kawai-text-field: \`lineBreaks\` does nothing with \`type="${this.type()}"\`; only ` +
            '`text` can have several lines.',
        );
      });
      effect(() => {
        if (!this.invalidShown() || this.errorText() || this.ariaDescribedby()) {
          return;
        }
        if (this.tooLong() && this.counterShown()) {
          return;
        }
        console.warn(
          `kawai-text-field: "${this.labelOptions().text}" is shown as invalid with no text ` +
            'saying why. Bind `error`, give the Signal Forms error a `message`, or link your own ' +
            'text with `aria-describedby`.',
        );
      });
      warnAboutHostAria({
        host: host,
        selector: 'kawai-text-field',
        inputs: ['aria-describedby'],
        target: 'native field',
      });
    }
  }

  // #endregion Lifecycle

  // #region Public methods

  /** Moves focus to the native field: e.g. to the first invalid one after a failed submit. */
  focus(options?: FocusOptions): void {
    this._field()?.nativeElement.focus(options);
  }

  /**
   * Moves focus to the native field and selects its text, so typing replaces it: e.g. when a
   * rename dialog opens.
   */
  select(options?: FocusOptions): void {
    this.focus(options);
    this._field()?.nativeElement.select();
  }

  // #endregion Public methods

  // #region Template methods

  /** Every change by the user: typing, pasting, dropping, autofill, undo. */
  protected typed(field: NativeField): void {
    if (this.blocked()) {
      return;
    }

    if (this.multiline() && !this.lineBreaks() && field.value.includes('\n')) {
      // Got past `beforeInput()` (dropped text, some on-screen keyboards).
      const { selectionStart, selectionEnd } = field;
      field.value = withoutLineBreaks(field.value);
      field.setSelectionRange(selectionStart, selectionEnd);
    }

    if (field.value === this.value()) {
      return;
    }

    this._typing.set(true);
    this.value.set(field.value);
    // Emptied, so the same count is announced again after the pause.
    this.announcement.set('');
    this._announceAfterPause();
  }

  /**
   * Keeps line breaks out of a growing field without `lineBreaks`. Enter is caught here and not on
   * `keydown`, where in Safari the Enter that confirms a Japanese or Chinese word looks like any
   * other: such an Enter inserts no line break.
   */
  protected beforeInput(params: { event: InputEvent; field: HTMLTextAreaElement }): void {
    const { event, field } = params;

    if (this.lineBreaks()) {
      return;
    }

    if (event.inputType === 'insertLineBreak' || event.inputType === 'insertParagraph') {
      event.preventDefault();
      submitImplicitly(field);
      return;
    }

    if (event.inputType !== 'insertFromPaste') {
      return;
    }

    const pasted = event.data ?? event.dataTransfer?.getData('text/plain') ?? '';
    if (!/[\r\n]/.test(pasted)) {
      return;
    }

    event.preventDefault();
    // Deprecated, but the only way to insert text that Undo takes back.
    // eslint-disable-next-line @typescript-eslint/no-deprecated
    this._document.execCommand('insertText', false, pastedOnOneLine(pasted));
  }

  /** A `<textarea>` that can't be edited gets no `beforeinput`, but Enter in an `<input>` submits. */
  protected enterWhileBlocked(params: { event: Event; field: HTMLTextAreaElement }): void {
    const { event, field } = params;

    if (!this.blocked() || this.lineBreaks()) {
      return;
    }
    event.preventDefault();
    submitImplicitly(field);
  }

  /**
   * A press on the box outside the native element. On one of the field's own buttons it doesn't
   * take focus from the field; the app's interactive parts are left alone; anywhere else it
   * focuses the field.
   */
  protected press(params: { event: MouseEvent; box: HTMLElement }): void {
    const { event, box } = params;

    const target = event.target instanceof Element ? event.target : null;
    if (target?.closest('[data-kawai-text-field-button]')) {
      event.preventDefault();
      return;
    }

    const interactive = target?.closest(INTERACTIVE);
    if (interactive && box.contains(interactive)) {
      return;
    }

    event.preventDefault();
    this.focus();
  }

  protected clear(): void {
    if (!this.canClear()) {
      return;
    }
    // First, as the button disappears with the text.
    this.focus();
    this.value.set('');
  }

  protected togglePassword(event: MouseEvent): void {
    const field = this._field()?.nativeElement;
    if (!field || this.disabled()) {
      return;
    }

    const { selectionStart, selectionEnd } = field;
    const visible = !this.passwordVisible();
    const { shown, hidden } = this._stringsValue().password;

    this._setPasswordVisible(visible);

    // The keyboard (a click with no `detail`) stays on the button.
    if (event.detail > 0) {
      field.focus();
      field.setSelectionRange(selectionStart, selectionEnd);
    }

    this.announcement.set(this._withLabel(visible ? shown : hidden));
  }

  protected enter(): void {
    if (this._focusInside) {
      return;
    }
    this._focusInside = true;
    // Heard now, as part of the field's description.
    this._heardError = this.errorText();
  }

  /** Touched once focus leaves the whole control, not when it moves between its parts. */
  protected leave(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && this._elementRef.nativeElement.contains(next)) {
      return;
    }

    this._focusInside = false;
    clearTimeout(this._pauseTimer);
    this._typing.set(false);
    this.announcement.set('');
    this.touch.emit();
  }

  // #endregion Template methods

  // #region Private methods

  /** Whether the resolved variant sets a look (any state's property) to something but `none`. */
  private _setsLook(property: string): boolean {
    return Object.entries(this.styling.style()).some(
      ([name, value]) => name.startsWith(property) && value !== 'none',
    );
  }

  /** One message after a pause in typing: a new error first, then the count if the user typed. */
  private _announceAfterPause(): void {
    clearTimeout(this._pauseTimer);
    this._pauseTimer = setTimeout(() => {
      const error = this.errorText();
      const messages = [
        error === this._heardError ? '' : error,
        this._typing() ? this._counterText() : '',
      ].filter(Boolean);

      this._heardError = error;
      this._typing.set(false);

      if (this._focusInside && messages.length) {
        this.announcement.set(joinMessages(messages));
      }
    }, TYPING_PAUSE_MS);
  }

  /** Makes the native element show `value`, with the caret as far from the end as it was. */
  private _syncNative(): void {
    const field = this._field()?.nativeElement;
    const text = this.shownText();
    if (!field || field.value === text) {
      return;
    }

    const { selectionEnd } = field;
    const afterCaret = field.value.length - (selectionEnd ?? 0);

    field.value = text;

    // `null`: a type that has no caret to set (`email`). Only with focus, which Safari would move.
    if (selectionEnd === null || !field.matches(':focus')) {
      return;
    }

    const caret = Math.max(0, field.value.length - afterCaret);
    field.setSelectionRange(caret, caret);
  }

  /** Renders at once: the selection and a form being submitted can't wait for the new type. */
  private _setPasswordVisible(visible: boolean): void {
    if (visible === this.passwordVisible()) {
      return;
    }
    this.passwordVisible.set(visible);
    this._changeDetectorRef.detectChanges();
  }

  private _isOwnForm(event: Event): boolean {
    const form = this._field()?.nativeElement.form;
    return !!form && event.target === form;
  }

  private _withLabel(template: string): string {
    return template.replaceAll(LABEL_PLACEHOLDER, this.labelOptions().text);
  }

  // #endregion Private methods
}
