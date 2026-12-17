import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { MatDialogClose } from '@angular/material/dialog';
import { MatIconModule } from '@angular/material/icon';

import { LoginComponent } from '../login/login.component';
import { RegistrationComponent } from '../registration/registration.component';
import { AuthDialogService } from './auth-dialog.service';

@Component({
  selector: 'app-auth-dialog',
  standalone: true,
  imports: [LoginComponent, MatDialogClose, MatIconModule, RegistrationComponent],
  templateUrl: './auth-dialog.component.html',
  changeDetection: ChangeDetectionStrategy.Eager,
  styleUrls: ['./auth-dialog.component.css'],
})
export class AuthDialogComponent {
  private authDialog = inject(AuthDialogService);

  view = this.authDialog.view;
  message = this.authDialog.message;
}
