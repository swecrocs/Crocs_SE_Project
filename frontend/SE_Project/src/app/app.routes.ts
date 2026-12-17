import { inject } from '@angular/core';
import { Router, Routes } from '@angular/router';

import { authGuard } from './core/auth.guard';
import { HomeComponent } from './home/home.component';

// login and sign-up are pop-ups, so their old addresses open them over the home page
const openAuth = (auth: 'login' | 'signup') => () =>
  inject(Router).createUrlTree(['/'], { queryParams: { auth } });

// Every page but the home page is only downloaded when it is first opened
export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'The Grid - Connect with Researchers',
    component: HomeComponent,
  },
  {
    path: 'about',
    title: 'About - The Grid',
    loadComponent: () =>
      import('./about-page/about-page.component').then((m) => m.AboutPageComponent),
  },
  {
    path: 'explore',
    title: 'Explore projects - The Grid',
    loadComponent: () =>
      import('./explore/explore.component').then((m) => m.ExploreComponent),
  },
  {
    path: 'projects',
    title: 'Your projects - The Grid',
    canActivate: [authGuard('Log in or sign up first to see your projects.')],
    loadComponent: () =>
      import('./projects-home/projects-home.component').then((m) => m.ProjectsHomeComponent),
  },
  {
    // open to everyone, since public projects can be viewed without logging in
    path: 'projects/:id',
    title: 'Project - The Grid',
    loadComponent: () =>
      import('./edit-project/projectEditor.component').then((m) => m.ProjectEditorComponent),
  },
  {
    path: 'edit-profile',
    title: 'Your profile - The Grid',
    canActivate: [authGuard('Log in or sign up first to edit your profile.')],
    loadComponent: () =>
      import('./edit-profile/edit-profile.component').then((m) => m.ProfileComponent),
  },
  { path: 'login', redirectTo: openAuth('login'), pathMatch: 'full' },
  { path: 'registration', redirectTo: openAuth('signup'), pathMatch: 'full' },
  { path: '**', redirectTo: '' },
];
