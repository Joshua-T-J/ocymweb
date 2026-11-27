import {
  type ApplicationConfig,
  inject,
  provideAppInitializer,
  provideBrowserGlobalErrorListeners,
} from '@angular/core';
import { provideHttpClient, withFetch } from '@angular/common/http';
import { IMAGE_LOADER } from '@angular/common';
import { provideClientHydration, withNoIncrementalHydration } from '@angular/platform-browser';
import { provideRouter, withComponentInputBinding, withInMemoryScrolling } from '@angular/router';
import { ContentSource } from './core/content/content-source';
import { ContentStore } from './core/content/content.store';
import { StaticContentSource } from './core/content/static-content-source';
import { ocymImageLoader } from './core/images/image-loader';
import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(withFetch()),
    provideRouter(
      routes,
      withComponentInputBinding(),
      withInMemoryScrolling({
        scrollPositionRestoration: 'enabled',
        anchorScrolling: 'enabled',
      }),
    ),
    // Incremental hydration (default in v22) implies event replay, which injects an inline script the strict CSP forbids.
    provideClientHydration(withNoIncrementalHydration()),
    { provide: IMAGE_LOADER, useValue: ocymImageLoader },
    { provide: ContentSource, useClass: StaticContentSource },
    provideAppInitializer(() => inject(ContentStore).load()),
  ],
};
