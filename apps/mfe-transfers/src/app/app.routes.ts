import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () => import('./wizard/transfer-wizard').then((m) => m.TransferWizard),
  },
  {
    path: 'payees',
    loadComponent: () => import('./payees/payees-page').then((m) => m.PayeesPage),
  },
];
