import { TestBed } from '@angular/core/testing';
import { MatSnackBar } from '@angular/material/snack-bar';
import { of } from 'rxjs';

import { SessionService } from '../core/session.service';
import { ProfileService } from '../services/profile.service';
import { ProfileComponent } from './edit-profile.component';

describe('ProfileComponent', () => {
  afterEach(() => sessionStorage.clear());

  it('should keep every profile field when saving', () => {
    const profile = {
      full_name: 'Ada',
      affiliation: 'UF',
      bio: 'Bio',
      role: 'Student',
      skills: 'Go',
      location: 'Gainesville',
      github: 'ada',
      projects: 'Engine',
    };
    const update = vi.fn().mockReturnValue(of({ message: 'ok' }));
    TestBed.configureTestingModule({
      providers: [
        {
          provide: ProfileService,
          useValue: { get: () => of({ ...profile, user_id: 3, email: 'ada@example.com' }), update },
        },
      ],
    });
    vi.spyOn(TestBed.inject(MatSnackBar), 'open').mockReturnValue(undefined!);
    TestBed.inject(SessionService).start({ token: 'token', userId: 3 });

    const { componentInstance } = TestBed.createComponent(ProfileComponent);
    componentInstance.form.controls.bio.setValue('New bio');
    componentInstance.save();

    expect(update).toHaveBeenCalledWith(3, { ...profile, bio: 'New bio' });
  });
});
