import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AdminAuthService } from '../../core/services/admin-auth.service';

@Component({
  selector: 'app-admin-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="auth-page">
      <div class="auth-card animate-fade-in">
        <!-- Brand Header -->
        <div class="auth-brand">
          <img src="/robobite-logo.jpg" alt="RoboBite Logo" class="auth-logo" />
          <h1 class="brand-name">RoboBite</h1>
          <div class="brand-slogan">Good Food - Smart Service</div>
          <div class="portal-pill">🛡️ Executive Admin Portal</div>
        </div>

        <div class="auth-heading">
          <h2>Admin Sign In</h2>
        </div>

        <!-- Status / Error Alert -->
        @if (errorMessage()) {
          <div class="alert-box" [class.alert-pending]="errorCode() === 'ACCOUNT_PENDING'" [class.alert-error]="errorCode() !== 'ACCOUNT_PENDING'">
            <div class="alert-icon">{{ errorCode() === 'ACCOUNT_PENDING' ? '⏳' : '⚠️' }}</div>
            <div>
              <strong>{{ errorCode() === 'ACCOUNT_PENDING' ? 'Pending Primary Admin Approval' : 'Login Notice' }}</strong>
              <p>{{ errorMessage() }}</p>
            </div>
          </div>
        }

        <form (ngSubmit)="onLogin()" class="auth-form">
          <div class="form-group">
            <label>Admin Email</label>
            <input
              type="email"
              name="email"
              [(ngModel)]="email"
              placeholder="admin@robobite.com"
              class="form-input"
              required
              autocomplete="email"
            />
          </div>

          <div class="form-group">
            <label>Password</label>
            <div class="password-wrapper">
              <input
                [type]="showPassword() ? 'text' : 'password'"
                name="password"
                [(ngModel)]="password"
                placeholder="••••••••"
                class="form-input"
                required
                autocomplete="current-password"
              />
              <button
  type="button"
  class="btn-toggle-pw"
  (click)="showPassword.set(!showPassword())"
  title="Toggle password visibility"
  [attr.aria-label]="showPassword() ? 'Hide password' : 'Show password'"
>
  @if (showPassword()) {
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M10.733 5.076a10.744 10.744 0 0 1 11.205 6.575 1 1 0 0 1 0 .696 10.747 10.747 0 0 1-1.444 2.49" />
      <path d="M14.084 14.158a3 3 0 0 1-4.242-4.242" />
      <path d="M17.479 17.499a10.75 10.75 0 0 1-15.417-5.151 1 1 0 0 1 0-.696 10.75 10.75 0 0 1 4.446-5.143" />
      <path d="m2 2 20 20" />
    </svg>
  } @else {
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
      <path d="M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  }
</button>
            </div>
          </div>

          <button
            type="submit"
            class="btn-primary-auth"
            [disabled]="isSubmitting() || !email.trim() || !password"
          >
            {{ isSubmitting() ? ' Signing in...' : ' Sign In to Dashboard' }}
          </button>
        </form>

        <!-- New Admin Section -->
        <div class="auth-divider">
          <span>OR</span>
        </div>

        <div class="new-admin-cta">
          <a routerLink="/admin/request-access" class="btn-secondary-auth">
           Request New Admin Access
          </a>
        </div>

        <div class="auth-footer-links">
          <a routerLink="/">← Back to Restaurant Home</a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .auth-page {
      min-height: 100vh;
      background: linear-gradient(135deg, #0f172a 0%, #1e1b4b 50%, #0f172a 100%);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 24px 16px;
    }

    .auth-card {
      width: 100%;
      max-width: 440px;
      background: #ffffff;
      border-radius: 20px;
      padding: 32px 28px;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.45);
      border: 1px solid rgba(255, 255, 255, 0.15);
    }

    .auth-brand {
      text-align: center;
      margin-bottom: 20px;
    }

    .auth-logo {
      width: 82px;
      height: 82px;
      border-radius: 50%;
      object-fit: cover;
      border: 3px solid #f59e0b;
      box-shadow: 0 6px 18px rgba(245, 158, 11, 0.3);
      margin: 0 auto 10px;
      display: block;
    }

    .brand-name {
      font-size: 1.7rem;
      font-weight: 900;
      color: #0f172a;
      margin: 0;
      letter-spacing: -0.02em;
    }

    .brand-slogan {
      font-size: 0.85rem;
      font-weight: 700;
      color: #ea580c;
      margin-top: 2px;
    }

    .portal-pill {
      display: inline-block;
      margin-top: 10px;
      background: #f1f5f9;
      color: #334155;
      font-size: 0.75rem;
      font-weight: 800;
      padding: 4px 12px;
      border-radius: 999px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }

    .auth-heading {
      text-align: center;
      margin-bottom: 20px;
      border-bottom: 1px solid #e2e8f0;
      padding-bottom: 14px;
    }

    .auth-heading h2 {
      font-size: 1.25rem;
      font-weight: 800;
      color: #0f172a;
      margin: 0 0 4px;
    }

    .auth-heading p {
      font-size: 0.85rem;
      color: #64748b;
      margin: 0;
    }

    .alert-box {
      display: flex;
      gap: 10px;
      padding: 12px 14px;
      border-radius: 12px;
      margin-bottom: 18px;
      font-size: 0.85rem;
      line-height: 1.4;
    }

    .alert-error {
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #991b1b;
    }

    .alert-pending {
      background: #fffbeb;
      border: 1px solid #fde68a;
      color: #92400e;
    }

    .alert-icon {
      font-size: 1.2rem;
      flex-shrink: 0;
    }

    .alert-box p {
      margin: 2px 0 0;
    }

    .auth-form {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .form-group label {
      font-size: 0.84rem;
      font-weight: 700;
      color: #334155;
    }

    .form-input {
      width: 100%;
      padding: 11px 14px;
      border: 1.5px solid #cbd5e1;
      border-radius: 10px;
      font-size: 0.95rem;
      color: #0f172a;
      background: #f8fafc;
      box-sizing: border-box;
      transition: border-color 0.15s, background 0.15s;
    }

    .form-input:focus {
      outline: none;
      border-color: #f59e0b;
      background: #ffffff;
    }

    .password-wrapper {
      position: relative;
      display: flex;
      align-items: center;
    }

    .password-wrapper .form-input {
      padding-right: 44px;
    }

    .btn-toggle-pw {
      position: absolute;
      right: 10px;
      background: none;
      border: none;
      cursor: pointer;
      font-size: 1.1rem;
      padding: 4px;
    }

    .btn-primary-auth {
      background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
      color: #ffffff;
      border: none;
      padding: 13px 16px;
      border-radius: 10px;
      font-size: 0.95rem;
      font-weight: 800;
      cursor: pointer;
      transition: transform 0.1s, opacity 0.15s;
    }

    .btn-primary-auth:hover:not(:disabled) {
      opacity: 0.94;
      transform: translateY(-1px);
    }

    .btn-primary-auth:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }

    .auth-divider {
      display: flex;
      align-items: center;
      text-align: center;
      margin: 20px 0 16px;
      color: #94a3b8;
      font-size: 0.78rem;
      font-weight: 700;
    }

    .auth-divider::before,
    .auth-divider::after {
      content: '';
      flex: 1;
      border-bottom: 1px solid #e2e8f0;
    }

    .auth-divider span {
      padding: 0 10px;
    }

    .new-admin-cta {
      background: #fff7ed;
      border: 1px dashed #fdba74;
      border-radius: 12px;
      padding: 14px;
      text-align: center;
    }

    .cta-text {
      margin: 0 0 10px;
      font-size: 0.85rem;
      font-weight: 700;
      color: #9a3412;
    }

    .btn-secondary-auth {
      display: block;
      background: #ea580c;
      color: #ffffff;
      text-decoration: none;
      padding: 10px 14px;
      border-radius: 8px;
      font-size: 0.86rem;
      font-weight: 800;
      transition: background 0.15s;
    }

    .btn-secondary-auth:hover {
      background: #c2410c;
    }

    .auth-footer-links {
      margin-top: 18px;
      text-align: center;
    }

    .auth-footer-links a {
      color: #64748b;
      font-size: 0.82rem;
      font-weight: 600;
      text-decoration: none;
    }

    .auth-footer-links a:hover {
      color: #0f172a;
    }
  `]
})
export class AdminLoginComponent {
  private auth = inject(AdminAuthService);
  private router = inject(Router);
  private route = inject(ActivatedRoute);

  email = '';
  password = '';
  showPassword = signal(false);
  isSubmitting = signal(false);
  errorMessage = signal('');
  errorCode = signal('');

  onLogin() {
    if (!this.email.trim() || !this.password) return;
    this.isSubmitting.set(true);
    this.errorMessage.set('');
    this.errorCode.set('');

    this.auth.login(this.email.trim(), this.password).subscribe({
      next: () => {
        this.isSubmitting.set(false);
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/admin';
        this.router.navigateByUrl(returnUrl);
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.errorCode.set(err.error?.code || '');
        this.errorMessage.set(err.error?.message || 'Invalid email or password.');
      }
    });
  }
}
