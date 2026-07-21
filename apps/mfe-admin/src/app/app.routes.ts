import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./customers/customers-page').then((m) => m.CustomersPage),
  },
  {
    path: 'audit',
    loadComponent: () => import('./audit/audit-page').then((m) => m.AuditPage),
  },
];
