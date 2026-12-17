import { Component, effect, inject, signal, untracked } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { MatMenuModule } from '@angular/material/menu';
import { Router, RouterLink, RouterLinkActive } from '@angular/router';
import { forkJoin } from 'rxjs';

import { AuthDialogService } from '../auth/auth-dialog.service';
import { SessionService } from '../core/session.service';
import { InvitationsDialogComponent } from '../invitations/invitations-dialog.component';
import { ProjectService } from '../services/project.service';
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
  private projectService = inject(ProjectService);

  isLoggedIn = this.session.isLoggedIn;
  // invitations and join requests waiting for an answer
  pending = signal(0);

  constructor() {
    effect(() => {
      if (this.isLoggedIn()) {
        untracked(() => this.countPending());
      } else {
        this.pending.set(0);
      }
    });
  }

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
        this.countPending();
        if (projectId) this.router.navigate(['/projects', projectId]);
      });
  }
  private countPending() {
    forkJoin([
      this.projectService.getInvitations(),
      this.projectService.getJoinRequests(),
    ]).subscribe({
      next: ([invitations, requests]) =>
        this.pending.set(invitations.length + requests.length),
      // only a hint, so no reason to bother the user
      error: () => this.pending.set(0),
    });
  }
}
