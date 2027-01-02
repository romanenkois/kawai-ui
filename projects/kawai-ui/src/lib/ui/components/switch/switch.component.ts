import { isPlatformBrowser } from '@angular/common';
import {
  Component,
  ElementRef,
  OnChanges,
  PLATFORM_ID,
  SimpleChanges,
  booleanAttribute,
  computed,
  effect,
  inject,
  input,
  isDevMode,
  model,
  output,
  signal,
  viewChild,
} from '@angular/core';

import { injectKawaiDefaults } from '../../../defaults/kawai-defaults';
import { injectKawaiHaptics } from '../../../utils/control/haptics';
import { warnAboutHostAria } from '../../../utils/control/host-aria';
import { touchAfterClick } from '../../../utils/control/touch';
import { KawaiDeepPartial, resolveValueChain } from '../../../utils/options/options';
import { HOST_STYLING, HostStyling } from '../../../utils/styling/host-styling';
import { injectKawaiStyling } from '../../../utils/styling/styling';
import { KawaiLabelDirective } from '../../directives/label/label.directive';
import { KawaiLabelOptions } from '../../directives/label/label.model';
import { marksRequired, resolveLabelChain } from '../../directives/label/label.util';
import { KawaiTooltipDirective } from '../../directives/tooltip/tooltip.directive';
import { KawaiTooltipOptions } from '../../directives/tooltip/tooltip.model';
import type { KawaiDisabledStyle } from '../../shared/disabled/disabled.model';
import type { KawaiHaptics } from '../../shared/haptics/haptics.model';
import type { KawaiAppLookName, KawaiLook } from '../../shared/look/look.model';
import type { KawaiMotion } from '../../shared/motion/motion.model';
import { resolveStringsChain } from '../../shared/strings/strings.util';
import { KawaiSpinnerComponent } from '../spinner/spinner.component';
import { KAWAI_SWITCH_DEFAULTS } from './switch.constant';
import {
  KawaiSwitchDefaultsConfig,
  KawaiSwitchIndicator,
  KawaiSwitchReadonlyStyle,
  KawaiSwitchSize,
  KawaiSwitchSizeOptions,
  KawaiSwitchStrings,
  KawaiSwitchVariant,
  KawaiSwitchVariantValues,
} from './switch.model';

/** Stands for the label text in `strings.status.loading`. */
const LABEL_PLACEHOLDER = '{label}';

/** The native attributes the switch takes as inputs and hands to its input. */
const NATIVE_ATTRIBUTES = ['aria-describedby'] as const;

let nextId = 0;

/**
 * A labelled on/off switch for a setting that takes effect at once (a debug flag, a player
 * setting). A native checkbox with the `switch` role, drawn as a track and thumb: a click on it
 * or its label, Space and Enter toggle it (Enter never submits a surrounding form). Some screen
 * readers (NVDA with Firefox, iOS VoiceOver) call it a checkbox.
 *
 * A form control: bind `[(value)]`, or use it with Signal Forms (`[formField]`), reactive forms
 * (`formControlName`) or `ngModel`, which all drive it through Angular's signal form-control
 * contract, with no `ControlValueAccessor`: they write `value` and set `disabled`, `required`,
 * `invalid` and `touched`; Signal Forms also sets `readonly` from the schema. `touch` fires, and
 * a form marks the control touched, when focus leaves it, or on a click while focus isn't on it
 * (Safari and Firefox on macOS don't focus a clicked checkbox). Screen readers hear "invalid"
 * only once it is touched. `focus()` focuses the switch, as Signal Forms' `focusBoundControl()`
 * does.
 *
 * `disabled`, `readonly` and `loading` keep it focusable and announced, but nothing changes the
 * value: `disabled` looks faded, `readonly` as `readonlyStyle` says (a gray track by default),
 * and `loading` (set by the app while it applies a slow change) puts a spinner on the thumb and
 * says `strings.status.loading` once it has lasted `statusAnnounceDelay`. When `loading` ends, a
 * switch whose bound `value` was never set to the user's toggle goes back to it (a failed apply).
 *
 * `label` takes the text or {@link KawaiLabelOptions}; it sits above the switch, or beside it with
 * `position: 'start'`, and its text never changes with the state. `indicator` shows the state
 * besides colour: icons on the thumb, `strings.on` / `strings.off` text after the track (cut off with an
 * ellipsis and a tooltip when there is no room), or both; screen readers don't hear it, they hear
 * the state itself. `aria-describedby` (e.g. the id of the app's error
 * message) reaches the switch. Configuration left out comes from `provideKawaiDefaults()` levels,
 * then `KAWAI_SWITCH_DEFAULTS`.
 */
