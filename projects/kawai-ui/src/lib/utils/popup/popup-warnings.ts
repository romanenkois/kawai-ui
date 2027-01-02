import type { KawaiPopupRender } from '../../ui/shared/popup/popup.model';
import {
  containsNode,
  fixedContainer,
  rectOf,
  scrollContainer,
  tabStopBetween,
  viewportRect,
  visibleAreaInside,
} from './popup-dom';
import { intersectRects } from './popup-placement';

/** A dev-mode warning; `about` keeps a popup from repeating it. */
export interface PopupWarning {
  about: string;
  message: string;
}

/** `inline` and `contained` follow the order of the DOM, so triggers can't share one popup. */
export function sharingWarning(params: {
  render: KawaiPopupRender;
  triggers: number;
}): PopupWarning | null {
  const { render, triggers } = params;

  if (render === 'top-layer' || triggers < 2) {
    return null;
  }
  return {
    about: 'sharing',
    message:
      `several triggers share it, but with \`render: '${render}'\` Tab reaches it only from the ` +
      'trigger right before it. Give each trigger its own, right after it.',
  };
}

/** Where the app put the box, for the render modes that depend on it. */
export function placeWarnings(params: {
  render: KawaiPopupRender;
  box: HTMLElement;
  trigger: HTMLElement | null;
  anchor: Element | null;
}): readonly PopupWarning[] {
  const { render, box, trigger, anchor } = params;

  if (render === 'top-layer') {
    return [];
  }
  const warnings: PopupWarning[] = [];

  if (trigger && !isNextTabStop({ trigger: trigger, box: box })) {
    warnings.push({
      about: 'order',
      message:
        `with \`render: '${render}'\`, Tab goes through the page in the order of the DOM, and ` +
        'something else comes between it and its trigger. Put it right after its trigger.',
    });
  }

  if (render !== 'contained' || !anchor) {
    return warnings;
  }

  // `<body>` when nothing around it is positioned: the page contains it then.
  const container = box.offsetParent ?? box.ownerDocument.body;
  const scroller = scrollContainer(anchor);
  if (!containsNode({ container: container, element: anchor })) {
    warnings.push({
      about: 'container',
      message:
        "with `render: 'contained'`, the nearest positioned element around it has to hold its " +
        'anchor too. Put `position: relative` on the scroll container around both.',
    });
  } else if (scroller && !containsNode({ container: scroller, element: container })) {
    warnings.push({
      about: 'container',
      message:
        "with `render: 'contained'`, it neither scrolls with its anchor nor is cut off with it, " +
        'since the scroll container around them is not positioned. Give it `position: relative`.',
    });
  }
  return warnings;
}

/**
 * An `inline` box gets out of every `overflow` (`position: fixed`), unless something around it holds
 * it: then it is cut off there. Read once the box is in its place.
 */
export function cutOffWarning(params: {
  render: KawaiPopupRender;
  box: HTMLElement;
}): PopupWarning | null {
  const { render, box } = params;

  const container = render === 'inline' ? fixedContainer(box) : null;
  if (!container) {
    return null;
  }

  // What the edge of the screen cuts off is not the container's doing.
  const shown = intersectRects({ a: rectOf(box), b: viewportRect(box.ownerDocument) });
  const area = visibleAreaInside(container.element);
  const hidden = Math.max(
    area.left - shown.left,
    area.top - shown.top,
    shown.right - area.right,
    shown.bottom - area.bottom,
  );
  // Under a pixel is rounding.
  if (hidden < 1) {
    return null;
  }
  return {
    about: 'cut-off',
    message:
      `with \`render: 'inline'\`, it is cut off: the \`${container.property}\` on ` +
      `<${container.element.localName}> around it holds it there, inside an \`overflow\` it would ` +
      "otherwise get out of. Take one of the two away, or use `render: 'top-layer'`.",
  };
}

function isNextTabStop(params: { trigger: HTMLElement; box: HTMLElement }): boolean {
  const { trigger, box } = params;

  const follows = trigger.compareDocumentPosition(box) & Node.DOCUMENT_POSITION_FOLLOWING;
  return follows !== 0 && !tabStopBetween({ from: trigger, to: box });
}
