import { HttpClient } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, map, tap } from 'rxjs';

import { environment } from '../../environments/environment';
import { SessionService } from '../core/session.service';

interface LoginResponse {
  token: string;
  user_id: number;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private session = inject(SessionService);
  private url = `${environment.apiUrl}/auth`;

  login(email: string, password: string): Observable<void> {
    return this.http
      .post<LoginResponse>(`${this.url}/login`, { email, password })
      .pipe(
        tap(({ token, user_id }) => this.session.start({ token, userId: user_id })),
        map(() => undefined)
      );
  }

  register(email: string, password: string): Observable<{ message: string }> {
    return this.http.post<{ message: string }>(`${this.url}/register`, {
      email,
      password,
    });
  }
}
