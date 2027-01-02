import { fillVariant } from './fill-variant';

describe('fillVariant', () => {
  const schema = {
    color: 'red',
    background: 'white',
    hover: { color: 'darkred' },
    track: { background: 'grey', checked: { background: 'blue' } },
  };

  it('fills a missing state from the same value without it, then from the schema', () => {
    expect(fillVariant({ values: { color: 'green', class: 'x' }, schema: schema })).toEqual({
      color: 'green',
      background: 'white',
      hover: { color: 'green' }, // the variant's own color
      track: { background: 'grey', checked: { background: 'blue' } }, // the schema's
      class: 'x',
    });
    expect(
      fillVariant({ values: { track: { background: 'black' } }, schema: schema })['track'],
    ).toEqual({
      background: 'black',
      checked: { background: 'black' },
    });
  });

  it('drops nested states one at a time, innermost first', () => {
    const nested = {
      track: { background: 'grey', checked: { background: 'blue', hover: { background: 'navy' } } },
    };
    const values = { track: { background: 'white', checked: { background: 'green' } } };
    expect(fillVariant({ values: values, schema: nested })).toEqual({
      track: {
        background: 'white',
        checked: { background: 'green', hover: { background: 'green' } },
      },
    });
  });

  it("keeps values the schema doesn't have", () => {
    expect(
      fillVariant({
        values: { color: 'green', reached: { background: 'teal' } },
        schema: { color: 'red' },
      }),
    ).toEqual({ color: 'green', reached: { background: 'teal' } });
  });

  it('takes disabled, read-only and error from the schema, never from the idle value', () => {
    const states = {
      color: 'red',
      disabled: { color: 'grey' },
      readonly: { color: 'silver' },
      error: { color: 'crimson' },
      hover: { color: 'darkred' },
      checked: { color: 'blue', disabled: { color: 'lightblue' }, hover: { color: 'navy' } },
    };
    expect(
      fillVariant({ values: { color: 'green', checked: { color: 'teal' } }, schema: states }),
    ).toEqual({
      color: 'green',
      disabled: { color: 'grey' },
      readonly: { color: 'silver' },
      error: { color: 'crimson' },
      hover: { color: 'green' },
      checked: { color: 'teal', disabled: { color: 'lightblue' }, hover: { color: 'teal' } },
    });
    expect(
      fillVariant({ values: { color: 'green', disabled: { color: 'black' } }, schema: states })[
        'disabled'
      ],
    ).toEqual({ color: 'black' });
  });

  describe('looks', () => {
    const part = {
      background: 'white',
      borderColor: 'grey',
      hover: { background: 'silver', borderColor: 'grey' },
      disabled: { background: 'grey', borderColor: 'grey' },
      track: { background: 'grey', checked: { background: 'blue' } },
    };

    it('adds nothing when the entry sets no look', () => {
      const filled = fillVariant({ values: { background: 'black' }, schema: part });
      expect(JSON.stringify(filled)).not.toMatch(/shadow|backdropFilter|borderGradient/);
    });

    it("fills every state of the part it is set on, a distinct state's with none", () => {
      const filled = fillVariant({
        values: { shadow: 'idle-shadow', hover: { backdropFilter: 'blur(1px)' } },
        schema: part,
      });
      expect(filled).toMatchObject({
        shadow: 'idle-shadow',
        backdropFilter: 'none',
        hover: { shadow: 'idle-shadow', backdropFilter: 'blur(1px)' },
        disabled: { shadow: 'none', backdropFilter: 'none' },
      });
      expect(filled['track']).toEqual({ background: 'grey', checked: { background: 'blue' } });
    });

    it('reaches a nested part and its states only', () => {
      const filled = fillVariant({
        values: { track: { shadow: 'track-shadow', checked: { shadow: 'on' } } },
        schema: part,
      });
      expect(filled['track']).toEqual({
        background: 'grey',
        shadow: 'track-shadow',
        checked: { background: 'blue', shadow: 'on' },
      });
      expect(filled).not.toHaveProperty('shadow');
    });

    it('makes the border color transparent where a gradient border is drawn', () => {
      const filled = fillVariant({
        values: { borderGradient: 'linear-gradient(red, blue)' },
        schema: part,
      });
      expect(filled).toMatchObject({
        borderColor: 'transparent',
        hover: { borderColor: 'transparent', borderGradient: 'linear-gradient(red, blue)' },
        disabled: { borderColor: 'grey', borderGradient: 'none' },
      });
    });

    it('fills a look the schema has like a color', () => {
      const tooltip = { background: 'white', shadow: 'raised' };
      expect(fillVariant({ values: { background: 'black' }, schema: tooltip })).toEqual({
        background: 'black',
        shadow: 'raised',
      });
    });

    it("gives a distinct state none, not the schema's look, once the part sets that look", () => {
      const raised = {
        background: 'white',
        shadow: 'raised',
        backdropFilter: 'blur(1px)',
        hover: { background: 'silver', shadow: 'raised', backdropFilter: 'blur(1px)' },
        error: { background: 'red', shadow: 'red-glow', backdropFilter: 'blur(1px)' },
      };
      expect(fillVariant({ values: { shadow: 'none' }, schema: raised })).toEqual({
        background: 'white',
        shadow: 'none',
        backdropFilter: 'blur(1px)',
        hover: { background: 'silver', shadow: 'none', backdropFilter: 'blur(1px)' },
        error: { background: 'red', shadow: 'none', backdropFilter: 'blur(1px)' }, // blur not set
      });
      expect(
        fillVariant({ values: { shadow: 'none', error: { shadow: 'own' } }, schema: raised }),
      ).toMatchObject({ error: { shadow: 'own' } });
    });
  });
});
