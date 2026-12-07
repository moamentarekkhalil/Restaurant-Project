import { Injectable, signal, computed } from '@angular/core';
import { CartItem } from '../models/order.model';

@Injectable({
  providedIn: 'root'
})
export class CartService {
  private _items = signal<CartItem[]>([]);

  public items = this._items.asReadonly();

  public itemCount = computed(() => {
    return this._items().reduce((sum, item) => sum + item.quantity, 0);
  });

  public cartTotal = computed(() => {
    return Math.round(
      this._items().reduce((sum, item) => sum + item.lineTotal, 0) * 100
    ) / 100;
  });

  addToCart(newItem: CartItem) {
    this._items.update(currentItems => {
      // Find if an identical customization already exists
      const existingIndex = currentItems.findIndex(i =>
        i.product._id === newItem.product._id &&
        i.selectedVariation?.name === newItem.selectedVariation?.name &&
        JSON.stringify(i.selectedAddOns.map(a => a.name).sort()) ===
          JSON.stringify(newItem.selectedAddOns.map(a => a.name).sort()) &&
        JSON.stringify(i.removedIngredients.sort()) ===
          JSON.stringify(newItem.removedIngredients.sort()) &&
        i.specialInstructions.trim() === newItem.specialInstructions.trim()
      );

      if (existingIndex > -1) {
        const copy = [...currentItems];
        const existing = copy[existingIndex];
        const updatedQty = existing.quantity + newItem.quantity;
        copy[existingIndex] = {
          ...existing,
          quantity: updatedQty,
          lineTotal: Math.round(existing.unitPrice * updatedQty * 100) / 100
        };
        return copy;
      }

      return [...currentItems, newItem];
    });
  }

  updateQuantity(itemId: string, newQty: number) {
    if (newQty <= 0) {
      this.removeItem(itemId);
      return;
    }

    this._items.update(currentItems =>
      currentItems.map(item => {
        if (item.id === itemId) {
          return {
            ...item,
            quantity: newQty,
            lineTotal: Math.round(item.unitPrice * newQty * 100) / 100
          };
        }
        return item;
      })
    );
  }

  removeItem(itemId: string) {
    this._items.update(currentItems => currentItems.filter(i => i.id !== itemId));
  }

  clearCart() {
    this._items.set([]);
  }
}
