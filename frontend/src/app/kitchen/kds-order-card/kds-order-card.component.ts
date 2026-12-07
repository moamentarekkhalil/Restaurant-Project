import { Component, Input, Output, EventEmitter, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Order, OrderStatus } from '../../core/models/order.model';

@Component({
  selector: 'app-kds-order-card',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="kds-card" [ngClass]="'status-' + order.status.toLowerCase()">
      <!-- Card Top: Table Number & Timer -->
      <div class="card-head">
        <div class="table-block">
          <span class="table-tag">TBL</span>
          <span class="table-digit">{{ order.tableNumber }}</span>
        </div>

        <div class="order-ref-block">
          <span class="ord-num">#{{ order.orderNumber }}</span>
          <span class="time-elapsed" [class.urgent]="minutesElapsed > 15">
            ⏱️ {{ timeElapsedString }}
          </span>
        </div>

        <div class="status-tag" [ngClass]="'status-' + order.status.toLowerCase()">
          {{ order.status }}
        </div>
      </div>

      <!-- Card Body: Order Items -->
      <div class="card-items">
        @for (item of order.items; track item.itemId) {
          <div class="item-row" [class.item-flagged]="item.itemDecisionStatus === 'UNAVAILABLE_AWAITING_DECISION'">
            <div class="item-line-primary">
              <span class="item-multiplier">{{ item.quantity }}x</span>
              <span class="item-dish-name">{{ item.productName }}</span>
            </div>

            @if (item.selectedVariation) {
              <div class="item-spec">
                <span class="spec-label">Size:</span> {{ item.selectedVariation.name }}
              </div>
            }

            @if (item.selectedAddOns && item.selectedAddOns.length > 0) {
              <div class="item-spec extras">
                <span class="spec-label">Extras:</span> {{ getAddOnsText(item) }}
              </div>
            }

            @if (item.removedIngredients && item.removedIngredients.length > 0) {
              <div class="item-spec no-ing">
                <span class="spec-label">NO:</span> {{ item.removedIngredients.join(', ') }}
              </div>
            }

            @if (item.specialInstructions) {
              <div class="item-spec kitchen-note">
                <span class="spec-label">NOTE:</span> "{{ item.specialInstructions }}"
              </div>
            }

            <!-- Availability Decision Indicator -->
            @if (item.itemDecisionStatus === 'UNAVAILABLE_AWAITING_DECISION') {
              <div class="decision-alert">
                ⚠️ Awaiting Customer Choice: Remove or Replace
              </div>
            } @else if (item.itemDecisionStatus === 'REMOVED_BY_CUSTOMER') {
              <div class="decision-resolved-removed">
                ✕ Removed by customer
              </div>
            } @else if (item.itemDecisionStatus === 'RESOLVED') {
              <div class="decision-resolved">
                ✓ Replacement accepted
              </div>
            }
          </div>
        }
      </div>

      <!-- Card Footer: Fast Touch Actions -->
      <div class="card-actions">
        <!-- Print Ticket -->
        <button class="btn-touch btn-print" (click)="printTicket.emit(order)" title="Print Kitchen Ticket">
          🖨️
        </button>

        <!-- Flag Item Unavailable -->
        <button
          class="btn-touch btn-flag"
          (click)="flagUnavailable.emit(order)"
          title="Flag Item Out of Stock"
        >
          ⚠️ Out of Stock
        </button>

        <!-- Dynamic Workflow Transition Buttons -->
        @if (order.status === 'SUBMITTED') {
          <button class="btn-touch btn-workflow btn-accept" (click)="transition.emit('ACCEPTED')">
            Accept Order
          </button>
        } @else if (order.status === 'ACCEPTED') {
          <button class="btn-touch btn-workflow btn-start" (click)="transition.emit('IN_PROGRESS')">
            Start Cooking
          </button>
        } @else if (order.status === 'IN_PROGRESS') {
          <button class="btn-touch btn-workflow btn-ready" (click)="transition.emit('READY')">
            Mark Ready
          </button>
        }
      </div>
    </div>
  `,
  styles: [`
    .kds-card {
      background: #1e293b;
      color: #f8fafc;
      border-radius: var(--radius-lg);
      border: 2px solid #334155;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      box-shadow: var(--shadow-md);
      transition: border-color 0.15s ease;
    }

    .kds-card.status-submitted {
      border-color: #3b82f6;
    }

    .kds-card.status-accepted {
      border-color: #8b5cf6;
    }

    .kds-card.status-in_progress {
      border-color: #f59e0b;
    }

    .kds-card.status-ready {
      border-color: #10b981;
    }

    .card-head {
      background: #0f172a;
      padding: 12px 14px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      border-bottom: 1px solid #334155;
    }

    .table-block {
      display: flex;
      align-items: baseline;
      gap: 4px;
    }

    .table-tag {
      font-size: 0.75rem;
      font-weight: 700;
      color: #94a3b8;
    }

    .table-digit {
      font-size: 1.8rem;
      font-weight: 900;
      color: #ffffff;
      line-height: 1;
    }

    .order-ref-block {
      display: flex;
      flex-direction: column;
      align-items: center;
    }

    .ord-num {
      font-family: var(--font-mono);
      font-size: 1.05rem;
      font-weight: 800;
      color: #38bdf8;
    }

    .time-elapsed {
      font-size: 0.75rem;
      color: #94a3b8;
      font-weight: 600;
    }

    .time-elapsed.urgent {
      color: #ef4444;
      font-weight: 800;
    }

    .status-tag {
      font-size: 0.72rem;
      font-weight: 800;
      padding: 4px 8px;
      border-radius: var(--radius-sm);
      text-transform: uppercase;
    }

    .status-tag.status-submitted {
      background: rgba(59, 130, 246, 0.2);
      color: #60a5fa;
    }

    .status-tag.status-accepted {
      background: rgba(139, 92, 246, 0.2);
      color: #a78bfa;
    }

    .status-tag.status-in_progress {
      background: rgba(245, 158, 11, 0.2);
      color: #fbbf24;
    }

    .status-tag.status-ready {
      background: rgba(16, 185, 129, 0.2);
      color: #34d399;
    }

    .card-items {
      flex: 1;
      padding: 14px;
      display: flex;
      flex-direction: column;
      gap: 12px;
      overflow-y: auto;
      max-height: 380px;
    }

    .item-row {
      padding-bottom: 10px;
      border-bottom: 1px solid #334155;
    }

    .item-row:last-child {
      border-bottom: none;
      padding-bottom: 0;
    }

    .item-line-primary {
      display: flex;
      gap: 8px;
      align-items: baseline;
      font-size: 1.15rem;
      font-weight: 800;
    }

    .item-multiplier {
      color: #38bdf8;
      font-size: 1.3rem;
    }

    .item-dish-name {
      color: #f8fafc;
    }

    .item-spec {
      font-size: 0.85rem;
      margin-top: 3px;
      padding-left: 28px;
      color: #cbd5e1;
    }

    .spec-label {
      font-weight: 700;
      color: #94a3b8;
    }

    .item-spec.no-ing {
      color: #f87171;
      font-weight: 800;
    }

    .item-spec.kitchen-note {
      color: #fbbf24;
      font-style: italic;
    }

    .decision-alert {
      margin-top: 6px;
      margin-left: 28px;
      background: rgba(245, 158, 11, 0.2);
      color: #fbbf24;
      font-size: 0.78rem;
      font-weight: 700;
      padding: 4px 8px;
      border-radius: var(--radius-sm);
    }

    .decision-resolved-removed {
      margin-top: 4px;
      margin-left: 28px;
      color: #ef4444;
      font-size: 0.78rem;
      text-decoration: line-through;
    }

    .decision-resolved {
      margin-top: 4px;
      margin-left: 28px;
      color: #34d399;
      font-size: 0.78rem;
      font-weight: 700;
    }

    .card-actions {
      background: #0f172a;
      padding: 12px 14px;
      display: flex;
      gap: 8px;
      border-top: 1px solid #334155;
    }

    .btn-touch {
      border-radius: var(--radius-md);
      font-weight: 800;
      display: flex;
      align-items: center;
      justify-content: center;
      transition: filter 0.15s ease;
    }

    .btn-touch:hover {
      filter: brightness(1.15);
    }

    .btn-print {
      width: 44px;
      height: 48px;
      background: #334155;
      font-size: 1.2rem;
      color: white;
    }

    .btn-flag {
      padding: 0 12px;
      height: 48px;
      background: #475569;
      color: #fbbf24;
      font-size: 0.82rem;
    }

    .btn-workflow {
      flex: 1;
      height: 48px;
      font-size: 1.05rem;
      color: white;
    }

    .btn-accept {
      background: #2563eb;
    }

    .btn-start {
      background: #d97706;
    }

    .btn-ready {
      background: #059669;
    }
  `]
})
export class KdsOrderCardComponent implements OnInit, OnDestroy {
  @Input({ required: true }) order!: Order;
  @Output() transition = new EventEmitter<OrderStatus>();
  @Output() flagUnavailable = new EventEmitter<Order>();
  @Output() printTicket = new EventEmitter<Order>();

  minutesElapsed = 0;
  timeElapsedString = '';
  private timerInterval: any;

  ngOnInit() {
    this.updateElapsed();
    this.timerInterval = setInterval(() => this.updateElapsed(), 15000);
  }

  ngOnDestroy() {
    if (this.timerInterval) clearInterval(this.timerInterval);
  }

  private updateElapsed() {
    const subTime = new Date(this.order.submittedAt).getTime();
    const diffSec = Math.floor((Date.now() - subTime) / 1000);
    this.minutesElapsed = Math.floor(diffSec / 60);

    if (diffSec < 60) {
      this.timeElapsedString = `${diffSec}s ago`;
    } else {
      this.timeElapsedString = `${this.minutesElapsed}m ago`;
    }
  }

  getAddOnsText(item: any): string {
    return item.selectedAddOns.map((a: any) => a.name).join(', ');
  }
}
