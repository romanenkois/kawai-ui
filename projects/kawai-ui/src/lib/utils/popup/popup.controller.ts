import { DOCUMENT } from '@angular/common';
import {
  DestroyRef,
  ElementRef,
  InjectionToken,
  Injector,
  ModelSignal,
  NgZone,
  Signal,
  afterNextRender,
  afterRenderEffect,
  computed,
  inject,
  isDevMode,
  signal,
  untracked,
} from '@angular/core';

import type {
  KawaiPopupAnchor,
  KawaiPopupDismissOptions,
  KawaiPopupPositionOptions,
  KawaiPopupRender,
  KawaiPopupSide,
} from '../../ui/shared/popup/popup.model';
import {
  PopupAnchor,
  hiddenWithAnchor,
  isAnchorInView,
  isInPage,
  nameAnchor,
  resolveAnchor,
  supportsCssAnchors,
} from './popup-anchor';
import {
  autofocusTarget,
  containsNode,
  focusedElement,
  hasTabStop,
  isRendered,
  viewportRect,
  visibleArea,
} from './popup-dom';
import { PopupPlacement, PopupRect, placePopup } from './popup-placement';
import { PopupCloseReason, StackedPopup, popupStackOf } from './popup-stack';
import { PopupWarning, cutOffWarning, placeWarnings, sharingWarning } from './popup-warnings';

/** The class `kawaiTooltip` gives its tooltip, which lives in `<body>`: a press on it is inside. */
const TOOLTIP_CLASS = 'kawai-tooltip';
/** The box may land this far from where it was asked to: layout rounds, and zooming scales. */
const LANDED_PX = 1;
/** A scroll that moved the anchor less than this moved something else. */
const MOVED_PX = 0.5;

let nextAnchorName = 0;

/** `closing`: closed for everyone but the eye, while its closing animation runs. */
export type PopupState = 'closed' | 'open' | 'closing';

/** A button that opens a popup, as its trigger directive gives it. */
export interface PopupTrigger {
  /** The directive's own element (a `<kawai-button>`); a press anywhere on it is inside. */
  readonly host: HTMLElement;
  /** The popup the trigger is inside of, if any: what it opens is nested in that one. */
  readonly parent: PopupController | null;
  /** The button screen readers and focus know. */
  element(): HTMLElement;
  /** Writes `aria-expanded`. */
  setExpanded(expanded: boolean): void;
}

/** What `show()` can ask for: a trigger pressed, or an anchor from code or a right-click. */
interface PopupRequest {
  trigger?: PopupTrigger;
  anchor?: KawaiPopupAnchor;
  /** The popup the right-click was inside of, if any. */
  parent?: PopupController | null;
}

/** The platform's close request (Escape, Android's back gesture), missing from TypeScript's DOM. */
interface CloseWatcherLike {
  onclose: (() => void) | null;
  destroy(): void;
}

/** The popup around an element, for the triggers and popups inside it. See {@link popupOf}. */
export const PARENT_POPUP = new InjectionToken<PopupController | null>('PARENT_POPUP');

const popups = new WeakMap<object, PopupController>();

/**
 * The controller behind a popup component, for its trigger directive and its `PARENT_POPUP`
 * provider: a component's own members would be public API.
 */
export function popupOf(component: object): PopupController | null {
  return popups.get(component) ?? null;
}

/**
 * The behaviour every popup shares: opening and closing with a bound or unbound `open`, placing
 * the box and keeping it at its anchor, what dismisses it, its place in the page's stack of open popups,
 * and where focus goes. The component renders the box (`_popup.scss` styles it) and gives the
 * resolved options. Library internal.
 *
 * It adds and removes these classes on the box itself, since a close has to be complete before the
 * next render: `shown`, `closing`, `instant` (no enter animation), `capped` (scrolls inside),
 * `contained` and `anchor-hidden`.
 */
export class PopupController implements StackedPopup {
  private readonly _document = inject(DOCUMENT);
  private readonly _injector = inject(Injector);
  private readonly _ngZone = inject(NgZone);

  private readonly _stack = popupStackOf(this._document);
  /** The popup this one's component sits inside of. */
  private readonly _outerPopup = inject(PARENT_POPUP, { optional: true, skipSelf: true });

  // #region Internal state

  /** The box's id, for `aria-controls` on its triggers. */
  readonly boxId: string;
  private readonly _name: string;
  private readonly _open: ModelSignal<boolean>;
  private readonly _mayOpen: Signal<boolean> | undefined;
  private readonly _anchorInput: Signal<KawaiPopupAnchor | undefined>;
  private readonly _position: Signal<KawaiPopupPositionOptions>;
  private readonly _dismissOptions: Signal<KawaiPopupDismissOptions>;
  private readonly _render: Signal<KawaiPopupRender>;
  private readonly _stopClicks: Signal<boolean>;
  private readonly _box: Signal<ElementRef<HTMLElement>>;
  private readonly _content: Signal<ElementRef<HTMLElement>>;
  private readonly _scroller: Signal<ElementRef<HTMLElement> | undefined>;
  private readonly _layers: () => readonly HTMLElement[];
  private readonly _initialFocus: (() => HTMLElement | null) | undefined;
  private readonly _hidesFirstRing: (() => boolean) | undefined;
  private readonly _givesAnchorWidth: boolean;
  private readonly _userToggled?: (open: boolean) => void;

