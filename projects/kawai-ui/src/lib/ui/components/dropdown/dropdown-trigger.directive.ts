import {
  Directive,
  ElementRef,
  afterEveryRender,
  afterRenderEffect,
  effect,
  inject,
  input,
  isDevMode,
} from '@angular/core';

import { focusedElement } from '../../../utils/popup/popup-dom';
import {
  PARENT_POPUP,
  PopupController,
  PopupTrigger,
  popupOf,
} from '../../../utils/popup/popup.controller';
import { KawaiDropdownComponent } from './dropdown.component';

let nextId = 0;

/**
 * Makes a button open and close a dropdown: `[kawaiDropdownTrigger]="actions"`, with a reference
 * to the `<kawai-dropdown #actions>`. Goes on a native `<button>` or a `<kawai-button>`.
 *
 * A click opens the dropdown next to the button, and the next one closes it. The button gets
 * `aria-expanded` and `aria-controls`, so leave those to it, and focus comes back to it when the
 * dropdown closes with focus inside. A native button with no `type` gets `type="button"`, so it
 * doesn't submit a form around it.
 *
 * Several triggers can share one dropdown (a button per row): it moves to the one pressed, and only
 * that one is expanded. Set which row it is about in the button's own `(click)`. This needs the
 * default `render`; with `inline` and `contained`, give each trigger its own dropdown right after
 * it.
 */
@Directive({
  selector: '[kawaiDropdownTrigger]',
  host: {
    '(click)': 'press($event)',
  },
})
export class KawaiDropdownTriggerDirective {
  private readonly _host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;

  private readonly _parentPopup = inject(PARENT_POPUP, { optional: true });

  // #region Inputs

  /** The dropdown it opens, in any look. */
  readonly dropdown = input.required<Omit<KawaiDropdownComponent, 'look' | 'variant'>>({
    alias: 'kawaiDropdownTrigger',
  });

  // #endregion Inputs

  // #region Internal state

  private readonly _id = `kawai-dropdown-trigger-${nextId++}`;
  /** What this wrote on the button, to tell it from what the app binds there. */
  private _written: Readonly<Record<string, string>> | null = null;

  /** This trigger as its popup knows it. */
  private readonly _trigger: PopupTrigger = {
    host: this._host,
    parent: this._parentPopup,
    element: () => this._button() ?? this._host,
    setExpanded: (expanded) => {
      this._write(expanded);
    },
  };

  // #endregion Internal state

  // #region Lifecycle

  constructor() {
    if (this._host.localName === 'button' && !this._host.hasAttribute('type')) {
      this._host.setAttribute('type', 'button');
    }

    effect((onCleanup) => {
      const unregister = this._popup()?.register(this._trigger);
      onCleanup(() => {
        unregister?.();
      });
    });

    // After the render: a `<kawai-button>` clears both attributes on its inner button in its first.
    afterRenderEffect(() => {
      const popup = this._popup();
      this._write(popup?.state() === 'open' && popup.trigger() === this._trigger);
    });

    if (isDevMode()) {
      afterRenderEffect(() => {
        this.dropdown();
        if (this._button()) {
          return;
        }
        console.warn(
          `kawaiDropdownTrigger: it is on <${this._host.localName}>, which isn't a button: the ` +
            'keyboard and screen readers miss it. Put it on a `<button>` or a `<kawai-button>`.',
        );
      });
      this._warnAboutBoundAria();
    }
  }

  // #endregion Lifecycle

  // #region Template methods

  /** A click on the button, not on the label a `<kawai-button>` may have above it. */
  protected press(event: Event): void {
    this._popup()?.clicked(event);

    const button = this._button();
    if (button && !event.composedPath().includes(button)) {
      return;
    }
    // Safari on macOS doesn't focus a clicked button, and Tab would then start at the top of the
    // page instead of going into the dropdown. No ring: it was the mouse.
    if (button && !focusedElement(button)) {
      button.focus({ preventScroll: true, focusVisible: false });
    }
    this._popup()?.press(this._trigger);
  }

  // #endregion Template methods

  // #region Private methods

  private _popup(): PopupController | null {
    return popupOf(this.dropdown());
  }

  /** The real button: the host itself, or the one inside a `<kawai-button>`. */
  private _button(): HTMLElement | null {
    return this._host.localName === 'button' ? this._host : this._host.querySelector('button');
  }

  private _write(expanded: boolean): void {
    const popup = this._popup();
    if (!popup) {
      return;
    }
    const button = this._button() ?? this._host;
    if (!button.id) {
      // The dropdown is named by its trigger while it is a tab stop itself.
      button.id = this._id;
    }

    this._written = {
      'aria-expanded': String(expanded),
      'aria-controls': popup.boxId,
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
        const button = this._button();
        if (warned || !button) {
          return;
        }
        const bound = ['aria-expanded', 'aria-controls'].find((name) => {
          const value = button.getAttribute(name);
          return value !== null && value !== this._written?.[name];
        });
        if (!bound) {
          return;
        }
        warned = true;
        if (isDevMode()) {
          console.warn(
            `kawaiDropdownTrigger: \`${bound}\` is bound on its button too. The trigger sets it; ` +
              'leave it out.',
          );
        }
      },
    });
  }

  // #endregion Private methods
}
