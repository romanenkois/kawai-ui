import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';

import {
  KawaiButtonComponent,
  KawaiCheckboxComponent,
  KawaiMultiSelectComponent,
  KawaiNumberStepperComponent,
  KawaiRangeSliderComponent,
  KawaiSegmentedControlComponent,
  KawaiSelectComponent,
  KawaiSliderComponent,
  KawaiSwitchComponent,
  KawaiTextFieldComponent,
} from '../../src/public-api';

const meta: Meta = {
  title: 'Foundations/Read-only and disabled',
  tags: ['!autodocs'],
  parameters: { controls: { disable: true } },
  decorators: [
    moduleMetadata({
      imports: [
        KawaiButtonComponent,
        KawaiCheckboxComponent,
        KawaiMultiSelectComponent,
        KawaiNumberStepperComponent,
        KawaiRangeSliderComponent,
        KawaiSegmentedControlComponent,
        KawaiSelectComponent,
        KawaiSliderComponent,
        KawaiSwitchComponent,
        KawaiTextFieldComponent,
      ],
    }),
  ],
};
export default meta;

/** One of each control, all with the same inputs (`state`). */
function column(params: { id: string; title: string; state: string }): string {
  const { id, title, state } = params;
  return `
    <section id="${id}" style="display: grid; gap: 0.75rem; align-content: start; inline-size: 15rem">
      <strong>${title}</strong>
      <kawai-text-field label="Save name" value="Harbour" ${state} />
      <kawai-select label="Biome" [options]="['Desert', 'Tundra']" value="Desert" ${state} />
      <kawai-multi-select label="Biomes" [options]="['Desert', 'Tundra']" [value]="['Desert', 'Tundra']" ${state} />
      <kawai-number-stepper label="Players" [value]="4" ${state} />
      <kawai-slider label="Sea level" [value]="40" ${state} />
      <kawai-range-slider label="Height" [value]="{ start: 25, end: 70 }" ${state} />
      <div style="display: flex; gap: 1.5rem">
        <kawai-switch label="Clouds" [value]="true" ${state} />
        <kawai-switch label="Wireframe" [value]="false" ${state} />
      </div>
      <div style="display: flex; gap: 1.5rem">
        <kawai-checkbox label="Rivers" [value]="true" ${state} />
        <kawai-checkbox label="Roads" ${state} />
      </div>
    </section>
  `;
}

/** The two that can be disabled, but not read-only. */
function others(params: { id: string; state: string }): string {
  const { id, state } = params;
  return `
    <section id="${id}" style="display: grid; gap: 0.75rem; align-content: start; inline-size: 15rem">
      <kawai-segmented-control
        label="View"
        [options]="[{ value: 'list', label: 'List' }, { value: 'grid', label: 'Grid' }, { value: 'map', label: 'Map' }]"
        value="grid"
        ${state}
      />
      <div style="display: flex; flex-wrap: wrap; gap: 0.5rem; align-items: end">
        <kawai-button label="World" ${state}>Generate</kawai-button>
        <kawai-button variant="primary-hollow" ${state}>Preview</kawai-button>
        <kawai-button variant="tertiary" ${state}>Cancel</kawai-button>
      </div>
    </section>
  `;
}

/**
 * Outlined means it can be used, filled means it can't: a read-only control is a flat fill with its
 * text as usual, a disabled one the same, faded.
 */
export const Default: StoryObj = {
  tags: ['screenshot'],
  render: () => ({
    template: `
      <div style="display: grid; grid-template-columns: repeat(3, max-content); gap: 1.5rem">
        ${column({ id: 'locked-usable', title: 'Can be used', state: '' })}
        ${column({ id: 'locked-readonly', title: 'Read-only', state: 'readonly' })}
        ${column({ id: 'locked-disabled', title: 'Disabled', state: 'disabled' })}
        ${others({ id: 'locked-others-usable', state: '' })}
        <span></span>
        ${others({ id: 'locked-others-disabled', state: 'disabled' })}
      </div>
    `,
  }),
};

/**
 * `disabledStyle`, an input, a key of each component with a label in `provideKawaiDefaults()`, and a
 * shared key for the whole app: `control` (the default) fades the control and leaves its label, so
 * it can still be read; `all` fades the label too.
 */
export const DisabledStyle: StoryObj = {
  render: () => ({
    template: `
      <div style="display: flex; flex-wrap: wrap; gap: 1.5rem">
        ${column({ id: 'disabled-control', title: 'control', state: 'disabled' })}
        ${column({ id: 'disabled-all', title: 'all', state: 'disabled disabledStyle="all"' })}
      </div>
    `,
  }),
};
