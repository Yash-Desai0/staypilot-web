import { Routes } from '@angular/router';
import { deskAccess } from './access.guard';
export const routes: Routes = [
  { path: '', pathMatch: 'full', redirectTo: 'overview' },
  {
    path: 'housekeeping',
    loadComponent: () => import('../features/housekeeping').then((m) => m.Housekeeping),
  },
  {
    path: '',
    canActivateChild: [deskAccess],
    children: [
      { path: 'overview', loadComponent: () => import('../features/overview').then((m) => m.Overview) },
      {
        path: 'reservations',
        loadComponent: () => import('../features/reservations').then((m) => m.Reservations),
      },
      { path: 'rooms', loadComponent: () => import('../features/rooms').then((m) => m.Rooms) },
      { path: 'payments', loadComponent: () => import('../features/payments').then((m) => m.Payments) },
      {
        path: 'shift-handover',
        loadComponent: () => import('../features/handover').then((m) => m.Handover),
      },
      { path: 'activity', loadComponent: () => import('../features/activity').then((m) => m.Activity) },
    ],
  },
  { path: '**', redirectTo: 'overview' },
];
