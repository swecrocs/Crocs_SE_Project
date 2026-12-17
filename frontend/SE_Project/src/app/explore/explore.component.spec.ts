import { TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';
import { of } from 'rxjs';

import { Project, ProjectService } from '../services/project.service';
import { ExploreComponent } from './explore.component';

describe('ExploreComponent', () => {
  const project = (id: number, changes: Partial<Project>): Project => ({
    id,
    title: `Project ${id}`,
    description: '',
    status: 'open',
    visibility: 'public',
    required_skills: [],
    owner_id: id,
    owner_name: '',
    ...changes,
  });
  const projects = [
    project(1, { title: 'Quantum sensors', required_skills: ['Python', 'Physics'] }),
    project(2, { description: 'Sensors for hospitals', required_skills: ['python'] }),
    project(3, { owner_name: 'Ada Lovelace', status: 'completed' }),
  ];

  const render = (params: Record<string, string> = {}) => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        { provide: ActivatedRoute, useValue: { snapshot: { queryParamMap: convertToParamMap(params) } } },
        { provide: ProjectService, useValue: { getPublicProjects: () => of(projects) } },
      ],
    });
    const fixture = TestBed.createComponent(ExploreComponent);
    fixture.detectChanges();
    return fixture;
  };

  it('should search titles, descriptions, skills and owners', () => {
    const { componentInstance } = render();
    const found = (search: string, status = '') => {
      componentInstance.filter(search, status);
      return componentInstance.results().map(({ id }) => id);
    };
    expect(found('')).toEqual([1, 2, 3]);
    expect(found('SENSORS')).toEqual([1, 2]);
    expect(found('sensors physics')).toEqual([1]);
    expect(found('lovelace')).toEqual([3]);
    expect(found('', 'completed')).toEqual([3]);
    expect(found('sensors', 'completed')).toEqual([]);
  });

  it('should suggest the skills asked for most, whatever their capitals', () => {
    expect(render().componentInstance.skills()).toEqual(['Python', 'Physics']);
  });

  it('should start with the search in the URL', () => {
    const text = render({ q: 'quantum' }).nativeElement.textContent;
    expect(text).toContain('Quantum sensors');
    expect(text).toContain('1 project');
    expect(text).not.toContain('Sensors for hospitals');
  });
});