  private readonly _state = signal<PopupState>('closed');
  readonly state: Signal<PopupState> = this._state.asReadonly();
  private readonly _side = signal<KawaiPopupSide | null>(null);
  /** The side of the anchor it is on while open or closing. */
  readonly side: Signal<KawaiPopupSide | null> = this._side.asReadonly();
  private readonly _trigger = signal<PopupTrigger | null>(null);
  /** The trigger it opened from: the one that is expanded and gets the focus back. */
  readonly trigger: Signal<PopupTrigger | null> = this._trigger.asReadonly();
  private readonly _scrollsText = signal<boolean>(false);
  /** The box scrolls and holds nothing Tab stops at, so it has to be a tab stop itself. */
  readonly scrollsText: Signal<boolean> = this._scrollsText.asReadonly();

  /** After the first render, when there is something to open. Never on the server. */
  private readonly _ready = signal<boolean>(false);
  private _openFromStart = false;
  private _destroyed = false;

  /** The value last bound to `open` from outside; `undefined` while nothing binds it. */
  private _boundOpen: boolean | undefined;
  /** `open` changed by itself, and the parent hasn't rendered since. */
  private _unanswered = false;
  private _closeReason: PopupCloseReason = 'code';
  private _changes = 0;

  private readonly _parent = signal<StackedPopup | null>(this._outerPopup);
  private readonly _triggers = new Set<PopupTrigger>();
  private _lastTrigger: PopupTrigger | null = null;
  /** What was focused when it opened from code with no trigger: it stands in for one. */
  private _opener: HTMLElement | null = null;
  /** What the last `show()` or press asked for, until it has opened or been refused. */
  private _request: PopupRequest | null = null;
  /** The anchor the last `show()` named; it beats the input and the trigger. */
  private _shownAt: KawaiPopupAnchor | undefined;

  private _anchor: PopupAnchor | null = null;
  private _anchorRect: PopupRect | null = null;
  private _anchorInView = true;
  private _placement: PopupPlacement | null = null;
  /** The box's own `left` and `top` in pixels, while a script places it. */
  private _left = 0;
  private _top = 0;
  /** Takes the anchor's name off again, while the browser keeps the box attached. */
  private _unnameAnchor: (() => void) | null = null;
  /**
   * Whether the browser placed this opening at its anchor: `false` leaves it to a script. Asked once,
   * on the first placement: in the frame of a scroll, a box that follows it still measures as if it
   * hadn't moved.
   */
  private _cssAnchorLanded: boolean | null = null;
  private readonly _anchorName = `--kawai-popup-${nextAnchorName++}`;

  /** The box's height cap in pixels, or `null` while it fits whole. */
  private _maxHeight: number | null = null;

  private _shownRender: KawaiPopupRender = 'top-layer';
  private _inTopLayer = false;
  /** What the box follows in the tab order: fixed when it joins the top layer. */
  private _shownSource: HTMLElement | null = null;
  private _frame: number | null = null;
  private _resizeObserver: ResizeObserver | null = null;
  private _intersectionObserver: IntersectionObserver | null = null;
  private _contentObserver: MutationObserver | null = null;
  private _closeWatcher: CloseWatcherLike | null = null;
  private readonly _warned = new Set<string>();

  // #endregion Internal state

  // #region Derived state

  /** A popup in a closed one waits: its box would be inside a box that isn't there. */
  private readonly _wanted = computed<boolean>(
    () =>
      this._open() &&
      (this._mayOpen?.() ?? true) &&
      (!this._outerPopup || this._outerPopup.state() === 'open'),
  );
  /** Whether content made on opening exists: from the render that opens it to its last frame. */
  readonly rendered = computed<boolean>(
    () => this._state() !== 'closed' || (this._ready() && this._wanted()),
  );
  /** Whether a popup opened from inside this one is open. */
  readonly hasOpenChild = computed<boolean>(() =>
    this._stack.open().some((popup) => popup.parent === this),
  );

  // #endregion Derived state

  // #region Lifecycle

  /**
   * Must be created in an injection context (a field initializer of the component). `component` is
   * the component itself, for {@link popupOf}, and `name` its selector, for warnings. `boxId` is
   * the id of what screen readers know as the box. `content` is
   * the part of the box that scrolls; `layers` are the ones that fade, whose animations the close
   * waits for. `styles` changes whenever the box's size may.
   *
   * For a list: `scroller` is the part that scrolls when only some of the content does (a search
   * box above it stays put); it may have a `max-block-size` of its own. `initialFocus` brings the
   * list to where it starts, on every opening, and returns what gets the focus, unless something
   * inside has `autofocus` or the popup was open from the start. While `hidesFirstRing` says so
   * (it was opened with the mouse), that shows no focus ring. `givesAnchorWidth` writes the
   * anchor's width on the box, as `--_kawai-popup-anchor-width`.
   *
   * `userToggled` is told when the user opens or closes it: a press on a trigger (also one it moves
   * to), a right-click that opens it, Escape and a click outside. Not for code, nor where closing is
   * only a side effect (a scroll, focus moving on, another popup opening).
   *
   * While `mayOpen` is false (a disabled control) nothing shows, whatever `open` says: a bound
   * `open` may stay `true`, and then shows once it may.
   */
  constructor(params: {
    component: object;
    name: string;
    boxId: string;
    open: ModelSignal<boolean>;
    mayOpen?: Signal<boolean>;
    anchor: Signal<KawaiPopupAnchor | undefined>;
    position: Signal<KawaiPopupPositionOptions>;
    dismiss: Signal<KawaiPopupDismissOptions>;
    render: Signal<KawaiPopupRender>;
    stopClicks: Signal<boolean>;
    styles: Signal<unknown>;
    box: Signal<ElementRef<HTMLElement>>;
    content: Signal<ElementRef<HTMLElement>>;
    layers: () => readonly HTMLElement[];
    scroller?: Signal<ElementRef<HTMLElement> | undefined>;
    initialFocus?: () => HTMLElement | null;
    hidesFirstRing?: () => boolean;
    givesAnchorWidth?: boolean;
    userToggled?: (open: boolean) => void;
  }) {
    this.boxId = params.boxId;
    this._name = params.name;
    this._open = params.open;
    this._mayOpen = params.mayOpen;
    this._anchorInput = params.anchor;
    this._position = params.position;
    this._dismissOptions = params.dismiss;
    this._render = params.render;
    this._stopClicks = params.stopClicks;
    this._box = params.box;
    this._content = params.content;
    this._layers = params.layers;
    this._scroller = params.scroller ?? params.content;
    this._initialFocus = params.initialFocus;
    this._hidesFirstRing = params.hidesFirstRing;
    this._givesAnchorWidth = params.givesAnchorWidth ?? false;
    this._userToggled = params.userToggled;
    popups.set(params.component, this);

    // Opening waits for a render, so what is made on opening is there to be measured.
    afterRenderEffect(() => {
      const ready = this._ready();
      this._wanted();
      untracked(() => {
        if (ready) {
          this._sync();
          return;
        }
        this._openFromStart = this._open();
        this._ready.set(true);
      });
    });

    // An open one follows its options live.
    let anchorInput: KawaiPopupAnchor | undefined;
    afterRenderEffect(() => {
      const nextAnchorInput = this._anchorInput();
      this._position();
      this._dismissOptions();
      this._render();
      params.styles();
      untracked(() => {
        const moved = nextAnchorInput !== anchorInput;
        anchorInput = nextAnchorInput;
        this._refresh({ moved: moved });
      });
    });

    inject(DestroyRef).onDestroy(() => {
      this._destroy();
    });
  }

