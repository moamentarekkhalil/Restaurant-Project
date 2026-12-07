import { Routes } from '@angular/router';
import { QrLandingComponent } from './customer/qr-landing/qr-landing.component';
import { MenuViewComponent } from './customer/menu-view/menu-view.component';
import { OrderTrackerComponent } from './customer/order-tracker/order-tracker.component';
import { KdsBoardComponent } from './kitchen/kds-board/kds-board.component';
import { KitchenLoginComponent } from './kitchen/kitchen-login/kitchen-login.component';
import { KitchenRequestAccessComponent } from './kitchen/kitchen-request-access/kitchen-request-access.component';
import { CashierOverviewComponent } from './cashier/cashier-overview/cashier-overview.component';
import { CashierLoginComponent } from './cashier/cashier-login/cashier-login.component';
import { CashierRequestAccessComponent } from './cashier/cashier-request-access/cashier-request-access.component';
import { AdminDashboardComponent } from './admin/admin-dashboard/admin-dashboard.component';
import { AdminLoginComponent } from './admin/admin-login/admin-login.component';
import { AdminRequestAccessComponent } from './admin/admin-request-access/admin-request-access.component';
import { TableQrGeneratorComponent } from './staff/table-qr-generator/table-qr-generator.component';
import { adminAuthGuard, adminGuestGuard } from './core/guards/admin-auth.guard';
import {
  kitchenAuthGuard,
  kitchenGuestGuard,
  cashierAuthGuard,
  cashierGuestGuard
} from './core/guards/staff-auth.guard';

export const routes: Routes = [
  // 1. Customer Dining Routes (Accessed via physical Table QR scan)
  { path: '', component: QrLandingComponent, pathMatch: 'full' },
  { path: 'table/:qrToken', component: MenuViewComponent },
  { path: 'table/:qrToken/track', component: OrderTrackerComponent },

  // 2. Kitchen Interface (100% Isolated for Chefs, separate login & request)
  { path: 'kitchen/login', component: KitchenLoginComponent, canActivate: [kitchenGuestGuard] },
  { path: 'kitchen/request-access', component: KitchenRequestAccessComponent, canActivate: [kitchenGuestGuard] },
  { path: 'kitchen/register', redirectTo: 'kitchen/request-access', pathMatch: 'full' },
  { path: 'kitchen', component: KdsBoardComponent, canActivate: [kitchenAuthGuard] },
  { path: 'staff/kitchen', redirectTo: 'kitchen', pathMatch: 'full' },

  // 3. Cashier Interface (100% Isolated for Cashier, separate login & request)
  { path: 'cashier/login', component: CashierLoginComponent, canActivate: [cashierGuestGuard] },
  { path: 'cashier/request-access', component: CashierRequestAccessComponent, canActivate: [cashierGuestGuard] },
  { path: 'cashier/register', redirectTo: 'cashier/request-access', pathMatch: 'full' },
  { path: 'cashier', component: CashierOverviewComponent, canActivate: [cashierAuthGuard] },
  { path: 'staff/cashier', redirectTo: 'cashier', pathMatch: 'full' },

  // 4. Admin Auth & Executive Admin Dashboard
  { path: 'admin/login', component: AdminLoginComponent, canActivate: [adminGuestGuard] },
  { path: 'admin/request-access', component: AdminRequestAccessComponent, canActivate: [adminGuestGuard] },
  { path: 'admin/register', redirectTo: 'admin/request-access', pathMatch: 'full' },
  { path: 'admin', component: AdminDashboardComponent, canActivate: [adminAuthGuard] },
  { path: 'staff', redirectTo: 'admin', pathMatch: 'full' },
  { path: 'admin/qr-codes', component: TableQrGeneratorComponent, canActivate: [adminAuthGuard] },
  { path: 'staff/qr-codes', component: TableQrGeneratorComponent },

  { path: '**', redirectTo: '' }
];
