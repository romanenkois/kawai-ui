import {
  DestroyRef,
  Directive,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  inject,
  input,
} from '@angular/core';

import { KawaiTextFieldType } from './text-field.model';

/** Everything that scrolls the text or moves the caret. */
const EVENTS = ['scroll', 'selectionchange', 'input', 'focus', 'blur'] as const;

/** Some browsers stop scrolling up to a pixel before the end. */
const ROUNDING_PX = 1;

/** Set while text is scrolled out of view at either side. */
const FADE_CLASS = 'fade';

/**
 * Text field internal, not exported: tells the stylesheet how to fade an `<input>` at a side where
 * its text goes on out of view. For each side it sets how much text is hidden there
 * (`--_kawai-text-field-hidden-left`), and while the input has focus how far away the caret is
 * (`--_kawai-text-field-caret-left`), so the fade shrinks as the caret comes near and never
 * covers what is being typed.
 *
 * It writes to the element itself and not through bindings, so scrolling and moving the caret
 * don't run change detection.
 */
@Directive({ selector: '[kawaiTextFieldFade]' })
export class TextFieldFadeDirective {
  private readonly _elementRef = inject<ElementRef<HTMLInputElement>>(ElementRef);

  // #region Inputs

  /** The text in the input, to measure again when the app changes it. */
  readonly text = input.required<string>({ alias: 'kawaiTextFieldFade' });
  /**
   * The input's current type: dots are as wide as each other, letters aren't. The alias matters:
   * an input called `type` would take the `[type]` binding away from the `<input>`.
   */
  readonly type = input.required<KawaiTextFieldType>({ alias: 'kawaiTextFieldFadeType' });

  // #endregion Inputs

  // #region Internal state

  private _canvas: CanvasRenderingContext2D | null = null;

  // #endregion Internal state

  // #region Lifecycle

  constructor() {
    const destroyRef = inject(DestroyRef);
    const update = (): void => {
      this._update();
    };
    afterRenderEffect({
      mixedReadWrite: () => {
        this.text();
        this.type();
        this._update();
      },
    });
    afterNextRender(() => {
      for (const event of EVENTS) {
        this._elementRef.nativeElement.addEventListener(event, update);
      }

      destroyRef.onDestroy(() => {
        for (const event of EVENTS) {
          this._elementRef.nativeElement.removeEventListener(event, update);
        }
      });

      if (typeof ResizeObserver !== 'function') {
        return;
      }

      const observer = new ResizeObserver(update);
      observer.observe(this._elementRef.nativeElement);
      destroyRef.onDestroy(() => {
        observer.disconnect();
      });
    });
  }

  // #endregion Lifecycle

  // #region Private methods

  private _update(): void {
    const field = this._elementRef.nativeElement;
    const { clientWidth, scrollWidth } = field;
    const overflow = scrollWidth - clientWidth;
    if (overflow <= ROUNDING_PX) {
      field.classList.remove(FADE_CLASS);
      return;
    }

    const style = getComputedStyle(field);
    const rtl = style.direction === 'rtl';
    // From the start of the text: negative in right-to-left fields.
    const scrolled = Math.abs(field.scrollLeft);
    const left = rtl ? overflow - scrolled : scrolled;

    this._set({ name: 'hidden-left', pixels: left - ROUNDING_PX });
    this._set({ name: 'hidden-right', pixels: overflow - left - ROUNDING_PX });

    let caretLeft: number | null = null;
    let caretRight: number | null = null;
    if (field.matches(':focus')) {
      const caret = this._caret({ scrollWidth: scrollWidth, style: style });
      if (caret === null) {
        // Unknown (`type="email"`): it may be at either side.
        caretLeft = 0;
        caretRight = 0;
      } else {
        const fromStart = caret - scrolled;
        // Scrolled out of view (with the wheel), it is near neither side.
        if (fromStart >= -ROUNDING_PX && fromStart <= clientWidth + ROUNDING_PX) {
          caretLeft = rtl ? clientWidth - fromStart : fromStart;
          caretRight = clientWidth - caretLeft;
        }
      }
    }

    this._set({ name: 'caret-left', pixels: caretLeft });
    this._set({ name: 'caret-right', pixels: caretRight });
    field.classList.add(FADE_CLASS);
  }

  /**
   * Where the caret is, from the start of the text; `null` when the browser doesn't tell. Browsers
   * give only its index, so this is the share of the text before it, close enough for a fade.
   */
  private _caret(params: { scrollWidth: number; style: CSSStyleDeclaration }): number | null {
    const { scrollWidth, style } = params;

    const { selectionDirection, selectionEnd, selectionStart, value } =
      this._elementRef.nativeElement;

    const index = selectionDirection === 'backward' ? selectionStart : selectionEnd;
    if (index === null) {
      return null;
    }

    if (this.type() === 'password') {
      return (index / value.length) * scrollWidth;
    }

    this._canvas ??= this._elementRef.nativeElement.ownerDocument
      .createElement('canvas')
      .getContext('2d');
    if (!this._canvas) {
      return null;
    }

    this._canvas.font = style.font;
    const before = this._canvas.measureText(value.slice(0, index)).width;
    return (before / this._canvas.measureText(value).width) * scrollWidth;
  }

  private _set(params: { name: string; pixels: number | null }): void {
    const { name, pixels } = params;

    const property = `--_kawai-text-field-${name}`;
    if (pixels === null) {
      this._elementRef.nativeElement.style.removeProperty(property);
    } else {
      this._elementRef.nativeElement.style.setProperty(property, `${Math.max(0, pixels)}px`);
    }
  }

  // #endregion Private methods
}
