import { signal } from '@angular/core';
import type { KawaiDefaultsConfig } from 'kawai-ui';

/** The app-level `provideKawaiDefaults()`, which the header's motion picker changes live. */
export const playgroundDefaults = signal<KawaiDefaultsConfig>({});