@Component({
  selector: 'kawai-switch',
  styleUrl: './switch.component.scss',
  templateUrl: './switch.component.html',
  imports: [KawaiLabelDirective, KawaiSpinnerComponent, KawaiTooltipDirective],
  viewProviders: [
    {
      provide: HOST_STYLING,
      useFactory: (): HostStyling => inject(KawaiSwitchComponent),
    },
  ],
  host: {
    '[style]': 'styling.style()',
    '[class]': 'styling.hostClass()',
    '[class.label-start]': "labelOptions().position === 'start'",
    '[class.checked]': 'value()',
    '[class.disabled]': 'disabled()',
    '[class.readonly]': 'readonly()',
    '[class.loading]': 'loading()',
    '[class.hollow]': "readonly() && readonlyStyleValue() === 'hollow'",
    '(focusout)': 'leave($event)',
  },
})
export class KawaiSwitchComponent<Look extends KawaiLook = KawaiAppLookName> implements OnChanges {
  private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly _platformId = inject(PLATFORM_ID);

  private readonly _defaultLevels = injectKawaiDefaults();

  // #region Inputs

  /** Label text, or {@link KawaiLabelOptions}. Its text also names the switch. */
  readonly label = input.required<string | KawaiDeepPartial<KawaiLabelOptions>>();
  /**
   * Whether the switch is on. Two-way: `[(value)]`. A toggle by the user emits `valueChange`; a
   * value set from outside (a binding or a form) doesn't. A one-way `[value]` with no handler
   * doesn't hold what is shown: the user's toggle still shows.
   *
   * A one-way `[value]` that the parent only sets once a slow apply succeeds works too: when
   * `loading` ends and the bound value still differs from the shown one (the apply failed), the
   * switch goes back to the bound value and emits it in `valueChange`, so ignore a change equal
   * to your own value. Set the value before, or together with, turning `loading` off.
   */
  readonly value = model<boolean>(false);
  /**
   * The app is applying a change: a spinner sits on the thumb, and nothing toggles the switch.
   * It stays focusable and isn't announced as disabled; screen readers hear
   * `strings.status.loading` once it has lasted `statusAnnounceDelay`. The parent sets it back to
   * `false`; if the bound `value` then differs from the shown one, the switch goes back to it
   * (see `value`).
   */
  readonly loading = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * Nothing changes the value, and it looks faded. It stays focusable (`aria-disabled`), so
   * screen reader users still find it and hear its state. Forms set it from the control's
   * disabled state.
   */
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * Nothing changes the value, but the switch doesn't look disabled: `readonlyStyle` says how it
   * looks. It stays focusable. Signal Forms sets it from the schema's `readonly()`.
   */
  readonly readonly = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * The switch must be on: the label shows its `requiredMark` (`*`), and screen readers say
   * "required". Signal Forms sets it from the schema's `required()`, which counts `false` as
   * empty. Reactive forms set it only from `Validators.required`, which a switch always passes, and
   * overwrite what you bind; `Validators.requiredTrue` validates without setting it, so give the
   * control both. It doesn't validate by itself.
   */
  readonly required = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * The value is invalid: screen readers say "invalid", once `touched`. Forms set it from the
   * control's validity. Link the error text with `aria-describedby`.
   */
  readonly invalid = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * The user has been through the control: only then do screen readers hear `invalid`. Forms
   * set it (and write `false` at the start). Default `true`, so an app that binds `[invalid]` by
   * hand without `[touched]` has it heard at once.
   */
  readonly touched = input<boolean, unknown>(true, { transform: booleanAttribute });
  /**
   * What shows the state besides colour: `icons`, `text` (`strings.on` / `strings.off`), `both`, or `null` for
   * nothing. Default `icons`.
   */
  readonly indicator = input<KawaiSwitchIndicator | null>();
  /**
   * How a read-only switch stands apart: `locked` (default: flat gray, with no outline) or `hollow`
   * (outlined, its thumb a ring). Best set once for the app with
   * `provideKawaiDefaults()`, so all switches agree.
   */
  readonly readonlyStyle = input<KawaiSwitchReadonlyStyle>();
  /**
   * The text the switch writes itself, for translation ({@link KawaiSwitchStrings}): the indicator
   * text `on` and `off`, and `status.loading`, what screen readers hear while loading, where
   * `{label}` is replaced with the label text. Default
   * `{ on: 'On', off: 'Off', status: { loading: 'Applying {label}' } }`.
   */
  readonly strings = input<KawaiDeepPartial<KawaiSwitchStrings>>();
  /**
   * Milliseconds `loading` must last before `strings.status.loading` is announced; `0` announces it
   * once the switch has rendered. Default `2000`.
   */
  readonly statusAnnounceDelay = input<number>();
  /** Native `aria-describedby` of the switch, e.g. the id of the app's error or hint text. */
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' });
  /**
   * What the switch is made of: `plain`, `raised`, `glass` or a look of the app's own, defined
   * under `looks` in `provideKawaiDefaults()`. Default `plain`. See {@link KawaiLookRegistry}.
   */
  readonly look = input<Look>();
  /**
   * The colors: a variant its look has. Default `primary`. See
   * {@link KawaiSwitchVariantRegistry}.
   */
  readonly variant = input<KawaiSwitchVariant<Look>>();
  /**
   * A name from `switch.sizes` in `provideKawaiDefaults()`: `sm`, `md` (default) or `lg` built in.
   * See {@link KawaiSwitchSizeRegistry}.
   */
  readonly size = input<KawaiSwitchSize>();
  /**
   * What fades while it is disabled: `control` (default), or `all`, the label too. Beats
   * `switch.disabledStyle` and the shared `disabledStyle` key in `provideKawaiDefaults()`. See
   * {@link KawaiDisabledStyle}.
   */
  readonly disabledStyle = input<KawaiDisabledStyle>();
  /**
   * How much the switch moves: `none`, `subtle` (default) or `expressive`. Beats
   * `switch.motion` and the shared `motion` key in `provideKawaiDefaults()`. See
   * {@link KawaiMotion}.
   */
  readonly motion = input<KawaiMotion>();
  /**
   * What the user feels on a phone when they toggle it: `false` (default), `true` for the
   * browser's vibration, or your own. Plays `on` and `off`. Beats `switch.haptics` and the shared
   * `haptics` key in `provideKawaiDefaults()`. See {@link KawaiHaptics}.
   */
  readonly haptics = input<KawaiHaptics>();
  /**
   * Focus has left the switch, or a click didn't focus it. Forms listen to it to mark the
   * control touched.
   */
  readonly touch = output<void>();

