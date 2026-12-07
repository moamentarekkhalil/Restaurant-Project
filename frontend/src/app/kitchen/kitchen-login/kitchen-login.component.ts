import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { KitchenAuthService } from '../../core/services/kitchen-auth.service';

@Component({
  selector: 'app-kitchen-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="auth-page">
      <div class="auth-card animate-fade-in">
        <div class="auth-brand">
          <img src="/robobite-logo.jpg" alt="RoboBite Logo" class="auth-logo" />
          <h1 class="brand-name">RoboBite</h1>
          <div class="brand-slogan">Good Food - Smart Service</div>
          <div class="portal-pill"> Kitchen Chef Display Portal</div>
        </div>

        <div class="auth-heading">
          <h2>Kitchen Chef Sign In</h2>
        </div>

        @if (errorMessage()) {
          <div class="alert-box" [class.alert-pending]="errorCode() === 'ACCOUNT_PENDING'" [class.alert-error]="errorCode() !== 'ACCOUNT_PENDING'">
            <div class="alert-icon">{{ errorCode() === 'ACCOUNT_PENDING' ? '⏳' : '⚠️' }}</div>
            <div>
              <strong>{{ errorCode() === 'ACCOUNT_PENDING' ? 'Pending Approval' : 'Login Notice' }}</strong>
              <p>{{ errorMessage() }}</p>
            </div>
          </div>
        }

        <form (ngSubmit)="onLogin()" class="auth-form">
          <div class="form-group">
            <label>Chef Email</label>
            <input
              type="email"
              name="email"
              [(ngModel)]="email"
              placeholder="chef@robobite.com"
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

          <button type="submit" class="btn-primary-auth" [disabled]="isSubmitting() || !email.trim() || !password">
            {{ isSubmitting() ? 'Signing in...' : 'Enter Kitchen Display' }}
          </button>
        </form>

        <div class="auth-divider"><span>OR</span></div>

        <div class="new-staff-cta">
          <a routerLink="/kitchen/request-access" class="btn-secondary-auth">
             Request Chef Account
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
      background: linear-gradient(135deg, #090d16 0%, #0c4a6e 50%, #0f172a 100%);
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
      padding: 32px 26px;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.5);
    }
    .auth-brand { text-align: center; margin-bottom: 18px; }
    .auth-logo {
      width: 78px; height: 78px; border-radius: 50%; object-fit: cover;
      border: 3px solid #0ea5e9; margin: 0 auto 10px; display: block;
      box-shadow: 0 6px 18px rgba(14, 165, 233, 0.25);
    }
    .brand-name { font-size: 1.65rem; font-weight: 900; color: #0f172a; margin: 0; }
    .brand-slogan { font-size: 0.84rem; font-weight: 700; color: #ea580c; margin-top: 2px; }
    .portal-pill {
      display: inline-block; margin-top: 10px; background: #e0f2fe; color: #0369a1;
      font-size: 0.74rem; font-weight: 800; padding: 5px 12px; border-radius: 999px;
      text-transform: uppercase; letter-spacing: 0.04em;
    }
    .auth-heading { text-align: center; margin-bottom: 18px; border-bottom: 1px solid #e2e8f0; padding-bottom: 12px; }
    .auth-heading h2 { font-size: 1.2rem; font-weight: 800; color: #0f172a; margin: 0 0 4px; }
    .auth-heading p { font-size: 0.84rem; color: #64748b; margin: 0; }
    .alert-box { display: flex; gap: 10px; padding: 12px 14px; border-radius: 12px; margin-bottom: 16px; font-size: 0.84rem; line-height: 1.4; }
    .alert-error { background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; }
    .alert-pending { background: #fffbeb; border: 1px solid #fde68a; color: #92400e; }
    .alert-icon { font-size: 1.15rem; flex-shrink: 0; }
    .alert-box p { margin: 2px 0 0; }
    .auth-form { display: flex; flex-direction: column; gap: 14px; }
    .form-group { display: flex; flex-direction: column; gap: 5px; }
    .form-group label { font-size: 0.82rem; font-weight: 700; color: #334155; }
    .form-input {
      width: 100%; padding: 11px 13px; border: 1.5px solid #cbd5e1; border-radius: 10px;
      font-size: 0.94rem; color: #0f172a; background: #f8fafc; box-sizing: border-box;
    }
    .form-input:focus { outline: none; border-color: #0ea5e9; background: #ffffff; }
    .password-wrapper { position: relative; display: flex; align-items: center; }
    .password-wrapper .form-input { padding-right: 42px; }
    .btn-toggle-pw { position: absolute; right: 10px; background: none; border: none; cursor: pointer; font-size: 1.1rem; }
    .btn-primary-auth {
      background: linear-gradient(135deg, #0284c7 0%, #0369a1 100%);
      color: #ffffff; border: none; padding: 12px 16px; border-radius: 10px;
      font-size: 0.95rem; font-weight: 800; cursor: pointer;
    }
    .btn-primary-auth:disabled { opacity: 0.55; cursor: not-allowed; }
    .auth-divider { display: flex; align-items: center; text-align: center; margin: 18px 0 14px; color: #94a3b8; font-size: 0.76rem; font-weight: 700; }
    .auth-divider::before, .auth-divider::after { content: ''; flex: 1; border-bottom: 1px solid #e2e8f0; }
    .auth-divider span { padding: 0 10px; }
    .new-staff-cta { background: #f0f9ff; border: 1px dashed #7dd3fc; border-radius: 12px; padding: 13px; text-align: center; }
    .cta-text { margin: 0 0 8px; font-size: 0.84rem; font-weight: 700; color: #0c4a6e; }
    .btn-secondary-auth {
      display: block; background: #0f172a; color: #ffffff; text-decoration: none;
      padding: 10px 14px; border-radius: 8px; font-size: 0.84rem; font-weight: 800;
    }
    .auth-footer-links { margin-top: 16px; text-align: center; }
    .auth-footer-links a { color: #64748b; font-size: 0.82rem; font-weight: 600; text-decoration: none; }
  `]
})
export class KitchenLoginComponent {
  private auth = inject(KitchenAuthService);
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
        const returnUrl = this.route.snapshot.queryParamMap.get('returnUrl') || '/kitchen';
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
