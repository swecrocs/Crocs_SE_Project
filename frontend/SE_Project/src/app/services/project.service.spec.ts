import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { environment } from '../../environments/environment';
import { ProjectService } from './project.service';

describe('ProjectService', () => {
  let service: ProjectService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    service = TestBed.inject(ProjectService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('should save a project with PUT', () => {
    const project = {
      title: 'Title',
      description: '',
      status: 'open',
      visibility: 'private',
      required_skills: [],
    };
    service.updateProject(7, project).subscribe();
    const req = httpMock.expectOne(`${environment.apiUrl}/projects/7`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(project);
    req.flush({});
  });

  it('should pass errors on instead of hiding them', () => {
    const onError = vi.fn();
    service.getUserProjects().subscribe({ error: onError });
    httpMock
      .expectOne(`${environment.apiUrl}/projects/user`)
      .flush({}, { status: 500, statusText: 'Server error' });
    expect(onError).toHaveBeenCalledOnce();
  });
});
