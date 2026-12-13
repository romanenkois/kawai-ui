import { DestroyRef, Directive, ElementRef, afterRenderEffect, inject, input } from '@angular/core';

/** The texts in the border, each in a gap of the drawn border pieces. */
const TEXTS = ':scope > .edge > :is(.label, .message, .counter)';

/**
 * Text field internal, not exported: on the frame, cuts the gradient border (the ring of its
 * `.looks`) open under each text in the border (label, hint, error, counter), where the drawn
 * border pieces leave a gap. Only while `kawaiTextFieldGaps` is true (the variant sets a
 * `borderGradient`): it then watches which texts there are and their sizes, and writes their
 * boxes as mask holes (`--_kawai-text-field-gaps`) on the frame.
 */
@Directive({
  selector: '[kawaiTextFieldGaps]',
})
export class TextFieldGapsDirective {
  private readonly _elementRef = inject<ElementRef<HTMLElement>>(ElementRef);

  // #region Inputs

  /** Whether a gradient border is drawn, so the gaps are needed. */
  readonly active = input.required<boolean>({ alias: 'kawaiTextFieldGaps' });

  // #endregion Inputs

  // #region Internal state

  private _resizeObserver: ResizeObserver | null = null;
  private _mutationObserver: MutationObserver | null = null;

  // #endregion Internal state

  // #region Lifecycle

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this._stop();
    });

    afterRenderEffect(() => {
      if (this.active()) {
        this._start();
        return;
      }
      this._stop();
    });
  }

  // #endregion Lifecycle

  // #region Private methods

  private _start(): void {
    if (this._resizeObserver) {
      return;
    }
    const frame = this._elementRef.nativeElement;

    this._resizeObserver = new ResizeObserver(() => {
      this._measure();
    });
    // A text that comes or goes (an error, the counter) changes which ones to watch.
    this._mutationObserver = new MutationObserver(() => {
      this._observeTexts();
    });

    this._mutationObserver.observe(frame, { childList: true, subtree: true });
    this._observeTexts();
  }

  private _stop(): void {
    this._resizeObserver?.disconnect();
    this._mutationObserver?.disconnect();
    this._resizeObserver = null;
    this._mutationObserver = null;

    this._elementRef.nativeElement.style.removeProperty('--_kawai-text-field-gaps');
  }

  /** Watches the frame and every text in it now; a new observation measures at once. */
  private _observeTexts(): void {
    const observer = this._resizeObserver;
    if (!observer) {
      return;
    }
    const frame = this._elementRef.nativeElement;

    observer.disconnect();
    observer.observe(frame);
    for (const text of frame.querySelectorAll<HTMLElement>(TEXTS)) {
      observer.observe(text);
    }
  }

  /**
   * One hole per text: as wide as its gap, and as tall as its half of the frame, so it covers the
   * ring there. Physical offsets, as masks take them, so right to left needs nothing more.
   */
  private _measure(): void {
    const frame = this._elementRef.nativeElement;

    const holes = [...frame.querySelectorAll<HTMLElement>(TEXTS)].map((text) => {
      const top = text.parentElement?.classList.contains('top') ?? false;
      const left = text.offsetLeft;
      const width = text.offsetWidth;
      return `linear-gradient(#000 0 0) ${left}px ${top ? '0%' : '100%'} / ${width}px 50% no-repeat`;
    });
    if (holes.length === 0) {
      frame.style.removeProperty('--_kawai-text-field-gaps');
      return;
    }

    frame.style.setProperty('--_kawai-text-field-gaps', holes.join(', '));
  }

  // #endregion Private methods
}
