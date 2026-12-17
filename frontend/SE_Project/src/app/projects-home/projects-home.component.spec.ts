import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of, throwError } from 'rxjs';

import { SessionService } from '../core/session.service';
import { ProjectService } from '../services/project.service';
import { ProjectsHomeComponent } from './projects-home.component';

describe('ProjectsHomeComponent', () => {
  const getUserProjects = vi.fn();
  const project = {
    id: 1,
    title: 'Mine',
    description: '',
    status: 'in-progress',
    visibility: 'private',
    required_skills: ['Go'],
    owner_id: 1,
    owner_name: 'Ada',
  };

  const render = (): string => {
    const fixture = TestBed.createComponent(ProjectsHomeComponent);
    fixture.detectChanges();
    return fixture.nativeElement.textContent;
  };

  beforeEach(() => {
    sessionStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: ProjectService, useValue: { getUserProjects } }],
    });
    TestBed.inject(SessionService).start({ token: 'token', userId: 1 });
  });

  afterEach(() => sessionStorage.clear());

  it('should list projects with the role in each', () => {
    getUserProjects.mockReturnValue(of([project, { ...project, id: 2, title: 'Theirs', owner_id: 2 }]));
    const text = render();
    expect(text).toContain('Mine');
    expect(text).toContain('In progress');
    expect(text).toContain('Owner');
    expect(text).toContain('Collaborator');
  });

  it('should tell an empty list apart from a failed one', () => {
    getUserProjects.mockReturnValue(of([]));
    expect(render()).toContain('No projects yet');

    getUserProjects.mockReturnValue(throwError(() => new Error('down')));
    const failed = render();
    expect(failed).toContain("Couldn't load your projects.");
    expect(failed).not.toContain('No projects yet');
  });

  it('should load again after logging back in', () => {
    const session = TestBed.inject(SessionService);
    session.end();
    getUserProjects.mockReturnValue(throwError(() => new Error('expired')));
    const fixture = TestBed.createComponent(ProjectsHomeComponent);
    fixture.detectChanges();

    getUserProjects.mockReturnValue(of([project]));
    session.start({ token: 'new', userId: 1 });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Mine');
  });
});
