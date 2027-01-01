import { Signal, signal } from '@angular/core';

/** What closes a popup. Focus goes back to its trigger except after an outside click. */
export type PopupCloseReason =
  'outside-click' | 'escape' | 'focus-out' | 'scroll' | 'anchor-removed' | 'code' | 'other-popup';

/** What the stack asks of each open popup (`PopupController`). */
export interface StackedPopup {
  /** The popup it was opened from inside of. */
  readonly parent: StackedPopup | null;
  /** Counts everything that opened, moved or closed it, so a click that did isn't an outside one. */
  readonly changes: number;
  /** Whether it stays open while others open (`dismiss.outsideClick: false`). */
  staysOpen(): boolean;
  closesOnEscape(): boolean;
  /** Whether a press at `path` counts as inside: its box, any of its triggers, a nested popup. */
  holdsPress(path: readonly EventTarget[]): boolean;
  /** Whether focus at `path` is still with it: its box, the trigger it opened from, a nested popup. */
  holdsFocus(path: readonly EventTarget[]): boolean;
  /** Whether focus is in its box or in a nested popup. */
  hasFocus(): boolean;
  dismiss(reason: PopupCloseReason): void;
  /** Its parent closed: it closes now, whatever is bound to it. */
  closeWithParent(): void;
  /** A click or right-click outside; `changes` is the popup's count as the click began. */
  clickedOutside(changes: number): void;
  focusMoved(path: readonly EventTarget[]): void;
  /** Focus went somewhere, or nowhere. */
  focusChanged(): void;
  scrolled(target: Node): void;
  resized(): void;
}

/** How long after a press its focus and click may still come (a touch sends them late). */
const PRESS_SETTLE_MS = 300;

/** One stack per page, also when several Angular apps share it. */
const stacks = new WeakMap<Document, PopupStack>();

export function popupStackOf(page: Document): PopupStack {
  let stack = stacks.get(page);
  if (!stack) {
    stack = new PopupStack(page);
    stacks.set(page, stack);
  }
  return stack;
}

/**
 * Every open popup of a page, in the order they opened, and the document listeners they share, which
 * exist only while one is open. The library keeps the stack itself rather than the browser's
 * `popover="auto"`: the rules are then the same in every render mode, and other popovers on the
 * page leave ours alone. Get it with {@link popupStackOf}. Library internal.
 */
export class PopupStack {
  // #region Internal state

  private readonly _open = signal<readonly StackedPopup[]>([]);
  /** Every open popup, the topmost last. */
  readonly open: Signal<readonly StackedPopup[]> = this._open.asReadonly();

  /** A pointer is down, or was just now: a focus move then belongs to the press. */
  private _pressing = false;
  private _pressTimer?: ReturnType<typeof setTimeout>;
  /** The popups that were open, and not under the pointer, when it went down. */
  private _pressedOutside: ReadonlySet<StackedPopup> = new Set<StackedPopup>();

  // #endregion Internal state

  // #region Lifecycle

  constructor(private readonly _document: Document) {}

  // #endregion Lifecycle

  // #region Public methods

  /**
   * Puts a popup on top. The open ones it wasn't opened from inside of close, except those that
   * stay open. Call it outside Angular's zone: the listeners it adds stay in the zone it runs in.
   */
  add(popup: StackedPopup): void {
    const unrelated = this._open().filter(
      (other) =>
        other !== popup &&
        !other.staysOpen() &&
        !this.isInside({ popup: popup, ancestor: other }) &&
        !this.isInside({ popup: other, ancestor: popup }),
    );
    for (const other of unrelated.reverse()) {
      other.dismiss('other-popup');
    }

    const others = this._open().filter((other) => other !== popup);
    if (!others.length) {
      this._listen();
    }
    this._open.set([...others, popup]);
  }

  remove(popup: StackedPopup): void {
    const left = this._open().filter((other) => other !== popup);
    if (left.length === this._open().length) {
      return;
    }
    this._open.set(left);
    if (!left.length) {
      this._stopListening();
    }
  }

  /** The open popups opened from inside `popup`, at any depth, the innermost first. */
  nestedIn(popup: StackedPopup): readonly StackedPopup[] {
    return this._open()
      .filter((other) => other !== popup && this.isInside({ popup: other, ancestor: popup }))
      .reverse();
  }

  /** Whether `popup` was opened from inside `ancestor`, at any depth. */
  isInside(params: { popup: StackedPopup; ancestor: StackedPopup }): boolean {
    const { popup, ancestor } = params;

    for (let parent = popup.parent; parent; parent = parent.parent) {
      if (parent === ancestor) {
        return true;
      }
    }
    return false;
  }

  // #endregion Public methods

  // #region Private methods

