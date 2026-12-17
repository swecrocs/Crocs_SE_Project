import { effect, inject, untracked } from '@angular/core';

import { SessionService } from './session.service';

// Loads a page again when the user logs in while it is open, if `needed` says so. That way
// an error goes away, while unsaved changes can be left alone.
export function reloadAfterLogin(needed: () => boolean, load: () => void) {
  const session = inject(SessionService);
  effect(() => {
    if (session.isLoggedIn() && untracked(needed)) untracked(load);
  });
}
