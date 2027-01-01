import { type Meta, type StoryObj, applicationConfig, moduleMetadata } from '@storybook/angular';

import {
  KawaiButtonComponent,
  KawaiProgressBarComponent,
  KawaiSegmentedControlComponent,
  type KawaiSegmentedControlOption,
  KawaiSwitchComponent,
  provideKawaiDefaults,
} from '../../src/public-api';
import { glassBackdropAround } from '../shared/glass-backdrop';

// The variants this showcase adds, registered as an app does.
declare module '../../src/lib/ui/components/button/button.model' {
  interface KawaiButtonVariantRegistry {
    'gradient-fill': true;
    'gradient-border': true;
  }
}
declare module '../../src/lib/ui/components/switch/switch.model' {
  interface KawaiSwitchVariantRegistry {
    'gradient-fill': true;
    'gradient-border': true;
  }
}
declare module '../../src/lib/ui/components/segmented-control/segmented-control.model' {
  interface KawaiSegmentedControlVariantRegistry {
    'gradient-fill': true;
    'gradient-border': true;
  }
}
declare module '../../src/lib/ui/components/progress-bar/progress-bar.model' {
  interface KawaiProgressBarVariantRegistry {
    'gradient-fill': true;
    'gradient-border': true;
  }
}

/** A fill from the primary color to its hover color: `on-primary` text reads on all of it. */
const FILL =
  'linear-gradient(135deg, var(--kawai-sys-color-primary), var(--kawai-sys-color-primary-hover))';
const FILL_HOVER =
  'linear-gradient(135deg, var(--kawai-sys-color-primary-hover), var(--kawai-sys-color-primary))';
const BORDER =
  'linear-gradient(135deg, var(--kawai-sys-color-primary), var(--kawai-sys-color-success))';
const SHADOW =
  '0 0.25rem 0.75rem color-mix(in srgb, var(--kawai-sys-color-primary) 35%, transparent)';
const SHADOW_HOVER =
  '0 0.375rem 1.25rem color-mix(in srgb, var(--kawai-sys-color-primary) 45%, transparent)';

const OPTIONS: KawaiSegmentedControlOption<string>[] = [
  { value: 'day', label: 'Day' },
  { value: 'week', label: 'Week' },
  { value: 'month', label: 'Month' },
];

/** One row of the showcase: the four components in one look and variant. */
function row(params: {
  id: string;
  labels: 'visible' | 'hidden';
  /** The styling of the button, then of the others. */
  button: string;
  others: string;
}): string {
  const { id, labels, button, others } = params;
  const label = (text: string): string =>
    labels === 'hidden' ? `{ text: '${text}', position: 'hidden' }` : `'${text}'`;
  return `
    <div style="display: flex; gap: 1.5rem; align-items: center; flex-wrap: wrap">
      <kawai-button id="${id}-button" ${button}>Publish</kawai-button>
      <kawai-switch id="${id}-switch" ${others} [label]="${label('Sync')}" [value]="true" />
      <kawai-segmented-control
        id="${id}-segmented-control"
        ${others}
        [label]="${label('Range')}"
        [options]="options"
        value="week"
        style="inline-size: 14rem"
      />
      <kawai-progress-bar
        id="${id}-progress-bar"
        ${others}
        [label]="${label('Upload')}"
        [value]="60"
        [display]="null"
        style="inline-size: 12rem"
      />
    </div>
  `;
}

const meta: Meta = {
  title: 'Foundations/Custom looks',
  tags: ['!autodocs'],
  parameters: { controls: { disable: true } },
  decorators: [
    moduleMetadata({
      imports: [
        KawaiButtonComponent,
        KawaiProgressBarComponent,
        KawaiSegmentedControlComponent,
        KawaiSwitchComponent,
      ],
    }),
  ],
};
export default meta;

/**
 * A variant sets more than colors: `background` takes any CSS background, gradients included, and
 * a surface part also takes `shadow`, `backdropFilter` and `borderGradient`. Here an app's two
 * variants, defined in `provideKawaiDefaults()` with `extends` from a built-in one, next to the
 * built-in `glass` on a busy backdrop. A gradient border is drawn inside the part's edge, so the
 * face can stay see-through; forced colors show a plain border instead, with no shadow or blur.
 * Contrast over gradients and blur isn't measured by axe: a variant's colors are the app's to
 * check (the built-in `glass` is checked by the library).
 */
export const Default: StoryObj = {
  tags: ['screenshot'],
  decorators: [
    applicationConfig({
      providers: [
        provideKawaiDefaults({
          looks: {
            plain: {
              button: {
                'gradient-fill': {
                  extends: 'primary',
                  background: FILL,
                  borderColor: 'transparent',
                  shadow: SHADOW,
                  hover: {
                    background: FILL_HOVER,
                    borderColor: 'transparent',
                    shadow: SHADOW_HOVER,
                  },
                },
                'gradient-border': {
                  extends: 'primary-hollow',
                  background: 'transparent',
                  borderGradient: BORDER,
                },
              },
              switch: {
                'gradient-fill': {
                  extends: 'primary',
                  track: {
                    checked: {
                      background: FILL,
                      shadow: SHADOW,
                      hover: { background: FILL_HOVER, shadow: SHADOW_HOVER },
                    },
                  },
                },
                'gradient-border': {
                  extends: 'primary',
                  track: { borderGradient: BORDER },
                },
              },
              segmentedControl: {
                'gradient-fill': {
                  extends: 'primary',
                  option: {
                    checked: {
                      background: FILL,
                      color: 'var(--kawai-sys-color-on-primary)',
                      shadow: SHADOW,
                    },
                  },
                },
                'gradient-border': {
                  extends: 'primary',
                  borderGradient: BORDER,
                },
              },
              progressBar: {
                'gradient-fill': {
                  extends: 'primary',
                  fill: { background: FILL, shadow: SHADOW },
                },
                'gradient-border': {
                  extends: 'primary',
                  track: { borderGradient: BORDER },
                },
              },
            },
          },
        }),
      ],
    }),
  ],
  render: () => ({
    props: { options: OPTIONS },
    template: `
      <div style="display: grid; gap: 1.5rem">
        ${row({ id: 'gradient-fill', labels: 'visible', button: 'variant="gradient-fill"', others: 'variant="gradient-fill"' })}
        ${row({ id: 'gradient-border', labels: 'visible', button: 'variant="gradient-border"', others: 'variant="gradient-border"' })}
        ${glassBackdropAround(row({ id: 'glass', labels: 'hidden', button: 'look="glass" variant="secondary-hollow"', others: 'look="glass"' }))}
      </div>
    `,
  }),
};
