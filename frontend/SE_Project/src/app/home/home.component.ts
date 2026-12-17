import { Component, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';

import { AuthDialogService } from '../auth/auth-dialog.service';
import { SessionService } from '../core/session.service';

@Component({
  selector: 'app-home',
  imports: [RouterLink],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
})
export class HomeComponent {
  private router = inject(Router);
  private session = inject(SessionService);
  private authDialog = inject(AuthDialogService);

  getStarted() {
    if (this.session.isLoggedIn()) {
      this.router.navigate(['/projects']);
    } else {
      this.authDialog.open('signup', { returnUrl: '/projects' });
    }
  }
}
