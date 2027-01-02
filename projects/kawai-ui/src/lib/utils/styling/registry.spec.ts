import { registryEntry, resolveLookChain, resolveVariantEntry } from './registry';

describe('registryEntry', () => {
  const builtIns = { md: { size: '1rem', gap: '2px' } };

  it('merges the built-in entry with every level, nearest last', () => {
    expect(
      registryEntry({
        name: 'md',
        builtIns: builtIns,
        levels: [{ md: { size: '2rem' } }, undefined],
      }),
    ).toEqual({ size: '2rem', gap: '2px' });
  });

  it('is null for a name nothing defines, and never reads the prototype', () => {
    expect(registryEntry({ name: 'xl', builtIns: builtIns, levels: [{}] })).toBeNull();
    expect(registryEntry({ name: 'constructor', builtIns: builtIns, levels: [] })).toBeNull();
  });
});

describe('resolveVariantEntry', () => {
  /** Looks a name up in the built-in `base` and the entries of one level. */
  const findIn =
    (level: Readonly<Record<string, object>>): ((name: string) => Record<string, unknown> | null) =>
    (name: string): Record<string, unknown> | null =>
      registryEntry({
        name: name,
        builtIns: { base: { color: 'red', hover: { color: 'darkred' } } },
        levels: [level],
      });

  it('follows extends, the variant winning over its ancestors', () => {
    const { values, problems } = resolveVariantEntry({
      name: 'child',
      find: findIn({ child: { extends: 'middle', color: 'blue' }, middle: { extends: 'base' } }),
    });
    expect(values).toEqual({ color: 'blue', hover: { color: 'darkred' } });
    expect(problems).toEqual([]);
  });

  it('stops at a loop or an unknown name and says so', () => {
    const loop = resolveVariantEntry({
      name: 'a',
      find: findIn({ a: { extends: 'b', color: 'blue' }, b: { extends: 'a' } }),
    });
    expect(loop.values).toEqual({ color: 'blue' });
    expect(loop.problems[0]).toContain('loops back');
    const unknown = resolveVariantEntry({
      name: 'a',
      find: findIn({ a: { extends: 'nowhere' } }),
    });
    expect(unknown.problems[0]).toContain('its look does not have');
    expect(resolveVariantEntry({ name: 'none', find: findIn({}) }).values).toBeNull();
  });
});

describe('resolveLookChain', () => {
  it('follows extends from look to look, the nearest level winning', () => {
    const { chain, problems } = resolveLookChain({
      name: 'night',
      levels: [
        { night: { extends: 'plain' }, neon: { extends: 'glass' } },
        { night: { extends: 'neon' } },
      ],
    });
    expect(chain).toEqual(['night', 'neon', 'glass']);
    expect(problems).toEqual([]);
  });

  it('stops at a loop or an unknown look and says so', () => {
    const loop = resolveLookChain({
      name: 'a',
      levels: [{ a: { extends: 'b' }, b: { extends: 'a' } }],
    });
    expect(loop.chain).toEqual(['a', 'b']);
    expect(loop.problems[0]).toContain('loops back');

    const unknown = resolveLookChain({ name: 'a', levels: [{ a: { extends: 'nowhere' } }] });
    expect(unknown.chain).toEqual(['a']);
    expect(unknown.problems[0]).toContain('no level defines');
  });
});
