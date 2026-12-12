import { ApplicationConfig, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideKawaiDefaults } from 'kawai-ui';
import { routes } from './app.routes';
import { playgroundDefaults } from './playground-defaults';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideRouter(routes),
    provideKawaiDefaults(playgroundDefaults),
  ],
};
