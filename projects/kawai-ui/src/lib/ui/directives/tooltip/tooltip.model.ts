import type { KawaiDeepPartial } from '../../../utils/options';

export type TooltipPosition = 'top' | 'bottom' | 'left' | 'right';

/** Options for `kawaiTooltip`. Pass the text alone as a shorthand, or any subset of these. */
export interface TooltipOptions {
  /** Plain text shown in the tooltip. Empty shows nothing. */
  text: string;
  /**
   * Preferred side. Flips to the opposite side when it would leave the viewport or cover the
   * control the host labels (a field label's tooltip never hides its button or input).
   */
  position: TooltipPosition;
  /**
   * Only open when the host's own content is clipped, checked when it would open: cut off at the
   * end of the line (`scrollWidth > clientWidth`) or, for text that wraps, at the bottom
   * (`scrollHeight > clientHeight`, e.g. a `-webkit-line-clamp`). The host must be the element
   * that clips, e.g. `overflow: hidden; text-overflow: ellipsis`. Such a tooltip repeats text already in the DOM, so it is not
   * linked through `aria-describedby`.
   */
  onlyWhenTruncated: boolean;
  /**
   * Milliseconds the pointer must rest on the host before the tooltip opens. Keyboard focus
   * always opens it at once. `0` opens on hover at once too.
   */
  showDelay: number;
  /**
   * Milliseconds the tooltip stays after the pointer leaves the host, so the pointer can move
   * onto the tooltip, which keeps it open (WCAG 1.4.13). Blur, Escape and scroll close it at
   * once.
   */
  hideDelay: number;
}

/**
 * The `tooltip` part of `provideKawaiDefaults()`: the options minus content (`text`). Anything
 * left out comes from the level above.
 */
export type TooltipDefaultsConfig = KawaiDeepPartial<Omit<TooltipOptions, 'text'>>;
