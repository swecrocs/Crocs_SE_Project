import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { provideRouter } from '@angular/router';
import { EMPTY, of } from 'rxjs';

import { AuthDialogOptions, AuthDialogService } from '../auth/auth-dialog.service';
import { SessionService } from '../core/session.service';
import { ProjectService } from '../services/project.service';
import { HeaderComponent } from './header.component';

describe('HeaderComponent', () => {
  let fixture: ComponentFixture<HeaderComponent>;
  let session: SessionService;
  const text = () => fixture.nativeElement.textContent;

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        {
          provide: ProjectService,
          useValue: { getInvitations: () => of([{}]), getJoinRequests: () => of([{}, {}]) },
        },
      ],
    });
    fixture = TestBed.createComponent(HeaderComponent);
    session = TestBed.inject(SessionService);
    fixture.detectChanges();
  });

  afterEach(() => sessionStorage.clear());

  it('should switch from the login buttons to the account menu', () => {
    expect(text()).toContain('Sign up');
    session.start({ token: 'token', userId: 1 });
    fixture.detectChanges();
    expect(text()).not.toContain('Sign up');
    expect(fixture.nativeElement.querySelector('.header__profile')).toBeTruthy();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('.header__badge').textContent).toContain('3');
  });

  it('should ask for a login before invitations, then open them', () => {
    const open = vi.spyOn(TestBed.inject(AuthDialogService), 'open').mockReturnValue(undefined);
    const openDialog = vi
      .spyOn(TestBed.inject(MatDialog), 'open')
      .mockReturnValue({ afterClosed: () => EMPTY } as any);

    fixture.componentInstance.openInvitations();
    expect(openDialog).not.toHaveBeenCalled();

    const options = open.mock.calls[0][1] as AuthDialogOptions;
    expect(options.message).toContain('invitations');
    session.start({ token: 'token', userId: 1 });
    options.afterLogin?.();
    expect(openDialog).toHaveBeenCalledOnce();
  });
});
