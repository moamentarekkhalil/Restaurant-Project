import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AdminAuthService } from '../../core/services/admin-auth.service';

@Component({
  selector: 'app-admin-request-access',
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
          <div class="portal-pill"> New Admin Registration Request</div>
        </div>

        <!-- Mode Switch Tabs -->
        <div class="mode-tabs">
          <button
            type="button"
            class="tab-btn"
            [class.active]="activeTab() === 'REQUEST'"
            (click)="activeTab.set('REQUEST')"
          >
             Request Access
          </button>
          <button
            type="button"
            class="tab-btn"
            [class.active]="activeTab() === 'STATUS'"
            (click)="activeTab.set('STATUS')"
          >
            Check Status
          </button>
        </div>

        @if (activeTab() === 'REQUEST') {
          @if (submittedRequest()) {
            <!-- Success Confirmation State -->
            <div class="success-panel">
              <h3>Your Request Sent Successfully</h3>
              <p class="success-sub">Access Request Sent to Primary Admin</p>
              <div class="request-summary">
                <div><strong>Name:</strong> {{ submittedRequest().name }}</div>
                <div><strong>Email:</strong> {{ submittedRequest().email }}</div>
                <div>
                  <strong>Status:</strong>
                  <span class="status-pill pending">PENDING APPROVAL</span>
                </div>
              </div>
              <p class="info-note">
                Waiting for approval from the Primary Admin via email. Once approved, you can log in directly.
              </p>
              <div class="success-actions">
                <button
                  type="button"
                  class="btn-secondary-outline"
                  (click)="goCheckStatus(submittedRequest().email)"
                >
                   Check My Status Now
                </button>
                <a routerLink="/admin/login" class="btn-primary-auth">
                   Go to Admin Login
                </a>
              </div>
            </div>
          } @else {
            <div class="form-intro">
              Enter your details and email address to send an access request to the <strong>Primary Admin</strong> for approval.
            </div>

            @if (errorMsg()) {
              <div class="alert-error">⚠️ {{ errorMsg() }}</div>
            }

            <form (ngSubmit)="submitRequest()" class="auth-form">
              <div class="form-group">
                <label>Full Name*</label>
                <input
                  type="text"
                  name="name"
                  [(ngModel)]="form.name"
                  placeholder="e.g. Ahmed Hassan"
                  class="form-input"
                  required
                />
              </div>

              <div class="form-group">
                <label>Email Address*</label>
                <input
                  type="email"
                  name="email"
                  [(ngModel)]="form.email"
                  placeholder="name@robobite.com"
                  class="form-input"
                  required
                />
              </div>

              <div class="form-row-2">
                <div class="form-group">
                  <label>Password*</label>
                  <input
                    type="password"
                    name="password"
                    [(ngModel)]="form.password"
                    placeholder="Min 6 chars"
                    class="form-input"
                    required
                  />
                </div>
                <div class="form-group">
                  <label>Confirm Password *</label>
                  <input
                    type="password"
                    name="confirmPassword"
                    [(ngModel)]="form.confirmPassword"
                    placeholder="Repeat password"
                    class="form-input"
                    required
                  />
                </div>
              </div>

              <div class="form-group">
                <label>Role / Reason Note</label>
                <input
                  type="text"
                  name="note"
                  [(ngModel)]="form.note"
                  placeholder="e.g. Shift Manager / Inventory Supervisor"
                  class="form-input"
                />
              </div>

              <button
                type="submit"
                class="btn-submit-request"
                [disabled]="isSubmitting()"
              >
                {{ isSubmitting() ? 'Sending Request...' : 'Send Request to Primary Admin' }}
              </button>
            </form>
          }
        } @else {
          <!-- Check Request Status Tab -->
          <div class="status-check-box">
            <p class="form-intro">
              Enter your email address to check whether the Primary Admin has approved your request.
            </p>
            <form (ngSubmit)="checkStatus()" class="status-search-form">
              <input
                type="email"
                name="statusEmail"
                [(ngModel)]="statusEmail"
                placeholder="Enter your email..."
                class="form-input"
                required
              />
              <button
                type="submit"
                class="btn-check-status"
                [disabled]="isCheckingStatus() || !statusEmail.trim()"
              >
                {{ isCheckingStatus() ? '...' : 'Check' }}
              </button>
            </form>

            @if (statusError()) {
              <div class="alert-error" style="margin-top: 12px;"> {{ statusError() }}</div>
            }

            @if (statusResult(); as res) {
              <div class="status-result-card">
                @if (!res.found) {
                  <div class="status-msg"> No request found for this email. Submit a new request first.</div>
                } @else {
                  <div class="res-header">
                    <strong>{{ res.name }}</strong>
                    <span
                      class="status-pill"
                      [class.pending]="res.status === 'PENDING'"
                      [class.approved]="res.status === 'APPROVED'"
                      [class.rejected]="res.status === 'REJECTED'"
                    >
                      {{ res.status }}
                    </span>
                  </div>
                  <div class="res-email">{{ res.email }}</div>

                  @if (res.status === 'APPROVED') {
                    <p class="res-note approved-txt"> Your account has been approved! You can now log in.</p>
                    <a routerLink="/admin/login" class="btn-primary-auth" style="margin-top: 10px; display: block; text-align: center; text-decoration: none;">
                       Login Now
                    </a>
                  } @else if (res.status === 'PENDING') {
                    <p class="res-note pending-txt"> Your request is still waiting for approval from the Primary Admin.</p>
                  } @else {
                    <p class="res-note rejected-txt"> Your request was rejected. You can submit a new request from the Request Access tab.</p>
                  }
                }
              </div>
            }
          </div>
        }

        <div class="auth-footer-links">
          <a routerLink="/admin/login">← Back to Admin Login</a>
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
      max-width: 490px;
      background: #ffffff;
      border-radius: 20px;
      padding: 30px 26px;
      box-shadow: 0 25px 50px -12px rgba(0, 0, 0, 0.45);
    }

    .auth-brand {
      text-align: center;
      margin-bottom: 18px;
    }

    .auth-logo {
      width: 74px;
      height: 74px;
      border-radius: 50%;
      object-fit: cover;
      border: 3px solid #f59e0b;
      margin: 0 auto 8px;
      display: block;
    }

    .brand-name {
      font-size: 1.55rem;
      font-weight: 900;
      color: #0f172a;
      margin: 0;
    }

    .brand-slogan {
      font-size: 0.82rem;
      font-weight: 700;
      color: #ea580c;
    }

    .portal-pill {
      display: inline-block;
      margin-top: 8px;
      background: #fff7ed;
      color: #9a3412;
      border: 1px solid #fed7aa;
      font-size: 0.74rem;
      font-weight: 800;
      padding: 4px 12px;
      border-radius: 999px;
    }

    .mode-tabs {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 8px;
      background: #f1f5f9;
      padding: 5px;
      border-radius: 12px;
      margin-bottom: 18px;
    }

    .tab-btn {
      border: none;
      background: transparent;
      padding: 9px 10px;
      border-radius: 8px;
      font-size: 0.8rem;
      font-weight: 700;
      color: #64748b;
      cursor: pointer;
      transition: all 0.15s;
    }

    .tab-btn.active {
      background: #ffffff;
      color: #0f172a;
      box-shadow: 0 2px 6px rgba(0, 0, 0, 0.08);
    }

    .form-intro {
      font-size: 0.85rem;
      color: #475569;
      background: #f8fafc;
      border-left: 3px solid #f59e0b;
      padding: 10px 12px;
      border-radius: 8px;
      margin-bottom: 16px;
      line-height: 1.5;
    }

    .alert-error {
      background: #fef2f2;
      border: 1px solid #fecaca;
      color: #991b1b;
      padding: 10px 12px;
      border-radius: 10px;
      font-size: 0.85rem;
      font-weight: 600;
      margin-bottom: 14px;
    }

    .auth-form {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .form-row-2 {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }

    @media (max-width: 480px) {
      .form-row-2 { grid-template-columns: 1fr; }
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 5px;
    }

    .form-group label {
      font-size: 0.82rem;
      font-weight: 700;
      color: #334155;
    }

    .form-input {
      width: 100%;
      padding: 10px 12px;
      border: 1.5px solid #cbd5e1;
      border-radius: 10px;
      font-size: 0.92rem;
      color: #0f172a;
      background: #f8fafc;
      box-sizing: border-box;
    }

    .form-input:focus {
      outline: none;
      border-color: #f59e0b;
      background: #ffffff;
    }

    .btn-submit-request {
      background: linear-gradient(135deg, #ea580c 0%, #c2410c 100%);
      color: #ffffff;
      border: none;
      padding: 12px 16px;
      border-radius: 10px;
      font-size: 0.94rem;
      font-weight: 800;
      cursor: pointer;
      margin-top: 4px;
    }

    .btn-submit-request:disabled {
      opacity: 0.55;
      cursor: not-allowed;
    }

    .success-panel {
      text-align: center;
      padding: 10px 4px;
    }

    .success-icon {
      font-size: 2.6rem;
      margin-bottom: 6px;
    }

    .success-panel h3 {
      margin: 0 0 4px;
      color: #0f172a;
      font-size: 1.2rem;
      font-weight: 800;
    }

    .success-sub {
      margin: 0 0 14px;
      color: #64748b;
      font-size: 0.84rem;
      font-weight: 600;
    }

    .request-summary {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 12px 14px;
      text-align: left;
      font-size: 0.86rem;
      display: flex;
      flex-direction: column;
      gap: 6px;
      margin-bottom: 12px;
    }

    .status-pill {
      display: inline-block;
      padding: 3px 10px;
      border-radius: 999px;
      font-size: 0.72rem;
      font-weight: 800;
      margin-left: 6px;
    }

    .status-pill.pending { background: #fef3c7; color: #92400e; }
    .status-pill.approved { background: #dcfce7; color: #166534; }
    .status-pill.rejected { background: #fee2e2; color: #991b1b; }

    .info-note {
      font-size: 0.84rem;
      color: #475569;
      line-height: 1.5;
      margin-bottom: 16px;
    }

    .success-actions {
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .btn-primary-auth {
      background: #0f172a;
      color: #ffffff;
      text-decoration: none;
      padding: 11px 16px;
      border-radius: 10px;
      font-size: 0.9rem;
      font-weight: 800;
    }

    .btn-secondary-outline {
      background: #ffffff;
      color: #0f172a;
      border: 1.5px solid #cbd5e1;
      padding: 10px 16px;
      border-radius: 10px;
      font-size: 0.88rem;
      font-weight: 700;
      cursor: pointer;
    }

    .status-search-form {
      display: flex;
      gap: 8px;
    }

    .btn-check-status {
      background: #0f172a;
      color: white;
      border: none;
      padding: 0 18px;
      border-radius: 10px;
      font-weight: 800;
      cursor: pointer;
    }

    .status-result-card {
      margin-top: 16px;
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 12px;
      padding: 14px;
    }

    .res-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 4px;
    }

    .res-email {
      font-size: 0.82rem;
      color: #64748b;
      margin-bottom: 8px;
    }

    .res-note {
      margin: 6px 0 0;
      font-size: 0.85rem;
      font-weight: 700;
    }

    .approved-txt { color: #166534; }
    .pending-txt { color: #92400e; }
    .rejected-txt { color: #991b1b; }

    .auth-footer-links {
      margin-top: 20px;
      padding-top: 14px;
      border-top: 1px solid #e2e8f0;
      text-align: center;
    }

    .auth-footer-links a {
      color: #0f172a;
      font-size: 0.85rem;
      font-weight: 700;
      text-decoration: none;
    }

    .auth-footer-links a:hover {
      color: #ea580c;
    }
  `]
})
export class AdminRequestAccessComponent {
  private auth = inject(AdminAuthService);

  activeTab = signal<'REQUEST' | 'STATUS'>('REQUEST');
  isSubmitting = signal(false);
  errorMsg = signal('');
  submittedRequest = signal<any | null>(null);

  form = {
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    note: ''
  };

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
      this.errorMsg.set('The passwords do not match.');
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
        this.errorMsg.set(err.error?.message || 'Failed to submit access request.');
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
