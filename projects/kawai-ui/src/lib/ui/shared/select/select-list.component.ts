import { NgTemplateOutlet } from '@angular/common';
import {
  Component,
  ElementRef,
  NgZone,
  TemplateRef,
  afterRenderEffect,
  computed,
  inject,
  input,
  isDevMode,
  linkedSignal,
  output,
  signal,
  untracked,
} from '@angular/core';

import { hasTabStop } from '../../../utils/popup/popup-dom';
import { SelectOptionTextDirective } from './select-option-text.directive';
import type { KawaiSelectOptionMark, KawaiSelectOptionOverflow } from './select.model';
import { SelectRow, SelectTypeahead, findByText, isTyping } from './select.util';

/** How many options Page Up and Page Down move by. */
const PAGE = 10;
/** With more options than this the list scrolls, so it keeps the room of its scrollbar. */
const LONG_FROM = 8;

/**
 * Library internal, not exported: the options in a select's popup, the part that scrolls. The
 * focus is really on an option (roving `tabindex`), so phones' screen readers follow it too. It
 * knows which option is active; what is chosen and what choosing does are the select's.
 */
@Component({
  selector: 'kawai-select-list',
  styleUrl: './select-list.component.scss',
  templateUrl: './select-list.component.html',
  imports: [NgTemplateOutlet, SelectOptionTextDirective],
  host: {
    '[class.long]': `rows().length > ${LONG_FROM}`,
    '[class.wraps]': 'wraps()',
    '[class.readonly]': 'readonly()',
    '(click)': 'clicked($event)',
    '(keydown)': 'keyed($event)',
    '(pointermove)': 'pointed($event)',
    '(scroll)': 'askForMore()',
  },
})
export class SelectListComponent {
  private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly _ngZone = inject(NgZone);

  // #region Inputs

  readonly rows = input.required<readonly SelectRow<unknown>[]>();
  /** The place of the chosen option; `-1` for none. */
  readonly selected = input.required<number>();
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
  /** Whether the popup is open and placed, so the list can be measured. */
  readonly shown = input.required<boolean>();
  readonly template = input<TemplateRef<unknown> | null>(null);
  readonly emptyTemplate = input<TemplateRef<unknown> | null>(null);
  /** Shared with the closed field, where a word may have started. */
  readonly typeahead = input.required<SelectTypeahead>();

  /** An option that can be chosen was: its place. */
  readonly picked = output<number>();
  /** The end is near, while there is more: once for these options. */
  readonly nearEnd = output<void>();

  // #endregion Inputs

  // #region Internal state

  /** The place of the option the keyboard is on. */
  protected readonly active = signal<number>(0);
  /** Asked for more; again once other options are there, or loading is over without any. */
  private readonly _asked = linkedSignal<unknown, boolean>({
    source: () => [this.rows(), this.loading()],
    computation: () => false,
  });
  /** Where the mouse was: a list that scrolls under a resting one sends the same place again. */
  private _pointer: { x: number; y: number } | null = null;

  /**
   * The options whose template doesn't show their label (an icon, a number): they get it unseen, so
   * they are heard by it. The others are heard as they are shown.
   */
  protected readonly unnamed = signal<ReadonlySet<number>>(new Set<number>());

  // #endregion Internal state

  // #region Derived state

  protected readonly wraps = computed<boolean>(() => this.overflow() === 'wrap');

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
          this.askForMore();
        });
      }
    });

    afterRenderEffect(() => {
      const rows = this.rows();
      if (!this.shown() || !this.template()) {
        return;
      }
      const drawn = this._elementRef.nativeElement.querySelectorAll('.custom');
      const unnamed = rows.flatMap(({ label }, index) =>
        drawn.item(index).textContent.includes(label) ? [] : [index],
      );
      this.unnamed.set(new Set<number>(unnamed));
    });

    if (isDevMode()) {
      let warned = false;
      afterRenderEffect(() => {
        this.rows();
        const host = this._elementRef.nativeElement;
        if (warned || !this.shown() || !this.template()) {
          return;
        }
        if (!Array.from(host.querySelectorAll('.custom')).some(hasTabStop)) {
          return;
        }
        warned = true;
        console.warn(
          'kawai-select: there is a control in the option template. Screen readers skip it, and a ' +
            'click on it chooses the option. Put it in the header or footer instead.',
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

    this.active.set(active);
    const element = this._element(active);
    if (element) {
      this._scrollTo({ element: element, centred: true });
    }
    return element;
  }

  /** The active option's element, also after the options changed; `null` with none. */
  current(): HTMLElement | null {
    const active = Math.min(this.active(), this.rows().length - 1);
    if (active < 0) {
      return null;
    }
    this.active.set(active);
    return this._element(active);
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
    this.active.set(index);
    this._pick(index);
  }

  /** The mouse makes an option active only by moving, so the keyboard isn't fought by a resting one. */
  protected pointed(event: PointerEvent): void {
    const { clientX: x, clientY: y } = event;
    const moved = this._pointer?.x !== x || this._pointer.y !== y;
    this._pointer = { x: x, y: y };

    const index = this._indexAt(event);
    if (
      !moved ||
      event.pointerType !== 'mouse' ||
      index === null ||
      index === this.active() ||
      this.rows()[index].disabled
    ) {
      return;
    }
    this.active.set(index);
    // Not from a control in the header the user is typing in.
    if (this._elementRef.nativeElement.matches(':focus-within')) {
      this._element(index)?.focus({ preventScroll: true });
    }
  }

  protected askForMore(): void {
    if (!this.shown() || !this.hasMore() || this.loading() || this._asked()) {
      return;
    }
    const { scrollHeight, scrollTop, clientHeight } = this._elementRef.nativeElement;
    if (scrollHeight - scrollTop - clientHeight > clientHeight) {
      return;
    }
    this._asked.set(true);
    // Render hooks run outside Angular's zone, where an app that has one expects its outputs.
    this._ngZone.run(() => {
      this.nearEnd.emit();
    });
  }

  // #endregion Template methods

  // #region Private methods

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
    this.active.set(index);
    const element = this._element(index);
    if (!element) {
      return;
    }
    element.focus({ preventScroll: true });
    this._scrollTo({ element: element, centred: false });
  }

  private _pick(index: number): void {
    if (this.readonly() || this.rows()[index].disabled) {
      return;
    }
    this.picked.emit(index);
  }

  private _element(index: number): HTMLElement | null {
    return this._elementRef.nativeElement.querySelector<HTMLElement>(
      `.option[data-index="${index}"]`,
    );
  }

  private _indexAt(event: Event): number | null {
    const target = event.target instanceof Element ? event.target : null;
    const index = target?.closest('.option')?.getAttribute('data-index');
    return index === null || index === undefined ? null : Number(index);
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
