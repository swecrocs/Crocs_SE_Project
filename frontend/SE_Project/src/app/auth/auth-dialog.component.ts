import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatDialogClose } from '@angular/material/dialog';

import { LoginComponent } from '../login/login.component';
import { RegistrationComponent } from '../registration/registration.component';
import { AuthDialogService } from './auth-dialog.service';

@Component({
  selector: 'app-auth-dialog',
  standalone: true,
  imports: [LoginComponent, MatDialogClose, RegistrationComponent],
  templateUrl: './auth-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./auth-dialog.component.css'],
})
export class AuthDialogComponent {
  view = inject(AuthDialogService).view;
}
