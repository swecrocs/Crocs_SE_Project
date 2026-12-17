import { Injectable, inject, signal } from '@angular/core';
import { MatDialog, MatDialogRef } from '@angular/material/dialog';
import { NavigationEnd, Router, UrlTree } from '@angular/router';
import { filter } from 'rxjs';

import { gridDialog } from '../ui/dialog';
import { AuthDialogComponent } from './auth-dialog.component';

export type AuthView = 'login' | 'signup';

export interface AuthDialogOptions {
  // why logging in is needed, when the user clicked something else
  message?: string;
  // page to go to after logging in
  returnUrl?: string;
  // anything else to do once logged in
  afterLogin?: () => void;
}

// Shows login and sign-up as a pop-up over the current page. The URL's `auth` parameter
// decides whether it is open, so the Back button closes it and it can be linked to.
@Injectable({ providedIn: 'root' })
export class AuthDialogService {
  private router = inject(Router);
  private dialog = inject(MatDialog);
  private dialogRef: MatDialogRef<AuthDialogComponent> | null = null;
  private options: AuthDialogOptions = {};

  readonly view = signal<AuthView>('login');
  // carries the address from sign-up over to the login form
  readonly email = signal('');
  readonly message = signal<string | null>(null);

  constructor() {
    this.router.events
      .pipe(filter((event) => event instanceof NavigationEnd))
      .subscribe(() => this.syncWithUrl());
  }

  open(view: AuthView, options: AuthDialogOptions = {}) {
    this.setOptions(options);
    this.setUrl(view);
  }

  // for route guards: stay on the current page and open the login form over it
  redirectToLogin(options: AuthDialogOptions): UrlTree {
    this.setOptions(options);
    const url = this.router.parseUrl(this.router.url);
    url.queryParams = { ...url.queryParams, auth: 'login' };
    return url;
  }

  switchTo(view: AuthView) {
    this.setUrl(view, true);
  }

  finishLogin() {
    const { returnUrl, afterLogin } = this.options;
    this.options = {};
    this.email.set('');
    if (returnUrl) {
      this.router.navigateByUrl(returnUrl, { replaceUrl: true });
    } else {
      this.setUrl(null, true);
    }
    afterLogin?.();
  }

  private setOptions(options: AuthDialogOptions) {
    this.options = options;
    this.message.set(options.message ?? null);
  }

  private setUrl(auth: AuthView | null, replaceUrl = false) {
    this.router.navigate([], {
      queryParams: { auth },
      queryParamsHandling: 'merge',
      replaceUrl,
    });
  }

  private syncWithUrl() {
    const auth = this.router.parseUrl(this.router.url).queryParams['auth'];
    if (auth !== 'login' && auth !== 'signup') {
      this.dialogRef?.close();
      return;
    }

    this.view.set(auth);
    if (this.dialogRef) return;

    const ref = this.dialog.open(AuthDialogComponent, {
      ...gridDialog('auth-title'),
      autoFocus: 'input',
    });
    this.dialogRef = ref;
    ref.beforeClosed().subscribe(() => {
      this.dialogRef = null;
      // closed with Escape, the backdrop, or the close button
      if (this.router.parseUrl(this.router.url).queryParams['auth']) {
        this.setUrl(null, true);
      }
    });
  }
}
