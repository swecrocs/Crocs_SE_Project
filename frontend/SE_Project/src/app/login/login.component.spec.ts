import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { of, throwError } from 'rxjs';

import { AuthDialogService } from '../auth/auth-dialog.service';
import { AuthService } from '../services/auth.service';
import { LoginComponent } from './login.component';

describe('LoginComponent', () => {
  let component: LoginComponent;
  let fixture: ComponentFixture<LoginComponent>;
  const login = vi.fn();
  const credentials = { email: 'test@email.com', password: 'test01234' };

  beforeEach(() => {
    login.mockReset();
    TestBed.configureTestingModule({
      providers: [{ provide: AuthService, useValue: { login } }],
    });
    vi.spyOn(TestBed.inject(AuthDialogService), 'finishLogin').mockReturnValue(undefined);
    fixture = TestBed.createComponent(LoginComponent);
    component = fixture.componentInstance;
  });

  it('should log in and finish', () => {
    login.mockReturnValue(of(undefined));
    component.form.setValue(credentials);
    component.submit();

    expect(login).toHaveBeenCalledWith(credentials.email, credentials.password);
    expect(TestBed.inject(AuthDialogService).finishLogin).toHaveBeenCalledOnce();
  });

  it("should show the server's reason and allow another try", () => {
    login.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 401, error: { error: 'Invalid email or password' } }))
    );
    component.form.setValue(credentials);
    component.submit();

    expect(component.errorMessage()).toBe('Invalid email or password');
    expect(component.loading()).toBe(false);
  });

  it('should not send an incomplete form', () => {
    component.submit();
    expect(login).not.toHaveBeenCalled();
  });
});
