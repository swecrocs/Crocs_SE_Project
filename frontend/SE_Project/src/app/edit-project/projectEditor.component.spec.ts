import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatDialog } from '@angular/material/dialog';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { AuthDialogService } from '../auth/auth-dialog.service';
import { SessionService } from '../core/session.service';
import { ProjectService, ProjectWithTeam } from '../services/project.service';
import { ProjectEditorComponent } from './projectEditor.component';

describe('ProjectEditorComponent', () => {
  let component: ProjectEditorComponent;
  let fixture: ComponentFixture<ProjectEditorComponent>;
  const updateProject = vi.fn();
  const fakeProject: ProjectWithTeam = {
    id: 1,
    title: 'Test Project',
    description: 'Test Description',
    status: 'open',
    visibility: 'public',
    required_skills: ['Angular', 'TypeScript'],
    owner_id: 5,
    owner_name: 'Ada',
    team: [{ name: 'Ada', role: 'owner' }],
    membership: 'owner',
  };

  const getProjectById = vi.fn();

  const openAs = (membership: ProjectWithTeam['membership'], loggedIn = true) => {
    if (loggedIn) TestBed.inject(SessionService).start({ token: 'token', userId: 5 });
    getProjectById.mockReturnValue(of({ ...fakeProject, membership }));
    fixture = TestBed.createComponent(ProjectEditorComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  };

  beforeEach(() => {
    sessionStorage.clear();
    updateProject.mockReset().mockReturnValue(of(fakeProject));
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { paramMap: of(convertToParamMap({ id: '1' })) } },
        { provide: ProjectService, useValue: { getProjectById, updateProject } },
      ],
    });
    vi.spyOn(TestBed.inject(MatSnackBar), 'open').mockReturnValue(undefined!);
  });

  afterEach(() => sessionStorage.clear());

  it('should load the project and save the changes', () => {
    openAs('owner');
    expect(component.form.value.title).toBe('Test Project');

    component.form.controls.title.setValue('New title');
    component.removeSkill('Angular');
    component.addSkill({ value: ' Go ', chipInput: { clear: () => {} } } as any);
    component.addSkill({ value: 'Go', chipInput: { clear: () => {} } } as any);
    component.save();

    expect(updateProject).toHaveBeenCalledWith(1, {
      title: 'New title',
      description: 'Test Description',
      status: 'open',
      visibility: 'public',
      required_skills: ['TypeScript', 'Go'],
    });
  });

  it('should not save without a title', () => {
    openAs('owner');
    component.form.controls.title.setValue('  ');
    component.save();
    expect(updateProject).not.toHaveBeenCalled();
  });

  it('should only show the details to others', () => {
    openAs('collaborator');
    const text = fixture.nativeElement.textContent;
    expect(text).toContain('Test Description');
    expect(text).toContain('Ada');
    expect(text).not.toContain('Save project');
    expect(text).not.toContain('Ask to join');
  });

  it('should need a login to join, then show the user as they are in the project', () => {
    const openLogin = vi.spyOn(TestBed.inject(AuthDialogService), 'open').mockReturnValue(undefined);
    openAs('none', false);
    fixture.nativeElement.querySelector('article .btn').click();
    expect(openLogin).toHaveBeenCalledWith('login', expect.objectContaining({ message: expect.any(String) }));

    getProjectById.mockReturnValue(of(fakeProject));
    TestBed.inject(SessionService).start({ token: 'token', userId: 5 });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Save project');
  });

  it('should show a request as sent', () => {
    vi.spyOn(TestBed.inject(MatDialog), 'open').mockReturnValue({ afterClosed: () => of(true) } as any);
    openAs('none');
    component.join();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('You asked to join');
  });

  it('should keep unsaved changes when logging in again', () => {
    openAs('owner');
    component.form.controls.title.setValue('Unsaved');
    const session = TestBed.inject(SessionService);
    session.end();
    fixture.detectChanges();
    session.start({ token: 'new', userId: 5 });
    fixture.detectChanges();
    expect(component.form.value.title).toBe('Unsaved');
  });
});
