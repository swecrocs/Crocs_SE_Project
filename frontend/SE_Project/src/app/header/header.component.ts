import { Component, inject } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatMenuModule } from '@angular/material/menu';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';

import { AuthDialogService } from '../auth/auth-dialog.service';
import { SessionService } from '../core/session.service';
import { InvitationsDialogComponent } from '../invitations/invitations-dialog.component';
import { gridDialog } from '../ui/dialog';

@Component({
  selector: 'app-header',
  imports: [MatMenuModule, RouterLink, RouterLinkActive],
  templateUrl: './header.component.html',
  styleUrl: './header.component.css',
})
export class HeaderComponent {
  private router = inject(Router);
  private dialog = inject(MatDialog);
  private session = inject(SessionService);
  private authDialog = inject(AuthDialogService);

  isLoggedIn = this.session.isLoggedIn;

  logIn() {
    this.authDialog.open('login');
  }

  signUp() {
    this.authDialog.open('signup');
  }

  logOut() {
    this.session.end();
    this.router.navigate(['/']);
  }

  openInvitations() {
    if (!this.isLoggedIn()) {
      this.authDialog.open('login', {
        message: 'Log in or sign up first to see your invitations.',
        afterLogin: () => this.openInvitations(),
      });
      return;
    }

    this.dialog
      .open<InvitationsDialogComponent, void, number>(
        InvitationsDialogComponent,
        gridDialog('invitations-title', '480px')
      )
      .afterClosed()
      .subscribe((projectId) => {
        if (projectId) this.router.navigate(['/projects', projectId]);
      });
  }
}
