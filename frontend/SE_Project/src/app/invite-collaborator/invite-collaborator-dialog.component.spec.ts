import { HttpErrorResponse } from '@angular/common/http';
import { TestBed } from '@angular/core/testing';
import { MAT_DIALOG_DATA, MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of, throwError } from 'rxjs';

import { ProjectService } from '../services/project.service';
import { InviteCollaboratorDialogComponent } from './invite-collaborator-dialog.component';

describe('InviteCollaboratorDialogComponent', () => {
  let component: InviteCollaboratorDialogComponent;
  const close = vi.fn();
  const inviteCollaborator = vi.fn();

  beforeEach(() => {
    vi.resetAllMocks();
    TestBed.configureTestingModule({
      providers: [
        { provide: MatDialogRef, useValue: { close } },
        { provide: MAT_DIALOG_DATA, useValue: { projectId: 103 } },
        { provide: ProjectService, useValue: { inviteCollaborator } },
      ],
    });
    vi.spyOn(TestBed.inject(MatSnackBar), 'open').mockReturnValue(undefined!);
    component = TestBed.createComponent(InviteCollaboratorDialogComponent).componentInstance;
  });

  it('should send the invitation and close', () => {
    inviteCollaborator.mockReturnValue(of({ message: 'Success!' }));
    component.form.setValue({ email: 'test@email.com', role: 'programmer' });
    component.submit();

    expect(inviteCollaborator).toHaveBeenCalledWith(103, 'test@email.com', 'programmer');
    expect(close).toHaveBeenCalledOnce();
  });

  it('should reject an invalid email', () => {
    component.form.setValue({ email: 'invalid-email', role: 'researcher' });
    component.submit();
    expect(inviteCollaborator).not.toHaveBeenCalled();
  });

  it('should show a failure as an error and stay open', () => {
    inviteCollaborator.mockReturnValue(
      throwError(() => new HttpErrorResponse({ status: 409, error: { error: 'An invitation is already pending' } }))
    );
    component.form.setValue({ email: 'test@email.com', role: 'programmer' });
    component.submit();

    expect(component.error()).toBe('An invitation is already pending');
    expect(close).not.toHaveBeenCalled();
  });
});
