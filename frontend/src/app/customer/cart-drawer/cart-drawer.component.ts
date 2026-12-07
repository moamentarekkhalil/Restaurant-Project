import { Component, Output, EventEmitter, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CartService } from '../../core/services/cart.service';
import { SessionStateService } from '../../core/services/session-state.service';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-cart-drawer',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="drawer-backdrop" (click)="close.emit()">
      <div class="drawer-panel animate-fade-in" (click)="$event.stopPropagation()">
        <!-- Header -->
        <div class="drawer-header">
          <div class="header-info">
            <h2>Your Order Cart</h2>
            <span class="table-badge">Table {{ sessionState.currentTable()?.tableNumber }}</span>
          </div>
          <button class="btn-close" (click)="close.emit()">✕</button>
        </div>

        <!-- Cart Items List -->
        <div class="drawer-content">
          @if (cart.items().length === 0) {
            <div class="empty-cart">
              <span class="empty-icon">🛒</span>
              <h3>Your cart is empty</h3>
              <p>Explore our menu and add your favorite dishes.</p>
            </div>
          } @else {
            <div class="cart-items">
              @for (item of cart.items(); track item.id) {
                <div class="cart-item-row">
                  <div class="item-img" [style.background-image]="'url(' + item.product.image + ')'"></div>

                  <div class="item-details">
                    <div class="item-name-row">
                      <span class="item-name">{{ item.product.name }}</span>
                      <span class="item-total">{{ item.lineTotal }} EGP</span>
                    </div>

                    @if (item.selectedVariation) {
                      <div class="item-meta">Size: {{ item.selectedVariation.name }}</div>
                    }

                    @if (item.selectedAddOns.length > 0) {
                      <div class="item-meta">
                        Add-ons: {{ getAddOnsSummary(item) }}
                      </div>
                    }

                    @if (item.removedIngredients.length > 0) {
                      <div class="item-meta removed-note">
                        No: {{ item.removedIngredients.join(', ') }}
                      </div>
                    }

                    @if (item.specialInstructions) {
                      <div class="item-meta note-text">
                        "{{ item.specialInstructions }}"
                      </div>
                    }

                    <!-- Quantity Stepper & Remove -->
                    <div class="item-actions">
                      <div class="mini-stepper">
                        <button (click)="cart.updateQuantity(item.id, item.quantity - 1)">−</button>
                        <span>{{ item.quantity }}</span>
                        <button (click)="cart.updateQuantity(item.id, item.quantity + 1)">+</button>
                      </div>

                      <button class="btn-remove" (click)="cart.removeItem(item.id)">
                        Remove
                      </button>
                    </div>
                  </div>
                </div>
              }
            </div>
          }
        </div>

        <!-- Order Summary & Submit Button -->
        @if (cart.items().length > 0) {
          <div class="drawer-footer">
            <div class="summary-breakdown">
              <div class="summary-line">
                <span>Subtotal (Taxes included)</span>
                <strong>{{ cart.cartTotal() }} EGP</strong>
              </div>
              <div class="summary-line text-sm text-muted">
                <span>Service Charge</span>
                <span>0 EGP (Dine-in only)</span>
              </div>
            </div>

            @if (errorMessage()) {
              <div class="error-banner">{{ errorMessage() }}</div>
            }

            <button
              class="btn-confirm-order"
              [disabled]="isSubmitting()"
              (click)="submitOrder()"
            >
              @if (isSubmitting()) {
                <span class="spinner"></span> Processing Order...
              } @else {
                <span>Confirm & Send to Kitchen</span>
                <span>{{ cart.cartTotal() }} EGP →</span>
              }
            </button>
          </div>
        }
      </div>
    </div>
  `,
  styles: [`
    .drawer-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.65);
      backdrop-filter: blur(4px);
      z-index: 110;
      display: flex;
      justify-content: flex-end;
    }

    .drawer-panel {
      background: white;
      width: 100%;
      max-width: 440px;
      height: 100%;
      display: flex;
      flex-direction: column;
      box-shadow: var(--shadow-xl);
    }

    .drawer-header {
      padding: 18px 20px;
      border-bottom: 1px solid var(--border-subtle);
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .header-info {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .header-info h2 {
      font-size: 1.15rem;
      font-weight: 800;
    }

    .table-badge {
      background: var(--primary-light);
      color: var(--primary-dark);
      font-size: 0.75rem;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: var(--radius-full);
    }

    .btn-close {
      width: 32px;
      height: 32px;
      border-radius: 50%;
      background: var(--bg-subtle);
      font-size: 1rem;
      display: flex;
      align-items: center;
      justify-content: center;
    }

    .drawer-content {
      flex: 1;
      overflow-y: auto;
      padding: 16px 20px;
    }

    .empty-cart {
      text-align: center;
      padding: 60px 20px;
      color: var(--text-muted);
    }

    .empty-icon {
      font-size: 3rem;
      display: block;
      margin-bottom: 12px;
    }

    .cart-items {
      display: flex;
      flex-direction: column;
      gap: 14px;
    }

    .cart-item-row {
      display: flex;
      gap: 12px;
      padding-bottom: 14px;
      border-bottom: 1px solid var(--border-subtle);
    }

    .item-img {
      width: 65px;
      height: 65px;
      border-radius: var(--radius-md);
      background-size: cover;
      background-position: center;
      flex-shrink: 0;
    }

    .item-details {
      flex: 1;
      display: flex;
      flex-direction: column;
      gap: 3px;
    }

    .item-name-row {
      display: flex;
      justify-content: space-between;
      align-items: baseline;
    }

    .item-name {
      font-weight: 700;
      font-size: 0.95rem;
      color: var(--text-primary);
    }

    .item-total {
      font-weight: 700;
      font-size: 0.95rem;
      color: var(--primary);
    }

    .item-meta {
      font-size: 0.78rem;
      color: var(--text-secondary);
    }

    .removed-note {
      color: #dc2626;
      font-weight: 600;
    }

    .note-text {
      font-style: italic;
      color: var(--text-muted);
    }

    .item-actions {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-top: 6px;
    }

    .mini-stepper {
      display: flex;
      align-items: center;
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-sm);
    }

    .mini-stepper button {
      width: 26px;
      height: 26px;
      background: var(--bg-subtle);
      font-weight: 700;
    }

    .mini-stepper span {
      min-width: 26px;
      text-align: center;
      font-size: 0.85rem;
      font-weight: 700;
    }

    .btn-remove {
      font-size: 0.75rem;
      color: #ef4444;
      font-weight: 600;
    }

    .drawer-footer {
      border-top: 1px solid var(--border-subtle);
      padding: 16px 20px;
      background: #fafafa;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }

    .summary-breakdown {
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .summary-line {
      display: flex;
      justify-content: space-between;
      font-size: 0.95rem;
    }

    .summary-line.text-sm {
      font-size: 0.8rem;
    }

    .error-banner {
      background: #fee2e2;
      color: #dc2626;
      padding: 8px 12px;
      border-radius: var(--radius-sm);
      font-size: 0.82rem;
      font-weight: 600;
    }

    .btn-confirm-order {
      background: var(--primary);
      color: white;
      padding: 14px 18px;
      border-radius: var(--radius-md);
      font-weight: 700;
      font-size: 1rem;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .btn-confirm-order:hover {
      background: var(--primary-hover);
    }
  `]
})
export class CartDrawerComponent {
  @Output() close = new EventEmitter<void>();
  @Output() orderSubmitted = new EventEmitter<void>();

  cart = inject(CartService);
  sessionState = inject(SessionStateService);
  private api = inject(ApiService);

  isSubmitting = signal<boolean>(false);
  errorMessage = signal<string | null>(null);

  getAddOnsSummary(item: any): string {
    return item.selectedAddOns.map((a: any) => a.name).join(', ');
  }

  submitOrder() {
    const session = this.sessionState.currentSession();
    if (!session) {
      this.errorMessage.set('No active table session found.');
      return;
    }

    const items = this.cart.items();
    if (items.length === 0) return;

    this.isSubmitting.set(true);
    this.errorMessage.set(null);

    // Format items for backend API
    const rawItems = items.map(i => ({
      productId: i.product._id,
      quantity: i.quantity,
      selectedVariation: i.selectedVariation ? { name: i.selectedVariation.name } : null,
      selectedAddOns: i.selectedAddOns.map(a => ({ name: a.name })),
      removedIngredients: i.removedIngredients,
      specialInstructions: i.specialInstructions
    }));

    // Idempotency key to protect against double-submission
    const idempotencyKey = `idem_${session._id}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;

    this.api.submitOrder({
      tableSessionId: session._id,
      items: rawItems,
      idempotencyKey
    }).subscribe({
      next: (res) => {
        this.isSubmitting.set(false);
        this.cart.clearCart();
        this.orderSubmitted.emit();
        this.close.emit();
      },
      error: (err) => {
        this.isSubmitting.set(false);
        const msg = err.error?.message || 'Failed to submit order. Please try again.';
        this.errorMessage.set(msg);
      }
    });
  }
}
