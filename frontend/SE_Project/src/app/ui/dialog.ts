import { MatDialogConfig } from '@angular/material/dialog';

// Shared look and behavior of every pop-up. `title` is the DialogHeaderComponent's titleId.
export const gridDialog = (title: string, width = '440px'): MatDialogConfig => ({
  panelClass: 'grid-dialog',
  backdropClass: 'grid-dialog-backdrop',
  ariaLabelledBy: title,
  width,
  maxWidth: '92vw',
  maxHeight: '92vh',
  enterAnimationDuration: '280ms',
  exitAnimationDuration: '180ms',
});
