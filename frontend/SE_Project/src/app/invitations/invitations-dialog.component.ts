import { Component, inject, signal } from '@angular/core';
import { MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { forkJoin } from 'rxjs';

import { apiErrorMessage } from '../core/api-error';
import {
  Invitation,
  JoinRequest,
  ProjectService,
  roleLabel,
} from '../services/project.service';
import { DialogHeaderComponent } from '../ui/dialog-header.component';

// Invitations to other projects, and requests from others to join the user's own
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

  readonly roleLabel = roleLabel;
  invitations = signal<Invitation[]>([]);
  requests = signal<JoinRequest[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);
  // true while an answer is being sent, so nothing is answered twice
  answering = signal(false);

  constructor() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set(null);
    forkJoin([
      this.projectService.getInvitations(),
      this.projectService.getJoinRequests(),
    ]).subscribe({
      next: ([invitations, requests]) => {
        this.invitations.set(invitations);
        this.requests.set(requests);
        this.loading.set(false);
      },
      error: (error) => {
        this.error.set(apiErrorMessage(error, "Couldn't load your invitations."));
        this.loading.set(false);
      },
    });
  }

  answerInvitation(invitation: Invitation, action: 'accept' | 'reject') {
    this.answering.set(true);
    this.projectService
      .respondToInvitation(invitation.project_id, invitation.id, action)
      .subscribe({
        next: () => {
          this.answering.set(false);
          this.invitations.update((all) =>
            all.filter(({ id }) => id !== invitation.id)
          );
          if (action === 'accept') {
            this.snackBar.open(`You joined ${invitation.project_title}.`, 'Close');
            this.dialogRef.close(invitation.project_id);
          }
        },
        error: (error) => this.showError(error),
      });
  }

  answerRequest(request: JoinRequest, action: 'accept' | 'reject') {
    this.answering.set(true);
    this.projectService
      .respondToJoinRequest(request.project_id, request.id, action)
      .subscribe({
        next: () => {
          this.answering.set(false);
          this.requests.update((all) => all.filter(({ id }) => id !== request.id));
          if (action === 'accept') {
            this.snackBar.open(
              `${request.name || request.email} joined ${request.project_title}.`,
              'Close'
            );
          }
        },
        error: (error) => this.showError(error),
      });
  }

  private showError(error: unknown) {
    this.answering.set(false);
    this.snackBar.open(apiErrorMessage(error, "Couldn't send your answer."), 'Close');
  }
}
