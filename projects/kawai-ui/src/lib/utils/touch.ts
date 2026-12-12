import { OutputEmitterRef } from '@angular/core';

/**
 * Emits a form control's `touch` after a click inside it while focus isn't inside it. Safari
 * and Firefox on macOS (and touch screens) don't focus a clicked button, so a control used only
 * by clicking its buttons is never left, and `touch` on `focusout` alone would never fire. Where
 * the click did focus the button, `focusout` still marks it touched once focus leaves. Call it
 * from the buttons' click handlers, not the host's: a click on a `<label>` focuses its control
 * only after the click event.
 */
export function touchAfterClick(params: {
  host: HTMLElement;
  touch: OutputEmitterRef<void>;
}): void {
  const { host, touch } = params;

  const root = host.getRootNode();
  const focused =
    root instanceof Document || root instanceof ShadowRoot ? root.activeElement : null;
  if (focused && host.contains(focused)) {
    return;
  }
  touch.emit();
}
