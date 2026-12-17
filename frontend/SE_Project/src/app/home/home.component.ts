import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { Router } from '@angular/router';

import { AuthDialogService } from '../auth/auth-dialog.service';
import { HeaderComponent } from '../header/header.component';

@Component({
  selector: 'app-home',
  standalone: true,
  templateUrl: './home.component.html',
  styleUrls: ['./home.component.css'],
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [HeaderComponent],
})
export class HomeComponent {
  private router = inject(Router);
  private authDialog = inject(AuthDialogService);

  getStarted() {
    if (sessionStorage.getItem('token')) {
      this.router.navigate(['/projects']);
    } else {
      this.authDialog.open('signup', { returnUrl: '/projects' });
    }
  }
}
