import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';

import { environment } from '../../environments/environment';
import { AuthDialogService } from '../auth/auth-dialog.service';
import { SessionService } from './session.service';

// Sends the login token to our own backend, and asks the user to log in again once it expires
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const session = inject(SessionService);
  const authDialog = inject(AuthDialogService);
  const token = session.token();

  // a 401 from logging in itself means a wrong password, not an ended session
  if (
    !req.url.startsWith(environment.apiUrl) ||
    req.url.startsWith(`${environment.apiUrl}/auth/`)
  ) {
    return next(req);
  }

  return next(
    token
      ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
      : req
  ).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status === 401) {
        session.end();
        authDialog.open('login', {
          message: 'Your session has ended. Log in again to continue.',
        });
        error = new HttpErrorResponse({
          status: 401,
          url: req.url,
          error: { error: 'Log in again to continue.' },
        });
      }
      return throwError(() => error);
    })
  );
};
