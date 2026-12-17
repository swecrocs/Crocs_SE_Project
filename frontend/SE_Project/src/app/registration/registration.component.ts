import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';

import { AuthDialogService } from '../auth/auth-dialog.service';
import { apiErrorMessage } from '../core/api-error';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-registration',
  imports: [ReactiveFormsModule, MatIconModule],
  templateUrl: './registration.component.html',
})
export class RegistrationComponent {
  private snackBar = inject(MatSnackBar);
  private authService = inject(AuthService);
  private authDialog = inject(AuthDialogService);

  hidePassword = signal(true);
  loading = signal(false);
  // errors wait for the first submit, so leaving a field or closing the pop-up shows none
  submitted = signal(false);
  errorMessage = signal<string | null>(null);

  form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    // the same limits as the backend
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    confirmPassword: ['', Validators.required],
  });

  submit() {
    this.errorMessage.set(null);
    this.submitted.set(true);
    if (this.form.invalid) return;

    const { email, password, confirmPassword } = this.form.getRawValue();
    if (password !== confirmPassword) {
      this.errorMessage.set('Passwords do not match');
      return;
    }

    this.loading.set(true);
    this.authService.register(email, password).subscribe({
      next: () => {
        this.snackBar.open('Account created. You can log in now.', 'Close');
        this.authDialog.email.set(email);
        this.authDialog.switchTo('login');
      },
      error: (error) => {
        this.loading.set(false);
        this.errorMessage.set(
          apiErrorMessage(error, "Couldn't create your account.")
        );
      },
    });
  }

  goToLogin() {
    this.authDialog.switchTo('login');
  }
}
