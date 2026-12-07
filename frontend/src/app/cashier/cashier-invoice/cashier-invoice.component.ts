import { Component, Input, Output, EventEmitter } from '@angular/core';
import { CommonModule } from '@angular/common';
import { SessionDetailsResponse } from '../../core/models/session.model';

@Component({
  selector: 'app-cashier-invoice',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="invoice-container">
      <div class="invoice-head">
        <h2>RoboBite RESTAURANT</h2>
        <div class="sub-head">Good Food - Smart Service</div>
        <div class="meta-line">Table: #{{ details.table.tableNumber }} | Session: {{ details.session._id.slice(-6) }}</div>
        <div class="meta-line">Time: {{ details.session.startedAt | date:'medium' }}</div>
      </div>

      <div class="divider">================================</div>

      <!-- Eligible Ready Orders (Only READY orders contribute to invoice) -->
      <div class="ready-orders-section">
        <div class="sec-title">SETTLED ORDERS (READY)</div>
        @for (order of readyOrders; track order._id) {
          <div class="order-block">
            <div class="order-head">
              <strong>Order #{{ order.orderNumber }}</strong>
              <span>{{ order.totalAmount }} EGP</span>
            </div>
            @for (item of order.items; track item.itemId) {
              @if (item.itemDecisionStatus !== 'REMOVED_BY_CUSTOMER') {
                <div class="item-line">
                  <span>{{ item.quantity }}x {{ item.productName }}</span>
                  <span>{{ item.unitPrice * item.quantity }} EGP</span>
                </div>
              }
            }
          </div>
        }
      </div>

      <div class="divider">================================</div>

      <!-- Totals & Payment Info -->
      <div class="totals-block">
        <div class="total-row grand-total">
          <span>GRAND TOTAL (Taxes Included):</span>
          <strong>{{ details.invoiceTotal }} EGP</strong>
        </div>
        <div class="total-row sub-info">
          <span>Service Charge:</span>
          <span>0.00 EGP</span>
        </div>
        @if (details.session.payment) {
          <div class="total-row payment-record">
            <span>Payment Method:</span>
            <strong>{{ details.session.payment.method }}</strong>
          </div>
          <div class="total-row payment-record">
            <span>Settled At:</span>
            <span>{{ details.session.payment.paidAt | date:'shortTime' }}</span>
          </div>
        }
      </div>

      <div class="divider">================================</div>
      <div class="invoice-footer">
        <div>Thank you for dining with us!</div>
        <div>Please visit again</div>
      </div>
    </div>
  `,
  styles: [`
    .invoice-container {
      background: white;
      color: #0f172a;
      padding: 20px;
      border-radius: var(--radius-md);
      font-family: 'JetBrains Mono', monospace;
      font-size: 0.85rem;
      border: 1px solid var(--border-subtle);
    }

    .invoice-head {
      text-align: center;
      margin-bottom: 10px;
    }

    .invoice-head h2 {
      font-size: 1.2rem;
      font-weight: 800;
      letter-spacing: 0.05em;
    }

    .sub-head {
      font-size: 0.75rem;
      color: #64748b;
    }

    .meta-line {
      font-size: 0.75rem;
      margin-top: 2px;
    }

    .divider {
      text-align: center;
      color: #94a3b8;
      margin: 8px 0;
      overflow: hidden;
    }

    .sec-title {
      font-weight: 800;
      font-size: 0.78rem;
      margin-bottom: 6px;
      color: #475569;
    }

    .order-block {
      margin-bottom: 10px;
      padding-bottom: 6px;
      border-bottom: 1px dashed #e2e8f0;
    }

    .order-head {
      display: flex;
      justify-content: space-between;
      font-size: 0.85rem;
      color: #0f172a;
      margin-bottom: 4px;
    }

    .item-line {
      display: flex;
      justify-content: space-between;
      font-size: 0.78rem;
      color: #475569;
      padding-left: 8px;
    }

    .totals-block {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .total-row {
      display: flex;
      justify-content: space-between;
      font-size: 0.85rem;
    }

    .grand-total {
      font-size: 1.1rem;
      font-weight: 900;
      color: var(--primary);
      margin-bottom: 4px;
    }

    .payment-record {
      color: #059669;
      font-weight: 700;
    }

    .invoice-footer {
      text-align: center;
      font-size: 0.75rem;
      color: #64748b;
      margin-top: 8px;
    }
  `]
})
export class CashierInvoiceComponent {
  @Input({ required: true }) details!: SessionDetailsResponse;

  get readyOrders() {
    return (this.details.orders || []).filter(o => o.status === 'READY');
  }
}
