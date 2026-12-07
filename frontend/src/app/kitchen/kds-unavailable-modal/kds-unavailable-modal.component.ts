import { Component, Input, Output, EventEmitter, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Order, OrderItem } from '../../core/models/order.model';
import { Product } from '../../core/models/menu.model';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-kds-unavailable-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="modal-backdrop" (click)="close.emit()">
      <div class="modal-content animate-fade-in" (click)="$event.stopPropagation()">
        <div class="modal-header">
          <h3>Mark Order Item Unavailable</h3>
          <button class="btn-close" (click)="close.emit()">✕</button>
        </div>

        <div class="modal-body">
          <p class="modal-lead">
            Flagging an item notifies the customer in real time on Table {{ order.tableNumber }}. They can remove it or accept your suggested replacement.
          </p>

          <!-- 1. Select Affected Item -->
          <div class="form-group">
            <label class="form-label">Select Unavailable Item in Order #{{ order.orderNumber }}:</label>
            <div class="items-radio-list">
              @for (item of order.items; track item.itemId) {
                <label class="item-radio-option" [class.selected]="selectedItemId === item.itemId">
                  <input
                    type="radio"
                    name="affectedItem"
                    [value]="item.itemId"
                    [(ngModel)]="selectedItemId"
                  />
                  <div class="opt-text">
                    <strong>{{ item.quantity }}x {{ item.productName }}</strong>
                    @if (item.selectedVariation) {
                      <span>({{ item.selectedVariation.name }})</span>
                    }
                  </div>
                </label>
              }
            </div>
          </div>

          <!-- 2. Reason -->
          <div class="form-group">
            <label class="form-label">Kitchen Reason / Out of stock note:</label>
            <input
              type="text"
              class="form-input"
              [(ngModel)]="reason"
              placeholder="E.g., Chicken breast out of stock, Fresh dough finished..."
            />
          </div>

          <!-- 3. Optional Replacement Suggestion -->
          <div class="form-group">
            <label class="form-label">Suggest Alternative Replacement (Optional):</label>
            <select class="form-select" [(ngModel)]="replacementProductId">
              <option [ngValue]="null">-- No Replacement (Customer will remove item) --</option>
              @for (p of availableProducts(); track p._id) {
                <option [ngValue]="p._id">{{ p.name }} ({{ p.basePrice }} EGP)</option>
              }
            </select>
          </div>
        </div>

        <div class="modal-footer">
          <button class="btn-cancel" (click)="close.emit()">Cancel</button>
          <button
            class="btn-confirm-flag"
            [disabled]="!selectedItemId || isSubmitting()"
            (click)="submitUnavailable()"
          >
            @if (isSubmitting()) {
              Flagging...
            } @else {
              Notify Customer Now
            }
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(0, 0, 0, 0.75);
      backdrop-filter: blur(4px);
      z-index: 150;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }

    .modal-content {
      background: #1e293b;
      color: #f8fafc;
      width: 100%;
      max-width: 520px;
      border-radius: var(--radius-lg);
      border: 1px solid #334155;
      overflow: hidden;
      box-shadow: var(--shadow-xl);
    }

    .modal-header {
      padding: 16px 20px;
      background: #0f172a;
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 1px solid #334155;
    }

    .modal-header h3 {
      font-size: 1.1rem;
      font-weight: 700;
      color: #f59e0b;
    }

    .btn-close {
      color: #94a3b8;
      font-size: 1.2rem;
    }

    .modal-body {
      padding: 20px;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .modal-lead {
      font-size: 0.85rem;
      color: #94a3b8;
      line-height: 1.4;
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .form-label {
      font-size: 0.85rem;
      font-weight: 600;
      color: #cbd5e1;
    }

    .items-radio-list {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .item-radio-option {
      display: flex;
      align-items: center;
      gap: 10px;
      background: #0f172a;
      border: 1px solid #334155;
      padding: 8px 12px;
      border-radius: var(--radius-md);
      cursor: pointer;
    }

    .item-radio-option.selected {
      border-color: #f59e0b;
      background: rgba(245, 158, 11, 0.1);
    }

    .opt-text {
      font-size: 0.9rem;
    }

    .opt-text span {
      color: #94a3b8;
      font-size: 0.8rem;
      margin-left: 6px;
    }

    .form-input, .form-select {
      background: #0f172a;
      border: 1px solid #334155;
      color: white;
      padding: 10px 12px;
      border-radius: var(--radius-md);
      outline: none;
    }

    .form-input:focus, .form-select:focus {
      border-color: #f59e0b;
    }

    .modal-footer {
      padding: 14px 20px;
      background: #0f172a;
      border-top: 1px solid #334155;
      display: flex;
      justify-content: flex-end;
      gap: 12px;
    }

    .btn-cancel {
      padding: 8px 16px;
      color: #94a3b8;
      font-weight: 600;
    }

    .btn-confirm-flag {
      background: #f59e0b;
      color: #0f172a;
      padding: 10px 18px;
      border-radius: var(--radius-md);
      font-weight: 800;
      font-size: 0.9rem;
    }

    .btn-confirm-flag:hover {
      background: #d97706;
    }
  `]
})
export class KdsUnavailableModalComponent implements OnInit {
  @Input({ required: true }) order!: Order;
  @Output() close = new EventEmitter<void>();
  @Output() itemFlagged = new EventEmitter<void>();

  private api = inject(ApiService);

  selectedItemId: string | null = null;
  reason = 'Item out of stock in kitchen';
  replacementProductId: string | null = null;
  availableProducts = signal<Product[]>([]);
  isSubmitting = signal<boolean>(false);

  ngOnInit() {
    if (this.order.items.length > 0) {
      this.selectedItemId = this.order.items[0].itemId;
    }

    this.api.getMenu().subscribe({
      next: (menu) => {
        this.availableProducts.set(menu.products.filter(p => p.isAvailable));
      }
    });
  }

  submitUnavailable() {
    if (!this.selectedItemId) return;
    this.isSubmitting.set(true);

    this.api
      .markKitchenItemUnavailable(
        this.order._id,
        this.selectedItemId,
        this.reason.trim(),
        this.replacementProductId
      )
      .subscribe({
        next: () => {
          this.isSubmitting.set(false);
          this.itemFlagged.emit();
          this.close.emit();
        },
        error: (err) => {
          this.isSubmitting.set(false);
          alert(err.error?.message || 'Failed to mark item unavailable');
        }
      });
  }
}
