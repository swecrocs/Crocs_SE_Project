import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { AuthDialogService } from '../auth/auth-dialog.service';
import { SessionService } from '../core/session.service';
import { HomeComponent } from './home.component';

describe('HomeComponent', () => {
  beforeEach(() => sessionStorage.clear());
  afterEach(() => sessionStorage.clear());

  it('should lead "Get Started" to sign-up, or to projects when logged in', () => {
    TestBed.configureTestingModule({ providers: [provideRouter([])] });
    const open = vi.spyOn(TestBed.inject(AuthDialogService), 'open').mockReturnValue(undefined);
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(HomeComponent);
    fixture.detectChanges();
    const getStarted: HTMLButtonElement = fixture.nativeElement.querySelector('.intro .btn');

    getStarted.click();
    expect(open).toHaveBeenCalledWith('signup', { returnUrl: '/projects' });
    expect(navigate).not.toHaveBeenCalled();

    TestBed.inject(SessionService).start({ token: 'token', userId: 1 });
    getStarted.click();
    expect(navigate).toHaveBeenCalledWith(['/projects']);
  });
});
