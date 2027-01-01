import {
  ElementRef,
  afterEveryRender,
  afterRenderEffect,
  effect,
  inject,
  isDevMode,
} from '@angular/core';

import { focusedElement } from './popup-dom';
import { PARENT_POPUP, PopupController, PopupTrigger } from './popup.controller';

let nextId = 0;

/**
 * The behaviour of a button that opens a popup, shared by the trigger directives
 * (`kawaiDropdownTrigger`, `kawaiMenuTrigger`): a press opens and closes it, and the real button, in a
 * `<kawai-button>` too, tells screen readers so. The directive binds its host events to it. Library
 * internal.
 */
export class PopupTriggerController {
  private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  private readonly _parentPopup = inject(PARENT_POPUP, { optional: true });

  // #region Internal state

  private readonly _name: string;
  private readonly _popup: () => PopupController | null;
  private readonly _hasPopup: 'menu' | undefined;

  private readonly _id = `kawai-popup-trigger-${nextId++}`;
  /** What this wrote on the button, to tell it from what the app binds there. */
  private _written: Readonly<Record<string, string>> | null = null;

  /** This trigger as its popup knows it. */
  private readonly _trigger: PopupTrigger = {
    host: this._host,
    parent: this._parentPopup,
    element: () => this.button() ?? this._host,
    setExpanded: (expanded) => {
      this._write(expanded);
    },
  };

  // #endregion Internal state

  // #region Lifecycle

  /**
   * Must be created in an injection context (a field initializer of the directive). `name` is the
   * directive's selector, for warnings. `popup` reads the directive's input, so it follows another
   * one. `hasPopup` is what the button says it opens, as `aria-haspopup`.
   */
  constructor(params: { name: string; popup: () => PopupController | null; hasPopup?: 'menu' }) {
    this._name = params.name;
    this._popup = params.popup;
    this._hasPopup = params.hasPopup;

    if (this._host.localName === 'button' && !this._host.hasAttribute('type')) {
      this._host.setAttribute('type', 'button');
    }

    effect((onCleanup) => {
      const unregister = this._popup()?.register(this._trigger);
      onCleanup(() => {
        unregister?.();
      });
    });

    // After the render: a `<kawai-button>` clears the attributes on its inner button in its first.
    afterRenderEffect(() => {
      this._write(this.isExpanded());
    });

    if (isDevMode()) {
      afterRenderEffect(() => {
        this._popup();
        if (this.button()) {
          return;
        }
        console.warn(
          `${this._name}: it is on <${this._host.localName}>, which isn't a button: the ` +
            'keyboard and screen readers miss it. Put it on a `<button>` or a `<kawai-button>`.',
        );
      });
      this._warnAboutBoundAria();
    }
  }

  // #endregion Lifecycle

  // #region Public methods

  /** The real button: the host itself, or the one inside a `<kawai-button>`. */
  button(): HTMLElement | null {
    return this._host.localName === 'button' ? this._host : this._host.querySelector('button');
  }

  /**
   * A click on the host. Returns whether it was on the button, not on the label a `<kawai-button>`
   * may have above it.
   */
  clicked(event: Event): boolean {
    this._popup()?.clicked(event);

    const button = this.button();
    if (button && !event.composedPath().includes(button)) {
      return false;
    }
    // Safari on macOS doesn't focus a clicked button, and Tab would then start at the top of the
    // page instead of going into the popup. No ring: it was the mouse.
    if (button && !focusedElement(button)) {
      button.focus({ preventScroll: true, focusVisible: false });
    }
    this.press();
    return true;
  }

  /** Opens the popup at the button, closes it, or moves it over from another trigger. */
  press(): void {
    this._popup()?.press(this._trigger);
  }

  /** Whether the popup is open at this button. */
  isExpanded(): boolean {
    const popup = this._popup();
    return popup?.state() === 'open' && popup.trigger() === this._trigger;
  }

  // #endregion Public methods

  // #region Private methods

  private _write(expanded: boolean): void {
    const popup = this._popup();
    if (!popup) {
      return;
    }
    const button = this.button() ?? this._host;
    if (!button.id) {
      // The popup may be named by its trigger.
      button.id = this._id;
    }

    this._written = {
      'aria-expanded': String(expanded),
      'aria-controls': popup.boxId,
      ...(this._hasPopup && { 'aria-haspopup': this._hasPopup }),
    };
    for (const [name, value] of Object.entries(this._written)) {
      button.setAttribute(name, value);
    }
  }

  /** Dev mode: warns once when the app writes the same attributes on the button. */
  private _warnAboutBoundAria(): void {
    let warned = false;
    afterEveryRender({
      earlyRead: () => {
        const button = this.button();
        if (warned || !button) {
          return;
        }
        const names = [
          'aria-expanded',
          'aria-controls',
          ...(this._hasPopup ? ['aria-haspopup'] : []),
        ];
        const bound = names.find((name) => {
          const value = button.getAttribute(name);
          return value !== null && value !== this._written?.[name];
        });
        if (!bound) {
          return;
        }
        warned = true;
        if (isDevMode()) {
          console.warn(
            `${this._name}: \`${bound}\` is bound on its button too. The trigger sets it; ` +
              'leave it out.',
          );
        }
      },
    });
  }

  // #endregion Private methods
}
