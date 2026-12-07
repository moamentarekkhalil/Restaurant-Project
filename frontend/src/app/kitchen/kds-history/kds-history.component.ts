import { Component, OnInit, Output, EventEmitter, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../core/services/api.service';
import { Order } from '../../core/models/order.model';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';

@Component({
  selector: 'app-kds-history',
  standalone: true,
  imports: [CommonModule, StatusBadgeComponent],
  template: `
    <div class="history-backdrop" (click)="close.emit()">
      <div class="history-modal animate-fade-in" (click)="$event.stopPropagation()">
        <div class="history-header">
          <div class="head-left">
            <h2>Kitchen History (Completed & Cancelled)</h2>
            <span class="count-pill">{{ historyOrders().length }} orders</span>
          </div>
          <button class="btn-close" (click)="close.emit()">✕</button>
        </div>

        <div class="history-content">
          @if (isLoading()) {
            <div class="loading-state">Loading kitchen history...</div>
          } @else if (historyOrders().length === 0) {
            <div class="empty-state">No completed or cancelled orders yet.</div>
          } @else {
            <div class="history-grid">
              @for (order of historyOrders(); track order._id) {
                <div class="history-card" [class.cancelled]="order.status === 'CANCELLED'">
                  <div class="card-head">
                    <span class="tbl">Table {{ order.tableNumber }}</span>
                    <span class="num">#{{ order.orderNumber }}</span>
                    <app-status-badge [status]="order.status"></app-status-badge>
                  </div>

                  <div class="items-summary">
                    @for (item of order.items; track item.itemId) {
                      <div class="item-line">
                        <span>{{ item.quantity }}x {{ item.productName }}</span>
                      </div>
                    }
                  </div>

                  <div class="card-footer">
                    <span>Submitted: {{ order.submittedAt | date:'shortTime' }}</span>
                    <strong>{{ order.totalAmount }} EGP</strong>
                  </div>
                </div>
              }
            </div>
          }
        </div>
      </div>
    </div>
  `,
  styles: [`
    .history-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.75);
      backdrop-filter: blur(4px);
      z-index: 140;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }

    .history-modal {
      background: #1e293b;
      color: #f8fafc;
      width: 100%;
      max-width: 800px;
      max-height: 85vh;
      border-radius: var(--radius-lg);
      border: 1px solid #334155;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      box-shadow: var(--shadow-xl);
    }

    .history-header {
      padding: 16px 20px;
      background: #0f172a;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid #334155;
    }

    .head-left {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .head-left h2 {
      font-size: 1.15rem;
      font-weight: 800;
    }

    .count-pill {
      background: #334155;
      padding: 3px 8px;
      border-radius: var(--radius-full);
      font-size: 0.75rem;
      font-weight: 700;
      color: #94a3b8;
    }

    .btn-close {
      color: #94a3b8;
      font-size: 1.2rem;
    }

    .history-content {
      padding: 20px;
      overflow-y: auto;
      flex: 1;
    }

    .history-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(220px, 1fr));
      gap: 14px;
    }

    .history-card {
      background: #0f172a;
      border: 1px solid #334155;
      border-radius: var(--radius-md);
      padding: 14px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .history-card.cancelled {
      border-color: #ef4444;
      opacity: 0.75;
    }

    .card-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .tbl {
      font-weight: 800;
      color: #f8fafc;
    }

    .num {
      font-family: var(--font-mono);
      font-size: 0.8rem;
      color: #94a3b8;
    }

    .items-summary {
      font-size: 0.82rem;
      color: #cbd5e1;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .card-footer {
      border-top: 1px solid #334155;
      padding-top: 8px;
      display: flex;
      justify-content: space-between;
      font-size: 0.78rem;
      color: #94a3b8;
    }
  `]
})
export class KdsHistoryComponent implements OnInit {
  @Output() close = new EventEmitter<void>();

  private api = inject(ApiService);
  historyOrders = signal<Order[]>([]);
  isLoading = signal<boolean>(true);

  ngOnInit() {
    this.api.getKitchenOrderHistory(30).subscribe({
      next: (orders) => {
        this.historyOrders.set(orders);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('History load failed:', err);
        this.isLoading.set(false);
      }
    });
  }
}
