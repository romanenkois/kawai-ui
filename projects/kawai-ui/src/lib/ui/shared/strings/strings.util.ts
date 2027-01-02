import type { KawaiDefaultsConfig } from '../../../defaults/kawai-defaults';
import { KawaiDeepPartial, merge } from '../../../utils/options/options';
import type { KawaiStrings } from './strings.model';

/**
 * Resolves a component's `strings`. Nearest first: the instance `input`, the component's own key
 * at every `provideKawaiDefaults()` level, the shared `strings` key at every level, then
 * `defaults`. So a component key always beats the shared key, whichever level either is set at,
 * as with labels (`resolveHeadingChain()`).
 *
 * `own` picks the component's key from a level: `(level) => level.button?.strings`.
 */
export function resolveStringsChain<K extends keyof KawaiStrings>(params: {
  levels: readonly KawaiDefaultsConfig[];
  component: K;
  own: (level: KawaiDefaultsConfig) => KawaiDeepPartial<KawaiStrings[K]> | undefined;
  input: KawaiDeepPartial<KawaiStrings[K]> | undefined;
  defaults: KawaiStrings[K];
}): KawaiStrings[K] {
  const { levels, component, own, input, defaults } = params;

  const chain: readonly (object | undefined)[] = [
    ...levels.map((level) => level.strings?.[component]),
    ...levels.map(own),
    input,
  ];

  let strings = merge({ base: defaults, override: {} });
  for (const level of chain) {
    if (level === undefined) {
      continue;
    }
    strings = merge({ base: strings, override: level });
  }
  return strings;
}
