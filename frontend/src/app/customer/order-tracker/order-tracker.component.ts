import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { SessionStateService } from '../../core/services/session-state.service';
import { ApiService } from '../../core/services/api.service';
import { Order, OrderStatus } from '../../core/models/order.model';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { ItemDecisionModalComponent } from '../item-decision-modal/item-decision-modal.component';

@Component({
  selector: 'app-order-tracker',
  standalone: true,
  imports: [CommonModule, RouterModule, StatusBadgeComponent, ItemDecisionModalComponent],
  template: `
    <div class="tracker-container">
      <!-- Breadcrumb / Header -->
      <div class="tracker-header">
        <a [routerLink]="['/table', qrToken]" class="back-link">
          ← Back to Menu
        </a>
        <div class="header-title">
          <h1>Table {{ sessionState.currentTable()?.tableNumber }} Orders Tracker</h1>
          <span class="live-indicator"><span class="dot"></span> Live Real-time Sync</span>
        </div>
      </div>

      <!-- Real-time Item Decision Modal if Chef marked any item unavailable -->
      @if (sessionState.pendingUnavailableItem(); as pending) {
        <app-item-decision-modal
          [itemData]="pending"
          (resolved)="refreshOrders()"
        ></app-item-decision-modal>
      }

      <!-- Orders List -->
      @if (sessionState.isLoadingOrders()) {
        <div class="loading-box">
          <span class="spinner"></span> Loading orders...
        </div>
      } @else if (sessionState.sessionOrders().length === 0) {
        <div class="empty-orders-card">
          <span class="empty-icon">🍽️</span>
          <h3>No Orders Yet</h3>
          <p>Your table session is active. Browse our menu to submit your first order!</p>
          <a [routerLink]="['/table', qrToken]" class="btn-browse">
            Explore Menu
          </a>
        </div>
      } @else {
        <div class="orders-flow">
          @for (order of sessionState.sessionOrders(); track order._id) {
            <div class="order-card" [class.cancelled-card]="order.status === 'CANCELLED'">
              <div class="card-top">
                <div class="order-num-group">
                  <span class="order-num">#{{ order.orderNumber }}</span>
                  <span class="order-time">{{ order.submittedAt | date:'shortTime' }}</span>
                </div>
                <app-status-badge [status]="order.status"></app-status-badge>
              </div>

              <!-- Visual Status Stepper (if not cancelled) -->
              @if (order.status !== 'CANCELLED') {
                <div class="stepper-row">
                  <div class="step-node" [class.done]="isStepDone(order.status, 'SUBMITTED')">
                    <div class="node-circle">1</div>
                    <span class="node-label">Submitted</span>
                  </div>
                  <div class="step-line" [class.active-line]="isStepDone(order.status, 'ACCEPTED')"></div>
                  <div class="step-node" [class.done]="isStepDone(order.status, 'ACCEPTED')">
                    <div class="node-circle">2</div>
                    <span class="node-label">Accepted</span>
                  </div>
                  <div class="step-line" [class.active-line]="isStepDone(order.status, 'IN_PROGRESS')"></div>
                  <div class="step-node" [class.done]="isStepDone(order.status, 'IN_PROGRESS')">
                    <div class="node-circle">3</div>
                    <span class="node-label">Preparing</span>
                  </div>
                  <div class="step-line" [class.active-line]="isStepDone(order.status, 'READY')"></div>
                  <div class="step-node" [class.done]="isStepDone(order.status, 'READY')">
                    <div class="node-circle">4</div>
                    <span class="node-label">Ready</span>
                  </div>
                </div>
              }

              <!-- Items List -->
              <div class="order-items-list">
                @for (item of order.items; track item.itemId) {
                  <div class="item-line">
                    <div class="line-left">
                      <span class="item-qty">{{ item.quantity }}x</span>
                      <div class="item-text">
                        <span class="item-name" [class.removed-strike]="item.itemDecisionStatus === 'REMOVED_BY_CUSTOMER'">
                          {{ item.productName }}
                        </span>
                        @if (item.selectedVariation) {
                          <span class="item-detail">({{ item.selectedVariation.name }})</span>
                        }
                        @if (item.selectedAddOns && item.selectedAddOns.length > 0) {
                          <span class="item-detail">+{{ getAddOnsText(item) }}</span>
                        }
                        @if (item.removedIngredients && item.removedIngredients.length > 0) {
                          <span class="item-detail removed-note">No {{ item.removedIngredients.join(', ') }}</span>
                        }
                        @if (item.specialInstructions) {
                          <span class="item-detail note">"{{ item.specialInstructions }}"</span>
                        }
                        @if (item.itemDecisionStatus === 'UNAVAILABLE_AWAITING_DECISION') {
                          <span class="unavailable-tag">⚠️ Chef marked unavailable: awaiting your decision</span>
                        }
                      </div>
                    </div>
                    <span class="line-price">{{ item.unitPrice * item.quantity }} EGP</span>
                  </div>
                }
              </div>

              <!-- Card Bottom / Actions -->
              <div class="card-bottom">
                <div class="order-total-row">
                  <span>Order Total:</span>
                  <strong>{{ order.totalAmount }} EGP</strong>
                </div>

                <!-- Customer Modification & Cancellation Actions (Allowed strictly before IN_PROGRESS) -->
                @if (canCancelOrModify(order.status)) {
                  <div class="order-actions">
                    <button class="btn-cancel" (click)="cancelOrder(order._id)">
                      Cancel Order
                    </button>
                  </div>
                } @else if (order.status === 'IN_PROGRESS') {
                  <div class="prep-lock-note">
                    🔒 Kitchen is currently preparing your order. Changes locked.
                  </div>
                } @else if (order.status === 'READY') {
                  <div class="ready-note">
                    🎉 Order is freshly prepared & ready!
                  </div>
                }
              </div>
            </div>
          }
        </div>

        <!-- Session Bill Summary -->
        <div class="session-summary-box">
          <div class="summary-top">
            <h3>Table Session Summary</h3>
            <span class="session-badge">Dine-In Settlement</span>
          </div>
          <div class="summary-rows">
            <div class="sum-row">
              <span>Orders Placed:</span>
              <strong>{{ sessionState.sessionOrders().length }}</strong>
            </div>
            <div class="sum-row">
              <span>Ready Orders Total:</span>
              <strong class="total-highlight">{{ calculateReadyTotal() }} EGP</strong>
            </div>
            <p class="cashier-info">
              Payment is settled once at the Cashier counter when you finish dining.
            </p>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .tracker-container {
      max-width: 680px;
      margin: 0 auto;
      padding: 16px 16px 60px;
      margin-top: 100px;
    }

    .tracker-header {
      margin-bottom: 20px;
    }

    .back-link {
      display: inline-block;
      font-size: 0.85rem;
      font-weight: 700;
      color: var(--primary);
      text-decoration: none;
      margin-bottom: 8px;
    }

    .header-title {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
    }

    .header-title h1 {
      font-size: 1.35rem;
      font-weight: 800;
    }

    .live-indicator {
      display: flex;
      align-items: center;
      gap: 6px;
      font-size: 0.75rem;
      font-weight: 700;
      color: #059669;
      background: #ecfdf5;
      padding: 4px 10px;
      border-radius: var(--radius-full);
    }

    .dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: #10b981;
      animation: pulseHighlight 1.5s infinite;
    }

    .orders-flow {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .order-card {
      background: white;
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-lg);
      padding: 18px;
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .order-card.cancelled-card {
      opacity: 0.65;
      background: #fef2f2;
      border-color: #fecaca;
    }

    .card-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .order-num {
      font-family: var(--font-mono);
      font-weight: 800;
      font-size: 1.05rem;
      color: var(--text-primary);
      margin-right: 8px;
    }

    .order-time {
      font-size: 0.78rem;
      color: var(--text-muted);
    }

    /* Stepper */
    .stepper-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      padding: 10px 0;
      border-top: 1px solid var(--border-subtle);
      border-bottom: 1px solid var(--border-subtle);
    }

    .step-node {
      display: flex;
      flex-direction: column;
      align-items: center;
      gap: 4px;
    }

    .node-circle {
      width: 24px;
      height: 24px;
      border-radius: 50%;
      background: var(--bg-subtle);
      color: var(--text-muted);
      font-size: 0.72rem;
      font-weight: 800;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .node-label {
      font-size: 0.68rem;
      font-weight: 700;
      color: var(--text-muted);
      text-transform: uppercase;
    }

    .step-node.done .node-circle {
      background: var(--primary);
      color: white;
    }

    .step-node.done .node-label {
      color: var(--primary);
    }

    .step-line {
      flex: 1;
      height: 2px;
      background: var(--border-subtle);
      margin: 0 4px;
      margin-bottom: 16px;
    }

    .step-line.active-line {
      background: var(--primary);
    }

    .order-items-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .item-line {
      display: flex;
      justify-content: space-between;
      font-size: 0.9rem;
    }

    .line-left {
      display: flex;
      gap: 8px;
      align-items: flex-start;
    }

    .item-qty {
      font-weight: 700;
      color: var(--primary);
    }

    .item-name {
      font-weight: 600;
      color: var(--text-primary);
    }

    .removed-strike {
      text-decoration: line-through;
      color: var(--text-muted);
    }

    .item-detail {
      display: block;
      font-size: 0.76rem;
      color: var(--text-secondary);
    }

    .removed-note {
      color: #dc2626;
    }

    .unavailable-tag {
      display: block;
      color: #d97706;
      font-weight: 700;
      font-size: 0.78rem;
    }

    .line-price {
      font-weight: 700;
      color: var(--text-primary);
    }

    .card-bottom {
      border-top: 1px solid var(--border-subtle);
      padding-top: 10px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .order-total-row {
      display: flex;
      justify-content: space-between;
      font-size: 0.95rem;
    }

    .order-total-row strong {
      font-size: 1.05rem;
      color: var(--primary);
    }

    .order-actions {
      display: flex;
      gap: 10px;
    }

    .btn-cancel {
      padding: 6px 12px;
      border-radius: var(--radius-sm);
      font-size: 0.8rem;
      font-weight: 700;
      color: #dc2626;
      background: #fee2e2;
    }

    .prep-lock-note {
      font-size: 0.8rem;
      color: #b45309;
      background: #fef3c7;
      padding: 6px 10px;
      border-radius: var(--radius-sm);
      font-weight: 600;
    }

    .ready-note {
      font-size: 0.82rem;
      color: #065f46;
      background: #d1fae5;
      padding: 6px 10px;
      border-radius: var(--radius-sm);
      font-weight: 700;
    }

    .empty-orders-card {
      text-align: center;
      padding: 40px 20px;
      background: white;
      border-radius: var(--radius-lg);
      border: 1px dashed var(--border-strong);
    }

    .empty-icon {
      font-size: 2.8rem;
      display: block;
      margin-bottom: 8px;
    }

    .btn-browse {
      display: inline-block;
      margin-top: 14px;
      background: var(--primary);
      color: white;
      padding: 10px 18px;
      border-radius: var(--radius-md);
      font-weight: 700;
      text-decoration: none;
    }

    .session-summary-box {
      margin-top: 24px;
      background: #1e293b;
      color: white;
      border-radius: var(--radius-lg);
      padding: 20px;
      box-shadow: var(--shadow-md);
    }

    .summary-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 14px;
    }

    .session-badge {
      font-size: 0.72rem;
      font-weight: 700;
      text-transform: uppercase;
      background: #334155;
      padding: 4px 8px;
      border-radius: var(--radius-sm);
    }

    .summary-rows {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .sum-row {
      display: flex;
      justify-content: space-between;
      font-size: 0.95rem;
    }

    .total-highlight {
      color: #38bdf8;
      font-size: 1.25rem;
    }

    .cashier-info {
      margin-top: 10px;
      font-size: 0.78rem;
      color: #94a3b8;
    }
  `]
})
export class OrderTrackerComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private api = inject(ApiService);
  sessionState = inject(SessionStateService);

  qrToken = '';

  ngOnInit() {
    this.route.params.subscribe(params => {
      this.qrToken = params['qrToken'];
      if (!this.sessionState.currentSession() && this.qrToken) {
        this.api.resolveQrToken(this.qrToken).subscribe(res => {
          this.sessionState.initSession(res.table, res.session);
        });
      }
    });
  }

  refreshOrders() {
    const sess = this.sessionState.currentSession();
    if (sess) {
      this.sessionState.loadOrders(sess._id);
    }
  }

  isStepDone(currentStatus: OrderStatus, step: OrderStatus): boolean {
    const orderRanks: Record<OrderStatus, number> = {
      SUBMITTED: 1,
      ACCEPTED: 2,
      IN_PROGRESS: 3,
      READY: 4,
      CANCELLED: 0
    };
    return orderRanks[currentStatus] >= orderRanks[step];
  }

  canCancelOrModify(status: OrderStatus): boolean {
    return status === 'SUBMITTED' || status === 'ACCEPTED';
  }

  getAddOnsText(item: any): string {
    return item.selectedAddOns.map((a: any) => a.name).join(', ');
  }

  cancelOrder(orderId: string) {
    if (confirm('Are you sure you want to cancel this order?')) {
      this.api.cancelOrder(orderId, 'Cancelled by customer').subscribe({
        next: () => {
          this.refreshOrders();
        },
        error: (err) => {
          alert(err.error?.message || 'Could not cancel order');
        }
      });
    }
  }

  calculateReadyTotal(): number {
    const orders = this.sessionState.sessionOrders();
    const readySum = orders
      .filter(o => o.status === 'READY')
      .reduce((sum, o) => sum + o.totalAmount, 0);
    return Math.round(readySum * 100) / 100;
  }
}
