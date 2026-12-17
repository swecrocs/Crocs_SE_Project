import { TestBed } from '@angular/core/testing';
import { MatDialogRef } from '@angular/material/dialog';
import { of } from 'rxjs';

import { ProjectService } from '../services/project.service';
import { CreateProjectDialogComponent } from './create-project-dialog.component';

describe('CreateProjectDialogComponent', () => {
  it('should clean up the skills and close with the new ID', () => {
    const close = vi.fn();
    const createProject = vi.fn().mockReturnValue(of({ id: 9 }));
    TestBed.configureTestingModule({
      providers: [
        { provide: MatDialogRef, useValue: { close } },
        { provide: ProjectService, useValue: { createProject } },
      ],
    });
    const { componentInstance } = TestBed.createComponent(CreateProjectDialogComponent);

    componentInstance.submit();
    expect(createProject).not.toHaveBeenCalled();

    componentInstance.form.patchValue({ title: 'Title', skills: ' Go, ,Python ' });
    componentInstance.submit();
    expect(createProject).toHaveBeenCalledWith({
      title: 'Title',
      description: '',
      status: 'open',
      visibility: 'private',
      required_skills: ['Go', 'Python'],
    });
    expect(close).toHaveBeenCalledWith(9);
  });
});
