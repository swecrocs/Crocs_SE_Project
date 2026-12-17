import { Component, inject, signal } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';

import { apiErrorMessage } from '../core/api-error';
import { Invitation, ProjectService } from '../services/project.service';
import { DialogHeaderComponent } from '../ui/dialog-header.component';

@Component({
  selector: 'app-invitations-dialog',
  imports: [DialogHeaderComponent],
  templateUrl: './invitations-dialog.component.html',
  styleUrl: './invitations-dialog.component.css',
})
export class InvitationsDialogComponent {
  private projectService = inject(ProjectService);
  private snackBar = inject(MatSnackBar);
  // closes with the ID of the project that was joined
  private dialogRef = inject(MatDialogRef<InvitationsDialogComponent, number>);

  invitations = signal<Invitation[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);
  // the invitation being answered, so it can't be clicked twice
  answering = signal<number | null>(null);

  constructor() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set(null);
    this.projectService.getInvitations().subscribe({
      next: (invitations) => {
        this.invitations.set(invitations);
        this.loading.set(false);
      },
      error: (error) => {
        this.error.set(apiErrorMessage(error, "Couldn't load your invitations."));
        this.loading.set(false);
      },
    });
  }

  answer(invitation: Invitation, action: 'accept' | 'reject') {
    this.answering.set(invitation.id);
    this.projectService
      .respondToInvitation(invitation.project_id, invitation.id, action)
      .subscribe({
        next: () => {
          this.answering.set(null);
          this.invitations.update((all) =>
            all.filter(({ id }) => id !== invitation.id)
          );
          if (action === 'accept') {
            this.snackBar.open(`You joined ${invitation.project_title}.`, 'Close');
            this.dialogRef.close(invitation.project_id);
          }
        },
        error: (error) => {
          this.answering.set(null);
          this.snackBar.open(
            apiErrorMessage(error, "Couldn't answer the invitation."),
            'Close'
          );
        },
      });
  }
}
