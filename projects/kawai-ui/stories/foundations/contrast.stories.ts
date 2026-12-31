import { type Meta, type StoryObj, moduleMetadata } from '@storybook/angular';

import {
  KawaiButtonComponent,
  KawaiCheckboxComponent,
  KawaiSwitchComponent,
  KawaiTextFieldComponent,
} from '../../src/public-api';

const meta: Meta = {
  title: 'Foundations/Contrast',
  tags: ['!autodocs'],
  parameters: { controls: { disable: true } },
  decorators: [
    moduleMetadata({
      imports: [
        KawaiButtonComponent,
        KawaiCheckboxComponent,
        KawaiSwitchComponent,
        KawaiTextFieldComponent,
      ],
    }),
  ],
};
export default meta;

/** The same controls in one contrast; without one, as on a page that never set it. */
function panel(params: { id: string; contrast: string | null; title: string }): string {
  const { id, contrast, title } = params;
  return `
    <section id="${id}" ${contrast ? `kawai-contrast="${contrast}"` : ''}
      style="display: grid; gap: 0.75rem; justify-items: start; inline-size: 13rem">
      <strong>${title}</strong>
      <kawai-text-field label="Save name" value="Harbour" />
      <kawai-checkbox label="Rivers" />
      <kawai-switch label="Wireframe" [value]="false" />
      <kawai-button variant="primary-hollow">Preview</kawai-button>
    </section>
  `;
}

/**
 * `kawai-contrast` on `<html>` or any element, for every look. Left out it is `auto`: strong while
 * the system asks for more contrast (`prefers-contrast: more`), and faint lines otherwise. `strong`
 * always draws a clear line, 3:1, around every control you can use; `normal` never does. Switch it
 * with `injectKawaiContrast()`.
 */
export const Default: StoryObj = {
  tags: ['screenshot'],
  render: () => ({
    template: `
      <div style="display: flex; flex-wrap: wrap; gap: 1.5rem">
        ${panel({ id: 'contrast-auto', contrast: null, title: 'Left out (auto)' })}
        ${panel({ id: 'contrast-normal', contrast: 'normal', title: 'Normal' })}
        ${panel({ id: 'contrast-strong', contrast: 'strong', title: 'Strong' })}
      </div>
    `,
  }),
};
