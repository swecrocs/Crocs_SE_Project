import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatDialogRef } from '@angular/material/dialog';

import { apiErrorMessage } from '../core/api-error';
import {
  PROJECT_STATUSES,
  PROJECT_VISIBILITIES,
  ProjectService,
} from '../services/project.service';
import { DialogHeaderComponent } from '../ui/dialog-header.component';

@Component({
  selector: 'app-create-project-dialog',
  imports: [DialogHeaderComponent, ReactiveFormsModule],
  templateUrl: './create-project-dialog.component.html',
})
export class CreateProjectDialogComponent {
  private projectService = inject(ProjectService);
  // closes with the new project's ID
  private dialogRef = inject(MatDialogRef<CreateProjectDialogComponent, number>);

  readonly statuses = PROJECT_STATUSES;
  readonly visibilities = PROJECT_VISIBILITIES;
  loading = signal(false);
  submitted = signal(false);
  error = signal<string | null>(null);

  form = inject(NonNullableFormBuilder).group({
    title: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(200)]],
    description: ['', Validators.maxLength(5000)],
    status: ['open'],
    visibility: ['private'],
    skills: [''],
  });

  submit() {
    this.error.set(null);
    this.submitted.set(true);
    if (this.form.invalid) return;

    const { skills, ...details } = this.form.getRawValue();
    this.loading.set(true);
    this.projectService
      .createProject({
        ...details,
        required_skills: skills
          .split(',')
          .map((skill) => skill.trim())
          .filter(Boolean),
      })
      .subscribe({
        next: ({ id }) => this.dialogRef.close(id),
        error: (error) => {
          this.loading.set(false);
          this.error.set(apiErrorMessage(error, "Couldn't create the project."));
        },
      });
  }
}