  // #endregion Lifecycle

  // #region Public methods

  get parent(): StackedPopup | null {
    return this._parent();
  }

  get changes(): number {
    return this._changes;
  }

  /** The value a parent bound to `open`: from then on it decides (see `KawaiDropdownComponent`). */
  bindOpen(open: boolean): void {
    this._boundOpen = open;
  }

  /** Adds a trigger. Returns what takes it away again. */
  register(trigger: PopupTrigger): () => void {
    this._triggers.add(trigger);
    this._warn([
      sharingWarning({ render: untracked(this._render), triggers: this._triggers.size }),
    ]);
    return () => {
      this._triggers.delete(trigger);
      if (this._lastTrigger === trigger) {
        this._lastTrigger = null;
      }
    };
  }

  /**
   * Opens it, or moves an open one to a new anchor. `untracked`, like `hide()` and `toggle()`: an
   * app's effect that calls it must not run again when the popup opens or closes, or it would undo
   * what the user did.
   */
  show(anchor?: KawaiPopupAnchor): void {
    untracked(() => {
      this._changes++;
      if (!this._open()) {
        this._request = { anchor: anchor };
        this._setOpen(true);
        return;
      }
      if (this._state() !== 'open' || this._request) {
        this._request = { ...this._request, anchor: anchor ?? this._request?.anchor };
        return;
      }
      if (anchor) {
        this._shownAt = anchor;
        this._attach();
      }
    });
  }

  hide(): void {
    untracked(() => {
      this._changes++;
      this.dismiss('code');
    });
  }

  toggle(anchor?: KawaiPopupAnchor): void {
    if (untracked(this._open)) {
      this.hide();
    } else {
      this.show(anchor);
    }
  }

  /** A trigger was pressed: opens it there, closes it, or moves it over from another trigger. */
  press(trigger: PopupTrigger): void {
    this._changes++;
    if (!this._open()) {
      this._request = { trigger: trigger };
      this._setOpen(true);
      this._userToggled?.(true);
      return;
    }
    if (this._state() !== 'open' || this._trigger() === trigger) {
      this.dismiss('code');
      this._userToggled?.(false);
      return;
    }
    this._moveToTrigger(trigger);
    this._userToggled?.(true);
  }

  /**
   * The user asked for it at a place, by a right-click: opens it there, or moves it, away from the
   * trigger it was open at. `parent` is the popup that place is inside of, if any.
   */
  summon(params: { anchor: KawaiPopupAnchor; parent: PopupController | null }): void {
    const { anchor, parent } = params;

    untracked(() => {
      if (this._open() && this._state() === 'open' && !this._request) {
        this._changes++;
        this._moveToPlace({ anchor: anchor, parent: parent });
        return;
      }
      this.show(anchor);
      this._request = { ...this._request, parent: parent };
    });
    this._userToggled?.(true);
  }

  dismiss(reason: PopupCloseReason): void {
    if (!this._open()) {
      return;
    }
    this._changes++;
    this._closeReason = reason;
    this._setOpen(false);
    const userToggled = this._userToggled;
    if (userToggled && (reason === 'escape' || reason === 'outside-click')) {
      // The stack listens outside Angular's zone; a trigger's press comes from inside it.
      this._ngZone.run(() => {
        userToggled(false);
      });
    }
  }

  /**
   * A click in the box or on a trigger, once it has reached everything in there. With `stopClicks`,
   * nothing around them hears it. The stack still does: it listens in the capture phase.
   */
  clicked(event: Event): void {
    if (this._stopClicks()) {
      event.stopPropagation();
    }
  }

  clickedOutside(changes: number): void {
    if (changes !== this._changes || !this._dismissOptions().outsideClick) {
      return;
    }
    this.dismiss('outside-click');
  }

