
import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { CashierAuthService } from '../../core/services/cashier-auth.service';

@Component({
  selector: 'app-cashier-request-access',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  template: `
    <div class="auth-page">
      <div class="auth-card animate-fade-in">
        <div class="auth-brand">
          <img src="/robobite-logo.jpg" alt="RoboBite Logo" class="auth-logo" />
          <h1 class="brand-name">RoboBite</h1>
          <div class="brand-slogan">Good Food - Smart Service</div>
          <div class="portal-pill">New Cashier Account Request</div>
        </div>

        <div class="mode-tabs">
          <button type="button" class="tab-btn" [class.active]="activeTab() === 'REQUEST'" (click)="activeTab.set('REQUEST')">
          Request Cashier Account
          </button>
          <button type="button" class="tab-btn" [class.active]="activeTab() === 'STATUS'" (click)="activeTab.set('STATUS')">
            Check Status
          </button>
        </div>

        @if (activeTab() === 'REQUEST') {
          @if (submittedRequest()) {
            <div class="success-panel">
              <div class="success-icon">⏳</div>
              <h3>Your cashier account request has been submitted successfully!</h3>
              <p class="success-sub">Waiting for Admin or Primary Admin Approval</p>
              <div class="request-summary">
                <div><strong>Name:</strong> {{ submittedRequest().name }}</div>
                <div><strong>Email:</strong> {{ submittedRequest().email }}</div>
                <div><strong>Role:</strong> 💳 Cashier POS</div>
                <div><strong>Status:</strong> <span class="status-pill pending">PENDING</span></div>
              </div>
              <p class="info-note">
                Once an Admin or Primary Admin approves your account, you can immediately log in to the Cashier Dashboard.
              </p>
              <div class="success-actions">
                <button type="button" class="btn-secondary-outline" (click)="goCheckStatus(submittedRequest().email)">
                  🔍 Check Approval Status
                </button>
                <a routerLink="/cashier/login" class="btn-primary-auth">🧾 Go to Cashier Login</a>
              </div>
            </div>
          } @else {
            <div class="form-intro">
              Submit your details to request a Cashier account. Your request will be sent to the management team for approval by an Admin or Primary Admin.
            </div>

            @if (errorMsg()) {
              <div class="alert-error">⚠️ {{ errorMsg() }}</div>
            }

            <form (ngSubmit)="submitRequest()" class="auth-form">
              <div class="form-group">
                <label>Cashier Full Name*</label>
                <input type="text" name="name" [(ngModel)]="form.name" placeholder="e.g. Mona Ali" class="form-input" required />
              </div>
              <div class="form-group">
                <label>Email Address*</label>
                <input type="email" name="email" [(ngModel)]="form.email" placeholder="mona.cashier@robobite.com" class="form-input" required />
              </div>
              <div class="form-row-2">
                <div class="form-group">
                  <label>Password*</label>
                  <input type="password" name="password" [(ngModel)]="form.password" placeholder="Min 6 chars" class="form-input" required />
                </div>
                <div class="form-group">
                  <label>Confirm Password *</label>
                  <input type="password" name="confirmPassword" [(ngModel)]="form.confirmPassword" placeholder="Repeat" class="form-input" required />
                </div>
              </div>
              <div class="form-group">
                <label>Shift / Desk Note</label>
                <input type="text" name="note" [(ngModel)]="form.note" placeholder="e.g. Evening Shift Register #1" class="form-input" />
              </div>
              <button type="submit" class="btn-submit-request" [disabled]="isSubmitting()">
                {{ isSubmitting() ? ' Sending Request...' : 'Submit Cashier Access Request' }}
              </button>
            </form>
          }
        } @else {
          <div class="status-check-box">
            <p class="form-intro">Enter your email address to check whether your Cashier account request has been approved.</p>
            <form (ngSubmit)="checkStatus()" class="status-search-form">
              <input type="email" name="statusEmail" [(ngModel)]="statusEmail" placeholder="cashier@robobite.com" class="form-input" required />
              <button type="submit" class="btn-check-status" [disabled]="isCheckingStatus() || !statusEmail.trim()">
                {{ isCheckingStatus() ? '...' : 'Check' }}
              </button>
            </form>
            @if (statusError()) {
              <div class="alert-error" style="margin-top: 12px;">⚠️ {{ statusError() }}</div>
            }
            @if (statusResult(); as res) {
              <div class="status-result-card">
                @if (!res.found) {
                  <div>❌ No Cashier request found for this email.</div>
                } @else {
                  <div class="res-header">
                    <strong>{{ res.name }}</strong>
                    <span class="status-pill" [class.pending]="res.status === 'PENDING'" [class.approved]="res.status === 'APPROVED'" [class.rejected]="res.status === 'REJECTED'">
                      {{ res.status }}
                    </span>
                  </div>
                  <div class="res-email">{{ res.email }}</div>
                  @if (res.status === 'APPROVED') {
                    <p class="res-note approved-txt">🎉 Your request has been approved! You can now access the Cashier Dashboard.</p>
                    <a routerLink="/cashier/login" class="btn-primary-auth" style="display:block;text-align:center;text-decoration:none;margin-top:10px;">🧾 Login to Cashier</a>
                  } @else if (res.status === 'PENDING') {
                    <p class="res-note pending-txt">⏳ Your request is awaiting approval from an Admin or Primary Admin.</p>
                  } @else {
                    <p class="res-note rejected-txt">❌ Your request has been rejected. You can submit a new request using the first tab.</p>
                  }
                }
              </div>
            }
          </div>
        }

        <div class="auth-footer-links">
          <a routerLink="/cashier/login">← Back to Cashier Login</a>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .auth-page {
      min-height: 100vh;
      background: linear-gradient(135deg, #06281e 0%, #064e3b 50%, #0f172a 100%);
      display: flex; align-items: center; justify-content: center; padding: 24px 16px;
    }
    .auth-card { width: 100%; max-width: 480px; background: #ffffff; border-radius: 20px; padding: 30px 26px; box-shadow: 0 25px 50px -12px rgba(0,0,0,0.5); }
    .auth-brand { text-align: center; margin-bottom: 16px; }
    .auth-logo { width: 72px; height: 72px; border-radius: 50%; object-fit: cover; border: 3px solid #10b981; margin: 0 auto 8px; display: block; }
    .brand-name { font-size: 1.55rem; font-weight: 900; color: #0f172a; margin: 0; }
    .brand-slogan { font-size: 0.82rem; font-weight: 700; color: #ea580c; }
    .portal-pill { display: inline-block; margin-top: 8px; background: #d1fae5; color: #065f46; font-size: 0.74rem; font-weight: 800; padding: 4px 12px; border-radius: 999px; }
    .mode-tabs { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; background: #f1f5f9; padding: 5px; border-radius: 12px; margin-bottom: 16px; }
    .tab-btn { border: none; background: transparent; padding: 9px; border-radius: 8px; font-size: 0.8rem; font-weight: 700; color: #64748b; cursor: pointer; }
    .tab-btn.active { background: #ffffff; color: #0f172a; box-shadow: 0 2px 6px rgba(0,0,0,0.08); }
    .form-intro { font-size: 0.84rem; color: #475569; background: #ecfdf5; border-left: 3px solid #10b981; padding: 10px 12px; border-radius: 8px; margin-bottom: 14px; line-height: 1.5; }
    .alert-error { background: #fef2f2; border: 1px solid #fecaca; color: #991b1b; padding: 10px 12px; border-radius: 10px; font-size: 0.84rem; font-weight: 600; margin-bottom: 12px; }
    .auth-form { display: flex; flex-direction: column; gap: 13px; }
    .form-row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    @media (max-width: 480px) { .form-row-2 { grid-template-columns: 1fr; } }
    .form-group { display: flex; flex-direction: column; gap: 5px; }
    .form-group label { font-size: 0.82rem; font-weight: 700; color: #334155; }
    .form-input { width: 100%; padding: 10px 12px; border: 1.5px solid #cbd5e1; border-radius: 10px; font-size: 0.92rem; color: #0f172a; background: #f8fafc; box-sizing: border-box; }
    .form-input:focus { outline: none; border-color: #10b981; background: #ffffff; }
    .btn-submit-request { background: linear-gradient(135deg, #059669 0%, #047857 100%); color: #fff; border: none; padding: 12px; border-radius: 10px; font-size: 0.94rem; font-weight: 800; cursor: pointer; }
    .btn-submit-request:disabled { opacity: 0.55; cursor: not-allowed; }
    .success-panel { text-align: center; }
    .success-icon { font-size: 2.5rem; margin-bottom: 6px; }
    .success-panel h3 { margin: 0 0 4px; color: #0f172a; font-weight: 800; }
    .success-sub { margin: 0 0 12px; color: #64748b; font-size: 0.84rem; font-weight: 600; }
    .request-summary { background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 12px; text-align: left; font-size: 0.85rem; display: flex; flex-direction: column; gap: 6px; margin-bottom: 12px; }
    .status-pill { padding: 3px 9px; border-radius: 999px; font-size: 0.72rem; font-weight: 800; }
    .status-pill.pending { background: #fef3c7; color: #92400e; }
    .status-pill.approved { background: #dcfce7; color: #166534; }
    .status-pill.rejected { background: #fee2e2; color: #991b1b; }
    .info-note { font-size: 0.84rem; color: #475569; margin-bottom: 14px; }
    .success-actions { display: flex; flex-direction: column; gap: 10px; }
    .btn-primary-auth { background: #059669; color: #fff; text-decoration: none; padding: 11px; border-radius: 10px; font-weight: 800; }
    .btn-secondary-outline { background: #fff; color: #0f172a; border: 1.5px solid #cbd5e1; padding: 10px; border-radius: 10px; font-weight: 700; cursor: pointer; }
    .status-search-form { display: flex; gap: 8px; }
    .btn-check-status { background: #059669; color: #fff; border: none; padding: 0 18px; border-radius: 10px; font-weight: 800; cursor: pointer; }
    .status-result-card { margin-top: 14px; background: #f8fafc; border: 1px solid #e2e8f0; border-radius: 12px; padding: 14px; }
    .res-header { display: flex; justify-content: space-between; align-items: center; margin-bottom: 4px; }
    .res-email { font-size: 0.82rem; color: #64748b; margin-bottom: 8px; }
    .res-note { margin: 6px 0 0; font-size: 0.85rem; font-weight: 700; }
    .approved-txt { color: #166534; }
    .pending-txt { color: #92400e; }
    .rejected-txt { color: #991b1b; }
    .auth-footer-links { margin-top: 18px; padding-top: 12px; border-top: 1px solid #e2e8f0; text-align: center; }
    .auth-footer-links a { color: #0f172a; font-size: 0.84rem; font-weight: 700; text-decoration: none; }
  `]
})
export class CashierRequestAccessComponent {
  private auth = inject(CashierAuthService);

