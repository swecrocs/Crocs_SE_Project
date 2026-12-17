import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';

import { apiErrorMessage } from '../core/api-error';
import { COLLABORATOR_ROLES, ProjectService } from '../services/project.service';
import { DialogHeaderComponent } from '../ui/dialog-header.component';

@Component({
  selector: 'app-invite-collaborator-dialog',
  imports: [DialogHeaderComponent, ReactiveFormsModule],
  templateUrl: './invite-collaborator-dialog.component.html',
})
export class InviteCollaboratorDialogComponent {
  private projectService = inject(ProjectService);
  private snackBar = inject(MatSnackBar);
  private dialogRef = inject(MatDialogRef<InviteCollaboratorDialogComponent>);
  private projectId = inject<{ projectId: number }>(MAT_DIALOG_DATA).projectId;

  readonly roles = COLLABORATOR_ROLES;
  loading = signal(false);
  submitted = signal(false);
  error = signal<string | null>(null);

  form = inject(NonNullableFormBuilder).group({
    email: ['', [Validators.required, Validators.email]],
    role: ['researcher', Validators.required],
  });

  submit() {
    this.error.set(null);
    this.submitted.set(true);
    if (this.form.invalid) return;

    const { email, role } = this.form.getRawValue();
    this.loading.set(true);
    this.projectService.inviteCollaborator(this.projectId, email, role).subscribe({
      next: () => {
        this.snackBar.open(`Invitation sent to ${email}.`, 'Close');
        this.dialogRef.close();
      },
      error: (error) => {
        this.loading.set(false);
        this.error.set(apiErrorMessage(error, "Couldn't send the invitation."));
      },
    });
  }
}
