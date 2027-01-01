import { signal } from '@angular/core';
import { type IStory, type StoryObj } from '@storybook/angular';

import { type KawaiHapticKind } from '../../src/public-api';

/**
 * A `Haptics` story: says which kind played last, so haptics can be seen without a phone, and
 * vibrates on one. `template` gives its controls `[haptics]="play"`, and may use `props`.
 */
export function hapticsStory<Args>(params: {
  template: string;
  props?: Record<string, unknown>;
}): StoryObj<Args> {
  const { template, props = {} } = params;

  return {
    render: (): IStory => {
      const last = signal<KawaiHapticKind | null>(null);
      const play = (kind: KawaiHapticKind): void => {
        last.set(kind);
        if (typeof navigator.vibrate === 'function') {
          navigator.vibrate(24);
        }
      };

      return {
        props: { ...props, last: last, play: play },
        template: `
          <div style="display: grid; gap: 1rem">
            ${template}
            <p role="status" style="margin: 0">Last haptic: {{ last() ?? 'none yet' }}</p>
          </div>
        `,
      };
    },
  };
}
