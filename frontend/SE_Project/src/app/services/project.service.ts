import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map } from 'rxjs';

import { environment } from '../../environments/environment';

// These match the values the backend accepts
export const PROJECT_STATUSES = [
  { value: 'open', label: 'Open' },
  { value: 'in-progress', label: 'In progress' },
  { value: 'completed', label: 'Completed' },
] as const;

export const PROJECT_VISIBILITIES = [
  { value: 'private', label: 'Private' },
  { value: 'public', label: 'Public' },
] as const;

export const COLLABORATOR_ROLES = [
  { value: 'researcher', label: 'Researcher' },
  { value: 'programmer', label: 'Programmer' },
  { value: 'editor', label: 'Editor' },
] as const;

export interface ProjectDetails {
  title: string;
  description: string;
  status: string;
  visibility: string;
  required_skills: string[];
}

export interface Project extends ProjectDetails {
  id: number;
  owner_id: number;
}

export interface Invitation {
  id: number;
  project_id: number;
  project_title: string;
  inviter_name: string;
  email: string;
  role: string;
  status: string;
  created_at: string;
}

@Injectable({ providedIn: 'root' })
export class ProjectService {
  private http = inject(HttpClient);
  private url = `${environment.apiUrl}/projects`;

  getUserProjects(): Observable<Project[]> {
    return this.http
      .get<{ projects: Project[] }>(`${this.url}/user`)
      .pipe(map((response) => response.projects));
  }

  getProjectById(id: number): Observable<Project> {
    return this.http.get<Project>(`${this.url}/${id}`);
  }

  createProject(project: ProjectDetails): Observable<{ id: number }> {
    return this.http.post<{ id: number }>(this.url, project);
  }

  updateProject(id: number, project: ProjectDetails): Observable<Project> {
    return this.http.put<Project>(`${this.url}/${id}`, project);
  }

  getInvitations(): Observable<Invitation[]> {
    return this.http
      .get<{ invitations: Invitation[] }>(`${this.url}/invitations`)
      .pipe(map((response) => response.invitations));
  }

  inviteCollaborator(
    projectId: number,
    email: string,
    role: string
  ): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(
      `${this.url}/${projectId}/collaborators`,
      { email, role }
    );
  }

  respondToInvitation(
    projectId: number,
    invitationId: number,
    action: 'accept' | 'reject'
  ): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(
      `${this.url}/${projectId}/collaborators/invitations/${invitationId}/${action}`,
      {}
    );
  }
}
