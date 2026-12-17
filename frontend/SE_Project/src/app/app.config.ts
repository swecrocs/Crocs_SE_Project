import { ApplicationConfig, inject, provideZoneChangeDetection } from '@angular/core';
import { Router, provideRouter, withViewTransitions } from '@angular/router';
import { provideHttpClient, withXhr } from '@angular/common/http';
import { provideClientHydration, withNoIncrementalHydration } from '@angular/platform-browser';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';

import { routes } from './app.routes';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(
      routes,
      withViewTransitions({
        skipInitialTransition: true,
        onViewTransitionCreated: ({ transition }) => {
          // opening the login pop-up only changes the query string, not the page
          const router = inject(Router);
          const path = (url: string) => url.split(/[?#]/)[0];
          const next = router.currentNavigation()?.finalUrl;
          if (next && path(router.serializeUrl(next)) === path(router.url)) {
            transition.skipTransition();
          }
        },
      })
    ),
    provideHttpClient(withXhr()),
    provideClientHydration(withNoIncrementalHydration()),
    provideAnimationsAsync(),
  ],
};
