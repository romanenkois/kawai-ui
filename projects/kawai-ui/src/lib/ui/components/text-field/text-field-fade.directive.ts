import {
  DestroyRef,
  Directive,
  ElementRef,
  afterNextRender,
  afterRenderEffect,
  inject,
  input,
} from '@angular/core';

import { TextFieldType } from './text-field.model';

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
  /** The text in the input, to measure again when the app changes it. */
  readonly text = input.required<string>({ alias: 'kawaiTextFieldFade' });
  /**
   * The input's current type: dots are as wide as each other, letters aren't. The alias matters:
   * an input called `type` would take the `[type]` binding away from the `<input>`.
   */
  readonly type = input.required<TextFieldType>({ alias: 'kawaiTextFieldFadeType' });

  private readonly field = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
  private canvas: CanvasRenderingContext2D | null = null;

  constructor() {
    const destroyRef = inject(DestroyRef);
    const update = (): void => {
      this.update();
    };
    afterRenderEffect({
      mixedReadWrite: () => {
        this.text();
        this.type();
        this.update();
      },
    });
    afterNextRender(() => {
      for (const event of EVENTS) {
        this.field.addEventListener(event, update);
      }
      destroyRef.onDestroy(() => {
        for (const event of EVENTS) {
          this.field.removeEventListener(event, update);
        }
      });
      if (typeof ResizeObserver !== 'function') {
        return;
      }
      const observer = new ResizeObserver(update);
      observer.observe(this.field);
      destroyRef.onDestroy(() => {
        observer.disconnect();
      });
    });
  }

  private update(): void {
    const { field } = this;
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
    this.set('hidden-left', left - ROUNDING_PX);
    this.set('hidden-right', overflow - left - ROUNDING_PX);

    let caretLeft: number | null = null;
    let caretRight: number | null = null;
    if (field.matches(':focus')) {
      const caret = this.caret(scrollWidth, style);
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
    this.set('caret-left', caretLeft);
    this.set('caret-right', caretRight);
    field.classList.add(FADE_CLASS);
  }

  /**
   * Where the caret is, from the start of the text; `null` when the browser doesn't tell. Browsers
   * give only its index, so this is the share of the text before it, close enough for a fade.
   */
  private caret(scrollWidth: number, style: CSSStyleDeclaration): number | null {
    const { selectionDirection, selectionEnd, selectionStart, value } = this.field;
    const index = selectionDirection === 'backward' ? selectionStart : selectionEnd;
    if (index === null) {
      return null;
    }
    if (this.type() === 'password') {
      return (index / value.length) * scrollWidth;
    }
    this.canvas ??= this.field.ownerDocument.createElement('canvas').getContext('2d');
    if (!this.canvas) {
      return null;
    }
    this.canvas.font = style.font;
    const before = this.canvas.measureText(value.slice(0, index)).width;
    return (before / this.canvas.measureText(value).width) * scrollWidth;
  }

  private set(name: string, pixels: number | null): void {
    const property = `--_kawai-text-field-${name}`;
    if (pixels === null) {
      this.field.style.removeProperty(property);
    } else {
      this.field.style.setProperty(property, `${Math.max(0, pixels)}px`);
    }
  }
}
