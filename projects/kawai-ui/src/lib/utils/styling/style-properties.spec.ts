import { styleProperties } from './style-properties';

describe('styleProperties', () => {
  it('names a value by its parts, then the value, then its states', () => {
    expect(
      styleProperties({
        prefix: '--_kawai-x-variant',
        values: {
          borderColor: 'red',
          hover: { borderColor: 'blue' },
          track: {
            background: 'grey',
            checked: { background: 'teal', hover: { background: 'aqua' } },
          },
          class: 'ignored',
        },
      }),
    ).toEqual({
      '--_kawai-x-variant-border-color': 'red',
      '--_kawai-x-variant-border-color-hover': 'blue',
      '--_kawai-x-variant-track-background': 'grey',
      '--_kawai-x-variant-track-background-checked': 'teal',
      '--_kawai-x-variant-track-background-checked-hover': 'aqua',
    });
  });
});
