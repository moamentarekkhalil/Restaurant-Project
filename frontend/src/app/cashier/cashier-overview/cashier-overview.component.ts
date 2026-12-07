import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../core/services/api.service';
import { SocketService } from '../../core/services/socket.service';
import { CashierAuthService } from '../../core/services/cashier-auth.service';
import { TableOverviewItem } from '../../core/models/table.model';
import { SessionDetailsResponse } from '../../core/models/session.model';
import { CashierSessionModalComponent } from '../cashier-session-modal/cashier-session-modal.component';

@Component({
  selector: 'app-cashier-overview',
  standalone: true,
  imports: [CommonModule, CashierSessionModalComponent],
  template: `
    <div class="cashier-container">
      <div class="cashier-header">
        <div>
          <h1>Cashier Management Interface</h1>
          <p class="sub-text">Monitor 4 dine-in tables, inspect active orders, verify invoices, and confirm payments.</p>
        </div>
        <div style="display: flex; align-items: center; gap: 10px; flex-wrap: wrap;">
          @if (cashierAuth.currentCashier(); as cashier) {
            <span class="cashier-user-pill">💳 {{ cashier.name }}</span>
          }
          <button class="btn-refresh" (click)="loadOverview()">
            🔄 Refresh Tables
          </button>
          <button class="btn-logout-cashier" (click)="cashierAuth.logout()">
             Logout
          </button>
        </div>
      </div>

      <!-- Tables Grid (4 Dine-In Tables) -->
      @if (isLoading()) {
        <div class="loading-state">
          <span class="spinner"></span> Loading restaurant tables...
        </div>
      } @else {
        <div class="tables-grid">
          @for (table of tables(); track table.tableId) {
            <div
              class="table-card"
              [class.occupied]="table.isOccupied"
              [class.available]="!table.isOccupied"
              (click)="selectTable(table)"
            >
              <div class="card-head">
                <div class="table-identifier">
                  <span class="tbl-label">TABLE</span>
                  <span class="tbl-num">{{ table.tableNumber }}</span>
                </div>
                <span class="status-pill" [class.occ-pill]="table.isOccupied">
                  {{ table.isOccupied ? 'Occupied' : 'Available' }}
                </span>
              </div>

              <div class="card-body">
                @if (table.isOccupied) {
                  <div class="metric-row">
                    <span>Total Orders:</span>
                    <strong>{{ table.ordersCount }}</strong>
                  </div>
                  <div class="metric-row">
                    <span>In-Progress Orders:</span>
                    <strong [class.has-pending]="table.nonFinalOrdersCount > 0">
                      {{ table.nonFinalOrdersCount }}
                    </strong>
                  </div>
                  <div class="metric-row session-total-row">
                    <span>Settled Total:</span>
                    <strong class="total-amount">{{ table.sessionTotal }} EGP</strong>
                  </div>
                  <div class="metric-row">
                    <span>Payment Status:</span>
                    <span class="pay-status" [class.paid]="table.paymentStatus === 'PAID'">
                      {{ table.paymentStatus }}
                    </span>
                  </div>
                } @else {
                  <div class="clean-table-state">
                    <span class="clean-icon"></span>
                    <span style="margin-top: 35px;">Ready for next guests</span>
                  </div>
                }
              </div>

              <div class="card-foot">
                @if (table.isOccupied) {
                  <button class="btn-inspect">
                    Inspect & Settle Bill →
                  </button>
                } @else {
                  <span class="table-free-tag">No Active Session</span>
                }
              </div>
            </div>
          }
        </div>
      }

      <!-- Detailed Session Settlement Modal -->
      @if (selectedSessionDetails()) {
        <app-cashier-session-modal
          [details]="selectedSessionDetails()!"
          (close)="selectedSessionDetails.set(null)"
          (paymentCompleted)="onPaymentCompleted()"
        ></app-cashier-session-modal>
      }
    </div>
  `,
  styles: [`
    .cashier-container {
      max-width: 1100px;
      margin: 0 auto;
      padding: 24px 16px 60px;
    }

    .cashier-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 24px;
      flex-wrap: wrap;
      gap: 12px;
    }

    .cashier-header h1 {
      font-size: 1.5rem;
      font-weight: 800;
    }

    .sub-text {
      font-size: 0.88rem;
      color: var(--text-muted);
      margin-top: 2px;
    }

    .btn-refresh {
      background: white;
      border: 1px solid var(--border-subtle);
      padding: 8px 14px;
      border-radius: var(--radius-md);
      font-weight: 700;
      font-size: 0.85rem;
    }

    .cashier-user-pill {
      background: #d1fae5;
      color: #065f46;
      padding: 6px 12px;
      border-radius: 999px;
      font-size: 0.8rem;
      font-weight: 800;
    }

    .btn-logout-cashier {
      background: #fee2e2;
      color: #991b1b;
      border: 1px solid #fecaca;
      padding: 8px 14px;
      border-radius: var(--radius-md);
      font-weight: 800;
      font-size: 0.85rem;
      cursor: pointer;
    }

    .tables-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 18px;
    }

    .table-card {
      background: white;
      border: 2px solid var(--border-subtle);
      border-radius: var(--radius-lg);
      overflow: hidden;
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .table-card:hover {
      transform: translateY(-2px);
      box-shadow: var(--shadow-md);
    }

    .table-card.occupied {
      border-color: #f59e0b;
      background: #fffdfb;
    }

    .table-card.available {
      border-color: #10b981;
    }

    .card-head {
      padding: 14px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      background: var(--bg-subtle);
      border-bottom: 1px solid var(--border-subtle);
    }

    .table-identifier {
      display: flex;
      align-items: baseline;
      gap: 6px;
    }

    .tbl-label {
      font-size: 0.72rem;
      font-weight: 700;
      color: var(--text-muted);
    }

    .tbl-num {
      font-size: 1.5rem;
      font-weight: 900;
      color: var(--text-primary);
    }

    .status-pill {
      font-size: 0.72rem;
      font-weight: 800;
      text-transform: uppercase;
      padding: 3px 8px;
      border-radius: var(--radius-full);
      background: #ecfdf5;
      color: #059669;
    }

    .status-pill.occ-pill {
      background: #fef3c7;
      color: #b45309;
    }

    .card-body {
      padding: 16px;
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .metric-row {
      display: flex;
      justify-content: space-between;
      font-size: 0.88rem;
      color: var(--text-secondary);
    }

    .session-total-row {
      border-top: 1px dashed var(--border-subtle);
      padding-top: 8px;
      margin-top: 4px;
    }

    .total-amount {
      font-size: 1.15rem;
      color: var(--primary);
      font-weight: 800;
    }

    .has-pending {
      color: #d97706;
    }

    .pay-status {
      font-weight: 700;
      font-size: 0.8rem;
    }

    .pay-status.paid {
      color: #059669;
    }

    .clean-table-state {
      text-align: center;
      padding: 24px 0;
      color: var(--text-muted);
      font-size: 0.85rem;
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 6px;
    }

    .clean-icon {
      font-size: 1.8rem;
    }

    .card-foot {
      padding: 12px 16px;
      background: var(--bg-subtle);
      border-top: 1px solid var(--border-subtle);
    }

    .btn-inspect {
      width: 100%;
      background: var(--primary);
      color: white;
      padding: 8px 12px;
      border-radius: var(--radius-md);
      font-weight: 700;
      font-size: 0.85rem;
    }

    .table-free-tag {
      font-size: 0.78rem;
      color: var(--text-muted);
      display: block;
      text-align: center;
    }
  `]
})
export class CashierOverviewComponent implements OnInit {
  private api = inject(ApiService);
  private socket = inject(SocketService);
  cashierAuth = inject(CashierAuthService);