  // #endregion Inputs

  // #region Queries

  private readonly _field = viewChild<ElementRef<HTMLInputElement>>('field');

  // #endregion Queries

  // #region Internal state

  private readonly _browser = isPlatformBrowser(this._platformId);
  /** Whether loading has lasted the announce delay, so its message goes in the status region. */
  private readonly _loadingHeard = signal<boolean>(false);
  private readonly _id = nextId++;
  protected readonly inputId = `kawai-switch-${this._id}`;
  protected readonly labelId = `kawai-switch-${this._id}-label`;
  /** The value last written from outside (a binding or a form); `undefined` while none was. */
  private _boundValue: boolean | undefined;
  /** `loading` as of the last change of inputs, to see it end. */
  private _wasLoading = false;

  // #endregion Internal state

  // #region Derived state

  /** The variant's colors and the size's lengths, as private properties on the host. */
  protected readonly styling = injectKawaiStyling<KawaiSwitchVariantValues, KawaiSwitchSizeOptions>(
    {
      component: 'switch',
      key: 'switch',
      look: this.look,
      variant: this.variant,
      size: this.size,
      motion: this.motion,
      disabledStyle: this.disabledStyle,
      defaults: KAWAI_SWITCH_DEFAULTS,
    },
  );
  /** Plays the haptic of a user's action; see {@link injectKawaiHaptics}. */
  private readonly _playHaptic = injectKawaiHaptics({
    key: (level) => level.switch,
    haptics: this.haptics,
    defaults: KAWAI_SWITCH_DEFAULTS,
  });
  /** `disabled`, `readonly` or `loading`: nothing may change the value. */
  private readonly _blocked = computed<boolean>(
    () => this.disabled() || this.readonly() || this.loading(),
  );
  /** What screen readers hear: `invalid`, once `touched`. */
  protected readonly invalidHeard = computed<boolean>(() => this.invalid() && this.touched());
  /** `provideKawaiDefaults()` levels above this switch, app level first. */
  private readonly _defaults = computed<readonly (KawaiSwitchDefaultsConfig | undefined)[]>(() =>
    this._defaultLevels().map((level) => level.switch),
  );
  protected readonly labelOptions = computed<KawaiLabelOptions>(() =>
    resolveLabelChain({
      levels: this._defaultLevels(),
      own: (level) => level.switch?.label,
      input: this.label(),
      defaults: KAWAI_SWITCH_DEFAULTS.label,
    }),
  );
  /** The label shows its required mark. */
  protected readonly labelRequired = computed<boolean>(() =>
    marksRequired({
      label: this.labelOptions(),
      required: this.required(),
      locked: this.disabled() || this.readonly(),
    }),
  );
  private readonly _indicatorValue = computed<KawaiSwitchIndicator | null>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.indicator), this.indicator()],
      fallback: KAWAI_SWITCH_DEFAULTS.indicator,
    }),
  );
  protected readonly showIcons = computed<boolean>(() => {
    const indicator = this._indicatorValue();
    return indicator === 'icons' || indicator === 'both';
  });
  protected readonly showText = computed<boolean>(() => {
    const indicator = this._indicatorValue();
    return indicator === 'text' || indicator === 'both';
  });
  protected readonly readonlyStyleValue = computed<KawaiSwitchReadonlyStyle>(() =>
    resolveValueChain({
      levels: [...this._defaults().map((level) => level?.readonlyStyle), this.readonlyStyle()],
      fallback: KAWAI_SWITCH_DEFAULTS.readonlyStyle,
    }),
  );
  protected readonly stringsValue = computed<KawaiSwitchStrings>(() =>
    resolveStringsChain({
      levels: this._defaultLevels(),
      component: 'switch',
      own: (level) => level.switch?.strings,
      input: this.strings(),
      defaults: KAWAI_SWITCH_DEFAULTS.strings,
    }),
  );
  /** The state text shown now, for its tooltip when it is cut off. */
  protected readonly stateText = computed<string>(() => {
    const strings = this.stringsValue();
    return this.value() ? strings.on : strings.off;
  });
  protected readonly stateTooltip = computed<KawaiDeepPartial<KawaiTooltipOptions>>(() => ({
    text: this.stateText(),
    onlyWhenTruncated: true,
  }));
  private readonly _loadingMessage = computed<string>(() =>
    this.stringsValue().status.loading.replaceAll(LABEL_PLACEHOLDER, this.labelOptions().text),
  );
  private readonly _announceDelay = computed<number>(() =>
    resolveValueChain({
      levels: [
        ...this._defaults().map((level) => level?.statusAnnounceDelay),
        this.statusAnnounceDelay(),
      ],
      fallback: KAWAI_SWITCH_DEFAULTS.statusAnnounceDelay,
    }),
  );
  /** The text of the status region: announced once when it fills. */
  protected readonly statusMessage = computed<string>(() =>
    this.loading() && this._loadingHeard() ? this._loadingMessage() : '',
  );

  // #endregion Derived state

  // #region Lifecycle

  constructor() {
    // Static attributes are already on the host here; their inputs keep the values.
    const host = this._elementRef.nativeElement;
    for (const name of NATIVE_ATTRIBUTES) {
      host.removeAttribute(name);
    }

    // Loading starts a timer; when it ends first, nothing is said. Even a delay of 0 waits for a
    // timer, so a switch that renders already loading fills its status region after it is in
    // the page, where screen readers notice the change. Never on the server, where nothing is
    // announced and a pending timer would only hold up the render.
    effect((onCleanup) => {
      this._loadingHeard.set(false);
      if (!this.loading() || !this._browser) {
        return;
      }
      const timer = setTimeout(
        () => {
          this._loadingHeard.set(true);
        },
        Math.max(0, this._announceDelay()),
      );
      onCleanup(() => {
        clearTimeout(timer);
      });
    });

    if (isDevMode()) {
      effect(() => {
        if (this.labelOptions().text) {
          return;
        }
        console.warn('kawai-switch: `label` has no text, so the switch has no accessible name.');
      });
      warnAboutHostAria({
        host: host,
        selector: 'kawai-switch',
        inputs: NATIVE_ATTRIBUTES,
        target: 'switch',
      });
    }
  }

  /**
   * Keeps the value last bound from outside, and when `loading` ends goes back to it if the
   * parent never took the user's toggle (`[value]` one way, set only on a successful apply).
   * `[(value)]` and forms write the toggle back at once, so for them nothing changes here.
   */
  ngOnChanges(changes: SimpleChanges): void {
    if ('value' in changes) {
      this._boundValue = this.value();
    }

    const loading = this.loading();
    const ended = this._wasLoading && !loading;
    this._wasLoading = loading;

    if (ended && this._boundValue !== undefined && this.value() !== this._boundValue) {
      this.value.set(this._boundValue);
    }
  }

  // #endregion Lifecycle

  // #region Public methods

  /** Moves focus to the switch: e.g. to the first invalid field after a failed submit. */
  focus(options?: FocusOptions): void {
    this._field()?.nativeElement.focus(options);
  }

  // #endregion Public methods

  // #region Template methods

  /**
   * Every toggle comes through here: a click on the switch or its label, Space, and Enter. A
   * blocked one is cancelled, which puts the checkbox back as it was.
   */
  protected clicked(params: { event: MouseEvent; field: HTMLInputElement }): void {
    const { event, field } = params;

    const blocked = this._blocked();
    const on = field.checked;

    if (blocked) {
      event.preventDefault();
    } else {
      this.value.set(on);
    }
    touchAfterClick({ host: this._elementRef.nativeElement, touch: this.touch });

    if (!blocked) {
      this._playHaptic(on ? 'on' : 'off');
    }
  }

  /** Enter toggles like Space, instead of submitting a surrounding form; held down, only once. */
  protected enter(params: { event: Event; field: HTMLInputElement }): void {
    const { event, field } = params;

    event.preventDefault();
    if (event instanceof KeyboardEvent && event.repeat) {
      return;
    }
    field.click();
  }

  /** Touched once focus leaves the switch. */
  protected leave(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && this._elementRef.nativeElement.contains(next)) {
      return;
    }
    this.touch.emit();
  }

  // #endregion Template methods
}
