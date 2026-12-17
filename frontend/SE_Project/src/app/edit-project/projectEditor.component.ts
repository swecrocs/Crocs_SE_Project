import { COMMA, ENTER } from '@angular/cdk/keycodes';
import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { MatChipInputEvent, MatChipsModule } from '@angular/material/chips';
import { MatDialog } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { AuthDialogService } from '../auth/auth-dialog.service';
import { apiErrorMessage } from '../core/api-error';
import { reloadAfterLogin } from '../core/reload-after-login';
import { SessionService } from '../core/session.service';
import { InviteCollaboratorDialogComponent } from '../invite-collaborator/invite-collaborator-dialog.component';
import { JoinProjectDialogComponent } from '../join-project/join-project-dialog.component';
import {
  PROJECT_STATUSES,
  PROJECT_VISIBILITIES,
  ProjectService,
  ProjectWithTeam,
  roleLabel,
  statusLabel,
} from '../services/project.service';
import { gridDialog } from '../ui/dialog';

@Component({
  selector: 'app-project-editor',
  imports: [
    MatChipsModule,
    MatIconModule,
    NgTemplateOutlet,
    ReactiveFormsModule,
    RouterLink,
  ],
  templateUrl: './projectEditor.component.html',
  styleUrl: './projectEditor.component.css',
})
export class ProjectEditorComponent {
  private projectService = inject(ProjectService);
  private snackBar = inject(MatSnackBar);
  private dialog = inject(MatDialog);
  private authDialog = inject(AuthDialogService);
  private projectId = 0;

  readonly statuses = PROJECT_STATUSES;
  readonly visibilities = PROJECT_VISIBILITIES;
  readonly separatorKeys = [ENTER, COMMA];
  readonly statusLabel = statusLabel;
  readonly roleLabel = roleLabel;
  isLoggedIn = inject(SessionService).isLoggedIn;

  project = signal<ProjectWithTeam | null>(null);
  // everyone else sees the details as a page instead of a form
  isOwner = computed(() => this.project()?.membership === 'owner');
  isMember = computed(() => this.isOwner() || this.project()?.membership === 'collaborator');
  skills = signal<string[]>([]);
  loading = signal(true);
  saving = signal(false);
  submitted = signal(false);
  error = signal<string | null>(null);

  form = inject(NonNullableFormBuilder).group({
    title: ['', [Validators.required, Validators.pattern(/\S/), Validators.maxLength(200)]],
    description: ['', Validators.maxLength(5000)],
    status: ['open'],
    visibility: ['private'],
  });

  constructor() {
    // logging in can reveal a private project, or that the user is already part of this one
    reloadAfterLogin(
      () => !this.loading() && !this.isOwner(),
      () => this.load()
    );
    // the page is reused when going from one project to another, such as after joining one
    inject(ActivatedRoute)
      .paramMap.pipe(takeUntilDestroyed())
      .subscribe((params) => {
        this.projectId = Number(params.get('id'));
        this.load();
      });
  }

  load() {
    this.loading.set(true);
    this.error.set(null);
    this.submitted.set(false);
    this.projectService.getProjectById(this.projectId).subscribe({
      next: (project) => {
        this.project.set(project);
        this.form.patchValue(project);
        this.skills.set(project.required_skills);
        this.loading.set(false);
      },
      error: (error) => {
        this.error.set(apiErrorMessage(error, "Couldn't load the project."));
        this.loading.set(false);
      },
    });
  }

  save() {
    this.submitted.set(true);
    if (this.form.invalid) return;

    this.saving.set(true);
    this.projectService
      .updateProject(this.projectId, {
        ...this.form.getRawValue(),
        required_skills: this.skills(),
      })
      .subscribe({
        next: (project) => {
          this.project.set(project);
          this.saving.set(false);
          this.snackBar.open('Project saved.', 'Close');
        },
        error: (error) => {
          this.saving.set(false);
          this.snackBar.open(
            apiErrorMessage(error, "Couldn't save the project."),
            'Close'
          );
        },
      });
  }

  addSkill(event: MatChipInputEvent) {
    const skill = event.value.trim();
    if (skill && !this.skills().includes(skill)) {
      this.skills.update((skills) => [...skills, skill]);
    }
    event.chipInput.clear();
  }

  removeSkill(skill: string) {
    this.skills.update((skills) => skills.filter((item) => item !== skill));
  }

  logIn() {
    this.authDialog.open('login');
  }

  join() {
    if (!this.isLoggedIn()) {
      this.authDialog.open('login', {
        message: 'Log in or sign up first to join this project.',
      });
      return;
    }

    this.dialog
      .open<JoinProjectDialogComponent, { projectId: number }, boolean>(
        JoinProjectDialogComponent,
        {
          ...gridDialog('join-title'),
          data: { projectId: this.projectId },
        }
      )
      .afterClosed()
      .subscribe((sent) => {
        if (!sent) return;
        this.project.update(
          (project) => project && { ...project, membership: 'requested' }
        );
        this.snackBar.open('Request sent to the owner.', 'Close');
      });
  }

  invite() {
    this.dialog.open(InviteCollaboratorDialogComponent, {
      ...gridDialog('invite-title'),
      data: { projectId: this.projectId },
    });
  }
}
