import { HttpErrorResponse } from '@angular/common/http';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of, throwError } from 'rxjs';

import { AuthDialogService } from '../auth/auth-dialog.service';
import { AuthService } from '../services/auth.service';
import { RegistrationComponent } from './registration.component';

describe('RegistrationComponent', () => {
  let component: RegistrationComponent;
  let fixture: ComponentFixture<RegistrationComponent>;
  let authDialog: AuthDialogService;
  const register = vi.fn();
  const valid = {
    email: 'test@email.com',
    password: 'test01234',
    confirmPassword: 'test01234',
  };

  beforeEach(() => {
    register.mockReset();
    TestBed.configureTestingModule({
      providers: [{ provide: AuthService, useValue: { register } }],
    });
    authDialog = TestBed.inject(AuthDialogService);
    vi.spyOn(authDialog, 'switchTo').mockReturnValue(undefined);
    vi.spyOn(TestBed.inject(MatSnackBar), 'open').mockReturnValue(undefined!);
    fixture = TestBed.createComponent(RegistrationComponent);
    component = fixture.componentInstance;
  });

  it('should register, then move on to the login form with the email filled in', () => {
    register.mockReturnValue(of({ message: 'Success' }));
    component.form.setValue(valid);
    component.submit();

    expect(register).toHaveBeenCalledWith(valid.email, valid.password);
    expect(authDialog.email()).toBe(valid.email);
    expect(authDialog.switchTo).toHaveBeenCalledWith('login');
  });

  it('should reject passwords that do not match', () => {
    component.form.setValue({ ...valid, confirmPassword: 'test43210' });
    component.submit();

    expect(component.errorMessage()).toBe('Passwords do not match');
    expect(register).not.toHaveBeenCalled();
  });

  it('should reject short passwords', () => {
    component.form.setValue({ ...valid, password: 'short', confirmPassword: 'short' });
    component.submit();
    expect(register).not.toHaveBeenCalled();
  });

  it('should show errors only after submitting', () => {
    const errors = () => fixture.nativeElement.querySelectorAll('.form__error').length;

    component.form.markAllAsTouched();
    fixture.detectChanges();
    expect(errors()).toBe(0);

    component.submit();
    fixture.detectChanges();
    expect(errors()).toBe(3);
  });

  it("should show the server's reason when registration fails", () => {
    register.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 409, error: { error: 'Email already registered' } }))
    );
    component.form.setValue(valid);
    component.submit();

    expect(component.errorMessage()).toBe('Email already registered');
    expect(component.loading()).toBe(false);
  });
});
