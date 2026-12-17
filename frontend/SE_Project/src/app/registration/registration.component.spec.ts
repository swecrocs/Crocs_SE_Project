import { ComponentFixture, TestBed } from '@angular/core/testing';
import { RegistrationComponent } from './registration.component';
import { ReactiveFormsModule } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of, throwError } from 'rxjs';
import { AccountService } from '../account.service';
import { AuthDialogService } from '../auth/auth-dialog.service';
import { provideAnimationsAsync } from '@angular/platform-browser/animations/async';


describe('RegistrationComponent', () => {
    let component: RegistrationComponent;
    let fixture: ComponentFixture<RegistrationComponent>;
    let accountService: AccountService;
    let snackBar: MatSnackBar;
    let authDialog: AuthDialogService;

    beforeEach(() => {
        TestBed.configureTestingModule({
            imports: [
                ReactiveFormsModule,
                RegistrationComponent
            ],
            providers: [
                { provide: AccountService, useClass: MockAccountService },
                MatSnackBar,
                provideAnimationsAsync()
            ]
        });

        fixture = TestBed.createComponent(RegistrationComponent);
        component = fixture.componentInstance;
        accountService = TestBed.inject(AccountService);
        snackBar = TestBed.inject(MatSnackBar);
        authDialog = TestBed.inject(AuthDialogService);
        vi.spyOn(authDialog, 'switchTo').mockReturnValue(undefined);
    });

    class MockAccountService {
        register(data: any) {
            return of({ message: 'Success' });
        }
    }

    // component initialize
    it('should create the component and initialize form controls', () => {
        fixture.detectChanges();
        expect(component).toBeTruthy();
        expect(component.form).toBeDefined();
        expect(component.form.controls['email']).toBeTruthy();
        expect(component.form.controls['password']).toBeTruthy();
        expect(component.form.controls['confirmPwd']).toBeTruthy();
    });

    it('should register successfully when passwords match', () => {
        vi.spyOn(accountService, 'register').mockReturnValue(of({ message: 'Success' }));
        vi.spyOn(snackBar, 'open').mockReturnValue(undefined!);

        component.form.setValue({
            email: 'test@email.com',
            password: 'test01234',
            confirmPwd: 'test01234'
        });

        component.getFormValue();

        expect(accountService.register).toHaveBeenCalledWith({ email: 'test@email.com', password: 'test01234' });
        expect(snackBar.open).toHaveBeenCalledWith('Account created. You can log in now.', 'close', expect.objectContaining({
            duration: 5000
        }));
        expect(authDialog.email()).toBe('test@email.com');
        expect(authDialog.switchTo).toHaveBeenCalledWith('login');
    });

    it('should show error when passwords do not match', () => {
        vi.spyOn(accountService, 'register');

        component.form.setValue({
            email: 'test@email.com',
            password: 'test01234',
            confirmPwd: 'test43210'
        });

        component.getFormValue();

        expect(component.errorMessage()).toBe('Passwords do not match');
        expect(accountService.register).not.toHaveBeenCalled();
    });

    it('should not submit an incomplete form', () => {
        vi.spyOn(accountService, 'register');
        fixture.detectChanges();
        const errors = () => fixture.nativeElement.querySelectorAll('.auth-form__error').length;

        // leaving a field empty is not an error yet
        component.form.markAllAsTouched();
        fixture.detectChanges();
        expect(errors()).toBe(0);

        component.getFormValue();
        fixture.detectChanges();

        expect(accountService.register).not.toHaveBeenCalled();
        expect(errors()).toBe(3);
    });

    it('should return true when passwords match', () => {
        const result = component.checkConfirmPwd({ password: 'test01234', confirmPwd: 'test01234' });
        expect(result).toBe(true);
    });

    it('should return false when passwords do not match', () => {
        const result = component.checkConfirmPwd({ password: 'test01234', confirmPwd: 'test43210' });
        expect(result).toBe(false);
    });

    it('should show error message when registration fails', () => {
        vi.spyOn(accountService, 'register').mockReturnValue(throwError(() => ({ message: 'Error occurred' })));

        component.form.setValue({
            email: 'test@email.com',
            password: 'test01234',
            confirmPwd: 'test01234'
        });

        component.getFormValue();

        expect(component.errorMessage()).toBe("Couldn't create your account: Error occurred");
    });

    it('should switch to the login form when onLogin is called', () => {
        component.onLogin();

        expect(authDialog.switchTo).toHaveBeenCalledWith('login');
    });
});
