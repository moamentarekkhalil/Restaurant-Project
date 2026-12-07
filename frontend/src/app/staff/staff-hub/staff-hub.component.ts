import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';

@Component({
  selector: 'app-staff-hub',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="staff-hub-container">
      <div class="hub-hero">
        <div class="lock-tag">🔒 RESTRICTED STAFF PORTAL</div>
        <h1>Restaurant Operations Hub</h1>
        <p class="hub-sub">
          Internal operations console for branch staff. These tools are isolated from customer dining views.
        </p>
      </div>

      <div class="portals-grid">
        <!-- 1. Kitchen KDS -->
        <a routerLink="/staff/kitchen" class="portal-card kds-theme">
          <div class="portal-badge">Chefs & Line Cooks</div>
          <div class="card-icon">👨‍🍳</div>
          <h3>Kitchen Display System (KDS)</h3>
          <p>
            Landscape touchscreen for line orders in arrival order (FIFO), ticket printing, and out-of-stock management.
          </p>
          <div class="portal-cta">Launch KDS Screen →</div>
        </a>

        <!-- 2. Cashier Console -->
        <a routerLink="/staff/cashier" class="portal-card cashier-theme">
          <div class="portal-badge">Cashier & Management</div>
          <div class="card-icon">🧾</div>
          <h3>Cashier & Bill Settlement</h3>
          <p>
            Live 4-table occupancy overview, invoice audit, Cash/Visa confirmation, and table release upon checkout.
          </p>
          <div class="portal-cta">Launch Cashier Interface →</div>
        </a>

        <!-- 3. Table QR Codes Generator -->
        <a routerLink="/staff/qr-codes" class="portal-card qr-theme">
          <div class="portal-badge">Physical Restaurant Setup</div>
          <div class="card-icon">📱</div>
          <h3>4 Table QR Code Stands</h3>
          <p>
            Generate, customize network IP, and print physical acrylic QR table stand cards for Tables 1 through 4.
          </p>
          <div class="portal-cta">Print Table QR Cards →</div>
        </a>
      </div>

      <div class="info-footer">
        <strong>Security & Isolation Notice:</strong> Customers scanning table QR codes are restricted to <code>/table/:qrToken</code> and have zero access or navigation links to Kitchen or Cashier operations.
      </div>
    </div>
  `,
  styles: [`
    .staff-hub-container {
      max-width: 1050px;
      margin: 0 auto;
      padding: 30px 16px 80px;
    }

    .hub-hero {
      background: linear-gradient(135deg, #0f172a 0%, #1e293b 100%);
      color: white;
      padding: 36px 24px;
      border-radius: var(--radius-lg);
      margin-bottom: 32px;
      box-shadow: var(--shadow-md);
      text-align: center;
    }

    .lock-tag {
      display: inline-block;
      font-size: 0.72rem;
      font-weight: 800;
      letter-spacing: 0.1em;
      background: rgba(239, 68, 68, 0.2);
      color: #fca5a5;
      padding: 4px 12px;
      border-radius: var(--radius-full);
      margin-bottom: 12px;
    }

    .hub-hero h1 {
      font-size: 1.85rem;
      font-weight: 900;
      margin-bottom: 8px;
    }

    .hub-sub {
      font-size: 0.95rem;
      color: #94a3b8;
      max-width: 600px;
      margin: 0 auto;
    }

    .portals-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(290px, 1fr));
      gap: 20px;
      margin-bottom: 36px;
    }

    .portal-card {
      background: white;
      border: 2px solid var(--border-subtle);
      border-radius: var(--radius-lg);
      padding: 24px;
      text-decoration: none;
      color: inherit;
      display: flex;
      flex-direction: column;
      gap: 12px;
      transition: all 0.2s ease;
      position: relative;
    }

    .portal-card:hover {
      transform: translateY(-4px);
      box-shadow: var(--shadow-xl);
    }

    .kds-theme:hover {
      border-color: #38bdf8;
    }

    .cashier-theme:hover {
      border-color: #10b981;
    }

    .qr-theme:hover {
      border-color: #f59e0b;
    }

    .portal-badge {
      font-size: 0.72rem;
      font-weight: 800;
      text-transform: uppercase;
      color: var(--text-muted);
      letter-spacing: 0.05em;
    }

    .card-icon {
      font-size: 2.4rem;
    }

    .portal-card h3 {
      font-size: 1.2rem;
      font-weight: 800;
      color: var(--text-primary);
    }

    .portal-card p {
      font-size: 0.88rem;
      color: var(--text-secondary);
      line-height: 1.45;
      flex: 1;
    }

    .portal-cta {
      margin-top: 10px;
      font-weight: 800;
      font-size: 0.9rem;
      color: var(--primary);
    }

    .info-footer {
      background: #f1f5f9;
      border-radius: var(--radius-md);
      padding: 14px 20px;
      font-size: 0.82rem;
      color: #475569;
      line-height: 1.5;
    }

    .info-footer code {
      background: #e2e8f0;
      padding: 2px 6px;
      border-radius: 4px;
      font-family: var(--font-mono);
    }
  `]
})
export class StaffHubComponent {}
