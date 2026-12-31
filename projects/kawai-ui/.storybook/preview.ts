import { setCompodocJson } from '@storybook/addon-docs/angular';
import { withThemeByDataAttribute } from '@storybook/addon-themes';
import type { Decorator, Preview } from '@storybook/angular';

import docJson from './documentation.json';

setCompodocJson(docJson);

/** Sets `kawai-contrast` on <html> from the toolbar; "none" leaves it out, which is `auto`. */
const withContrast: Decorator = (story, context) => {
  const contrast = String(context.globals['contrast'] ?? 'none');

  document.documentElement.toggleAttribute('kawai-contrast', contrast !== 'none');
  if (contrast !== 'none') {
    document.documentElement.setAttribute('kawai-contrast', contrast);
  }

  return story();
};

const preview: Preview = {
  tags: ['autodocs'],
  globalTypes: {
    contrast: {
      description: 'The `kawai-contrast` attribute on <html>',
      toolbar: {
        title: 'Contrast',
        icon: 'contrast',
        items: ['none', 'auto', 'normal', 'strong'],
        dynamicTitle: true,
      },
    },
  },
  initialGlobals: { contrast: 'none' },
  parameters: {
    // Story canvases are painted by preview.css from the active kawai theme instead.
    backgrounds: { disable: true },
  },
  decorators: [
    // Sets `kawai-theme` on <html>. "none" leaves it empty: the library default (light).
    withThemeByDataAttribute({
      themes: { none: '', light: 'light', dark: 'dark', auto: 'auto' },
      defaultTheme: 'none',
      attributeName: 'kawai-theme',
    }),
    withContrast,
  ],
};

export default preview;
