import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  ElementRef,
  Injector,
  NgZone,
  TemplateRef,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  input,
  isDevMode,
  linkedSignal,
  output,
  signal,
  untracked,
  viewChildren,
} from '@angular/core';

import { hasTabStop } from '../../../utils/popup/popup-dom';
import { Typeahead, findByText, isTyping } from '../../../utils/typeahead';
import { KawaiSpinnerComponent } from '../../components/spinner/spinner.component';
import { isClipped } from '../../directives/tooltip/tooltip.controller';
import { joinMessages } from '../field/field.util';
import type { KawaiLook } from '../look/look.model';
import type { KawaiMotion } from '../motion/motion.model';
import { SelectLimitTooltipDirective } from './select-limit-tooltip.directive';
import { SelectOptionTextDirective } from './select-option-text.directive';
import type { KawaiSelectOptionMark, KawaiSelectOptionOverflow } from './select.model';
import type { SelectRow } from './select.util';

/** How many options Page Up and Page Down move by. */
const PAGE = 10;
/** With more options than this the list scrolls, so it keeps the room of its scrollbar. */
const LONG_FROM = 8;

/**
 * Whether more options were asked for: `asked`, then `loading` while the app loads them, then `done`
 * if that ended without any. Other options bring it back to `no`.
 */
type Asked = 'no' | 'asked' | 'loading' | 'done';

/** What {@link Asked} follows. */
interface AskedSource {
  rows: readonly SelectRow<unknown>[];
  loading: boolean;
}

const NONE: ReadonlySet<number> = new Set<number>();

/** An option at a limit, being asked why. */
interface Hinted {
  index: number;
  /** Whether its text is cut off. */
  isCut: boolean;
  /** How often it was pressed since. */
  presses: number;
}

/** The tooltip that answers. */
interface Hint {
  index: number;
  text: string;
  presses: number;
}

/**
 * Library internal, not exported: the options in a select's popup, the part that scrolls. The
 * focus is really on an option (roving `tabindex`), so phones' screen readers follow it too. It
 * knows which option is active; what is chosen and what choosing does are the select's.
 */
@Component({
  selector: 'kawai-select-list',
  styleUrl: './select-list.component.scss',
  templateUrl: './select-list.component.html',
  imports: [
    KawaiSpinnerComponent,
    NgTemplateOutlet,
    SelectLimitTooltipDirective,
    SelectOptionTextDirective,
  ],
  host: {
    '[class.long]': `rows().length > ${LONG_FROM}`,
    '[class.wraps]': 'wraps()',
    '[class.readonly]': 'readonly()',
    '[class.still]': "motion() === 'none'",
    '[class.slides]': 'slides()',
    '[class.expressive]': "motion() === 'expressive'",
    '(click)': 'clicked($event)',
    '(keydown)': 'keyed($event)',
    '(pointermove)': 'pointed($event)',
    '(scroll)': 'scrolled()',
  },
})
export class SelectListComponent {
  private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly _injector = inject(Injector);
  private readonly _ngZone = inject(NgZone);

  // #region Inputs

  /** The component's kebab-case name (`select`), for warnings. */
  readonly component = input.required<string>();
  readonly rows = input.required<readonly SelectRow<unknown>[]>();
  /** The places of the chosen options. */
  readonly selected = input.required<ReadonlySet<number>>();
  /** Whether more than one may be chosen: screen readers hear it with the list. */
  readonly multiple = input<boolean>(false);
  readonly listId = input.required<string>();
  /** The list's accessible name. */
  readonly label = input.required<string>();
  readonly mark = input.required<KawaiSelectOptionMark>();
  readonly overflow = input.required<KawaiSelectOptionOverflow>();
  readonly readonly = input.required<boolean>();
  readonly loading = input.required<boolean>();
  readonly loadingText = input.required<string>();
  readonly emptyText = input.required<string>();
  readonly hasMore = input.required<boolean>();
  /** Its component's look, for the spinner. */
  readonly look = input.required<KawaiLook>();
  /** How much its component moves. */
  readonly motion = input.required<KawaiMotion>();
  /** `motion: 'expressive'`, where `mark` may change: the checkboxes fade, and the content slides. */
  readonly slides = input<boolean>(false);
  /** Whether the popup is open and placed, so the list can be measured. */
  readonly shown = input.required<boolean>();
  /** The places of the disabled options that could be chosen but for a limit. */
  readonly limited = input<ReadonlySet<number>>(NONE);
  /** Why those can't be: heard with each of them. */
  readonly limitText = input<string>('');
  /** Whether it is also seen, in a tooltip. */
  readonly limitTooltip = input<boolean>(false);
  readonly template = input<TemplateRef<unknown> | null>(null);
  readonly emptyTemplate = input<TemplateRef<unknown> | null>(null);
  readonly loadingTemplate = input<TemplateRef<unknown> | null>(null);
  /** Shared with the closed field, where a word may have started. */
  readonly typeahead = input.required<Typeahead>();

