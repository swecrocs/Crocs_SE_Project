import { Component, inject } from '@angular/core';
import { RouterOutlet } from '@angular/router';

import { AuthDialogService } from './auth/auth-dialog.service';
import { HeaderComponent } from './header/header.component';

@Component({
  selector: 'app-root',
  imports: [HeaderComponent, RouterOutlet],
  template: `
    <app-header />
    <main>
      <router-outlet (activate)="scrollToTop()" />
    </main>
  `,
})
export class AppComponent {
  constructor() {
    // starts watching the URL for the login and sign-up pop-up
    inject(AuthDialogService);
  }

  // runs inside the page transition, so the new page never shows half scrolled
  scrollToTop() {
    window.scrollTo(0, 0);
  }
}
