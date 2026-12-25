import { PopupRect, intersectRects } from './popup-placement';

/** What the keyboard can stop at, before {@link isTabStop} looks at each element's state. */
const FOCUSABLE =
  'a[href], button:not(:disabled), input:not(:disabled):not([type="hidden"]), ' +
  'select:not(:disabled), textarea:not(:disabled), summary, iframe, audio[controls], ' +
  'video[controls], [contenteditable]:not([contenteditable="false"]), [tabindex]';

/** The parent, out of a slot or a shadow root too. */
function parentOf(element: Element): Element | null {
  if (element.assignedSlot) {
    return element.assignedSlot;
  }
  if (element.parentElement) {
    return element.parentElement;
  }
  const root = element.getRootNode();
  return root instanceof ShadowRoot ? root.host : null;
}

/** `Node.contains()` that looks into shadow roots. */
export function containsNode(params: { container: Node; element: Element }): boolean {
  const { container, element } = params;

  if (container.contains(element)) {
    return true;
  }
  const root = element.getRootNode();
  return root instanceof ShadowRoot && containsNode({ container: container, element: root.host });
}

/** The focused element in `element`'s own document or shadow root; `null` when it is `<body>`. */
export function focusedElement(element: Element): HTMLElement | null {
  const root = element.getRootNode();
  const focused =
    root instanceof Document || root instanceof ShadowRoot ? root.activeElement : null;
  return focused instanceof HTMLElement && focused !== element.ownerDocument.body ? focused : null;
}

/**
 * Whether the element is rendered: no `display: none` or `visibility: hidden` on it or around it.
 * Engines without `checkVisibility()` (jsdom) say yes.
 */
export function isRendered(element: Element): boolean {
  return (
    typeof element.checkVisibility !== 'function' ||
    element.checkVisibility({ visibilityProperty: true })
  );
}

/** Whether Tab stops at the element. */
export function isTabStop(element: Element): boolean {
  return (
    element instanceof HTMLElement &&
    element.matches(FOCUSABLE) &&
    element.tabIndex >= 0 &&
    !element.closest('[inert]') &&
    isRendered(element)
  );
}

/** Whether Tab stops anywhere inside the element. */
export function hasTabStop(element: Element): boolean {
  return firstTabStop(element) !== null;
}

/** The first element Tab stops at inside `element`. */
export function firstTabStop(element: Element): HTMLElement | null {
  return Array.from(element.querySelectorAll<HTMLElement>(FOCUSABLE)).find(isTabStop) ?? null;
}

/**
 * What `autofocus` inside a popup asks to focus: the element itself, or the control inside it (a
 * `<kawai-text-field autofocus>`).
 */
export function autofocusTarget(container: Element): HTMLElement | null {
  for (const marked of container.querySelectorAll('[autofocus]')) {
    const target = [marked, ...marked.querySelectorAll(FOCUSABLE)].find(isTabStop);
    if (target instanceof HTMLElement) {
      return target;
    }
  }
  return null;
}

/** The first tab stop after `from` (and outside it) and before `to`, in the order of the DOM. */
export function tabStopBetween(params: { from: Element; to: Element }): Element | null {
  const { from, to } = params;

  const walker = from.ownerDocument.createTreeWalker(
    from.ownerDocument.body,
    NodeFilter.SHOW_ELEMENT,
  );
  walker.currentNode = from;
  for (let node = walker.nextNode(); node && node !== to; node = walker.nextNode()) {
    if (node instanceof Element && !from.contains(node) && isTabStop(node)) {
      return node;
    }
  }
  return null;
}

/** An element's box in viewport coordinates. */
export function rectOf(element: Element): PopupRect {
  const { left, top, right, bottom } = element.getBoundingClientRect();
  return { left: left, top: top, right: right, bottom: bottom };
}

/** The viewport without its scrollbars. */
export function viewportRect(page: Document): PopupRect {
  const { clientWidth, clientHeight } = page.documentElement;
  return { left: 0, top: 0, right: clientWidth, bottom: clientHeight };
}

/** The part of the viewport `element` can show in: what its clipping ancestors leave of it. */
export function visibleArea(element: Element): PopupRect {
  return clippingAncestors(element).reduce<PopupRect>(
    (area, clipper) => intersectRects({ a: area, b: paddingBox(clipper) }),
    viewportRect(element.ownerDocument),
  );
}

/** The nearest ancestor `element` scrolls in, or `null` when that is the page. */
export function scrollContainer(element: Element): Element | null {
  const view = element.ownerDocument.defaultView;
  return (
    clippingAncestors(element).find((clipper) => {
      const style = view?.getComputedStyle(clipper);
      return [style?.overflowX, style?.overflowY].some(
        (overflow) => overflow === 'auto' || overflow === 'scroll',
      );
    }) ?? null
  );
}

/**
 * The ancestors whose `overflow` cuts `element` off, nearest first: not those a `position:
 * absolute` or `fixed` on the way takes it out of. `<html>` and `<body>` give theirs to the
 * viewport.
 */
function clippingAncestors(element: Element): Element[] {
  const view = element.ownerDocument.defaultView;
  if (!view) {
    return [];
  }
  const { body, documentElement } = element.ownerDocument;

  const clippers: Element[] = [];
  let position = view.getComputedStyle(element).position;
  for (
    let ancestor = parentOf(element);
    ancestor && ancestor !== body && ancestor !== documentElement && position !== 'fixed';
    ancestor = parentOf(ancestor)
  ) {
    const style = view.getComputedStyle(ancestor);
    if (position === 'absolute' && style.position === 'static') {
      continue;
    }
    if ([style.overflowX, style.overflowY].some((overflow) => overflow && overflow !== 'visible')) {
      clippers.push(ancestor);
    }
    position = style.position;
  }
  return clippers;
}

/** Inside an element's border and scrollbars, where its content shows. */
function paddingBox(element: Element): PopupRect {
  const rect = element.getBoundingClientRect();
  const left = rect.left + element.clientLeft;
  const top = rect.top + element.clientTop;
  return {
    left: left,
    top: top,
    right: left + element.clientWidth,
    bottom: top + element.clientHeight,
  };
}
