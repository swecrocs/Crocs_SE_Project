import { Component, inject, signal } from '@angular/core';
import { MatDialog } from '@angular/material/dialog';
import { Router, RouterLink } from '@angular/router';

import { apiErrorMessage } from '../core/api-error';
import { reloadAfterLogin } from '../core/reload-after-login';
import { SessionService } from '../core/session.service';
import { CreateProjectDialogComponent } from '../create-project/create-project-dialog.component';
import { Project, ProjectService } from '../services/project.service';
import { gridDialog } from '../ui/dialog';
import { ProjectCardComponent } from '../ui/project-card.component';

@Component({
  selector: 'app-projects-home',
  imports: [ProjectCardComponent, RouterLink],
  templateUrl: './projects-home.component.html',
  styleUrl: './projects-home.component.css',
})
export class ProjectsHomeComponent {
  private projectService = inject(ProjectService);
  private dialog = inject(MatDialog);
  private router = inject(Router);

  userId = inject(SessionService).userId;
  projects = signal<Project[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);

  constructor() {
    this.load();
    reloadAfterLogin(() => !!this.error(), () => this.load());
  }

  load() {
    this.loading.set(true);
    this.error.set(null);
    this.projectService.getUserProjects().subscribe({
      next: (projects) => {
        this.projects.set(projects);
        this.loading.set(false);
      },
      error: (error) => {
        this.error.set(apiErrorMessage(error, "Couldn't load your projects."));
        this.loading.set(false);
      },
    });
  }

  create() {
    this.dialog
      .open<CreateProjectDialogComponent, void, number>(
        CreateProjectDialogComponent,
        gridDialog('create-title', '520px')
      )
      .afterClosed()
      .subscribe((id) => {
        if (id) this.router.navigate(['/projects', id]);
      });
  }
}