  activeTab = signal<'REQUEST' | 'STATUS'>('REQUEST');
  isSubmitting = signal(false);
  errorMsg = signal('');
  submittedRequest = signal<any | null>(null);

  form = { name: '', email: '', password: '', confirmPassword: '', note: '' };
  statusEmail = '';
  isCheckingStatus = signal(false);
  statusError = signal('');
  statusResult = signal<any | null>(null);

  submitRequest() {
    this.errorMsg.set('');
    if (!this.form.name.trim() || this.form.name.trim().length < 2) {
      this.errorMsg.set('Please enter your full name.');
      return;
    }
    if (!this.form.email.trim()) {
      this.errorMsg.set('Please enter your email address.');
      return;
    }
    if (this.form.password.length < 6) {
      this.errorMsg.set('Password must be at least 6 characters long.');
      return;
    }
    if (this.form.password !== this.form.confirmPassword) {
      this.errorMsg.set('Passwords do not match.');
      return;
    }

    this.isSubmitting.set(true);
    this.auth.requestAccess({
      name: this.form.name.trim(),
      email: this.form.email.trim(),
      password: this.form.password,
      note: this.form.note.trim()
    }).subscribe({
      next: (res) => {
        this.isSubmitting.set(false);
        this.submittedRequest.set(res.request);
      },
      error: (err) => {
        this.isSubmitting.set(false);
        this.errorMsg.set(err.error?.message || 'Failed to submit cashier request.');
      }
    });
  }

  goCheckStatus(email: string) {
    this.statusEmail = email;
    this.activeTab.set('STATUS');
    this.checkStatus();
  }

  checkStatus() {
    if (!this.statusEmail.trim()) return;
    this.isCheckingStatus.set(true);
    this.statusError.set('');
    this.statusResult.set(null);

    this.auth.checkRequestStatus(this.statusEmail.trim()).subscribe({
      next: (res) => {
        this.isCheckingStatus.set(false);
        this.statusResult.set(res);
      },
      error: (err) => {
        this.isCheckingStatus.set(false);
        this.statusError.set(err.error?.message || 'Could not check status.');
      }
    });
  }
}
