import { Injectable, computed, signal } from '@angular/core';

export interface Session {
  token: string;
  userId: number;
}

// The logged-in user. Everything that needs the token or user ID gets it here.
@Injectable({ providedIn: 'root' })
export class SessionService {
  private session = signal<Session | null>(this.read());

  readonly isLoggedIn = computed(() => this.session() !== null);
  readonly userId = computed(() => this.session()?.userId ?? null);
  readonly token = computed(() => this.session()?.token ?? null);

  start(session: Session) {
    sessionStorage.setItem('token', session.token);
    sessionStorage.setItem('userId', String(session.userId));
    this.session.set(session);
  }

  end() {
    sessionStorage.removeItem('token');
    sessionStorage.removeItem('userId');
    this.session.set(null);
  }

  private read(): Session | null {
    const token = sessionStorage.getItem('token');
    const userId = Number(sessionStorage.getItem('userId'));
    return token && userId ? { token, userId } : null;
  }
}
