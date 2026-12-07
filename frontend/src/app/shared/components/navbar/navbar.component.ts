import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule, NavigationEnd } from '@angular/router';
import { filter } from 'rxjs';
import { SessionStateService } from '../../../core/services/session-state.service';
import { CartService } from '../../../core/services/cart.service';
import { AdminAuthService } from '../../../core/services/admin-auth.service';

@Component({
  selector: 'app-navbar',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <!-- 0. MARKETING LANDING NAVBAR (Shown ONLY on '/') -->
    @if (currentRole === 'LANDING') {
      <header class="marketing-header">
        <div class="marketing-container">
          <a href="#home" class="brand-left marketing-brand" (click)="closeMobileMenu()">
            <span class="brand-icon"><img class="logo marketing-logo" src="/robobite-logo.jpg" alt="RoboBite"></span>
            <div class="brand-info">
              <span class="brand-title marketing-title">Robo<span>Bite</span></span>
              <span class="brand-sub">Good Food - Smart Service</span>
            </div>
          </a>

          <nav class="marketing-nav" aria-label="Main navigation">
            <a href="#home" class="nav-link">Home</a>
            <a href="#about" class="nav-link">About Us</a>
            <a href="#services" class="nav-link">Services</a>
            <a href="#quality" class="nav-link">Quality</a>
            <a href="#contact" class="nav-link nav-cta">Contact Us</a>
          </nav>

          <button
            type="button"
            class="mobile-menu-btn"
            (click)="mobileMenuOpen.set(!mobileMenuOpen())"
            aria-label="Toggle navigation menu"
          >
            {{ mobileMenuOpen() ? '✕' : '☰' }}
          </button>
        </div>

        @if (mobileMenuOpen()) {
          <div class="mobile-nav-drawer">
            <a href="#home" class="mobile-nav-link" (click)="closeMobileMenu()">Home</a>
            <a href="#about" class="mobile-nav-link" (click)="closeMobileMenu()">About Us</a>
            <a href="#services" class="mobile-nav-link" (click)="closeMobileMenu()">Services</a>
            <a href="#quality" class="mobile-nav-link" (click)="closeMobileMenu()">Quality</a>
            <a href="#contact" class="mobile-nav-link mobile-cta" (click)="closeMobileMenu()">Contact Us</a>
          </div>
        }
      </header>
    }

    <!-- 1. CUSTOMER NAVBAR (Shown ONLY on customer dining /table routes) -->
    @if (currentRole === 'CUSTOMER') {
      <header class="customer-header" style="width: 100%; position:fixed; box-shadow:0 10px 10px 0 #8080801f">
        <div class="header-container">
          <!-- Restaurant Brand -->
          <div class="brand-left">
            <span class="brand-icon"><img class="logo" src="/robobite-logo.jpg" alt="RoboBite"></span>
            <div class="brand-info">
              <span class="brand-title">RoboBite</span>
              <span class="brand-sub">Good Food - Smart Service</span>
            </div>
          </div>

          <!-- Active Table Badge -->
          @if (sessionState.currentTable(); as table) {
            <div class="table-pill">
              <span class="table-label">TABLE</span>
              <span class="table-num">{{ table.tableNumber }}</span>
            </div>
          }

          <!-- Customer Right Actions (Cart & My Orders only) -->
          <div class="customer-actions">
            @if (sessionState.currentTable(); as table) {
              <a [routerLink]="['/table', table.qrToken, 'track']" class="btn-customer-orders">
                <span> My Orders</span>
                @if (sessionState.sessionOrders().length > 0) {
                  <span class="badge">{{ sessionState.sessionOrders().length }}</span>
                }
              </a>
            }
          </div>
        </div>
      </header>
    }

    <!-- 2. ADMIN NAVBAR (Shown ONLY on authenticated /admin routes) -->
    @if (currentRole === 'ADMIN') {
      <header class="customer-header" style="display: flex; align-items: center; justify-content: space-between; width: 100%; direction: ltr; padding: 10px 24px; box-sizing: border-box; position:fixed; box-shadow:0 10px 10px 0 #8080801f">
        <div class="header-container" style="display: flex; align-items: center; justify-content: space-between; margin: 0 auto; padding: 0; width: 100%; max-width: 1240px;">
          <div class="brand-left" style="display: flex; align-items: center; justify-content: flex-start; gap: 10px; margin: 0;">
            <span class="brand-icon" style="display: inline-flex; align-items: center;">
              <img class="logo" src="/robobite-logo.jpg" alt="RoboBite" style="width: 48px; height: 48px; border-radius: 50%; object-fit: cover; display: block;">
            </span>
            <div class="brand-info" style="display: flex; flex-direction: column; align-items: flex-start; text-align: left;">
              <span class="brand-title" style="font-weight: bold;">RoboBite</span>
              <span class="brand-sub" style="font-size: 12px;">Good Food - Smart Service</span>
            </div>
          </div>

          @if (adminAuth.currentAdmin(); as admin) {
            <div style="display: flex; align-items: center; gap: 10px;">
              <span style="font-size: 0.78rem; font-weight: 800; padding: 5px 10px; border-radius: 999px; background: #fef3c7; color: #92400e;">
                {{ admin.role === 'PRIMARY_ADMIN' ? ' Primary Admin' : '🛡️ Admin' }}: {{ admin.name }}
              </span>
              <button
                (click)="adminAuth.logout()"
                style="background: #fee2e2; color: #991b1b; border: 1px solid #fecaca; padding: 6px 12px; border-radius: 8px; font-size: 0.8rem; font-weight: 800; cursor: pointer;"
              >
                Logout
              </button>
            </div>
          }
        </div>
      </header>
    }

    <!-- 3. KITCHEN & CASHIER: Navbar is HIDDEN completely to ensure 100% isolated screens with ZERO cross-visibility! -->
  `,
  styles: [`
    /* Customer Header */
    .customer-header {
      background: #ffffff;
      border-bottom: 1px solid var(--border-subtle);
      position: sticky;
      top: 0;
      z-index: 50;
      box-shadow: var(--shadow-sm);
    }

    .header-container {
      max-width: 1000px;
      margin: 0 auto;
      padding: 10px 16px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
    }

    .brand-left {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .brand-icon {
      font-size: 1.6rem;
    }

    .brand-icon .logo {
      width: 65px;
      height: 65px;
      border-radius: 50%;
    }

    .brand-info {
      display: flex;
      flex-direction: column;
      margin-top:-5px;
    }

    .brand-title {
      font-size: 1.1rem;
      font-weight: 900;
      letter-spacing: 0.05em;
      color: var(--primary);
      line-height: 1.1;
      margin-bottom:5px;
    }

    .brand-sub {
      font-size: 0.65rem;
      color: var(--text-muted);
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
    }

    .table-pill {
      background: var(--primary-light);
      color: var(--primary-dark);
      padding: 4px 12px;
      border-radius: var(--radius-full);
      font-weight: 800;
      font-size: 0.85rem;
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .table-label {
      font-size: 0.72rem;
      letter-spacing: 0.05em;
    }

    .table-num {
      background: var(--primary);
      color: white;
      width: 22px;
      height: 22px;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.75rem;
    }

    .customer-actions {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .btn-customer-orders {
      display: flex;
      align-items: center;
      gap: 6px;
      background: var(--bg-subtle);
      color: var(--text-primary);
      padding: 6px 12px;
      border-radius: var(--radius-full);
      font-size: 0.82rem;
      font-weight: 700;
      text-decoration: none;
      border: 1px solid var(--border-subtle);
      transition: background 0.15s ease;
    }

    .btn-customer-orders:hover {
      background: var(--primary-light);
      color: var(--primary-dark);
    }

    .badge {
      background: var(--primary);
      color: white;
      width: 18px;
      height: 18px;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.7rem;
    }

    /* Admin Header */
    .admin-header {
      background: #0f172a;
      border-bottom: 2px solid #1e293b;
      position: sticky;
      top: 0;
      z-index: 50;
      padding: 10px 20px;
    }

    .admin-container {
      max-width: 1240px;
      margin: 0 auto;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }

    .admin-brand {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .admin-icon {
      font-size: 1.3rem;
    }

    .admin-title {
      font-size: 0.95rem;
      font-weight: 900;
      letter-spacing: 0.08em;
      color: #f59e0b;
    }

    .admin-nav-links {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .admin-link {
      color: #94a3b8;
      font-size: 0.85rem;
      font-weight: 700;
      padding: 6px 14px;
      border-radius: var(--radius-md);
      text-decoration: none;
      transition: all 0.15s ease;
      background: #1e293b;
    }

    .admin-link:hover, .admin-link.active {
      color: #ffffff;
      background: #334155;
    }

    /* Marketing Landing Header */
    .marketing-header {
      position: fixed;
      top: 0;
      left: 0;
      width: 100%;
      z-index: 60;
      background: rgba(255, 255, 255, 0.92);
      backdrop-filter: blur(14px);
      border-bottom: 1px solid #e2e8f0;
      box-shadow: 0 4px 20px rgba(15, 23, 42, 0.05);
    }

    .marketing-container {
      max-width: 1200px;
      margin: 0 auto;
      padding: 10px 24px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
    }

    .marketing-brand {
      text-decoration: none;
    }

    .marketing-logo {
      width: 52px !important;
      height: 52px !important;
      border: 2px solid #f97316;
      object-fit: cover;
    }

    .marketing-title {
      color: #0f172a !important;
      font-size: 1.25rem !important;
      letter-spacing: -0.02em !important;
    }

    .marketing-title span {
      color: #f97316;
    }

    .marketing-nav {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    .nav-link {
      text-decoration: none;
      color: #334155;
      font-size: 0.9rem;
      font-weight: 700;
      padding: 8px 14px;
      border-radius: 10px;
      transition: all 0.2s ease;
    }

    .nav-link:hover {
      color: #f97316;
      background: #fff7ed;
    }

    .nav-link.nav-cta {
      background: #f97316;
      color: #ffffff;
      margin-left: 6px;
      padding: 9px 18px;
      box-shadow: 0 6px 16px rgba(249, 115, 22, 0.28);
    }

    .nav-link.nav-cta:hover {
      background: #ea580c;
      color: #ffffff;
      transform: translateY(-1px);
    }

    .mobile-menu-btn {
      display: none;
      width: 42px;
      height: 42px;
      border-radius: 10px;
      background: #f1f5f9;
      color: #0f172a;
      font-size: 1.25rem;
      font-weight: 800;
      align-items: center;
      justify-content: center;
    }

    .mobile-nav-drawer {
      display: none;
      flex-direction: column;
      padding: 10px 20px 18px;
      background: #ffffff;
      border-top: 1px solid #e2e8f0;
      gap: 6px;
    }

    .mobile-nav-link {
      text-decoration: none;
      color: #0f172a;
      font-weight: 700;
      padding: 10px 14px;
      border-radius: 10px;
    }

    .mobile-nav-link:hover {
      background: #fff7ed;
      color: #f97316;
    }

    .mobile-cta {
      background: #f97316;
      color: #ffffff !important;
      text-align: center;
      margin-top: 4px;
    }

    @media (max-width: 860px) {
      .marketing-nav { display: none; }
      .mobile-menu-btn { display: inline-flex; }
      .mobile-nav-drawer { display: flex; }
      .marketing-container { padding: 10px 16px; }
    }
  `]
})
export class NavbarComponent {
  private router = inject(Router);
  sessionState = inject(SessionStateService);
  cart = inject(CartService);
  adminAuth = inject(AdminAuthService);

  mobileMenuOpen = signal<boolean>(false);
  currentRole: 'LANDING' | 'CUSTOMER' | 'KITCHEN' | 'CASHIER' | 'ADMIN' | 'HIDDEN' = 'LANDING';

  closeMobileMenu() {
    this.mobileMenuOpen.set(false);
  }

  constructor() {
    this.router.events
      .pipe(filter(event => event instanceof NavigationEnd))
      .subscribe((event: any) => {
        const url = (event.urlAfterRedirects || event.url || '').split('#')[0];
        this.mobileMenuOpen.set(false);

        if (url === '/' || url === '') {
          this.currentRole = 'LANDING';
        } else if (url.includes('/kitchen')) {
          this.currentRole = 'KITCHEN'; // Completely hidden navbar, pure kitchen touchscreen
        } else if (url.includes('/cashier')) {
          this.currentRole = 'CASHIER'; // Completely hidden navbar, pure cashier view
        } else if (
          url.includes('/admin/login') ||
          url.includes('/admin/request-access') ||
          url.includes('/admin/register')
        ) {
          this.currentRole = 'HIDDEN';
        } else if (url.includes('/admin')) {
          this.currentRole = 'ADMIN';
        } else if (url.includes('/staff/qr-codes')) {
          this.currentRole = 'ADMIN';
        } else {
          this.currentRole = 'CUSTOMER';
        }
      });
  }
}