  /** An option that can be chosen was: its place. */
  readonly picked = output<number>();
  /**
   * The end is near, while there is more: once for these options. If loading ended without others,
   * again only when the user goes on: a server that fails must not be asked without end.
   */
  readonly nearEnd = output<void>();

  // #endregion Inputs

  // #region Queries

  /** What the app's template draws, in the options' order. */
  private readonly _drawn = viewChildren<ElementRef<HTMLElement>>('drawn');

  // #endregion Queries

  // #region Internal state

  /** The option the keyboard went to last; there may be fewer options since (see `active`). */
  private readonly _active = signal<number>(0);
  private readonly _asked = linkedSignal<AskedSource, Asked>({
    source: () => ({ rows: this.rows(), loading: this.loading() }),
    computation: ({ rows, loading }, previous) => {
      if (!previous || !hasSameOptions({ first: previous.source.rows, second: rows })) {
        return 'no';
      }
      if (previous.value === 'asked' && loading) {
        return 'loading';
      }
      return previous.value === 'loading' && !loading ? 'done' : previous.value;
    },
  });
  /** The option at a limit the mouse, the keyboard or a press is on: only it has a tooltip. */
  private readonly _hinted = signal<Hinted | null>(null);
  /** The option that shakes now. */
  protected readonly shaken = signal<number | null>(null);
  private _scrollTop = 0;
  /** Where the mouse was: a list that scrolls under a resting one sends the same place again. */
  private _pointer: { x: number; y: number } | null = null;

  /**
   * The options whose template doesn't show their label (an icon, a number): they get it unseen, so
   * they are heard by it. The others are heard as they are shown.
   */
  protected readonly unnamed = signal<ReadonlySet<number>>(new Set<number>());

  // #endregion Internal state

  // #region Derived state

  /** The place of the option the keyboard is on: always one there is, so Tab reaches the list. */
  protected readonly active = computed<number>(() =>
    Math.max(Math.min(this._active(), this.rows().length - 1), 0),
  );
  protected readonly wraps = computed<boolean>(() => this.overflow() === 'wrap');
  protected readonly limitId = computed<string>(() => `${this.listId()}-limit`);
  /** The tooltip of {@link _hinted}: why, after the option's text where that is cut off. */
  protected readonly hint = computed<Hint | null>(() => {
    const hinted = this._hinted();
    if (!hinted || !this.limitTooltip() || !this.shown() || !this.limited().has(hinted.index)) {
      return null;
    }
    const { index, isCut, presses } = hinted;
    const why = this.limitText();
    return {
      index: index,
      text: isCut ? joinMessages([this.rows()[index].label, why]) : why,
      presses: presses,
    };
  });

  // #endregion Derived state

  // #region Lifecycle

  constructor() {
    // A short first page may not fill the list, so there is nothing to scroll.
    afterRenderEffect(() => {
      this.rows();
      this.loading();
      this.hasMore();
      if (this.shown()) {
        untracked(() => {
          this._askForMore();
        });
      }
    });

    afterRenderEffect(() => {
      const rows = this.rows();
      if (!this.shown() || !this.template()) {
        return;
      }
      const drawn = this._drawn();
      const unnamed = rows.flatMap(({ label }, index) =>
        drawn[index].nativeElement.textContent.includes(label) ? [] : [index],
      );
      this.unnamed.set(new Set<number>(unnamed));
    });

    if (isDevMode()) {
      let warned = false;
      afterRenderEffect(() => {
        const drawn = this._drawn();
        if (warned || !this.shown() || !this.template()) {
          return;
        }
        if (!drawn.some(({ nativeElement }) => hasTabStop(nativeElement))) {
          return;
        }
        warned = true;
        console.warn(
          `kawai-${this.component()}: there is a control in the option template. Screen readers skip ` +
            'it, and a click on it chooses the option. Put it in the header or footer instead.',
        );
      });
    }
  }

