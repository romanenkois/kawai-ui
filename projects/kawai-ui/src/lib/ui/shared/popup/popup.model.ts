import type { ElementRef } from '@angular/core';

/** A point in the viewport, in CSS pixels, as `MouseEvent.clientX` / `clientY` give it. */
export interface KawaiPopupPoint {
  x: number;
  y: number;
  /**
   * The element the point moves with: when it opens, the point is taken relative to this
   * element's box, so the popup follows the element while the page scrolls and hides while it is
   * out of view, like an element anchor. Left out, the point stays at that spot on the screen
   * (with `render: 'contained'`, at that spot in the container, which it scrolls with).
   */
  element?: Element | ElementRef<Element>;
}

/** What a popup opens next to: an element, or a point with nothing there. */
export type KawaiPopupAnchor = Element | ElementRef<Element> | KawaiPopupPoint;

/** The side of the anchor it opens on. Physical, like the tooltip's: `right` stays right. */
export type KawaiPopupSide = 'top' | 'right' | 'bottom' | 'left';

/**
 * Where along that side it lines up with the anchor. On `left` and `right`: `start` lines up the
 * top edges, `end` the bottom edges. On `top` and `bottom`: `start` lines up the anchor's start
 * edge, which follows the text direction (left, or right in right-to-left), `end` the other one.
 */
export type KawaiPopupAlign = 'start' | 'center' | 'end';

/** Options for a popup's `position`. Pass the side alone as a shorthand, or any subset of these. */
export interface KawaiPopupPositionOptions {
  /**
   * The preferred side. The opposite one when the box, at its natural size, doesn't fit there;
   * for `left` and `right`, then below, then above. When it fits nowhere: below or above,
   * whichever has more room, scrolling inside; with hardly any room on either (an anchor as tall
   * as the screen), over the anchor.
   */
  side: KawaiPopupSide;
  /** The alignment; when the box doesn't fit that way, it is moved into the viewport. */
  align: KawaiPopupAlign;
}

/**
 * What closes a popup. Each `false` turns that one off. The shorthand, a boolean, sets
 * `outsideClick`: `[dismiss]="false"` makes it stay open.
 */
export interface KawaiPopupDismissOptions {
  /**
   * A click, tap or right-click outside it and its nested popups. `false`: it stays open, and other
   * popups opening don't close it.
   */
  outsideClick: boolean;
  /**
   * Escape. Of several open popups it closes the topmost one that has this on, with the ones opened
   * from inside it.
   */
  escape: boolean;
  /**
   * The keyboard moving focus out of it and its trigger (Tab past its end, Shift+Tab from the
   * trigger). Defaults to `false` when `outsideClick` is `false`, unless a level sets it.
   */
  focusOut: boolean;
  /**
   * A scroll that moves its anchor (the page, or a scroller around the anchor) closes it, except
   * while focus is inside it, when it follows its anchor instead (a phone's keyboard scrolls the
   * page as it opens). Scrolling inside it, or somewhere else on the page, never closes it.
   * `false`: it follows its anchor and hides while the anchor is out of view (a contained one is
   * cut off with it instead). Defaults to `false` when `outsideClick` is `false` (a stay-open one
   * follows) or `render` is `'contained'` (it scrolls with its container), unless a level sets it.
   */
  scroll: boolean;
}

/**
 * Where a popup is drawn:
 * - `top-layer`: above everything, whatever the page's `z-index` and `overflow`.
 * - `inline`: in the page's own stacking (an app's drawer with a higher `z-index` covers it), still
 *   out of an ancestor's `overflow` (`position: fixed`), except under a `transform`, `filter` or `contain`.
 * - `contained`: inside its scroll container (`position: absolute`): it scrolls with the content
 *   by itself and is cut off at the container's edge. Placed inside the nearest positioned
 *   ancestor, which must also hold the anchor: give the scroll container `position: relative`.
 */
export type KawaiPopupRender = 'top-layer' | 'inline' | 'contained';
