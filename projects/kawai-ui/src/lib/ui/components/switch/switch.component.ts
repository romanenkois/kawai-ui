import {
  Component,
  ElementRef,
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
import { warnAboutHostAria } from '../../../utils/host-aria';
import { KawaiDeepPartial, resolveOptionsChain, resolveValueChain } from '../../../utils/options';
import { touchAfterClick } from '../../../utils/touch';
import { LabelDirective } from '../../directives/label/label.directive';
import { KawaiLabelOptions } from '../../directives/label/label.model';
import { resolveLabelChain } from '../../directives/label/label.util';
import { SpinnerComponent } from '../spinner/spinner.component';
import { KAWAI_SWITCH_DEFAULTS } from './switch.constant';
import { SwitchDefaultsConfig, SwitchIndicator, SwitchStateLabels } from './switch.model';

/** Stands for the label text in `loadingLabel`. */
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
 * value: `disabled` looks muted, `readonly` outlined, and `loading` (set by the app while it
 * applies a slow change) puts a spinner on the thumb and says `loadingLabel` once it has lasted
 * `loadingAnnounceDelay`.
 *
 * `label` takes the text or {@link KawaiLabelOptions}; it sits above the switch, or beside it with
 * `position: 'start'`, and its text never changes with the state. `indicator` shows the state
 * besides colour: icons on the thumb, `stateLabels` text after the track, or both; screen readers
 * don't hear it, they hear the state itself. `aria-describedby` (e.g. the id of the app's error
 * message) reaches the switch. Configuration left out comes from `provideKawaiDefaults()` levels,
 * then `KAWAI_SWITCH_DEFAULTS`.
 */
@Component({
  selector: 'kawai-switch',
  host: {
    '[class.label-start]': "labelOptions().position === 'start'",
    '[class.checked]': 'value()',
    '[class.disabled]': 'disabled()',
    '[class.readonly]': 'readonly()',
    '[class.loading]': 'loading()',
    '(focusout)': 'leave($event)',
  },
  imports: [LabelDirective, SpinnerComponent],
  templateUrl: './switch.component.html',
  styleUrl: './switch.component.scss',
})
export class SwitchComponent {
  /** Label text, or {@link KawaiLabelOptions}. Its text also names the switch. */
  readonly label = input.required<string | KawaiDeepPartial<KawaiLabelOptions>>();
  /**
   * Whether the switch is on. Two-way: `[(value)]`. A toggle by the user emits `valueChange`; a
   * value set from outside (a binding or a form) doesn't.
   */
  readonly value = model<boolean>(false);
  /**
   * The app is applying a change: a spinner sits on the thumb, and nothing toggles the switch.
   * It stays focusable and isn't announced as disabled; screen readers hear `loadingLabel` once
   * it has lasted `loadingAnnounceDelay`. The parent sets it back to `false`.
   */
  readonly loading = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * Nothing changes the value, and it looks muted. It stays focusable (`aria-disabled`), so
   * screen reader users still find it and hear its state. Forms set it from the control's
   * disabled state.
   */
  readonly disabled = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * Nothing changes the value, but the switch doesn't look disabled: it is outlined, with no
   * fill. It stays focusable. Signal Forms sets it from the schema's `readonly()`.
   */
  readonly readonly = input<boolean, unknown>(false, { transform: booleanAttribute });
  /**
   * The switch must be on: screen readers say "required". Signal Forms sets it from the schema's
   * `required()`, which counts `false` as empty. Reactive forms set it only from
   * `Validators.required`, which a switch always passes; their `Validators.requiredTrue`
   * validates without setting it. It doesn't validate by itself.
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
   * What shows the state besides colour: `icons`, `text` (`stateLabels`), `both`, or `null` for
   * nothing. Default `icons`.
   */
  readonly indicator = input<SwitchIndicator | null>();
  /** The indicator text, for translation. Default `On` and `Off`. */
  readonly stateLabels = input<KawaiDeepPartial<SwitchStateLabels>>();
  /**
   * What screen readers hear while `loading`; `{label}` is replaced with the label text. Default
   * `Applying {label}`.
   */
  readonly loadingLabel = input<string>();
  /**
   * Milliseconds `loading` must last before `loadingLabel` is announced; `0` announces it at
   * once. Default `2000`.
   */
  readonly loadingAnnounceDelay = input<number>();
  /** Native `aria-describedby` of the switch, e.g. the id of the app's error or hint text. */
  readonly ariaDescribedby = input<string | undefined>(undefined, { alias: 'aria-describedby' });
  /**
   * Focus has left the switch, or a click didn't focus it. Forms listen to it to mark the
   * control touched.
   */
  readonly touch = output<void>();

  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly field = viewChild<ElementRef<HTMLInputElement>>('field');
  /** `disabled`, `readonly` or `loading`: nothing may change the value. */
  private readonly blocked = computed<boolean>(
    () => this.disabled() || this.readonly() || this.loading(),
  );
  /** What screen readers hear: `invalid`, once `touched`. */
  protected readonly invalidHeard = computed<boolean>(() => this.invalid() && this.touched());

