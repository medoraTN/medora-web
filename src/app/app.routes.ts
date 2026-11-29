import { Routes } from '@angular/router';
import { adminGuard } from './core/guards/admin-guard';
import { authGuard } from './core/guards/auth-guard';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./features/auth/pages/login/login').then((m) => m.Login),
  },
  {
    path: '',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./shared/layout/app-shell/app-shell').then((m) => m.AppShell),
    children: [
      {
        path: 'patients',
        pathMatch: 'full',
        loadComponent: () =>
          import('./features/patients/pages/patient-list/patient-list').then((m) => m.PatientList),
      },
      {
        path: 'patients/:id',
        loadComponent: () =>
          import('./features/patients/pages/patient-detail/patient-detail').then(
            (m) => m.PatientDetail,
          ),
      },
      {
        path: 'dashboard',
        loadComponent: () =>
          import('./features/dashboard/pages/dashboard/dashboard').then((m) => m.Dashboard),
      },
      {
        path: 'reservations',
        pathMatch: 'full',
        loadComponent: () =>
          import('./features/reservations/pages/reservation-list/reservation-list').then(
            (m) => m.ReservationList,
          ),
      },
      {
        path: 'reservations/reminders',
        loadComponent: () =>
          import('./features/reservations/pages/reservation-reminders/reservation-reminders').then(
            (m) => m.ReservationReminders,
          ),
      },
      {
        path: 'reservations/new',
        loadComponent: () =>
          import('./features/reservations/pages/reservation-form/reservation-form').then(
            (m) => m.ReservationForm,
          ),
      },
      {
        path: 'reservations/:id/edit',
        loadComponent: () =>
          import('./features/reservations/pages/reservation-form/reservation-form').then(
            (m) => m.ReservationForm,
          ),
      },
      {
        path: 'beds',
        loadComponent: () =>
          import('./features/beds/pages/bed-list/bed-list').then((m) => m.BedList),
      },
      {
        path: 'interventions',
        loadComponent: () =>
          import('./features/interventions/pages/intervention-board/intervention-board').then(
            (m) => m.InterventionBoard,
          ),
      },
      {
        path: 'icu',
        loadComponent: () =>
          import('./features/icu/pages/icu-board/icu-board').then((m) => m.IcuBoard),
      },
      {
        path: 'pharmacy/alerts',
        loadComponent: () =>
          import('./features/pharmacy/pages/pharmacy-alerts/pharmacy-alerts').then(
            (m) => m.PharmacyAlerts,
          ),
      },
      {
        path: 'pharmacy',
        loadComponent: () =>
          import('./features/pharmacy/pages/pharmacy-catalog/pharmacy-catalog').then(
            (m) => m.PharmacyCatalog,
          ),
      },
      {
        path: 'exams/results',
        loadComponent: () =>
          import('./features/exams/pages/exam-results-list/exam-results-list').then(
            (m) => m.ExamResultsList,
          ),
      },
      {
        path: 'exams/new',
        loadComponent: () =>
          import('./features/exams/pages/exam-form/exam-form').then((m) => m.ExamForm),
      },
      {
        path: 'exams/:id/edit',
        loadComponent: () =>
          import('./features/exams/pages/exam-form/exam-form').then((m) => m.ExamForm),
      },
      {
        path: 'exams/:id',
        loadComponent: () =>
          import('./features/exams/pages/exam-detail/exam-detail').then((m) => m.ExamDetail),
      },
      {
        path: 'exams',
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
    ],
  },
  { path: '**', redirectTo: 'patients' },
];
