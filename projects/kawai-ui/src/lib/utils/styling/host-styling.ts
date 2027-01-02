import { InjectionToken, Signal } from '@angular/core';

import type { KawaiLook } from '../../ui/shared/look/look.model';
import type { KawaiMotion } from '../../ui/shared/motion/motion.model';

/** A component's own `look` and `motion` inputs, `undefined` while the instance leaves them out. */
export interface HostStyling {
  readonly look: Signal<KawaiLook | undefined>;
  readonly motion: Signal<KawaiMotion | undefined>;
}

/**
 * The component itself, for the tooltips its template renders: its `kawaiLabel`s, the button's
 * content tooltip, the switch's state tooltip. A `look` or `motion` set on the instance beats
 * `tooltip.look`, `tooltip.motion` and the shared keys there; only a tooltip's own option beats it.
 * Left out, those tooltips follow the tooltip chain.
 *
 * Every component gives it as a view provider, so it reaches only the component's own template:
 * neither the app's projected content nor a `kawaiTooltip` the app puts on the component's host.
 *
 * ```ts
 * viewProviders: [
 *   { provide: HOST_STYLING, useFactory: (): HostStyling => inject(KawaiButtonComponent) },
 * ],
 * ```
 *
 * An object literal, not a helper call: a call in the decorator runs in the class's static
 * initializer, and bundlers then keep every component in every app. Internal, not exported.
 */
export const HOST_STYLING = new InjectionToken<HostStyling>('HOST_STYLING');
