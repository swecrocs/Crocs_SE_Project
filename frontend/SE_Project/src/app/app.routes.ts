import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';
import { HomeComponent } from './home/home.component';
import { ProfileComponent } from './edit-profile/edit-profile.component';
import { ProjectsHomeComponent } from './projects-home/projects-home.component';
import { ProjectEditorComponent } from './edit-project/projectEditor.component';
import { AboutPageComponent } from './about-page/about-page.component';

// login and sign-up are pop-ups, so their old addresses open them over the home page
const openAuth = (auth: 'login' | 'signup') => () =>
  inject(Router).createUrlTree(['/'], { queryParams: { auth } });

export const routes: Routes = [
  { path: '', pathMatch: 'full', component: HomeComponent },
  { path: 'login', redirectTo: openAuth('login'), pathMatch: 'full' },
  { path: 'registration', redirectTo: openAuth('signup'), pathMatch: 'full' },
  { path: 'edit-profile', component: ProfileComponent },
  { path: 'projects', component: ProjectsHomeComponent },
  { path: 'about', component: AboutPageComponent},
  { path: 'projects/:id', component: ProjectEditorComponent },
  { path: '**', redirectTo: '', pathMatch: 'full' },
];
