import type { KawaiPopupRender } from '../../ui/shared/popup/popup.model';
import { containsNode, scrollContainer, tabStopBetween } from './popup-dom';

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

function isNextTabStop(params: { trigger: HTMLElement; box: HTMLElement }): boolean {
  const { trigger, box } = params;

  const follows = trigger.compareDocumentPosition(box) & Node.DOCUMENT_POSITION_FOLLOWING;
  return follows !== 0 && !tabStopBetween({ from: trigger, to: box });
}