  // #endregion Lifecycle

  // #region Public methods

  /**
   * Makes an option the active one, in the middle of the list if it was out of view, and returns
   * its element to focus; `null` with no options.
   */
  start(index: number): HTMLElement | null {
    const last = this.rows().length - 1;
    if (last < 0) {
      return null;
    }
    const active = Math.min(Math.max(index, 0), last);

    this._active.set(active);
    this._hint({ index: active });
    const element = this._element(active);
    if (element) {
      this._scrollTo({ element: element, centred: true });
    }
    return element;
  }

  /** The active option's element, also after the options changed; `null` with none. */
  current(): HTMLElement | null {
    return this.rows().length > 0 ? this._element(this.active()) : null;
  }

  /** A key pressed in the list, or on the popup around it. */
  keyed(event: KeyboardEvent): void {
    if (event.defaultPrevented || this.rows().length === 0) {
      return;
    }
    const typeahead = this.typeahead();

    if (isTyping({ event: event, typeahead: typeahead })) {
      event.preventDefault();
      const text = typeahead.add(event.key);
      const found = findByText({ rows: this.rows(), text: text, active: this.active() });
      if (found !== -1) {
        this._moveTo(found);
      }
      return;
    }
    if (event.ctrlKey || event.metaKey || event.altKey) {
      return;
    }

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      // Held down since the press that opened the list.
      if (!event.repeat) {
        this._pick(this.active());
      }
      return;
    }

