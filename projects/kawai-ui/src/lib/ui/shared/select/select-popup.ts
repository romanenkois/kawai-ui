import { InjectionToken, Provider, inject } from '@angular/core';

import { PARENT_POPUP, PopupController } from '../../../utils/popup/popup.controller';

/** The popup of the select around a slot, given by the select itself. Library internal. */
export const SELECT_POPUP = new InjectionToken<PopupController | null>('SELECT_POPUP');

/**
 * For the slots shown in the popup: a dropdown or a select the app puts there is nested in it, so
 * opening one keeps the list open. Not given by the select itself, since its prefix and suffix are
 * outside the popup. Library internal.
 */
export const IN_SELECT_POPUP: Provider = {
  provide: PARENT_POPUP,
  useFactory: (): PopupController | null => inject(SELECT_POPUP, { optional: true }),
};
