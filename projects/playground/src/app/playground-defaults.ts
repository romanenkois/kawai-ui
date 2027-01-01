import { signal } from '@angular/core';
import type { KawaiDefaultsConfig } from 'kawai-ui';

/** The app-level `provideKawaiDefaults()`, which the header's look and motion pickers change live. */
export const playgroundDefaults = signal<KawaiDefaultsConfig>({});
