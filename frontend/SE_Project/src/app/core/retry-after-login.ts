import { Signal, effect, inject, untracked } from '@angular/core';

import { SessionService } from './session.service';

// Loads a page again when the user logs back in after an error, such as an expired session.
// Pages without an error are left alone, so unsaved changes stay.
export function retryAfterLogin(error: Signal<string | null>, load: () => void) {
  const session = inject(SessionService);
  effect(() => {
    if (session.isLoggedIn() && untracked(error)) untracked(load);
  });
}
