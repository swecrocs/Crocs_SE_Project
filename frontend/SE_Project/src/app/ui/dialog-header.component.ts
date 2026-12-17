import { Component, input } from '@angular/core';
import { MatDialogClose } from '@angular/material/dialog';

@Component({
  selector: 'app-dialog-header',
  imports: [MatDialogClose],
  template: `
    <img
      src="assets/icons/The Grid Icon Outlined.svg"
      alt=""
      class="dialog-header__symbol"
    />
    <button
      type="button"
      class="dialog-header__close"
      matDialogClose
      aria-label="Close"
    >
      ✕
    </button>
    <h2 [id]="titleId()" class="dialog-header__title">{{ title() }}</h2>
    <p class="dialog-header__subtitle">{{ subtitle() }}</p>
  `,
  styleUrl: './dialog-header.component.css',
})
export class DialogHeaderComponent {
  titleId = input.required<string>();
  title = input.required<string>();
  subtitle = input('');
}