  focusMoved(path: readonly EventTarget[]): void {
    if (this._state() !== 'open' || !this._dismissOptions().focusOut || this.holdsFocus(path)) {
      return;
    }
    this.dismiss('focus-out');
  }

  /**
   * With its anchor out of view, the box shows only while focus is inside. Focus coming in counts at
   * once; focus leaving waits for a frame, since it may only be on its way to the next field.
   */
  focusChanged(): void {
    if (this._state() !== 'open') {
      return;
    }
    if (this.hasFocus()) {
      this._applyVisibility();
    } else {
      this._schedulePlace();
    }
  }

  /** Only a scroll that moves the anchor counts: a log scrolling by itself elsewhere doesn't. */
  scrolled(target: Node): void {
    if (this._state() !== 'open' || !this._isMovedBy(target)) {
      return;
    }
    if (this._dismissOptions().scroll && !this.hasFocus()) {
      this.dismiss('scroll');
      return;
    }
    if (this._anchor?.element && this._render() !== 'contained') {
      this._schedulePlace();
    }
  }

  resized(): void {
    this._schedulePlace();
  }

  staysOpen(): boolean {
    return !this._dismissOptions().outsideClick;
  }

  closesOnEscape(): boolean {
    return this._dismissOptions().escape;
  }

  holdsPress(path: readonly EventTarget[]): boolean {
    return (
      path.includes(this._box().nativeElement) ||
      Array.from(this._triggers).some((trigger) => path.includes(trigger.host)) ||
      isTooltip(path) ||
      this._stack.nestedIn(this).some((popup) => popup.holdsPress(path))
    );
  }

  holdsFocus(path: readonly EventTarget[]): boolean {
    const source = this._trigger()?.host ?? this._opener;
    return (
      path.includes(this._box().nativeElement) ||
      (source !== null && path.includes(source)) ||
      isTooltip(path) ||
      this._stack.nestedIn(this).some((popup) => popup.holdsFocus(path))
    );
  }

  hasFocus(): boolean {
    const box = this._box().nativeElement;
    const focused = focusedElement(box);
    return (
      (focused !== null && box.contains(focused)) ||
      this._stack.nestedIn(this).some((popup) => popup.hasFocus())
    );
  }

  closeWithParent(): void {
    if (this._destroyed) {
      return;
    }
    this.dismiss('code');
    if (this._state() === 'open') {
      this._hide('code');
    }
  }

  // #endregion Public methods

  // #region Private methods

  /**
   * Sets `open`, which emits. With nothing bound to it, a close is done at once, so code after
   * `hide()` finds focus back at the trigger. A bound value decides: once the parent has rendered,
   * `open` goes back to it unless the parent followed, and only what is left then happens, so a
   * popup its parent keeps open doesn't flicker or lose focus.
   */
  private _setOpen(open: boolean): void {
    if (!open && this._boundOpen === undefined) {
      this._closeNested();
    }
    this._writeOpen(open);
    if (this._destroyed || untracked(this._open) !== open) {
      return;
    }

    if (this._boundOpen === undefined) {
      if (!open) {
        this._sync();
      }
      return;
    }
    if (this._unanswered) {
      return;
    }
    this._unanswered = true;
    afterNextRender(
      () => {
        this._unanswered = false;
        const bound = this._boundOpen;
        if (bound !== undefined && this._open() !== bound) {
          this._writeOpen(bound);
        }
        if (this._wanted() && this._state() === 'open') {
          this._stayOpen();
        } else {
          this._sync();
        }
      },
      { injector: this._injector },
    );
  }

  /** In Angular's zone, where an app that has one expects `openChange`: render hooks run outside. */
  private _writeOpen(open: boolean): void {
    this._ngZone.run(() => {
      this._open.set(open);
    });
  }

  /** Brings what is on the screen in line with `open`. */
  private _sync(): void {
    if (this._unanswered || this._destroyed) {
      return;
    }
    if (!untracked(this._open)) {
      // Refused, or taken back: the next opening must not go there, and is the user's.
      this._request = null;
      this._openFromStart = false;
    }

    const wanted = untracked(this._wanted);
    if (wanted && this._state() !== 'open') {
      this._show();
    } else if (!wanted && this._state() === 'open') {
      this._hide(this._closeReason);
      this._closeReason = 'code';
    }
  }

  /**
   * What closed it is over, but its bound value keeps it open: a close request has used the watcher
   * up, a scroll has moved the anchor, the anchor is gone and another has to do, or `show()` right
   * after `hide()` asked for another place.
   */
  private _stayOpen(): void {
    const request = this._request;
    this._request = null;

    this._closeReason = 'code';
    this._watchCloseRequests();
    if (request) {
      this._moveTo(request);
    } else if (this._anchor?.element && !this._anchor.element.isConnected) {
      this._attach();
    } else {
      this._schedulePlace();
    }
  }

  private _show(): void {
    const box = this._box().nativeElement;
    const { anchor, parent, trigger = this._triggerFor(anchor) } = this._request ?? {};
    this._request = null;

    this._setTrigger(trigger);
    this._adoptParent(trigger?.parent ?? parent ?? this._outerPopup);
    // Outside its zone, an app that still has one doesn't check itself on every scroll and press
    // while a popup is open. What changes `open` goes back in.
    this._ngZone.runOutsideAngular(() => {
      this._stack.add(this);
    });
    // After the others have closed: focus is back where they opened from.
    this._opener = trigger ? null : focusedElement(box);
    this._shownAt = anchor;

    const fromStart = this._openFromStart;
    this._openFromStart = false;
    box.classList.toggle('instant', fromStart);
    box.classList.remove('closing');
    box.removeAttribute('inert');

    this._state.set('open');
    this._display();
    this._attach();
    this._syncTriggers();
    this._focusInside({ fromStart: fromStart });
    this._watchCloseRequests();
    this._warnAboutPlace();
  }

