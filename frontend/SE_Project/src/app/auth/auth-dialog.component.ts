import { Component, computed, inject } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';

import { LoginComponent } from '../login/login.component';
import { RegistrationComponent } from '../registration/registration.component';
import { DialogHeaderComponent } from '../ui/dialog-header.component';
import { AuthDialogService } from './auth-dialog.service';

@Component({
  selector: 'app-auth-dialog',
  imports: [
    DialogHeaderComponent,
    LoginComponent,
    MatIconModule,
    RegistrationComponent,
  ],
  templateUrl: './auth-dialog.component.html',
  styleUrl: './auth-dialog.component.css',
})
export class AuthDialogComponent {
  private authDialog = inject(AuthDialogService);

  message = this.authDialog.message;
  isSignup = computed(() => this.authDialog.view() === 'signup');
}
