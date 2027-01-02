import type { KawaiPopupDismissOptions, KawaiPopupRender } from '../../ui/shared/popup/popup.model';
import { KawaiDeepPartial, resolveOptionsChain } from '../options/options';

/**
 * Resolves a popup's `dismiss`, farthest level first. Two library defaults depend on other
 * options, unless a level sets them itself: a popup that stays open on an outside click also
 * survives Tab leaving it and follows its anchor while the page scrolls, and a contained one
 * scrolls with its container.
 */
export function resolvePopupDismiss(params: {
  levels: readonly (boolean | KawaiDeepPartial<KawaiPopupDismissOptions> | undefined)[];
  render: KawaiPopupRender;
  defaults: KawaiPopupDismissOptions;
}): KawaiPopupDismissOptions {
  const { levels, render, defaults } = params;

  const { outsideClick } = resolveOptionsChain({
    levels: levels,
    defaults: defaults,
    shorthandKey: 'outsideClick',
  });

  return resolveOptionsChain({
    levels: levels,
    defaults: {
      ...defaults,
      focusOut: defaults.focusOut && outsideClick,
      scroll: defaults.scroll && outsideClick && render !== 'contained',
    },
    shorthandKey: 'outsideClick',
  });
}
