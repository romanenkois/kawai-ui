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

/**
 * A theme of the app's own follows the contrast as the built-in ones do when it sets the faint
 * colors by their `-normal` names: `--kawai-sys-color-border-normal`, not `--kawai-sys-color-border`,
 * which is calculated from it and from `--kawai-sys-color-border-strong`.
 */
export const CustomTheme: StoryObj = {
  render: () => ({
    styles: [
      `
        [kawai-theme='midnight'] {
          color-scheme: dark;
          --kawai-sys-color-surface: #0b1020;
          --kawai-sys-color-surface-hover: #1a2138;
          --kawai-sys-color-text: #e5e9f5;
          --kawai-sys-color-text-muted: #a3acc4;
          --kawai-sys-color-primary-text: #ff8fa3;
          --kawai-sys-color-border-normal: #336699;
          --kawai-sys-color-border-strong: #9fc4ea;
        }
      `,
    ],
    template: `
      <div
        kawai-theme="midnight"
        style="display: flex; flex-wrap: wrap; gap: 1.5rem; padding: 1.5rem; background: var(--kawai-sys-color-surface); color: var(--kawai-sys-color-text)"
      >
        ${panel({ id: 'theme-contrast-auto', contrast: null, title: 'Left out (auto)' })}
        ${panel({ id: 'theme-contrast-normal', contrast: 'normal', title: 'Normal' })}
        ${panel({ id: 'theme-contrast-strong', contrast: 'strong', title: 'Strong' })}
      </div>
    `,
  }),
};
