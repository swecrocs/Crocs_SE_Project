import { ComponentFixture, TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { SessionService } from '../core/session.service';
import { Project, ProjectService } from '../services/project.service';
import { ProjectEditorComponent } from './projectEditor.component';

describe('ProjectEditorComponent', () => {
  let component: ProjectEditorComponent;
  let fixture: ComponentFixture<ProjectEditorComponent>;
  const updateProject = vi.fn();
  const fakeProject: Project = {
    id: 1,
    title: 'Test Project',
    description: 'Test Description',
    status: 'open',
    visibility: 'public',
    required_skills: ['Angular', 'TypeScript'],
    owner_id: 5,
  };

  const openAs = (userId: number) => {
    TestBed.inject(SessionService).start({ token: 'token', userId });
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
        { provide: ProjectService, useValue: { getProjectById: () => of(fakeProject), updateProject } },
      ],
    });
    vi.spyOn(TestBed.inject(MatSnackBar), 'open').mockReturnValue(undefined!);
  });

  afterEach(() => sessionStorage.clear());

  it('should load the project and save the changes', () => {
    openAs(5);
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
    openAs(5);
    component.form.controls.title.setValue('  ');
    component.save();
    expect(updateProject).not.toHaveBeenCalled();
  });

  it('should be read-only for collaborators', () => {
    openAs(6);
    expect(component.form.disabled).toBe(true);
    expect(fixture.nativeElement.textContent).not.toContain('Save project');
  });
});