  tables = signal<TableOverviewItem[]>([]);
  isLoading = signal<boolean>(true);
  selectedSessionDetails = signal<SessionDetailsResponse | null>(null);

  ngOnInit() {
    this.socket.joinCashier();
    this.loadOverview();
    this.setupSocketListeners();
  }

  loadOverview() {
    this.isLoading.set(true);
    this.api.getCashierTablesOverview().subscribe({
      next: (data) => {
        this.tables.set(data);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Failed to load cashier tables overview:', err);
        this.isLoading.set(false);
      }
    });
  }

  private setupSocketListeners() {
    this.socket.onNewOrder$.subscribe(() => this.loadOverview());
    this.socket.onOrderStatusUpdated$.subscribe(() => this.loadOverview());
    this.socket.onOrderModified$.subscribe(() => this.loadOverview());
    this.socket.onOrderCancelled$.subscribe(() => this.loadOverview());
    this.socket.onSessionUpdated$.subscribe(() => this.loadOverview());
    this.socket.onPaymentCompleted$.subscribe(() => this.loadOverview());
  }

  selectTable(table: TableOverviewItem) {
    if (!table.isOccupied || !table.activeSessionId) {
      alert(`Table ${table.tableNumber} is currently available with no active session.`);
      return;
    }

    this.api.getCashierSessionDetails(table.activeSessionId).subscribe({
      next: (details) => {
        this.selectedSessionDetails.set(details);
      },
      error: (err) => {
        alert(err.error?.message || 'Could not load session details');
      }
    });
  }

  onPaymentCompleted() {
    this.selectedSessionDetails.set(null);
    this.loadOverview();
  }
}
