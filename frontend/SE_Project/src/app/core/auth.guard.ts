import { inject } from '@angular/core';
import { CanActivateFn } from '@angular/router';

import { AuthDialogService } from '../auth/auth-dialog.service';
import { SessionService } from './session.service';

// Keeps logged-out users on the current page and opens the login pop-up over it
export const authGuard =
  (message: string): CanActivateFn =>
  (_route, state) =>
    inject(SessionService).isLoggedIn() ||
    inject(AuthDialogService).redirectToLogin({ message, returnUrl: state.url });
