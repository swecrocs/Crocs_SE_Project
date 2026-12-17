import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';

import { AuthDialogService } from '../auth/auth-dialog.service';
import { apiErrorMessage } from '../core/api-error';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, MatIconModule],
  templateUrl: './login.component.html',
})
export class LoginComponent {
  private authService = inject(AuthService);
  private authDialog = inject(AuthDialogService);

  hidePassword = signal(true);
  loading = signal(false);
  // errors wait for the first submit, so leaving a field or closing the pop-up shows none
  submitted = signal(false);
  errorMessage = signal<string | null>(null);

  form = inject(NonNullableFormBuilder).group({
    email: [this.authDialog.email(), [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  submit() {
    this.errorMessage.set(null);
    this.submitted.set(true);
    if (this.form.invalid) return;

    const { email, password } = this.form.getRawValue();
    this.loading.set(true);
    this.authService.login(email, password).subscribe({
      next: () => this.authDialog.finishLogin(),
      error: (error) => {
        this.loading.set(false);
        this.errorMessage.set(apiErrorMessage(error, "Couldn't log you in."));
      },
    });
  }

  goToSignup() {
    this.authDialog.switchTo('signup');
  }
}
