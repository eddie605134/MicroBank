import { inject } from '@angular/core';
import { CanMatchFn, Router } from '@angular/router';
import { authState } from '@microbank/shared/auth';

export const authGuard: CanMatchFn = () => {
  if (authState.isAuthenticated()) return true;
  return inject(Router).createUrlTree(['/login']);
};

/** admin remote is staff-only: hidden from nav AND unroutable by direct URL */
export const staffGuard: CanMatchFn = () => {
  if (authState.isStaff()) return true;
  return inject(Router).createUrlTree([authState.isAuthenticated() ? '/accounts' : '/login']);
};
