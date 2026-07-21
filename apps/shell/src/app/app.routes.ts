import { Routes } from '@angular/router';
import { loadRemoteModule } from '@angular-architects/native-federation';

import { authGuard, staffGuard } from './auth/guards';
import { remoteErrorRoutes } from './remote-error/remote-error';

function remoteRoutes(remoteName: string) {
  return () =>
    loadRemoteModule(remoteName, './routes')
      .then((m) => m.routes)
      .catch((err: unknown) => {
        console.error(`[shell] failed to load remote "${remoteName}"`, err);
        return remoteErrorRoutes(remoteName);
      });
}

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./auth/login-page').then((m) => m.LoginPage),
  },
  { path: 'accounts', canMatch: [authGuard], loadChildren: remoteRoutes('mfe-accounts') },
  { path: 'transfers', canMatch: [authGuard], loadChildren: remoteRoutes('mfe-transfers') },
  { path: 'admin', canMatch: [authGuard, staffGuard], loadChildren: remoteRoutes('mfe-admin') },
  { path: '', pathMatch: 'full', redirectTo: 'accounts' },
  { path: '**', redirectTo: 'accounts' },
];
