import { Routes } from '@angular/router';
import { adminGuard } from './core/guards/admin-guard';
import { authGuard } from './core/guards/auth-guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/auth/pages/login/login').then((m) => m.Login),
  },
  {
    path: 'patients',
    canActivate: [authGuard],
    pathMatch: 'full',
    loadComponent: () =>
      import('./features/patients/pages/patient-list/patient-list').then((m) => m.PatientList),
  },
  {
    path: 'patients/:id',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/patients/pages/patient-detail/patient-detail').then(
        (m) => m.PatientDetail,
      ),
  },
  {
    path: 'dashboard',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/dashboard/pages/dashboard/dashboard').then((m) => m.Dashboard),
  },
  {
    path: 'reservations',
    canActivate: [authGuard],
    pathMatch: 'full',
    loadComponent: () =>
      import('./features/reservations/pages/reservation-list/reservation-list').then(
        (m) => m.ReservationList,
      ),
  },
  {
    path: 'reservations/reminders',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/reservations/pages/reservation-reminders/reservation-reminders').then(
        (m) => m.ReservationReminders,
      ),
  },
  {
    path: 'reservations/new',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/reservations/pages/reservation-form/reservation-form').then(
        (m) => m.ReservationForm,
      ),
  },
  {
    path: 'reservations/:id/edit',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/reservations/pages/reservation-form/reservation-form').then(
        (m) => m.ReservationForm,
      ),
  },
  {
    path: 'beds',
    canActivate: [authGuard],
    loadComponent: () => import('./features/beds/pages/bed-list/bed-list').then((m) => m.BedList),
  },
  {
    path: 'interventions',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/interventions/pages/intervention-board/intervention-board').then(
        (m) => m.InterventionBoard,
      ),
  },
  {
    path: 'icu',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/icu/pages/icu-board/icu-board').then((m) => m.IcuBoard),
  },
  {
    path: 'pharmacy/alerts',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/pharmacy/pages/pharmacy-alerts/pharmacy-alerts').then((m) => m.PharmacyAlerts),
  },
  {
    path: 'pharmacy',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/pharmacy/pages/pharmacy-catalog/pharmacy-catalog').then((m) => m.PharmacyCatalog),
  },
  {
    path: 'exams/results',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/exams/pages/exam-results-list/exam-results-list').then(
        (m) => m.ExamResultsList,
      ),
  },
  {
    path: 'exams/new',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/exams/pages/exam-form/exam-form').then((m) => m.ExamForm),
  },
  {
    path: 'exams/:id/edit',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/exams/pages/exam-form/exam-form').then((m) => m.ExamForm),
  },
  {
    path: 'exams/:id',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/exams/pages/exam-detail/exam-detail').then((m) => m.ExamDetail),
  },
  {
    path: 'exams',
    canActivate: [authGuard],
    pathMatch: 'full',
    loadComponent: () =>
      import('./features/exams/pages/exam-list/exam-list').then((m) => m.ExamList),
  },
  {
    path: 'users',
    canActivate: [adminGuard],
    loadComponent: () =>
      import('./features/users/pages/user-list/user-list').then((m) => m.UserList),
  },
  { path: '', redirectTo: 'patients', pathMatch: 'full' },
  { path: '**', redirectTo: 'patients' },
];