  private _hide(reason: PopupCloseReason): void {
    const box = this._box().nativeElement;
    const hadFocus = this.hasFocus();

    this._closeNested();
    this._state.set('closing');
    this._stack.remove(this);
    this._stopWatching();
    this._syncTriggers();
    if (reason !== 'outside-click' && (hadFocus || this.hasFocus())) {
      this._source()?.focus();
    }

    // A picture only from here on: out of the tab order and the accessibility tree.
    box.toggleAttribute('inert', true);
    box.classList.remove('instant');
    box.classList.add('closing');
    this._afterClosingAnimation({
      instant: reason === 'anchor-removed',
      done: () => {
        if (this._state() === 'closing') {
          this._finishClosing();
        }
      },
    });
  }

  /** Before this one: what is nested sits in a box that is about to go, stay-open ones too. */
  private _closeNested(): void {
    for (const nested of this._stack.nestedIn(this)) {
      nested.closeWithParent();
    }
  }

  private _finishClosing(): void {
    const box = this._box().nativeElement;

    if (this._inTopLayer && box.hasAttribute('popover')) {
      box.hidePopover();
    }
    this._inTopLayer = false;
    this._shownSource = null;
    this._detach();
    this._cap(null);
    box.removeAttribute('inert');
    box.classList.remove('shown', 'closing', 'contained', 'anchor-hidden');

    this._state.set('closed');
    this._side.set(null);
    this._scrollsText.set(false);
    this._trigger.set(null);
    this._opener = null;
    this._shownAt = undefined;
  }

  private _destroy(): void {
    this._destroyed = true;
    if (this._state() === 'closed') {
      return;
    }

    const nested = this._stack.nestedIn(this);
    this._stack.remove(this);
    this._stopWatching();
    this._detach();
    this._state.set('closed');
    this._syncTriggers();

    // What is nested goes too. Most of it is being destroyed with this one and has nothing left
    // to say; what lives elsewhere closes once that is over.
    queueMicrotask(() => {
      for (const popup of nested) {
        popup.closeWithParent();
      }
    });
  }

  /** Runs `done` when the closing animation has ended, or at once when there is none. */
  private _afterClosingAnimation(params: { instant: boolean; done: () => void }): void {
    const { instant, done } = params;

    // Reading the animations applies the new class first, so its transitions have started.
    // Engines without the Web Animations API (and jsdom) have none to wait for.
    const animations = instant
      ? []
      : this._layers().flatMap((layer) =>
          typeof layer.getAnimations === 'function' ? layer.getAnimations() : [],
        );
    if (!animations.length) {
      done();
      return;
    }
    void Promise.allSettled(animations.map((animation) => animation.finished)).then(done);
  }

  /** Changed options, for a popup that is already open. */
  private _refresh(params: { moved: boolean }): void {
    if (this._state() !== 'open') {
      return;
    }
    if (this._render() !== this._shownRender) {
      this._display();
      this._attach();
    } else if (params.moved && !this._shownAt) {
      this._attach();
    } else {
      this._place();
    }

    if (!this._dismissOptions().escape) {
      this._closeWatcher?.destroy();
      this._closeWatcher = null;
    } else if (!this._closeWatcher) {
      this._watchCloseRequests();
    }
  }

  /** Shows the box, in the top layer or in place. */
  private _display(): void {
    const box = this._box().nativeElement;
    const render = this._render();

    this._shownRender = render;
    box.classList.add('shown');
    box.classList.toggle('contained', render === 'contained');

    if (render !== 'top-layer') {
      // Taking the `popover` attribute off took it out of the top layer.
      this._inTopLayer = false;
      return;
    }
    // Missing only in engines without popover support, where it stays a fixed box.
    if (typeof box.showPopover !== 'function') {
      return;
    }
    const source = this._source();
    if (this._inTopLayer) {
      if (source === this._shownSource) {
        return;
      }
      // Shown again without fading in again, since its place in the tab order can't change.
      box.classList.add('instant');
      box.hidePopover();
    }
    // `source`: the box is the next tab stop after it.
    box.showPopover({ source: source ?? undefined });
    this._inTopLayer = true;
    this._shownSource = source;
  }

  /** An open one goes where it would have opened. With an anchor, its trigger stays the same. */
  private _moveTo(request: PopupRequest): void {
    const { anchor, parent, trigger = anchor ? null : this._triggerFor(anchor) } = request;

    if (anchor && parent !== undefined) {
      this._moveToPlace({ anchor: anchor, parent: parent });
      return;
    }
    if (trigger && trigger !== this._trigger()) {
      this._moveToTrigger(trigger);
      return;
    }
    this._shownAt = anchor;
    this._attach();
  }

  /** Another trigger takes over: what is inside stays as it is. */
  private _moveToTrigger(trigger: PopupTrigger): void {
    this._request = null;
    this._adoptParent(trigger.parent ?? this._outerPopup);
    this._setTrigger(trigger);
    this._opener = null;
    this._shownAt = undefined;

    this._display();
    this._attach();
    this._syncTriggers();
    this._warnAboutPlace();
  }

