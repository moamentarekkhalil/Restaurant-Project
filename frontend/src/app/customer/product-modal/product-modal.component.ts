import { Component, Input, Output, EventEmitter, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Product, ProductVariation, ProductAddOn } from '../../core/models/menu.model';
import { CartItem } from '../../core/models/order.model';

@Component({
  selector: 'app-product-modal',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="modal-backdrop" (click)="close.emit()">
      <div class="modal-card animate-fade-in" (click)="$event.stopPropagation()">
        <!-- Header Image & Close -->
        <div class="modal-header-img">
          <img
            [src]="product.image"
            [alt]="product.name"
            class="modal-cover-img"
            (error)="onImgError($event)"
          />
          <button class="btn-close" (click)="close.emit()">✕</button>
        </div>

        <div class="modal-body">
          <div class="title-row">
            <h2 class="dish-name">{{ product.name }}</h2>
            <div class="dish-base-price">{{ product.basePrice }} EGP</div>
          </div>
          <p class="dish-desc">{{ product.description }}</p>

          <!-- 1. Variations (Radio choice) -->
          @if (product.variations && product.variations.length > 0) {
            <div class="custom-section">
              <div class="section-title">
                <span>Select Size / Variation</span>
                <span class="required-tag">Required</span>
              </div>
              <div class="options-list">
                @for (variation of product.variations; track variation.name) {
                  <label class="option-row" [class.selected]="selectedVariation?.name === variation.name">
                    <input
                      type="radio"
                      name="variationGroup"
                      [checked]="selectedVariation?.name === variation.name"
                      (change)="selectVariation(variation)"
                    />
                    <span class="opt-name">{{ variation.name }}</span>
                    <span class="opt-price">
                      {{ variation.priceAdjustment > 0 ? '+' + variation.priceAdjustment + ' EGP' : 'Standard' }}
                    </span>
                  </label>
                }
              </div>
            </div>
          }

          <!-- 2. Add-ons (Multi-select) -->
          @if (product.addOns && product.addOns.length > 0) {
            <div class="custom-section">
              <div class="section-title">
                <span>Add Extra Toppings</span>
                <span class="optional-tag">Optional</span>
              </div>
              <div class="options-list">
                @for (addOn of product.addOns; track addOn.name) {
                  <label class="option-row" [class.selected]="isAddOnSelected(addOn)">
                    <input
                      type="checkbox"
                      [checked]="isAddOnSelected(addOn)"
                      (change)="toggleAddOn(addOn)"
                    />
                    <span class="opt-name">{{ addOn.name }}</span>
                    <span class="opt-price">+{{ addOn.price }} EGP</span>
                  </label>
                }
              </div>
            </div>
          }

          <!-- 3. Removable Ingredients -->
          @if (removableIngredients.length > 0) {
            <div class="custom-section">
              <div class="section-title">
                <span>Ingredients Customization</span>
                <span class="optional-tag">Remove unwanted</span>
              </div>
              <div class="removable-chips">
                @for (ing of removableIngredients; track ing.name) {
                  <button
                    type="button"
                    class="chip"
                    [class.removed]="isIngredientRemoved(ing.name)"
                    (click)="toggleIngredientRemoval(ing.name)"
                  >
                    <span>{{ isIngredientRemoved(ing.name) ? '✕ No ' : '✓ Include ' }}{{ ing.name }}</span>
                  </button>
                }
              </div>
            </div>
          }

          <!-- 4. Special Instructions -->
          <div class="custom-section">
            <div class="section-title">Special Instructions</div>
            <textarea
              class="notes-input"
              rows="2"
              placeholder="E.g., Dressing on the side, extra crispy..."
              [(ngModel)]="specialInstructions"
              maxlength="250"
            ></textarea>
          </div>
        </div>

        <!-- Footer / Add to Cart CTA -->
        <div class="modal-footer">
          <div class="quantity-stepper">
            <button class="step-btn" (click)="decrementQty()" [disabled]="quantity <= 1">−</button>
            <span class="qty-val">{{ quantity }}</span>
            <button class="step-btn" (click)="incrementQty()">+</button>
          </div>

          <button class="btn-submit-cart" (click)="submitAddToCart()">
            <span>Add to Order</span>
            <span class="calc-total">{{ calculatedLineTotal }} EGP</span>
          </button>
        </div>
      </div>
    </div>
  `,
  styles: [`
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.65);
      backdrop-filter: blur(4px);
      z-index: 100;
      display: flex;
      align-items: flex-end;
      justify-content: center;
    }

    .modal-card {
      background: white;
      width: 100%;
      max-width: 520px;
      max-height: 90vh;
      border-radius: 20px 20px 0 0;
      display: flex;
      flex-direction: column;
      overflow: hidden;
      box-shadow: var(--shadow-xl);
    }

    @media (min-width: 640px) {
      .modal-backdrop {
        align-items: center;
        padding: 20px;
      }
      .modal-card {
        border-radius: 20px;
        max-height: 85vh;
      }
    }

    .modal-header-img {
      height: 180px;
      position: relative;
      background-color: #f1f5f9;
      overflow: hidden;
    }

    .modal-cover-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
    }

    .btn-close {
      position: absolute;
      top: 14px;
      right: 14px;
      background: rgba(0, 0, 0, 0.6);
      color: white;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1rem;
    }

    .modal-body {
      padding: 18px 20px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 18px;
    }

    .title-row {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      gap: 12px;
    }

    .dish-name {
      font-size: 1.3rem;
      font-weight: 800;
      color: var(--text-primary);
    }

    .dish-base-price {
      font-size: 1.2rem;
      font-weight: 800;
      color: var(--primary);
      white-space: nowrap;
    }

    .dish-desc {
      font-size: 0.88rem;
      color: var(--text-secondary);
      line-height: 1.45;
    }

    .custom-section {
      border-top: 1px solid var(--border-subtle);
      padding-top: 14px;
    }

    .section-title {
      font-size: 0.88rem;
      font-weight: 700;
      color: var(--text-primary);
      margin-bottom: 10px;
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .required-tag {
      font-size: 0.7rem;
      background: #fee2e2;
      color: #b91c1c;
      padding: 2px 6px;
      border-radius: var(--radius-sm);
    }

    .optional-tag {
      font-size: 0.7rem;
      background: var(--bg-subtle);
      color: var(--text-muted);
      padding: 2px 6px;
      border-radius: var(--radius-sm);
    }

    .options-list {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .option-row {
      display: flex;
      align-items: center;
      gap: 10px;
      padding: 10px 12px;
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-md);
      cursor: pointer;
      transition: all 0.15s ease;
    }

    .option-row.selected {
      border-color: var(--primary);
      background: var(--primary-light);
    }

    .opt-name {
      flex: 1;
      font-size: 0.88rem;
      font-weight: 600;
      color: var(--text-primary);
    }

    .opt-price {
      font-size: 0.85rem;
      font-weight: 700;
      color: var(--text-secondary);
    }

    .removable-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }

    .chip {
      padding: 6px 12px;
      border-radius: var(--radius-full);
      font-size: 0.8rem;
      font-weight: 600;
      background: #f1f5f9;
      color: #334155;
      border: 1px solid var(--border-subtle);
    }

    .chip.removed {
      background: #fee2e2;
      color: #dc2626;
      border-color: #fca5a5;
      text-decoration: line-through;
    }

    .notes-input {
      width: 100%;
      padding: 10px 12px;
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-md);
      resize: none;
      outline: none;
    }

    .notes-input:focus {
      border-color: var(--primary);
    }

    .modal-footer {
      border-top: 1px solid var(--border-subtle);
      padding: 14px 20px;
      display: flex;
      gap: 14px;
      background: white;
      align-items: center;
    }

    .quantity-stepper {
      display: flex;
      align-items: center;
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-md);
      overflow: hidden;
    }

    .step-btn {
      width: 38px;
      height: 38px;
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 1.1rem;
      font-weight: 700;
      background: var(--bg-subtle);
    }

    .qty-val {
      min-width: 32px;
      text-align: center;
      font-weight: 700;
      font-size: 0.95rem;
    }

    .btn-submit-cart {
      flex: 1;
      background: var(--primary);
      color: white;
      padding: 12px 18px;
      border-radius: var(--radius-md);
      font-weight: 700;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 0.95rem;
    }

    .btn-submit-cart:hover {
      background: var(--primary-hover);
    }

    .calc-total {
      font-size: 1.05rem;
    }
  `]
})
export class ProductModalComponent implements OnInit {
  @Input({ required: true }) product!: Product;
  @Output() close = new EventEmitter<void>();
  @Output() add = new EventEmitter<CartItem>();

  quantity = 1;
  selectedVariation: ProductVariation | null = null;
  selectedAddOns: ProductAddOn[] = [];
  removedIngredients: string[] = [];
  specialInstructions = '';

  ngOnInit() {
    // Default to first variation if variations exist
    if (this.product.variations && this.product.variations.length > 0) {
      this.selectedVariation = this.product.variations[0];
    }
  }

  get removableIngredients() {
    return (this.product.ingredients || []).filter(i => i.isRemovable);
  }

  onImgError(event: Event) {
    const target = event.target as HTMLImageElement;
    target.src = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format&fit=crop&q=60';
  }

  selectVariation(v: ProductVariation) {
    this.selectedVariation = v;
  }

  isAddOnSelected(a: ProductAddOn): boolean {
    return this.selectedAddOns.some(x => x.name === a.name);
  }

  toggleAddOn(a: ProductAddOn) {
    if (this.isAddOnSelected(a)) {
      this.selectedAddOns = this.selectedAddOns.filter(x => x.name !== a.name);
    } else {
      this.selectedAddOns.push(a);
    }
  }

  isIngredientRemoved(name: string): boolean {
    return this.removedIngredients.includes(name);
  }

  toggleIngredientRemoval(name: string) {
    if (this.isIngredientRemoved(name)) {
      this.removedIngredients = this.removedIngredients.filter(x => x !== name);
    } else {
      this.removedIngredients.push(name);
    }
  }

  incrementQty() {
    this.quantity++;
  }

  decrementQty() {
    if (this.quantity > 1) this.quantity--;
  }

  get calculatedUnitPrice(): number {
    let price = this.product.basePrice;
    if (this.selectedVariation) {
      price += this.selectedVariation.priceAdjustment;
    }
    for (const addOn of this.selectedAddOns) {
      price += addOn.price;
    }
    return Math.round(price * 100) / 100;
  }

  get calculatedLineTotal(): number {
    return Math.round(this.calculatedUnitPrice * this.quantity * 100) / 100;
  }

  submitAddToCart() {
    const cartItem: CartItem = {
      id: `${this.product._id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      product: this.product,
      quantity: this.quantity,
      selectedVariation: this.selectedVariation,
      selectedAddOns: [...this.selectedAddOns],
      removedIngredients: [...this.removedIngredients],
      specialInstructions: this.specialInstructions.trim(),
      unitPrice: this.calculatedUnitPrice,
      lineTotal: this.calculatedLineTotal
    };

    this.add.emit(cartItem);
    this.close.emit();
  }
}
