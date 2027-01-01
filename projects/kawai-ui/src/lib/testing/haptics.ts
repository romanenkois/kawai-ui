import type { KawaiHapticFunction, KawaiHapticKind } from '../ui/shared/haptics/haptics.model';

/**
 * Records the kinds that play, in order: give `haptics` to `provideKawaiDefaults()`. The clock jumps
 * a second each time it is read, so the rate limit never drops one. Undo it with
 * `vi.restoreAllMocks()`.
 */
export function recordHaptics(): {
  played: KawaiHapticKind[];
  haptics: KawaiHapticFunction;
} {
  const played: KawaiHapticKind[] = [];

  let now = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => (now += 1000));

  return {
    played: played,
    haptics: (kind): void => {
      played.push(kind);
    },
  };
}