  /** A right-click takes over: from here on it is as if that had opened it, with no trigger. */
  private _moveToPlace(params: { anchor: KawaiPopupAnchor; parent: PopupController | null }): void {
    const { anchor, parent } = params;

    const box = this._box().nativeElement;
    const focused = focusedElement(box);
    // Still in the box if the press moved no focus: then it goes back where it would have.
    const opener = focused && box.contains(focused) ? this._source() : focused;
    const trigger = this._triggerFor(anchor);

    this._setTrigger(trigger);
    this._adoptParent(trigger?.parent ?? parent ?? this._outerPopup);
    this._opener = trigger ? null : opener;
    this._shownAt = anchor;

    this._display();
    this._attach();
    this._syncTriggers();
  }

  /** `parent`, unless this popup is around it: a trigger may sit in the popup it opens. */
  private _adoptParent(parent: PopupController | null): void {
    const insideThis =
      parent !== null &&
      (parent === this || this._stack.isInside({ popup: parent, ancestor: this }));
    this._parent.set(insideThis ? this._outerPopup : parent);
  }

  private _setTrigger(trigger: PopupTrigger | null): void {
    this._trigger.set(trigger);
    this._lastTrigger = trigger ?? this._lastTrigger;
  }

  /**
   * The trigger for an opening from code. Without an anchor of its own: the last one used, else the
   * first in the page. With one, only a trigger that has the focus now.
   */
  private _triggerFor(anchor: KawaiPopupAnchor | undefined): PopupTrigger | null {
    const triggers = Array.from(this._triggers).filter((trigger) => isRendered(trigger.element()));
    if (anchor) {
      const focused = focusedElement(this._box().nativeElement);
      return triggers.find((trigger) => trigger.element() === focused) ?? null;
    }

    const [first = null] = triggers.sort((a, b) =>
      a.host.compareDocumentPosition(b.host) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
    );
    return triggers.find((trigger) => trigger === this._lastTrigger) ?? first;
  }

  /** Where focus came from and goes back to. */
  private _source(): HTMLElement | null {
    const source = this._trigger()?.element() ?? this._opener;
    return source?.isConnected ? source : null;
  }

  private _syncTriggers(): void {
    const current = this._state() === 'open' ? this._trigger() : null;
    for (const trigger of this._triggers) {
      trigger.setExpanded(trigger === current);
    }
  }

  /** Resolves the anchor, places the box there and starts watching both. */
  private _attach(): void {
    const box = this._box().nativeElement;

    this._detach();
    this._cssAnchorLanded = null;
    this._moveBox({ left: 0, top: 0 });
    this._anchor = resolveAnchor({
      anchor: this._anchorToUse(),
      containerOrigin:
        this._render() === 'contained' ? (): { x: number; y: number } => this._origin() : null,
    });

    this._place();
    if (this._state() !== 'open') {
      return;
    }

    const { element } = this._anchor;
    this._ngZone.runOutsideAngular(() => {
      if (typeof ResizeObserver === 'function') {
        this._resizeObserver = new ResizeObserver(() => {
          // Also how it hears that its anchor is gone from the page.
          if (element && !element.isConnected) {
            this.dismiss('anchor-removed');
            return;
          }
          this._schedulePlace();
        });
        this._resizeObserver.observe(box);
        if (element) {
          this._resizeObserver.observe(element);
        }
      }
      // What hides the anchor without a scroll: an accordion closing around it.
      if (element && typeof IntersectionObserver === 'function') {
        this._intersectionObserver = new IntersectionObserver(() => {
          this._schedulePlace();
        });
        this._intersectionObserver.observe(element);
      }
    });
  }

  private _detach(): void {
    const { style } = this._box().nativeElement;

    this._stopObserving();
    this._unnameAnchor?.();
    this._unnameAnchor = null;
    for (const property of [
      'left',
      'top',
      'max-inline-size',
      'position-anchor',
      'position-visibility',
    ]) {
      style.removeProperty(property);
    }

    this._anchor = null;
    this._anchorRect = null;
    this._anchorInView = true;
    this._placement = null;
  }

  private _anchorToUse(): KawaiPopupAnchor {
    const anchor = [this._shownAt, this._anchorInput(), this._trigger()?.element()].find(
      (candidate) => candidate !== undefined && isInPage(candidate),
    );
    if (anchor) {
      return anchor;
    }

    this._warn([
      {
        about: 'anchor',
        message:
          'it opened with nothing to open next to, so it sits by its parent element. Give it a ' +
          'trigger, the `anchor` input, or `show({ anchor })`.',
      },
    ]);
    const host = this._box().nativeElement.parentElement;
    return host?.parentElement ?? this._document.body;
  }

  /** Where the box's `left: 0; top: 0` is, in viewport coordinates. */
  private _origin(): { x: number; y: number } {
    const { left, top } = this._box().nativeElement.getBoundingClientRect();
    return { x: left - this._left, y: top - this._top };
  }

  private _schedulePlace(): void {
    const view = this._document.defaultView;
    if (this._frame !== null || !view) {
      return;
    }
    this._ngZone.runOutsideAngular(() => {
      this._frame = view.requestAnimationFrame(() => {
        this._frame = null;
        this._place();
      });
    });
  }

