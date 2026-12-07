import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { KitchenAuthService } from '../services/kitchen-auth.service';
import { CashierAuthService } from '../services/cashier-auth.service';

export const kitchenAuthGuard: CanActivateFn = (_route, state) => {
  const kitchenAuth = inject(KitchenAuthService);
  const router = inject(Router);
  if (kitchenAuth.isAuthenticated()) return true;
  return router.createUrlTree(['/kitchen/login'], {
    queryParams: state.url && state.url !== '/kitchen/login' ? { returnUrl: state.url } : undefined
  });
};

export const kitchenGuestGuard: CanActivateFn = () => {
  const kitchenAuth = inject(KitchenAuthService);
  const router = inject(Router);
  return kitchenAuth.isAuthenticated() ? router.createUrlTree(['/kitchen']) : true;
};

export const cashierAuthGuard: CanActivateFn = (_route, state) => {
  const cashierAuth = inject(CashierAuthService);
  const router = inject(Router);
  if (cashierAuth.isAuthenticated()) return true;
  return router.createUrlTree(['/cashier/login'], {
    queryParams: state.url && state.url !== '/cashier/login' ? { returnUrl: state.url } : undefined
  });
};

export const cashierGuestGuard: CanActivateFn = () => {
  const cashierAuth = inject(CashierAuthService);
  const router = inject(Router);
  return cashierAuth.isAuthenticated() ? router.createUrlTree(['/cashier']) : true;
};
