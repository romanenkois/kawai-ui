import { ElementRef } from '@angular/core';

import type { KawaiPopupAnchor, KawaiPopupPoint } from '../../ui/shared/popup/popup.model';
import { isRendered, rectOf, visibleArea } from './popup-dom';
import { PopupRect, showsIn } from './popup-placement';

/** What an open popup sits next to, resolved when it opens (or moves). */
export interface PopupAnchor {
  /** The element it moves with, or `null` for a spot on the screen or in the container. */
  readonly element: Element | null;
  /** Its box now, in viewport coordinates. A point has no size. */
  rect(): PopupRect;
}

/**
 * Turns what an app passes into an anchor. A point with an element keeps its distance to that
 * element from now on; one without stays where it is on the screen or, with `containerOrigin`
 * (where a contained popup's coordinates start), in the container.
 */
export function resolveAnchor(params: {
  anchor: KawaiPopupAnchor;
  containerOrigin: (() => { x: number; y: number }) | null;
}): PopupAnchor {
  const { anchor, containerOrigin } = params;

  if (!isPoint(anchor)) {
    const element = elementOf(anchor);
    return { element: element, rect: () => rectOf(element) };
  }

  const element = anchor.element ? elementOf(anchor.element) : null;
  const origin = (): { x: number; y: number } => {
    if (element) {
      const { left, top } = rectOf(element);
      return { x: left, y: top };
    }
    return containerOrigin?.() ?? { x: 0, y: 0 };
  };
  const start = origin();
  const offset = { x: anchor.x - start.x, y: anchor.y - start.y };

  return {
    element: element,
    rect: (): PopupRect => {
      const { x, y } = origin();
      const left = x + offset.x;
      const top = y + offset.y;
      return { left: left, top: top, right: left, bottom: top };
    },
  };
}

/** Whether any of the anchor shows: not scrolled away, cut off by an ancestor or `display: none`. */
export function isAnchorInView(params: { anchor: PopupAnchor; rect: PopupRect }): boolean {
  const { anchor, rect } = params;

  if (!anchor.element) {
    return true;
  }
  return isRendered(anchor.element) && showsIn({ rect: rect, area: visibleArea(anchor.element) });
}

/** Whether an anchor's element is still in the page. A point without one always is. */
export function isInPage(anchor: KawaiPopupAnchor): boolean {
  const element = isPoint(anchor) ? anchor.element : anchor;
  return !element || elementOf(element).isConnected;
}

/** Whether this browser can keep a box attached to its anchor by itself. Asked at each opening. */
export function supportsCssAnchors(): boolean {
  return typeof CSS !== 'undefined' && CSS.supports('left', 'anchor(left)');
}

/** The `position-visibility` that hides a box with its anchor; the plural is its first name. */
export function hiddenWithAnchor(): string {
  return CSS.supports('position-visibility', 'anchor-visible')
    ? 'anchor-visible'
    : 'anchors-visible';
}

/** The anchor names popups gave an element, over the ones its stylesheets give it. */
interface NamedAnchor {
  /** The inline `anchor-name` before the first popup, put back after the last. */
  inline: string;
  /** Every name the element had before the first popup. */
  existing: readonly string[];
  added: Set<string>;
}

const namedAnchors = new WeakMap<Element, NamedAnchor>();

/** Adds an `anchor-name` to the element, next to any it has. Returns what takes it off again. */
export function nameAnchor(params: { element: Element; name: string }): () => void {
  const { element, name } = params;

  const style = inlineStyle(element);
  if (!style) {
    return () => undefined;
  }

  let named = namedAnchors.get(element);
  if (!named) {
    const computed = element.ownerDocument.defaultView
      ?.getComputedStyle(element)
      .getPropertyValue('anchor-name');
    named = {
      inline: style.getPropertyValue('anchor-name'),
      existing: computed && computed !== 'none' ? [computed] : [],
      added: new Set<string>(),
    };
    namedAnchors.set(element, named);
  }
  named.added.add(name);
  style.setProperty('anchor-name', [...named.existing, ...named.added].join(', '));

  const entry = named;
  return () => {
    entry.added.delete(name);
    if (entry.added.size) {
      style.setProperty('anchor-name', [...entry.existing, ...entry.added].join(', '));
      return;
    }
    namedAnchors.delete(element);
    if (entry.inline) {
      style.setProperty('anchor-name', entry.inline);
    } else {
      style.removeProperty('anchor-name');
    }
  };
}

/** A point rather than an element: SVG elements have an `x` and `y` too, so elements go first. */
export function isPoint(anchor: KawaiPopupAnchor): anchor is KawaiPopupPoint {
  return !(anchor instanceof Element) && !(anchor instanceof ElementRef) && 'x' in anchor;
}

function elementOf(anchor: Element | ElementRef<Element>): Element {
  return anchor instanceof ElementRef ? anchor.nativeElement : anchor;
}

function inlineStyle(element: Element): CSSStyleDeclaration | null {
  return element instanceof HTMLElement || element instanceof SVGElement ? element.style : null;
}
