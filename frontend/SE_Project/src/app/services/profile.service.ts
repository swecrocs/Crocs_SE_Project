import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';

import { environment } from '../../environments/environment';

export interface Profile {
  email?: string;
  full_name: string;
  affiliation: string;
  bio: string;
  role: string;
  skills: string;
  location: string;
  github: string;
  projects: string;
}

@Injectable({ providedIn: 'root' })
export class ProfileService {
  private http = inject(HttpClient);

  get(userId: number): Observable<Profile> {
    return this.http.get<Profile>(this.url(userId));
  }

  update(userId: number, profile: Profile): Observable<{ message: string }> {
    return this.http.put<{ message: string }>(this.url(userId), profile);
  }

  private url(userId: number) {
    return `${environment.apiUrl}/users/${userId}/profile`;
  }
}