  private readonly defaultLevels = injectKawaiDefaults();
  /** `provideKawaiDefaults()` levels above this switch, app level first. */
  private readonly defaults = computed<readonly (SwitchDefaultsConfig | undefined)[]>(() =>
    this.defaultLevels().map((level) => level.switch),
  );
  protected readonly labelOptions = computed<KawaiLabelOptions>(() =>
    resolveLabelChain(
      this.defaultLevels(),
      (level) => level.switch?.label,
      this.label(),
      KAWAI_SWITCH_DEFAULTS.label,
    ),
  );
  private readonly indicatorValue = computed<SwitchIndicator | null>(() =>
    resolveValueChain(
      [...this.defaults().map((level) => level?.indicator), this.indicator()],
      KAWAI_SWITCH_DEFAULTS.indicator,
    ),
  );
  protected readonly showIcons = computed<boolean>(() => {
    const indicator = this.indicatorValue();
    return indicator === 'icons' || indicator === 'both';
  });
  protected readonly showText = computed<boolean>(() => {
    const indicator = this.indicatorValue();
    return indicator === 'text' || indicator === 'both';
  });
  protected readonly stateLabelsValue = computed<SwitchStateLabels>(() =>
    resolveOptionsChain(
      [...this.defaults().map((level) => level?.stateLabels), this.stateLabels()],
      KAWAI_SWITCH_DEFAULTS.stateLabels,
      'on',
    ),
  );
  private readonly loadingMessage = computed<string>(() =>
    resolveValueChain(
      [...this.defaults().map((level) => level?.loadingLabel), this.loadingLabel()],
      KAWAI_SWITCH_DEFAULTS.loadingLabel,
    ).replaceAll(LABEL_PLACEHOLDER, this.labelOptions().text),
  );
  private readonly announceDelay = computed<number>(() =>
    resolveValueChain(
      [...this.defaults().map((level) => level?.loadingAnnounceDelay), this.loadingAnnounceDelay()],
      KAWAI_SWITCH_DEFAULTS.loadingAnnounceDelay,
    ),
  );
  /** Whether loading has lasted the announce delay, so its message goes in the status region. */
  private readonly loadingHeard = signal<boolean>(false);
  /** The text of the status region: announced once when it fills. */
  protected readonly statusMessage = computed<string>(() =>
    this.loading() && this.loadingHeard() ? this.loadingMessage() : '',
  );

  protected readonly inputId = `kawai-switch-${nextId++}`;

  constructor() {
    // Static attributes are already on the host here; their inputs keep the values.
    const host = this.host.nativeElement;
    for (const name of NATIVE_ATTRIBUTES) host.removeAttribute(name);

    // Loading starts a timer; when it ends first, nothing is said.
    effect((onCleanup) => {
      this.loadingHeard.set(false);
      if (!this.loading()) return;
      const delay = this.announceDelay();
      if (delay <= 0) {
        this.loadingHeard.set(true);
        return;
      }
      const timer = setTimeout(() => {
        this.loadingHeard.set(true);
      }, delay);
      onCleanup(() => {
        clearTimeout(timer);
      });
    });

    if (isDevMode()) {
      effect(() => {
        if (this.labelOptions().text) return;
        console.warn('kawai-switch: `label` has no text, so the switch has no accessible name.');
      });
      warnAboutHostAria(host, 'kawai-switch', NATIVE_ATTRIBUTES, 'switch');
    }
  }

  /** Moves focus to the switch: e.g. to the first invalid field after a failed submit. */
  focus(options?: FocusOptions): void {
    this.field()?.nativeElement.focus(options);
  }

  /**
   * Every toggle comes through here: a click on the switch or its label, Space, and Enter. A
   * blocked one is cancelled, which puts the checkbox back as it was.
   */
  protected clicked(event: MouseEvent, field: HTMLInputElement): void {
    if (this.blocked()) event.preventDefault();
    else this.value.set(field.checked);
    touchAfterClick(this.host.nativeElement, this.touch);
  }

  /** Enter toggles like Space, instead of submitting a surrounding form; held down, only once. */
  protected enter(event: Event, field: HTMLInputElement): void {
    event.preventDefault();
    if (event instanceof KeyboardEvent && event.repeat) return;
    field.click();
  }

  /** Touched once focus leaves the switch. */
  protected leave(event: FocusEvent): void {
    const next = event.relatedTarget;
    if (next instanceof Node && this.host.nativeElement.contains(next)) return;
    this.touch.emit();
  }
}
