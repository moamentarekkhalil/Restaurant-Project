import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AdminAuthService } from '../services/admin-auth.service';
import { KitchenAuthService } from '../services/kitchen-auth.service';
import { CashierAuthService } from '../services/cashier-auth.service';

export const adminAuthInterceptor: HttpInterceptorFn = (req, next) => {
  const adminAuth = inject(AdminAuthService);
  const kitchenAuth = inject(KitchenAuthService);
  const cashierAuth = inject(CashierAuthService);
  const router = inject(Router);

  const isPublicAuthEndpoint =
    req.url.includes('/auth/login') ||
    req.url.includes('/auth/request-access') ||
    req.url.includes('/auth/request-status');

  let portal: 'admin' | 'kitchen' | 'cashier' | null = null;
  let token: string | null = null;

  if (!isPublicAuthEndpoint) {
    if (req.url.includes('/api/admin/')) {
      portal = 'admin';
      token = adminAuth.token();
    } else if (req.url.includes('/api/kitchen/')) {
      portal = 'kitchen';
      token = kitchenAuth.token();
    } else if (req.url.includes('/api/cashier/')) {
      portal = 'cashier';
      token = cashierAuth.token();
    }
  }

  const authReq = token
    ? req.clone({ setHeaders: { Authorization: `Bearer ${token}` } })
    : req;

  return next(authReq).pipe(
    catchError((err: HttpErrorResponse) => {
      if (portal && err.status === 401) {
        if (portal === 'admin') {
          adminAuth.clearSession();
          router.navigate(['/admin/login']);
        } else if (portal === 'kitchen') {
          kitchenAuth.clearSession();
          router.navigate(['/kitchen/login']);
        } else if (portal === 'cashier') {
          cashierAuth.clearSession();
          router.navigate(['/cashier/login']);
        }
      }
      return throwError(() => err);
    })
  );
};
