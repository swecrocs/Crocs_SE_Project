import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';

import { apiErrorMessage } from '../core/api-error';
import { COLLABORATOR_ROLES, ProjectService } from '../services/project.service';
import { DialogHeaderComponent } from '../ui/dialog-header.component';

@Component({
  selector: 'app-join-project-dialog',
  imports: [DialogHeaderComponent, ReactiveFormsModule],
  templateUrl: './join-project-dialog.component.html',
})
export class JoinProjectDialogComponent {
  private projectService = inject(ProjectService);
  // closes with true once the request is sent
  private dialogRef = inject(MatDialogRef<JoinProjectDialogComponent, boolean>);
  private projectId = inject<{ projectId: number }>(MAT_DIALOG_DATA).projectId;

  readonly roles = COLLABORATOR_ROLES;
  loading = signal(false);
  submitted = signal(false);
  error = signal<string | null>(null);

  form = inject(NonNullableFormBuilder).group({
    role: ['researcher'],
    message: ['', Validators.maxLength(1000)],
  });

  submit() {
    this.error.set(null);
    this.submitted.set(true);
    if (this.form.invalid) return;

    const { role, message } = this.form.getRawValue();
    this.loading.set(true);
    this.projectService.requestToJoin(this.projectId, role, message).subscribe({
      next: () => this.dialogRef.close(true),
      error: (error) => {
        this.loading.set(false);
        this.error.set(apiErrorMessage(error, "Couldn't send your request."));
      },
    });
  }
}
