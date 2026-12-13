import { InjectionToken, Signal } from '@angular/core';

import type { KawaiMotion } from '../ui/shared/motion/motion.model';

/**
 * A component's own `motion` input (`undefined` while the instance leaves it out), for the
 * tooltips its template renders: its `kawaiLabel`s, the button's content tooltip, the switch's
 * state tooltip. Set on the instance, it beats `tooltip.motion` and the shared key there; only a
 * tooltip's own `motion` option beats it. Left out, those tooltips follow the tooltip chain.
 *
 * Every component gives it as a view provider, so it reaches only the component's own template:
 * neither the app's projected content nor a `kawaiTooltip` the app puts on the component's host.
 *
 * ```ts
 * viewProviders: [
 *   {
 *     provide: HOST_MOTION,
 *     useFactory: (): Signal<KawaiMotion | undefined> => inject(KawaiButtonComponent).motion,
 *   },
 * ],
 * ```
 *
 * An object literal, not a helper call: a call in the decorator runs in the class's static
 * initializer, and bundlers then keep every component in every app. Internal, not exported.
 */
export const HOST_MOTION = new InjectionToken<Signal<KawaiMotion | undefined>>('HOST_MOTION');
