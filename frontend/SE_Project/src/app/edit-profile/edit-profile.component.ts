import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';

import { apiErrorMessage } from '../core/api-error';
import { reloadAfterLogin } from '../core/reload-after-login';
import { SessionService } from '../core/session.service';
import { ProfileService } from '../services/profile.service';

@Component({
  selector: 'app-profile',
  imports: [ReactiveFormsModule],
  templateUrl: './edit-profile.component.html',
  styleUrl: './edit-profile.component.css',
})
export class ProfileComponent {
  private profileService = inject(ProfileService);
  private snackBar = inject(MatSnackBar);
  private userId = inject(SessionService).userId;

  email = signal('');
  loading = signal(true);
  saving = signal(false);
  submitted = signal(false);
  error = signal<string | null>(null);

  // Holds every field, since saving a profile replaces all of it
  form = inject(NonNullableFormBuilder).group({
    full_name: ['', [Validators.required, Validators.pattern(/\S/)]],
    affiliation: [''],
    role: [''],
    location: [''],
    skills: [''],
    github: [''],
    bio: [''],
    projects: [''],
  });

  constructor() {
    this.load();
    reloadAfterLogin(() => !!this.error(), () => this.load());
  }

  load() {
    const userId = this.userId();
    if (userId === null) return;

    this.loading.set(true);
    this.error.set(null);
    this.profileService.get(userId).subscribe({
      next: (profile) => {
        this.form.patchValue(profile);
        this.email.set(profile.email ?? '');
        this.loading.set(false);
      },
      error: (error) => {
        this.error.set(apiErrorMessage(error, "Couldn't load your profile."));
        this.loading.set(false);
      },
    });
  }

  save() {
    const userId = this.userId();
    this.submitted.set(true);
    if (this.form.invalid || userId === null) return;

    this.saving.set(true);
    this.profileService.update(userId, this.form.getRawValue()).subscribe({
      next: () => {
        this.saving.set(false);
        this.snackBar.open('Profile saved.', 'Close');
      },
      error: (error) => {
        this.saving.set(false);
        this.snackBar.open(
          apiErrorMessage(error, "Couldn't save your profile."),
          'Close'
        );
      },
    });
  }
}
