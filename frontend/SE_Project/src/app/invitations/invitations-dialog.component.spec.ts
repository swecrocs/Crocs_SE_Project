import { TestBed } from '@angular/core/testing';
import { MatDialogRef } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of, throwError } from 'rxjs';

import { Invitation, JoinRequest, ProjectService } from '../services/project.service';
import { InvitationsDialogComponent } from './invitations-dialog.component';

describe('InvitationsDialogComponent', () => {
  const close = vi.fn();
  const getInvitations = vi.fn();
  const respondToInvitation = vi.fn();
  const invitation: Invitation = {
    id: 1,
    project_id: 101,
    project_title: 'Project A',
    inviter_name: 'Researcher A',
    email: 'me@email.com',
    role: 'researcher',
    status: 'pending',
    created_at: '2024-04-20T12:00:00Z',
  };

  const getJoinRequests = vi.fn();
  const respondToJoinRequest = vi.fn();
  const joinRequest: JoinRequest = {
    id: 4,
    project_id: 102,
    project_title: 'Project B',
    name: 'Researcher B',
    email: 'b@email.com',
    affiliation: '',
    skills: '',
    role: 'programmer',
    message: 'I can help',
    created_at: '2024-04-20T12:00:00Z',
  };

  const render = () => {
    const fixture = TestBed.createComponent(InvitationsDialogComponent);
    fixture.detectChanges();
    return fixture;
  };

  beforeEach(() => {
    vi.resetAllMocks();
    getInvitations.mockReturnValue(of([invitation]));
    getJoinRequests.mockReturnValue(of([joinRequest]));
    TestBed.configureTestingModule({
      providers: [
        { provide: MatDialogRef, useValue: { close } },
        { provide: ProjectService, useValue: { getInvitations, getJoinRequests, respondToInvitation, respondToJoinRequest } },
      ],
    });
    vi.spyOn(TestBed.inject(MatSnackBar), 'open').mockReturnValue(undefined!);
  });

  it('should show who sent the invitation', () => {
    const text = render().nativeElement.textContent;
    expect(text).toContain('Project A');
    expect(text).toContain('Researcher A');
  });

  it('should open the project after accepting', () => {
    respondToInvitation.mockReturnValue(of({ message: 'ok' }));
    render().componentInstance.answerInvitation(invitation, 'accept');
    expect(respondToInvitation).toHaveBeenCalledWith(101, 1, 'accept');
    expect(close).toHaveBeenCalledWith(101);
  });

  it('should remove a declined invitation and stay open', () => {
    respondToInvitation.mockReturnValue(of({ message: 'ok' }));
    const { componentInstance } = render();
    componentInstance.answerInvitation(invitation, 'reject');
    expect(componentInstance.invitations()).toEqual([]);
    expect(close).not.toHaveBeenCalled();
  });

  it('should keep the invitation when answering fails', () => {
    respondToInvitation.mockReturnValue(throwError(() => new Error('down')));
    const { componentInstance } = render();
    componentInstance.answerInvitation(invitation, 'accept');
    expect(componentInstance.invitations()).toEqual([invitation]);
    expect(close).not.toHaveBeenCalled();
  });

  it('should show and accept a request to join', () => {
    respondToJoinRequest.mockReturnValue(of({ message: 'ok' }));
    const fixture = render();
    expect(fixture.nativeElement.textContent).toContain('I can help');

    fixture.componentInstance.answerRequest(joinRequest, 'accept');
    expect(respondToJoinRequest).toHaveBeenCalledWith(102, 4, 'accept');
    expect(fixture.componentInstance.requests()).toEqual([]);
  });
});
