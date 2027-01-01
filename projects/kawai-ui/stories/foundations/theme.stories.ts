import type { Meta, StoryObj } from '@storybook/angular';

import { ThemeSwitchDemoComponent } from './theme-switch.component';

const meta: Meta<ThemeSwitchDemoComponent> = {
  title: 'Foundations/Theme switch',
  component: ThemeSwitchDemoComponent,
  tags: ['!autodocs'],
  parameters: { layout: 'fullscreen', controls: { disable: true } },
};
export default meta;

/**
 * `injectKawaiTheme().set(theme, { target, from })` switches `kawai-theme` inside a view
 * transition: a crossfade, or with `from` a circle growing from the button pressed. Here the
 * target is this panel; left out it is `<html>`. No fade with reduced motion, the shared
 * `motion: 'none'` key or in browsers without view transitions. `injectKawaiContrast()` does the
 * same for `kawai-contrast`.
 */
export const Default: StoryObj<ThemeSwitchDemoComponent> = {};
