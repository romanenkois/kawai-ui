import { DOCUMENT } from '@angular/common';
import { ErrorHandler, InjectionToken, Signal, computed, inject, untracked } from '@angular/core';

import { KawaiDefaultsConfig, injectKawaiDefaults } from '../../defaults/kawai-defaults';
import type {
  KawaiHapticFunction,
  KawaiHapticKind,
  KawaiHapticMap,
  KawaiHaptics,
} from '../../ui/shared/haptics/haptics.model';
import { merge } from '../options/options';

/** How long the browser vibrates where no level says, in ms: what felt right on a phone. */
const DEFAULT_LENGTH_MS = 24;

/** The least time between two haptics on the page, in ms. */
const MIN_GAP_MS = 30;

/** What one kind plays: the browser's vibration in ms, or a function. */
type Haptic = number | KawaiHapticFunction;

interface ResolvedHaptics {
  on: boolean;
  /** What every kind plays that `kinds` doesn't name. */
  every: Haptic;
  kinds: KawaiHapticMap;
}

/**
 * Plays haptics, at most one every {@link MIN_GAP_MS}: one clock for the whole page, as a phone has
 * one motor. Get it with {@link HAPTIC_PLAYER}.
 */
class HapticPlayer {
  private readonly _document = inject(DOCUMENT);
  private readonly _errorHandler = inject(ErrorHandler);

  private _playedAt = -Infinity;

  /**
   * What comes too early is dropped. Never `limit`: the end of a fast drag would be lost. What an
   * app's function throws goes to Angular's `ErrorHandler`, as an output's listener does, so the
   * control still finishes what it was doing.
   */
  play(params: { kind: KawaiHapticKind; haptic: Haptic }): void {
    const { kind, haptic } = params;

    // Silent: no call at all, as `vibrate(0)` stops one still running, and no turn taken.
    if (typeof haptic === 'number' && !(haptic > 0)) {
      return;
    }

    const now = performance.now();
    if (kind !== 'limit' && now - this._playedAt < MIN_GAP_MS) {
      return;
    }
    this._playedAt = now;

    if (typeof haptic === 'function') {
      try {
        haptic(kind);
      } catch (error: unknown) {
        this._errorHandler.handleError(error);
      }
      return;
    }

    // Missing in Safari, in Firefox and in jsdom.
    const navigator = this._document.defaultView?.navigator;
    if (navigator && typeof navigator.vibrate === 'function') {
      navigator.vibrate(haptic);
    }
  }
}

/**
 * The app's {@link HapticPlayer}, made on first use, so the clock starts anew with each app (and each
 * test).
 *
 * Marked pure, or a bundler that can't tell would keep the player in an app that never uses it. A
 * `@Service()` can't be marked: compiled, it reads its own static `ɵfac`, which only Angular's own
 * build knows to drop.
 */
export const HAPTIC_PLAYER = /* @__PURE__ */ new InjectionToken<HapticPlayer>('HAPTIC_PLAYER', {
  factory: (): HapticPlayer => new HapticPlayer(),
});

/**
 * Resolves a component's `haptics` through the defaults chain, and returns what plays a kind. Call
 * it in a field initializer, and the function last in the handler of a user's action, once the value
 * is set and the outputs have fired.
 *
 * The levels combine from the farthest to the nearest: the shared `haptics` keys, the component's
 * own keys (which beat the shared ones at any level, as with `motion`), then the input.
 */
export function injectKawaiHaptics(params: {
  /** The component's key in a defaults level. */
  key: (level: KawaiDefaultsConfig) => { haptics?: KawaiHaptics } | undefined;
  haptics: Signal<KawaiHaptics | undefined>;
  defaults: { haptics: KawaiHaptics };
}): (kind: KawaiHapticKind) => void {
  const { key, haptics, defaults } = params;

  const levels = injectKawaiDefaults();
  const player = inject(HAPTIC_PLAYER);

  const resolved = computed<ResolvedHaptics>(() =>
    resolveHaptics([
      defaults.haptics,
      ...levels().map((level) => level.haptics),
      ...levels().map((level) => key(level)?.haptics),
      haptics(),
    ]),
  );

  return (kind) => {
    const { on, every, kinds } = untracked(resolved);
    if (on) {
      player.play({ kind: kind, haptic: kinds[kind] ?? every });
    }
  };
}

/**
 * Combines `levels`, farthest first. `true` and `false` only switch haptics on and off; a function or
 * an object says what plays, and switches them on.
 */
function resolveHaptics(levels: readonly (KawaiHaptics | undefined)[]): ResolvedHaptics {
  let resolved: ResolvedHaptics = { on: false, every: DEFAULT_LENGTH_MS, kinds: {} };

  for (const level of levels) {
    if (level === undefined) {
      continue;
    }
    if (typeof level === 'boolean') {
      resolved = { ...resolved, on: level };
    } else if (typeof level === 'function') {
      resolved = { on: true, every: level, kinds: {} };
    } else {
      const kinds = merge<KawaiHapticMap>({ base: resolved.kinds, override: level });
      resolved = { on: true, every: resolved.every, kinds: kinds };
    }
  }

  return resolved;
}
