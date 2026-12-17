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

const labelOf = (options: readonly { value: string; label: string }[]) => (value: string) =>
  options.find((option) => option.value === value)?.label ?? value;

export const statusLabel = labelOf(PROJECT_STATUSES);
export const roleLabel = labelOf([
  { value: 'owner', label: 'Owner' },
  ...COLLABORATOR_ROLES,
]);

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
  // empty when the owner hasn't filled in their profile
  owner_name: string;
}

// What a project's own page shows on top of the lists
export interface ProjectWithTeam extends Project {
  team: { name: string; role: string }[];
  membership: 'none' | 'requested' | 'collaborator' | 'owner';
}

export interface JoinRequest {
  id: number;
  project_id: number;
  project_title: string;
  name: string;
  email: string;
  affiliation: string;
  skills: string;
  role: string;
  message: string;
  created_at: string;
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

  getPublicProjects(): Observable<Project[]> {
    return this.http
      .get<{ projects: Project[] }>(this.url)
      .pipe(map((response) => response.projects));
  }

  getUserProjects(): Observable<Project[]> {
    return this.http
      .get<{ projects: Project[] }>(`${this.url}/user`)
      .pipe(map((response) => response.projects));
  }

  getProjectById(id: number): Observable<ProjectWithTeam> {
    return this.http.get<ProjectWithTeam>(`${this.url}/${id}`);
  }

  createProject(project: ProjectDetails): Observable<{ id: number }> {
    return this.http.post<{ id: number }>(this.url, project);
  }

  updateProject(
    id: number,
    project: ProjectDetails
  ): Observable<ProjectWithTeam> {
    return this.http.put<ProjectWithTeam>(`${this.url}/${id}`, project);
  }

  requestToJoin(
    projectId: number,
    role: string,
    message: string
  ): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(
      `${this.url}/${projectId}/requests`,
      { role, message }
    );
  }

  // requests from others to join the user's own projects
  getJoinRequests(): Observable<JoinRequest[]> {
    return this.http
      .get<{ requests: JoinRequest[] }>(`${this.url}/requests`)
      .pipe(map((response) => response.requests));
  }

  respondToJoinRequest(
    projectId: number,
    requestId: number,
    action: 'accept' | 'reject'
  ): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(
      `${this.url}/${projectId}/requests/${requestId}/${action}`,
      {}
    );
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
