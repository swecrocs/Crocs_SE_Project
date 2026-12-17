import { Component, signal, ChangeDetectionStrategy } from '@angular/core';
import { Router } from '@angular/router';

import { AuthDialogService } from '../auth/auth-dialog.service';
import { InvitationsModalComponent } from '../invitations-modal/invitations-modal.component';

@Component({
  selector: 'app-header',
  standalone: true,
  imports: [InvitationsModalComponent],
  templateUrl: './header.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./header.component.css'],
})
export class HeaderComponent {
  // controls the profile dropdown
  dropdownOpen = signal(false);

  // controls whether the invitations modal is shown
  showInvitationsModal = signal(false);

  constructor(
    private router: Router,
    private authDialog: AuthDialogService
  ) {}

  isLoggedIn(): boolean {
    return !!sessionStorage.getItem('token');
  }

  goHome() {
    this.router.navigate(['/']);
  }

  goToLogin() {
    this.authDialog.open('login');
  }

  goToSignup() {
    this.authDialog.open('signup');
  }

  goToProfile() {
    this.router.navigate(['/edit-profile']);
  }

  goToProjects() {
    if (!this.isLoggedIn()) {
      this.authDialog.open('login', {
        message: 'Log in or sign up first to see your projects.',
        returnUrl: '/projects',
      });
    } else {
      this.router.navigate(['/projects']);
    }
  }

  // called when “Invitations” is clicked in the nav
  goToInvitations() {
    if (!this.isLoggedIn()) {
      this.authDialog.open('login', {
        message: 'Log in or sign up first to see your invitations.',
        afterLogin: () => this.showInvitationsModal.set(true),
      });
    } else {
      this.showInvitationsModal.set(true);
    }
  }

  goToAbout() {
    this.router.navigate(['/about']);
  }

  // hide the invitations modal
  hideInvitationsModal() {
    this.showInvitationsModal.set(false);
  }

  logout() {
    sessionStorage.clear();
    this.dropdownOpen.set(false);
    this.router.navigate(['/']);
  }

  toggleDropdown() {
    this.dropdownOpen.set(!this.dropdownOpen());
  }
}
