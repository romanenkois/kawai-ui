import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';

import {
  KawaiAccordionBodyDirective,
  KawaiAccordionComponent,
  KawaiButtonComponent,
  KawaiCheckboxComponent,
  KawaiNumberStepperComponent,
  KawaiProgressBarComponent,
  KawaiSegmentedControlComponent,
  KawaiSelectComponent,
  KawaiSliderComponent,
  KawaiSwitchComponent,
  KawaiTextFieldComponent,
} from '../../src/public-api';

const meta: Meta = {
  title: 'Foundations/Looks',
  tags: ['!autodocs'],
  parameters: { controls: { disable: true } },
  decorators: [
    moduleMetadata({
      imports: [
        KawaiAccordionBodyDirective,
        KawaiAccordionComponent,
        KawaiButtonComponent,
        KawaiCheckboxComponent,
        KawaiNumberStepperComponent,
        KawaiProgressBarComponent,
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

/** The same small form in one look. */
function form(look: 'plain' | 'raised' | 'glass'): string {
  return `
    <section id="look-${look}" style="display: grid; gap: 1rem; align-content: start">
      <strong>${look}</strong>
      <kawai-text-field look="${look}" label="Save name" value="Harbour" hint="Shown in the load menu" />
      <kawai-text-field look="${look}" label="Tile" value="99-xx" error="No tile 99-xx on this map" />
      <kawai-select look="${look}" label="Biome" [options]="['Desert', 'Tundra']" value="Desert" />
      <kawai-segmented-control
        look="${look}"
        label="View"
        [options]="[{ value: 'list', label: 'List' }, { value: 'grid', label: 'Grid' }, { value: 'map', label: 'Map' }]"
        value="grid"
      />
      <kawai-number-stepper look="${look}" label="Players" [value]="4" />
      <kawai-slider look="${look}" label="Sea level" [value]="40" />
      <div style="display: flex; gap: 1.5rem">
        <kawai-switch look="${look}" label="Clouds" [value]="true" />
        <kawai-switch look="${look}" label="Wireframe" />
      </div>
      <div style="display: flex; gap: 1.5rem">
        <kawai-checkbox look="${look}" label="Rivers" [value]="true" />
        <kawai-checkbox look="${look}" label="Roads" />
      </div>
      <kawai-progress-bar look="${look}" label="Generating" [value]="62" />
      <kawai-accordion look="${look}" heading="Climate" [expanded]="true"><ng-template kawaiAccordionBody>Rain follows the mountains.</ng-template></kawai-accordion>
      <div style="display: flex; flex-wrap: wrap; gap: 0.5rem">
        <kawai-button look="${look}">Generate</kawai-button>
        <kawai-button look="${look}" variant="primary-hollow">Preview</kawai-button>
        <kawai-button look="${look}" variant="tertiary">Cancel</kawai-button>
      </div>
      <kawai-text-field look="${look}" label="Seed" value="4127" readonly />
    </section>
  `;
}

/**
 * The three built-in looks. `look` is an input of every component, a key of each in
 * `provideKawaiDefaults()` and one shared key for the whole app:
 * - `plain`, the default: flat, with faint lines.
 * - `raised`: soft shadows in place of lines.
 * - `glass`: frosted and see-through, for controls over an image, a map or a colored page.
 */
export const Default: StoryObj = {
  // See-through glass may lose text contrast: `test:a11y` skips that one rule here. The others are
  // checked for it in each component's own stories.
  tags: ['screenshot', 'clear-glass'],
  render: () => ({
    template: `
      <div style="display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 0.5rem">
        <div style="padding: 1.25rem">${form('plain')}</div>
        <div style="padding: 1.25rem">${form('raised')}</div>
        <div
          style="padding: 1.25rem; border-radius: var(--kawai-sys-radius-md);
            background: linear-gradient(
              150deg,
              color-mix(in srgb, #5b8cff 30%, var(--kawai-sys-color-surface)),
              color-mix(in srgb, #8a7bff 28%, var(--kawai-sys-color-surface)) 45%,
              color-mix(in srgb, #33b5b0 30%, var(--kawai-sys-color-surface))
            )"
        >
          ${form('glass')}
        </div>
      </div>
    `,
  }),
};
