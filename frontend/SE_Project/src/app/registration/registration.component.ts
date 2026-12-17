import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';

import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AccountService } from '../account.service';
import { AuthDialogService } from '../auth/auth-dialog.service';

@Component({
  selector: 'app-registration',
  standalone: true,
  imports: [ReactiveFormsModule, MatIconModule],
  templateUrl: './registration.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['../auth/auth-form.css'],
})
export class RegistrationComponent {
  private snackBar = inject(MatSnackBar);
  private accountService = inject(AccountService);
  private authDialog = inject(AuthDialogService);

  hide = signal(true);
  loading = signal(false);
  // errors wait for the first submit, so leaving a field or closing the pop-up shows none
  submitted = signal(false);
  errorMessage = signal<string | null>(null);

  form = new FormGroup({
    email: new FormControl('', [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required]),
    confirmPwd: new FormControl('', [Validators.required]),
  });

  getFormValue() {
    this.errorMessage.set(null);
    this.submitted.set(true);
    if (this.form.invalid) return;

    const value = this.form.value;
    if (!this.checkConfirmPwd(value)) {
      this.errorMessage.set('Passwords do not match');
      return;
    }

    this.loading.set(true);
    this.accountService
      .register({ email: value.email, password: value.password })
      .subscribe({
        next: () => {
          this.snackBar.open('Account created. You can log in now.', 'close', {
            verticalPosition: 'top',
            duration: 5000,
          });
          this.authDialog.email.set(value.email ?? '');
          this.authDialog.switchTo('login');
        },
        error: (err) => {
          console.error('Failed to register:', err);
          this.loading.set(false);
          this.errorMessage.set(
            err.status === 0
              ? "Can't reach the server. Please try again."
              : `Couldn't create your account: ${err.error?.error ?? err.message}`
          );
        },
      });
  }

  // check confirm password
  checkConfirmPwd(data: any) {
    const { password, confirmPwd } = data;
    return password === confirmPwd;
  }

  onHide(event: MouseEvent) {
    event.stopPropagation();
    this.hide.set(!this.hide());
  }

  onLogin() {
    this.authDialog.switchTo('login');
  }
}
