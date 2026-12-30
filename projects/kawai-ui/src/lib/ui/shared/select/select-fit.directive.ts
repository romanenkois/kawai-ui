import {
  ChangeDetectorRef,
  Directive,
  ElementRef,
  afterRenderEffect,
  inject,
  input,
  signal,
  untracked,
} from '@angular/core';

/** Layout rounds: a line this much wider than its room is still drawn whole. */
const ROUNDING_PX = 0.1;

/**
 * Library internal, not exported: whether a line fits in its room. On an unseen element as wide as
 * the room, which clips; its one child, with the line in it, is as wide as the line. What is seen
 * instead of a line that doesn't fit never changes the answer, so it can't flip back and forth.
 *
 * Follows both widths: the room's, and the line's when a font arrives late. On a server, where nothing
 * has a width, the line fits.
 */
@Directive({ selector: '[kawaiSelectFit]' })
export class SelectFitDirective {
  private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly _changeDetectorRef = inject(ChangeDetectorRef);

  // #region Inputs

  /** The line's text, measured again before a change of it is painted. */
  readonly text = input.required<string>({ alias: 'kawaiSelectFit' });

  // #endregion Inputs

  // #region Internal state

  private readonly _fits = signal<boolean>(true);
  readonly fits = this._fits.asReadonly();

  // #endregion Internal state

  // #region Lifecycle

  constructor() {
    afterRenderEffect({
      read: () => {
        this.text();
        this._measure();
      },
    });
    afterRenderEffect({
      read: (onCleanup) => {
        if (typeof ResizeObserver !== 'function') {
          return;
        }
        const room = this._elementRef.nativeElement;
        const observer = new ResizeObserver(() => {
          // At once, so no frame shows the wrong one.
          if (this._measure()) {
            this._changeDetectorRef.detectChanges();
          }
        });

        for (const element of [room, ...room.children]) {
          observer.observe(element);
        }
        onCleanup(() => {
          observer.disconnect();
        });
      },
    });
  }

  // #endregion Lifecycle

  // #region Private methods

  /** Returns whether the answer changed. */
  private _measure(): boolean {
    const room = this._elementRef.nativeElement;
    const line = room.firstElementChild;
    if (!line) {
      return false;
    }
    const before = untracked(this._fits);

    const lineWidth = line.getBoundingClientRect().width;
    const roomWidth = room.getBoundingClientRect().width;
    const fits = lineWidth <= roomWidth + ROUNDING_PX;
    this._fits.set(fits);
    return fits !== before;
  }

  // #endregion Private methods
}