    const target = this._targetOf(event.key);
    if (target === null) {
      return;
    }
    event.preventDefault();
    typeahead.clear();
    this._moveTo(target);
  }

  // #endregion Public methods

  // #region Template methods

  protected clicked(event: Event): void {
    const index = this._indexAt(event);
    if (index === null) {
      return;
    }
    this._active.set(index);
    this._pick(index);
  }

  /** The mouse makes an option active only by moving, so the keyboard isn't fought by a resting one. */
  protected pointed(event: PointerEvent): void {
    const { clientX: x, clientY: y } = event;
    const moved = this._pointer?.x !== x || this._pointer.y !== y;
    this._pointer = { x: x, y: y };

    const index = this._indexAt(event);
    if (!moved || event.pointerType !== 'mouse' || index === null) {
      return;
    }
    this._hint({ index: index });
    if (index === this.active() || this.rows()[index].disabled) {
      return;
    }
    this._active.set(index);
    // Not from a control in the header the user is typing in.
    if (this._elementRef.nativeElement.matches(':focus-within')) {
      this._element(index)?.focus({ preventScroll: true, focusVisible: false });
    }
  }

  /** Only further down: a list that gets shorter (the loading row goes) scrolls up by itself. */
  protected scrolled(): void {
    const { scrollTop } = this._elementRef.nativeElement;
    const isDown = scrollTop > this._scrollTop;
    this._scrollTop = scrollTop;

    if (isDown) {
      this._wentOn();
    }
  }

  /** Not by an animation in the app's own template. */
  protected shakeEnded(params: { event: Event; index: number }): void {
    const { event, index } = params;
    if (event.target === event.currentTarget && this.shaken() === index) {
      this.shaken.set(null);
    }
  }

  // #endregion Template methods

  // #region Private methods

  private _askForMore(): void {
    // Read first, so it follows `loading` also while nothing is asked.
    const asked = this._asked();
    if (!this.shown() || !this.hasMore() || this.loading() || asked !== 'no') {
      return;
    }
    const { scrollHeight, scrollTop, clientHeight } = this._elementRef.nativeElement;
    if (scrollHeight - scrollTop - clientHeight > clientHeight) {
      return;
    }
    this._asked.set('asked');
    // Render hooks run outside Angular's zone, where an app that has one expects its outputs.
    this._ngZone.run(() => {
      this.nearEnd.emit();
    });
  }

  /** The user went on down the list, which may ask again for what didn't come. */
  private _wentOn(): void {
    if (this._asked() === 'done') {
      this._asked.set('no');
    }
    this._askForMore();
  }

  /** Where a key goes; `null` for one the list has no use for. */
  private _targetOf(key: string): number | null {
    const active = this.active();
    const last = this.rows().length - 1;

    switch (key) {
      case 'ArrowDown':
        return Math.min(active + 1, last);
      case 'ArrowUp':
        return Math.max(active - 1, 0);
      case 'PageDown':
        return Math.min(active + PAGE, last);
      case 'PageUp':
        return Math.max(active - PAGE, 0);
      case 'Home':
        return 0;
      case 'End':
        return last;
      default:
        return null;
    }
  }

  private _moveTo(index: number): void {
    // Down on the last option goes nowhere, but is how the keyboard asks for more.
    const isOnward = index > this.active() || index === this.rows().length - 1;
    this._active.set(index);
    this._hint({ index: index });
    const element = this._element(index);
    if (!element) {
      return;
    }
    element.focus({ preventScroll: true });
    this._scrollTo({ element: element, centred: false });
    if (isOnward) {
      this._wentOn();
    }
  }

  private _pick(index: number): void {
    if (this.readonly()) {
      return;
    }
    if (this.rows()[index].disabled) {
      this._hint({ index: index, pressed: true });
      this._shake(index);
      return;
    }
    this._hinted.set(null);
    this.picked.emit(index);
  }

  /** Has the option say why it can't be chosen, if a limit is why; the one before stops. */
  private _hint(params: { index: number; pressed?: boolean }): void {
    const { index, pressed = false } = params;
    const hinted = this._hinted();
    if (hinted?.index === index && !pressed) {
      return;
    }
    if (!this.limited().has(index)) {
      this._hinted.set(null);
      return;
    }

    const text = this._element(index)?.querySelector<HTMLElement>(':scope > .row > .text');
    const presses = hinted?.index === index ? hinted.presses : 0;
    this._hinted.set({
      index: index,
      isCut: !!text && isClipped(text),
      presses: pressed ? presses + 1 : presses,
    });
  }

  /** Side to side: no. A press while it still shakes changes nothing. */
  private _shake(index: number): void {
    if (this.motion() !== 'expressive') {
      return;
    }
    this.shaken.set(index);

    // Reduced motion, or the app's CSS, may have turned it off: then nothing says that it ended.
    afterNextRender(
      () => {
        const row = this._element(index)?.querySelector(':scope > .row');
        const runs =
          typeof row?.getAnimations === 'function' &&
          row.getAnimations().some((animation) => 'animationName' in animation);
        if (!runs && this.shaken() === index) {
          this.shaken.set(null);
        }
      },
      { injector: this._injector },
    );
  }

  private _element(index: number): HTMLElement | null {
    return this._elementRef.nativeElement.querySelector<HTMLElement>(
      `[data-kawai-select-option="${index}"]`,
    );
  }

  /** By an attribute of the library's own: the app's template may have any class. */
  private _indexAt(event: Event): number | null {
    const target = event.target instanceof Element ? event.target : null;
    const option = target?.closest('[data-kawai-select-option]');
    return option ? Number(option.getAttribute('data-kawai-select-option')) : null;
  }

  /** Scrolls only the list: `scrollIntoView()` would scroll the page too. */
  private _scrollTo(params: { element: HTMLElement; centred: boolean }): void {
    const { element, centred } = params;
    const list = this._elementRef.nativeElement;

    const top = element.offsetTop;
    const bottom = top + element.offsetHeight;
    const isAbove = top < list.scrollTop;
    const isBelow = bottom > list.scrollTop + list.clientHeight;
    if (!isAbove && !isBelow) {
      return;
    }

    if (centred) {
      list.scrollTop = (top + bottom - list.clientHeight) / 2;
      return;
    }
    // With the list's padding, so the first and last options end at the very top and bottom.
    const padding = element.parentElement?.offsetTop ?? 0;
    list.scrollTop = isAbove ? top - padding : bottom + padding - list.clientHeight;
  }

  // #endregion Private methods
}

/** The same options in the same places, also in a new array. */
function hasSameOptions(params: {
  first: readonly SelectRow<unknown>[];
  second: readonly SelectRow<unknown>[];
}): boolean {
  const { first, second } = params;
  return (
    first.length === second.length &&
    first.every(({ option }, index) => Object.is(option, second[index].option))
  );
}
