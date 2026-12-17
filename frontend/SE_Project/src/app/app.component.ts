import { Component, ChangeDetectionStrategy, inject } from '@angular/core';
import { RouterModule } from '@angular/router';

import { AuthDialogService } from './auth/auth-dialog.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterModule], // ✅ Import RouterModule to recognize <router-outlet>
  template: `
    <router-outlet (activate)="scrollToTop()"></router-outlet>
  `,
  changeDetection: ChangeDetectionStrategy.Eager,
  styles: [],
})
export class AppComponent {
  title = 'SE_Project';

  constructor() {
    // starts watching the URL for the login and sign-up pop-up
    inject(AuthDialogService);
  }

  // runs inside the page transition, so the new page never shows half scrolled
  scrollToTop() {
    window.scrollTo(0, 0);
  }
}
