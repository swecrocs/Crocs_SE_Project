import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';

import {
  FormControl,
  FormGroup,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { MatIconModule } from '@angular/material/icon';
import { AuthDialogService } from '../auth/auth-dialog.service';
import { AuthService } from '../services/auth.service';
import { HttpErrorResponse } from '@angular/common/http';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, MatIconModule],
  templateUrl: './login.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['../auth/auth-form.css'],
})
export class LoginComponent {
  private authService = inject(AuthService);
  private authDialog = inject(AuthDialogService);

  hide = signal(true);
  loading = signal(false);
  // errors wait for the first submit, so leaving a field or closing the pop-up shows none
  submitted = signal(false);
  errorMessage = signal<string | null>(null);

  form = new FormGroup({
    email: new FormControl(this.authDialog.email(), [Validators.required, Validators.email]),
    password: new FormControl('', [Validators.required]),
  });

  getFormValue() {
    this.errorMessage.set(null);
    this.submitted.set(true);
    if (this.form.invalid) return;

    const { email, password } = this.form.value;
    this.loading.set(true);
    this.authService.login(email as string, password as string).subscribe({
      next: (response) => {
        sessionStorage.setItem('token', response.token);
        sessionStorage.setItem('userId', String(response.user_id));
        this.authDialog.finishLogin();
      },
      error: (error: HttpErrorResponse) => {
        console.error('Login failed:', error);
        this.loading.set(false);
        this.errorMessage.set(
          error.status === 0
            ? "Can't reach the server. Please try again."
            : 'Invalid email or password'
        );
      },
    });
  }

  onHide(event: MouseEvent) {
    this.hide.set(!this.hide());
    event.stopPropagation();
  }

  onRegister() {
    this.authDialog.switchTo('signup');
  }
}
