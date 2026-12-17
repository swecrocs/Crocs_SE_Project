import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

import { Project, statusLabel } from '../services/project.service';

// A project in a list, linking to its page
@Component({
  selector: 'app-project-card',
  imports: [RouterLink],
  template: `
    <a [routerLink]="['/projects', project().id]" class="project">
      <span class="status" [attr.data-status]="project().status">
        {{ statusLabel(project().status) }}
      </span>
      <h2 class="project__title">{{ project().title }}</h2>
      <p class="project__description">
        {{ project().description || 'No description yet.' }}
      </p>
      @if (project().required_skills.length) {
        <span class="project__skills">
          @for (skill of project().required_skills.slice(0, 4); track $index) {
            <span class="tag">{{ skill }}</span>
          }
          @if (project().required_skills.length > 4) {
            <span class="tag">+{{ project().required_skills.length - 4 }}</span>
          }
        </span>
      }
      <span class="project__footer">
        <span>{{ owner() }}</span>
        <span>{{ note() }}</span>
      </span>
    </a>
  `,
  styleUrl: './project-card.component.css',
})
export class ProjectCardComponent {
  project = input.required<Project>();
  // the two texts at the bottom
  owner = input('');
  note = input('');

  statusLabel = statusLabel;
}
