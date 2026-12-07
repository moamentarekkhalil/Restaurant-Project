import { Component, Input, Output, EventEmitter, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { SessionDetailsResponse } from '../../core/models/session.model';
import { StatusBadgeComponent } from '../../shared/components/status-badge/status-badge.component';
import { CashierInvoiceComponent } from '../cashier-invoice/cashier-invoice.component';

@Component({
  selector: 'app-cashier-session-modal',
  standalone: true,
  imports: [CommonModule, FormsModule, StatusBadgeComponent, CashierInvoiceComponent],
  template: `
    <div class="modal-backdrop" (click)="close.emit()">
      <div class="modal-panel animate-fade-in" (click)="$event.stopPropagation()">
        <!-- Header -->
        <div class="modal-header">
          <div class="head-info">
            <span class="table-badge">Table {{ details.table.tableNumber }}</span>
            <h2>Session Settlement & Checkout</h2>
          </div>
          <button class="btn-close" (click)="close.emit()">✕</button>
        </div>

        <div class="modal-body">
          <!-- Left Column: Orders in this Session -->
          <div class="orders-column">
            <div class="column-title">
              <h3>Orders in Session ({{ details.orders.length }})</h3>
              <span class="sub-info">Only READY orders contribute to final bill</span>
            </div>

            <div class="orders-list">
              @for (order of details.orders; track order._id) {
                <div class="order-box" [class.ready-box]="order.status === 'READY'" [class.cancelled-box]="order.status === 'CANCELLED'">
                  <div class="order-header-row">
                    <span class="ord-num">#{{ order.orderNumber }}</span>
                    <app-status-badge [status]="order.status"></app-status-badge>
                  </div>

                  <div class="items-mini-list">
                    @for (item of order.items; track item.itemId) {
                      <div class="item-mini-row">
                        <span>{{ item.quantity }}x {{ item.productName }}</span>
                        <span class="price-span">{{ item.unitPrice * item.quantity }} EGP</span>
                      </div>
                      @if (item.itemDecisionStatus === 'UNAVAILABLE_AWAITING_DECISION') {
                        <div class="unresolved-warning">
                          ⚠️ Unresolved unavailable item decision!
                        </div>
                      }
                    }
                  </div>

                  <div class="order-footer-row">
                    <span>Order Subtotal:</span>
                    <strong>{{ order.totalAmount }} EGP</strong>
                  </div>
                </div>
              }
            </div>
          </div>

          <!-- Right Column: Final Invoice & Payment Action -->
          <div class="checkout-column">
            <!-- Printable / Visual Invoice Component -->
            <app-cashier-invoice [details]="details"></app-cashier-invoice>

            <!-- Blocker Alerts if Session Cannot Close Yet -->
            @if (!details.canCheckout) {
              <div class="blocker-box">
                <div class="blocker-title">⚠️ Cannot Settle Payment Yet</div>
                <ul class="blocker-list">
                  @for (reason of details.blockerReasons; track reason) {
                    <li>{{ reason }}</li>
                  }
                </ul>
                <div class="blocker-hint">
                  Ensure all orders are finished in kitchen (marked READY or CANCELLED) and no items are awaiting customer decision.
                </div>
              </div>
            } @else {
              <!-- Payment Form -->
              <div class="payment-form">
                <label class="form-label">Select Payment Method:</label>
                <div class="method-selector">
                  <button
                    type="button"
                    class="btn-method"
                    [class.selected]="selectedMethod === 'CASH'"
                    (click)="selectedMethod = 'CASH'"
                  >
                    💵 Cash
                  </button>
                  <button
                    type="button"
                    class="btn-method"
                    [class.selected]="selectedMethod === 'VISA'"
                    (click)="selectedMethod = 'VISA'"
                  >
                    💳 Visa (POS)
                  </button>
                </div>

                @if (selectedMethod === 'VISA') {
                  <div class="visa-note-input">
                    <label class="sub-label">POS Terminal Approval / Note:</label>
                    <input
                      type="text"
                      class="text-input"
                      [(ngModel)]="cashierNote"
                      placeholder="E.g., Approval Ref #84920"
                    />
                  </div>
                }

                <button
                  class="btn-confirm-pay"
                  [disabled]="isProcessing()"
                  (click)="confirmPayment()"
                >
                  @if (isProcessing()) {
                    <span class="spinner"></span> Confirming Settlement...
                  } @else {
                    Confirm Payment & Free Table ({{ details.invoiceTotal }} EGP)
                  }
                </button>
              </div>
            }
          </div>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.7);
      backdrop-filter: blur(4px);
      z-index: 120;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 20px;
    }

    .modal-panel {
      background: #f8fafc;
      width: 100%;
      max-width: 960px;
      max-height: 90vh;
      border-radius: var(--radius-lg);
      display: flex;
      flex-direction: column;
      overflow: hidden;
      box-shadow: var(--shadow-xl);
    }

    .modal-header {
      background: white;
      padding: 16px 24px;
      border-bottom: 1px solid var(--border-subtle);
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .head-info {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .table-badge {
      background: var(--primary);
      color: white;
      padding: 4px 10px;
      border-radius: var(--radius-full);
      font-size: 0.85rem;
      font-weight: 800;
    }

    .head-info h2 {
      font-size: 1.25rem;
      font-weight: 800;
    }

    .btn-close {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: var(--bg-subtle);
      font-size: 1.1rem;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .modal-body {
      padding: 20px 24px;
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 20px;
      overflow-y: auto;
      flex: 1;
    }

    @media (max-width: 768px) {
      .modal-body {
        grid-template-columns: 1fr;
      }
    }

    .orders-column {
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .column-title h3 {
      font-size: 1.05rem;
      font-weight: 800;
    }

    .sub-info {
      font-size: 0.78rem;
      color: var(--text-muted);
    }

    .orders-list {
      display: flex;
      flex-direction: column;
      gap: 10px;
      overflow-y: auto;
      max-height: 500px;
    }

    .order-box {
      background: white;
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-md);
      padding: 12px;
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .order-box.ready-box {
      border-left: 4px solid #10b981;
    }

    .order-box.cancelled-box {
      border-left: 4px solid #ef4444;
      opacity: 0.6;
    }

    .order-header-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .ord-num {
      font-family: var(--font-mono);
      font-weight: 800;
      font-size: 0.95rem;
    }

    .items-mini-list {
      display: flex;
      flex-direction: column;
      gap: 4px;
      font-size: 0.85rem;
      color: var(--text-secondary);
    }

    .item-mini-row {
      display: flex;
      justify-content: space-between;
    }

    .price-span {
      font-weight: 700;
    }

    .unresolved-warning {
      background: #fef3c7;
      color: #b45309;
      font-size: 0.78rem;
      font-weight: 700;
      padding: 4px 8px;
      border-radius: var(--radius-sm);
    }

    .order-footer-row {
      border-top: 1px solid var(--border-subtle);
      padding-top: 6px;
      display: flex;
      justify-content: space-between;
      font-size: 0.88rem;
    }

    .checkout-column {
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .blocker-box {
      background: #fffbeb;
      border: 1px solid #fde68a;
      border-radius: var(--radius-md);
      padding: 14px;
      color: #92400e;
    }

    .blocker-title {
      font-weight: 800;
      font-size: 0.95rem;
      margin-bottom: 6px;
    }

    .blocker-list {
      padding-left: 18px;
      font-size: 0.85rem;
      line-height: 1.4;
    }

    .blocker-hint {
      margin-top: 8px;
      font-size: 0.78rem;
      font-style: italic;
    }

    .payment-form {
      background: white;
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-md);
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .form-label {
      font-weight: 700;
      font-size: 0.9rem;
    }

    .method-selector {
      display: grid;
      grid-template-columns: 1fr 1fr;
      gap: 10px;
    }

    .btn-method {
      padding: 12px;
      border: 2px solid var(--border-subtle);
      border-radius: var(--radius-md);
      font-weight: 800;
      font-size: 0.95rem;
      background: var(--bg-subtle);
      color: var(--text-primary);
    }

    .btn-method.selected {
      border-color: var(--primary);
      background: var(--primary-light);
      color: var(--primary-dark);
    }

    .visa-note-input {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .sub-label {
      font-size: 0.8rem;
      font-weight: 600;
      color: var(--text-secondary);
    }

    .text-input {
      padding: 8px 12px;
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-sm);
      outline: none;
    }

    .text-input:focus {
      border-color: var(--primary);
    }

    .btn-confirm-pay {
      background: #059669;
      color: white;
      padding: 14px;
      border-radius: var(--radius-md);
      font-weight: 800;
      font-size: 1rem;
      margin-top: 6px;
      transition: background 0.15s ease;
    }

    .btn-confirm-pay:hover {
      background: #047857;
    }
  `]
})
export class CashierSessionModalComponent {
  @Input({ required: true }) details!: SessionDetailsResponse;
  @Output() close = new EventEmitter<void>();
  @Output() paymentCompleted = new EventEmitter<void>();

  private api = inject(ApiService);

  selectedMethod: 'CASH' | 'VISA' = 'CASH';
  cashierNote = '';
  isProcessing = signal<boolean>(false);

  confirmPayment() {
    this.isProcessing.set(true);
    this.api
      .confirmCashierPayment(
        this.details.session._id,
        this.selectedMethod,
        this.cashierNote.trim()
      )
      .subscribe({
        next: () => {
          this.isProcessing.set(false);
          this.paymentCompleted.emit();
          this.close.emit();
        },
        error: (err) => {
          this.isProcessing.set(false);
          alert(err.error?.message || 'Payment confirmation failed');
        }
      });
  }
}