  /**
   * Decides where the box goes and puts it there. While the anchor is out of view nothing is
   * decided: the box keeps its last distance to it, hidden unless focus is inside.
   */
  private _place(): void {
    const anchor = this._anchor;
    if (this._state() !== 'open' || !anchor) {
      return;
    }
    if (anchor.element && !anchor.element.isConnected) {
      this.dismiss('anchor-removed');
      return;
    }

    const contained = this._render() === 'contained';
    const rect = anchor.rect();
    const lastRect = this._anchorRect;
    this._anchorRect = rect;
    this._anchorInView = isAnchorInView({ anchor: anchor, rect: rect });

    this._applyVisibility();

    if (!this._anchorInView && this._placement && lastRect) {
      if (!contained && !this._unnameAnchor) {
        this._moveBox({
          left: this._left + rect.left - lastRect.left,
          top: this._top + rect.top - lastRect.top,
        });
      }
      return;
    }

    if (this._givesAnchorWidth) {
      this._box().nativeElement.style.setProperty(
        '--_kawai-popup-anchor-width',
        `${rect.right - rect.left}px`,
      );
    }
    if (contained) {
      this._limitWidth();
    }
    let placement = this._decide(rect);
    if (this._cap(placement.maxHeight)) {
      // A scrollbar inside takes room of its own, so the box may be wider now.
      placement = { ...this._decide(rect), maxHeight: placement.maxHeight };
    }
    this._placement = placement;
    this._side.set(placement.side);
    this._putAt({ x: placement.x, y: placement.y, anchorRect: rect });
    this._watchTabStops();
  }

  /**
   * Hides the box while its anchor is out of view, unless focus is inside: hidden, it would lose
   * it. A contained one is cut off with its anchor instead. The browser, where it keeps the box
   * attached, also hides it by itself, without waiting for a frame.
   */
  private _applyVisibility(): void {
    const box = this._box().nativeElement;
    const hasFocus = this.hasFocus();
    const staysVisible = this._render() === 'contained' || this._anchorInView || hasFocus;

    box.classList.toggle('anchor-hidden', !staysVisible);
    if (this._unnameAnchor) {
      box.style.setProperty('position-visibility', hasFocus ? 'always' : hiddenWithAnchor());
    }
  }

  private _decide(anchorRect: PopupRect): PopupPlacement {
    const box = this._box().nativeElement;
    const view = this._document.defaultView;
    const style = view?.getComputedStyle(box);
    const { width, height } = box.getBoundingClientRect();
    // Its natural height, also while it is capped and scrolls. The two are rounded separately, so
    // they can differ by one on a box that doesn't.
    const scroller = (this._scroller() ?? this._content()).nativeElement;
    // A list may have a height of its own to stop at: what it hides past that isn't missing room.
    // Only one in pixels counts (`none`, a percentage of a height that has no limit).
    const ownLimit = view?.getComputedStyle(scroller).maxHeight ?? '';
    const naturalHeight = Math.min(
      scroller.scrollHeight,
      ownLimit.endsWith('px') ? parseFloat(ownLimit) : Infinity,
    );
    const hiddenHeight = naturalHeight - scroller.clientHeight;

    return placePopup({
      anchor: anchorRect,
      size: { width: width, height: height + (hiddenHeight > 1 ? hiddenHeight : 0) },
      area: this._render() === 'contained' ? visibleArea(box) : viewportRect(this._document),
      gap: this._gap(),
      position: this._position(),
      rightToLeft: style?.direction === 'rtl',
    });
  }

  /** The distance to the anchor and to the edge: the stylesheet gives it as the box's `gap`. */
  private _gap(): number {
    const style = this._document.defaultView?.getComputedStyle(this._box().nativeElement);
    return parseFloat(style?.rowGap ?? '') || 0;
  }

  /**
   * A contained box may be as wide as what shows of its container. The stylesheet's own limit
   * counts from the nearest positioned ancestor, which may be a narrow table cell.
   */
  private _limitWidth(): void {
    const box = this._box().nativeElement;
    const { left, right } = visibleArea(box);
    box.style.maxInlineSize = `${Math.max(right - left - 2 * this._gap(), 0)}px`;
  }

  /** Caps the box's height, or lifts the cap with `null`. Returns whether that changed. */
  private _cap(maxHeight: number | null): boolean {
    if (maxHeight === this._maxHeight) {
      return false;
    }
    this._maxHeight = maxHeight;

    const box = this._box().nativeElement;
    box.style.maxBlockSize = maxHeight === null ? '' : `${maxHeight}px`;
    box.classList.toggle('capped', maxHeight !== null);
    return true;
  }

  /**
   * Puts the box at a point of the viewport. Where the browser can, as an offset from its anchor, so
   * it then follows any scroll by itself; else, or if the box didn't land there at first (an anchor
   * laid out after it), in pixels.
   */
  private _putAt(params: { x: number; y: number; anchorRect: PopupRect }): void {
    const { x, y, anchorRect } = params;
    const box = this._box().nativeElement;

    if (this._nameAnchor()) {
      box.style.setProperty('left', `calc(anchor(left) + ${x - anchorRect.left}px)`);
      box.style.setProperty('top', `calc(anchor(top) + ${y - anchorRect.top}px)`);

      this._cssAnchorLanded ??= isAt({ element: box, x: x, y: y });
      if (this._cssAnchorLanded) {
        this._applyVisibility();
        return;
      }
      this._unnameAnchor?.();
      this._unnameAnchor = null;
      box.style.removeProperty('position-anchor');
      box.style.removeProperty('position-visibility');
      this._moveBox({ left: 0, top: 0 });
    }

    // By how far off it is now, so a transformed ancestor or a container needs no special case.
    const now = box.getBoundingClientRect();
    this._moveBox({ left: this._left + x - now.left, top: this._top + y - now.top });
  }

  /** Whether the browser keeps the box attached. Names the anchor on the first call. */
  private _nameAnchor(): boolean {
    const element = this._anchor?.element;
    if (
      !element ||
      this._cssAnchorLanded === false ||
      this._render() === 'contained' ||
      !supportsCssAnchors()
    ) {
      return false;
    }
    if (!this._unnameAnchor) {
      this._unnameAnchor = nameAnchor({ element: element, name: this._anchorName });
      this._box().nativeElement.style.setProperty('position-anchor', this._anchorName);
    }
    return true;
  }

