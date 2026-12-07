import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Order } from '../../core/models/order.model';

@Component({
  selector: 'app-kds-ticket-print',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div id="printable-kitchen-ticket">
      <div class="ticket-header">
        <div class="ticket-title">*** KITCHEN ORDER TICKET ***</div>
        <div class="ticket-table">TABLE #{{ order.tableNumber }}</div>
        <div class="ticket-ord-num">Order: {{ order.orderNumber }}</div>
        <div class="ticket-time">Time: {{ order.submittedAt | date:'medium' }}</div>
      </div>
      <div class="ticket-divider">--------------------------------</div>
      <div class="ticket-items">
        @for (item of order.items; track item.itemId) {
          <div class="ticket-item">
            <div class="item-head">
              <strong>[{{ item.quantity }}x] {{ item.productName }}</strong>
            </div>
            @if (item.selectedVariation) {
              <div class="item-sub"> >> Size: {{ item.selectedVariation.name }}</div>
            }
            @if (item.selectedAddOns && item.selectedAddOns.length > 0) {
              <div class="item-sub"> >> Extras: {{ getAddOns(item) }}</div>
            }
            @if (item.removedIngredients && item.removedIngredients.length > 0) {
              <div class="item-sub item-alert"> >> NO: {{ item.removedIngredients.join(', ') }}</div>
            }
            @if (item.specialInstructions) {
              <div class="item-sub item-alert"> >> NOTE: {{ item.specialInstructions }}</div>
            }
          </div>
        }
      </div>
      <div class="ticket-divider">--------------------------------</div>
      <div class="ticket-footer">
        <div>Dine-In Single Branch</div>
        <div>Please prepare promptly</div>
      </div>
    </div>
  `,
  styles: [`
    #printable-kitchen-ticket {
      font-family: 'JetBrains Mono', monospace;
      padding: 10px;
      color: #000;
      background: #fff;
    }

    .ticket-header {
      text-align: center;
      margin-bottom: 8px;
    }

    .ticket-title {
      font-weight: 800;
      font-size: 14px;
    }

    .ticket-table {
      font-size: 20px;
      font-weight: 800;
      margin: 4px 0;
    }

    .ticket-ord-num {
      font-size: 13px;
      font-weight: 700;
    }

    .ticket-time {
      font-size: 11px;
    }

    .ticket-divider {
      text-align: center;
      font-size: 12px;
      margin: 6px 0;
    }

    .ticket-items {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .item-head {
      font-size: 14px;
    }

    .item-sub {
      font-size: 12px;
      padding-left: 10px;
    }

    .item-alert {
      font-weight: 700;
    }

    .ticket-footer {
      text-align: center;
      font-size: 11px;
      margin-top: 8px;
    }
  `]
})
export class KdsTicketPrintComponent {
  @Input({ required: true }) order!: Order;
  
  getAddOns(item: any): string {
    return item.selectedAddOns.map((a: any) => a.name).join(', ');
  }
}
