import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../environments/environment';
import { AuthDialogService } from '../auth/auth-dialog.service';
import { authInterceptor } from './auth.interceptor';
import { SessionService } from './session.service';

describe('authInterceptor', () => {
  const url = `${environment.apiUrl}/projects`;
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let session: SessionService;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    session = TestBed.inject(SessionService);
  });

  afterEach(() => {
    httpMock.verify();
    sessionStorage.clear();
  });

  it('should send the token to the backend when logged in', () => {
    session.start({ token: 'test-token', userId: 1 });
    http.get(url).subscribe();
    const req = httpMock.expectOne(url);
    expect(req.request.headers.get('Authorization')).toBe('Bearer test-token');
    req.flush({});
  });

  it('should never send the token to other sites', () => {
    session.start({ token: 'test-token', userId: 1 });
    http.get('https://example.com/data').subscribe();
    const req = httpMock.expectOne('https://example.com/data');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('should send nothing when logged out', () => {
    http.get(url).subscribe();
    const req = httpMock.expectOne(url);
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('should log out and ask for a new login when the token is rejected', () => {
    const open = vi.spyOn(TestBed.inject(AuthDialogService), 'open').mockReturnValue(undefined);
    const onError = vi.fn();
    session.start({ token: 'expired', userId: 1 });

    http.get(url).subscribe({ error: onError });
    httpMock.expectOne(url).flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(session.isLoggedIn()).toBe(false);
    expect(open).toHaveBeenCalledWith('login', expect.objectContaining({ message: expect.any(String) }));
    expect(onError).toHaveBeenCalledOnce();
  });

  it('should leave a wrong password to the login form', () => {
    const open = vi.spyOn(TestBed.inject(AuthDialogService), 'open').mockReturnValue(undefined);
    const login = `${environment.apiUrl}/auth/login`;
    http.post(login, {}).subscribe({ error: () => {} });
    httpMock.expectOne(login).flush({}, { status: 401, statusText: 'Unauthorized' });
    expect(open).not.toHaveBeenCalled();
  });
});
