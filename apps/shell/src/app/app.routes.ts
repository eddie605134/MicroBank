import { Routes } from '@angular/router';
import { loadRemoteModule } from '@angular-architects/native-federation';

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
  { path: 'accounts', loadChildren: remoteRoutes('mfe-accounts') },
  { path: 'transfers', loadChildren: remoteRoutes('mfe-transfers') },
  { path: 'admin', loadChildren: remoteRoutes('mfe-admin') },
  { path: '', pathMatch: 'full', redirectTo: 'accounts' },
];