  private _moveBox(params: { left: number; top: number }): void {
    const { style } = this._box().nativeElement;
    this._left = params.left;
    this._top = params.top;
    style.setProperty('left', `${params.left}px`);
    style.setProperty('top', `${params.top}px`);
  }

  private _isMovedBy(target: Node): boolean {
    const anchor = this._anchor;
    if (!anchor) {
      return false;
    }
    if (!anchor.element) {
      // A spot on the screen: the page moves under it. In a container: what the box moves with.
      return this._render() === 'contained'
        ? containsNode({ container: target, element: this._box().nativeElement })
        : target === this._document;
    }
    if (!containsNode({ container: target, element: anchor.element })) {
      return false;
    }
    const rect = anchor.rect();
    const last = this._anchorRect ?? rect;
    return Math.abs(rect.left - last.left) > MOVED_PX || Math.abs(rect.top - last.top) > MOVED_PX;
  }

  /**
   * Focus stays where it is on opening, unless something inside has `autofocus` or the component
   * says where it goes. A popup open from the start never takes it from the page by itself.
   */
  private _focusInside(params: { fromStart: boolean }): void {
    // Asked for also when the focus goes elsewhere: a list starts at its chosen option either way.
    const initial = this._initialFocus?.() ?? null;
    const target =
      autofocusTarget(this._content().nativeElement) ?? (params.fromStart ? null : initial);
    const isRingHidden = this._hidesFirstRing?.() ?? false;
    if (target && target !== focusedElement(target)) {
      // Left to the browser unless it is known to be the mouse.
      target.focus({ preventScroll: true, focusVisible: isRingHidden ? false : undefined });
    }
  }

  /**
   * While the box scrolls, what is in it decides whether the box itself has to be a tab stop, and
   * that can change without the box changing size.
   */
  private _watchTabStops(): void {
    const content = this._content().nativeElement;
    const measure = (): void => {
      this._scrollsText.set(
        content.scrollHeight > content.clientHeight + 1 && !hasTabStop(content),
      );
    };
    measure();

    if (this._maxHeight === null) {
      this._contentObserver?.disconnect();
      this._contentObserver = null;
    } else if (!this._contentObserver && typeof MutationObserver === 'function') {
      this._ngZone.runOutsideAngular(() => {
        this._contentObserver = new MutationObserver(measure);
        this._contentObserver.observe(content, {
          childList: true,
          subtree: true,
          attributes: true,
          attributeFilter: ['disabled', 'href', 'tabindex'],
        });
      });
    }
  }

  /** Android's back gesture, where the browser reports it. Escape is handled by the stack. */
  private _watchCloseRequests(): void {
    const view = this._document.defaultView;
    if (this._closeWatcher || !view || !this._dismissOptions().escape) {
      return;
    }
    const watcher = createCloseWatcher(view);
    if (!watcher) {
      return;
    }
    this._closeWatcher = watcher;
    watcher.onclose = (): void => {
      this._closeWatcher = null;
      this.dismiss('escape');
    };
  }

  private _stopObserving(): void {
    if (this._frame !== null) {
      this._document.defaultView?.cancelAnimationFrame(this._frame);
      this._frame = null;
    }
    this._resizeObserver?.disconnect();
    this._resizeObserver = null;
    this._intersectionObserver?.disconnect();
    this._intersectionObserver = null;
    this._contentObserver?.disconnect();
    this._contentObserver = null;
  }

  private _stopWatching(): void {
    this._stopObserving();
    this._closeWatcher?.destroy();
    this._closeWatcher = null;
  }

  /** Dev mode: what the render modes that follow the order of the DOM need from the app. */
  private _warnAboutPlace(): void {
    if (!isDevMode()) {
      return;
    }
    this._warn([
      sharingWarning({ render: this._render(), triggers: this._triggers.size }),
      ...placeWarnings({
        render: this._render(),
        box: this._box().nativeElement,
        trigger: this._trigger()?.element() ?? null,
        anchor: this._anchor?.element ?? null,
      }),
      // While its anchor is out of view, the box is hidden anyway.
      this._anchorInView
        ? cutOffWarning({ render: this._render(), box: this._box().nativeElement })
        : null,
    ]);
  }

  /** Dev mode: logs each warning once per popup. */
  private _warn(warnings: readonly (PopupWarning | null)[]): void {
    for (const warning of warnings) {
      if (!warning || this._warned.has(warning.about)) {
        continue;
      }
      this._warned.add(warning.about);
      if (isDevMode()) {
        console.warn(`${this._name}: ${warning.message}`);
      }
    }
  }

  // #endregion Private methods
}

/** Whether a press or focus is on a tooltip, which lives in `<body>`. */
function isTooltip(path: readonly EventTarget[]): boolean {
  return path.some(
    (target) => target instanceof Element && target.classList.contains(TOOLTIP_CLASS),
  );
}

/** Whether an element's top left corner is at a point of the viewport. */
function isAt(params: { element: Element; x: number; y: number }): boolean {
  const { element, x, y } = params;
  const { left, top } = element.getBoundingClientRect();
  return Math.abs(left - x) <= LANDED_PX && Math.abs(top - y) <= LANDED_PX;
}

function createCloseWatcher(view: Window): CloseWatcherLike | null {
  const watcherClass: unknown = Reflect.get(view, 'CloseWatcher');
  if (typeof watcherClass !== 'function') {
    return null;
  }
  return Reflect.construct(watcherClass, []) as CloseWatcherLike;
}
