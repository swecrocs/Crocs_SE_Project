import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { AppComponent } from '../app.component';
import { routes } from '../app.routes';
import { SessionService } from '../core/session.service';
import { AuthDialogService } from './auth-dialog.service';

describe('AuthDialogService', () => {
  let router: Router;
  let authDialog: AuthDialogService;

  const dialog = () => document.querySelector('app-auth-dialog');
  const settle = () => new Promise((resolve) => setTimeout(resolve, 300));

  beforeEach(async () => {
    vi.spyOn(window, 'scrollTo').mockReturnValue(undefined);
    TestBed.configureTestingModule({
      imports: [AppComponent],
      providers: [provideRouter(routes)],
    });
    TestBed.createComponent(AppComponent);
    router = TestBed.inject(Router);
    authDialog = TestBed.inject(AuthDialogService);
    await router.navigateByUrl('/about');
  });

  afterEach(() => {
    sessionStorage.clear();
  });

  it('should open over the current page and close again', async () => {
    authDialog.open('login');
    await settle();
    expect(router.url).toBe('/about?auth=login');
    expect(dialog()).toBeTruthy();

    authDialog.finishLogin();
    await settle();
    expect(router.url).toBe('/about');
    expect(dialog()).toBeNull();
  });

  it('should switch between login and sign-up in the same pop-up', async () => {
    authDialog.open('login');
    await settle();
    const opened = dialog();

    authDialog.switchTo('signup');
    await settle();
    expect(router.url).toBe('/about?auth=signup');
    expect(dialog()).toBe(opened);
    expect(authDialog.view()).toBe('signup');

    await router.navigateByUrl('/about');
    await settle();
  });

  it('should continue to the requested page after logging in', async () => {
    const afterLogin = vi.fn();
    TestBed.inject(SessionService).start({ token: 'token', userId: 1 });
    authDialog.open('login', { returnUrl: '/edit-profile', afterLogin });
    await settle();
    expect(afterLogin).not.toHaveBeenCalled();

    authDialog.finishLogin();
    await settle();
    expect(router.url).toBe('/edit-profile');
    expect(afterLogin).toHaveBeenCalledOnce();
  });

  it('should say why logging in is needed, also after switching to sign-up', async () => {
    authDialog.open('login', { message: 'Log in first.' });
    await settle();
    expect(authDialog.message()).toBe('Log in first.');

    authDialog.switchTo('signup');
    await settle();
    expect(authDialog.message()).toBe('Log in first.');

    authDialog.open('login');
    expect(authDialog.message()).toBeNull();

    await router.navigateByUrl('/about');
    await settle();
  });

  it('should keep logged-out users where they are when a page needs a login', async () => {
    await router.navigateByUrl('/projects');
    await settle();
    expect(router.url).toBe('/about?auth=login');
    expect(authDialog.message()).toContain('your projects');

    await router.navigateByUrl('/about');
    await settle();
  });

  it('should open from the old login and sign-up addresses', async () => {
    await router.navigateByUrl('/registration');
    expect(router.url).toBe('/?auth=signup');

    await router.navigateByUrl('/login');
    expect(router.url).toBe('/?auth=login');

    await router.navigateByUrl('/');
    await settle();
  });
});