  /**
   * Capture phase for all but Escape: a disabled `<kawai-button>` stops its click, and scroll
   * events don't bubble.
   */
  private _listen(): void {
    const target = this._document;
    target.addEventListener('pointerdown', this._onPointerdown, { capture: true });
    target.addEventListener('pointerup', this._onPointerend, { capture: true });
    target.addEventListener('pointercancel', this._onPointerend, { capture: true });
    target.addEventListener('click', this._onClick, { capture: true });
    target.addEventListener('contextmenu', this._onClick, { capture: true });
    target.addEventListener('keydown', this._onKeydown, { capture: true });
    target.addEventListener('keydown', this._onEscape);
    target.addEventListener('focusin', this._onFocusin, { capture: true });
    target.addEventListener('focusout', this._onFocusout, { capture: true });
    target.addEventListener('scroll', this._onScroll, { capture: true, passive: true });
    target.defaultView?.addEventListener('resize', this._onResize);
  }

  private _stopListening(): void {
    const target = this._document;
    target.removeEventListener('pointerdown', this._onPointerdown, { capture: true });
    target.removeEventListener('pointerup', this._onPointerend, { capture: true });
    target.removeEventListener('pointercancel', this._onPointerend, { capture: true });
    target.removeEventListener('click', this._onClick, { capture: true });
    target.removeEventListener('contextmenu', this._onClick, { capture: true });
    target.removeEventListener('keydown', this._onKeydown, { capture: true });
    target.removeEventListener('keydown', this._onEscape);
    target.removeEventListener('focusin', this._onFocusin, { capture: true });
    target.removeEventListener('focusout', this._onFocusout, { capture: true });
    target.removeEventListener('scroll', this._onScroll, { capture: true });
    target.defaultView?.removeEventListener('resize', this._onResize);

    clearTimeout(this._pressTimer);
    this._pressing = false;
    this._pressedOutside = new Set<StackedPopup>();
  }

  /** The open popups, topmost first, as they are now: handling one may close others. */
  private _fromTop(): readonly StackedPopup[] {
    return [...this._open()].reverse();
  }

  private readonly _onPointerdown = (event: Event): void => {
    clearTimeout(this._pressTimer);
    this._pressing = true;

    const path = event.composedPath();
    this._pressedOutside = new Set<StackedPopup>(
      this._open().filter((popup) => !popup.holdsPress(path)),
    );
  };

  private readonly _onPointerend = (): void => {
    clearTimeout(this._pressTimer);
    this._pressTimer = setTimeout(() => {
      this._pressing = false;
    }, PRESS_SETTLE_MS);
  };

  /**
   * A press and its click both outside, so neither a drag-scroll nor the click that opened a popup
   * counts. It closes only once the click has reached everything, and only if nothing the click
   * did opened, moved or closed the popup: an app's own button can then `toggle()` it. A right-click
   * counts as well, or the browser's menu, or another of ours, would open over the popup.
   */
  private readonly _onClick = (event: Event): void => {
    const pressed = this._pressedOutside;
    if (!pressed.size) {
      return;
    }
    this._pressedOutside = new Set<StackedPopup>();

    const path = event.composedPath();
    const clicked = this._fromTop()
      .filter((popup) => pressed.has(popup) && !popup.holdsPress(path))
      .map((popup) => ({ popup: popup, changes: popup.changes }));
    if (!clicked.length) {
      return;
    }
    setTimeout(() => {
      for (const { popup, changes } of clicked) {
        popup.clickedOutside(changes);
      }
    });
  };

  private readonly _onKeydown = (): void => {
    this._pressing = false;
  };

  /**
   * Escape closes the topmost popup that lets it (`dismiss.escape`), unless something inside has
   * handled the key. Handled here, it is cancelled, or the browser would hand the same press to the
   * `CloseWatcher` of the popup below, or to the app's `<dialog>` around it.
   */
  private readonly _onEscape = (event: KeyboardEvent): void => {
    if (event.key !== 'Escape' || event.defaultPrevented || event.isComposing) {
      return;
    }

    const topmost = this._fromTop().find((popup) => popup.closesOnEscape());
    if (!topmost) {
      return;
    }
    event.preventDefault();
    topmost.dismiss('escape');
  };

  private readonly _onFocusin = (event: Event): void => {
    const path = event.composedPath();
    for (const popup of this._fromTop()) {
      if (!this._pressing) {
        popup.focusMoved(path);
      }
      popup.focusChanged();
    }
  };

  private readonly _onFocusout = (): void => {
    for (const popup of this._fromTop()) {
      popup.focusChanged();
    }
  };

  private readonly _onScroll = (event: Event): void => {
    if (!(event.target instanceof Node)) {
      return;
    }
    for (const popup of this._fromTop()) {
      popup.scrolled(event.target);
    }
  };

  private readonly _onResize = (): void => {
    for (const popup of this._fromTop()) {
      popup.resized();
    }
  };

  // #endregion Private methods
}
