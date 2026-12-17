import { Location } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { apiErrorMessage } from '../core/api-error';
import { SessionService } from '../core/session.service';
import { PROJECT_STATUSES, Project, ProjectService } from '../services/project.service';
import { ProjectCardComponent } from '../ui/project-card.component';

const SUGGESTED_SKILLS = 8;

// Every public project, with a search. Works without logging in.
@Component({
  selector: 'app-explore',
  imports: [ProjectCardComponent],
  templateUrl: './explore.component.html',
  styleUrl: './explore.component.css',
})
export class ExploreComponent {
  private projectService = inject(ProjectService);
  private router = inject(Router);
  private location = inject(Location);
  // the search is kept in the URL, so it survives opening a project and going back
  private params = inject(ActivatedRoute).snapshot.queryParamMap;

  readonly statuses = PROJECT_STATUSES;
  userId = inject(SessionService).userId;
  projects = signal<Project[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);
  search = signal(this.params.get('q') ?? '');
  status = signal(this.params.get('status') ?? '');

  // the skills asked for most, as shortcuts for the search
  skills = computed(() => {
    const counts = new Map<string, { name: string; count: number }>();
    for (const skill of this.projects().flatMap((project) => project.required_skills)) {
      const entry = counts.get(skill.toLowerCase()) ?? { name: skill, count: 0 };
      entry.count++;
      counts.set(skill.toLowerCase(), entry);
    }
    return [...counts.values()]
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, SUGGESTED_SKILLS)
      .map(({ name }) => name);
  });

  // projects that contain every word of the search somewhere
  results = computed(() => {
    const words = this.search().toLowerCase().split(/\s+/).filter(Boolean);
    return this.projects().filter((project) => {
      if (this.status() && project.status !== this.status()) return false;
      const text = [
        project.title,
        project.description,
        project.owner_name,
        ...project.required_skills,
      ]
        .join(' ')
        .toLowerCase();
      return words.every((word) => text.includes(word));
    });
  });

  constructor() {
    this.load();
  }

  load() {
    this.loading.set(true);
    this.error.set(null);
    this.projectService.getPublicProjects().subscribe({
      next: (projects) => {
        this.projects.set(projects);
        this.loading.set(false);
      },
      error: (error) => {
        this.error.set(apiErrorMessage(error, "Couldn't load the projects."));
        this.loading.set(false);
      },
    });
  }

  filter(search: string, status: string) {
    this.search.set(search);
    this.status.set(status);
    // not a navigation, which would run a page transition for every letter typed
    const url = this.router.createUrlTree([], {
      queryParams: { q: search || null, status: status || null },
      queryParamsHandling: 'merge',
    });
    this.location.replaceState(url.toString(), '', this.location.getState());
  }

  isSkillActive(skill: string) {
    return this.search().trim().toLowerCase() === skill.toLowerCase();
  }
}
