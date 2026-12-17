import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { of, throwError } from 'rxjs';

import { ProjectService } from '../services/project.service';
import { JoinProjectDialogComponent } from './join-project-dialog.component';

describe('JoinProjectDialogComponent', () => {
  it('should stay open with the reason when it fails, and close once sent', () => {
    const close = vi.fn();
    const requestToJoin = vi.fn().mockReturnValueOnce(
      throwError(() => new HttpErrorResponse({ status: 409, error: { error: 'This project is completed' } }))
    );
    TestBed.configureTestingModule({
      providers: [
        { provide: MatDialogRef, useValue: { close } },
        { provide: MAT_DIALOG_DATA, useValue: { projectId: 7 } },
        { provide: ProjectService, useValue: { requestToJoin } },
      ],
    });
    const { componentInstance } = TestBed.createComponent(JoinProjectDialogComponent);

    componentInstance.submit();
    expect(componentInstance.error()).toBe('This project is completed');
    expect(close).not.toHaveBeenCalled();

    requestToJoin.mockReturnValue(of({ message: 'ok' }));
    componentInstance.form.setValue({ role: 'editor', message: 'Hi' });
    componentInstance.submit();
    expect(requestToJoin).toHaveBeenLastCalledWith(7, 'editor', 'Hi');
    expect(close).toHaveBeenCalledWith(true);
  });
});
