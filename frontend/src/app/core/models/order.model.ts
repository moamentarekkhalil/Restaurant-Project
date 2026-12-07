import { ProductVariation, ProductAddOn } from './menu.model';

export type OrderStatus = 'SUBMITTED' | 'ACCEPTED' | 'IN_PROGRESS' | 'READY' | 'CANCELLED';

export type ItemDecisionStatus =
  | 'ACTIVE'
  | 'UNAVAILABLE_AWAITING_DECISION'
  | 'REMOVED_BY_CUSTOMER'
  | 'REPLACED_AWAITING_CONFIRMATION'
  | 'RESOLVED';

export interface OrderItem {
  itemId: string;
  productId: string;
  productName: string;
  productImage?: string;
  unitPrice: number;
  quantity: number;
  selectedVariation?: ProductVariation | null;
  selectedAddOns?: ProductAddOn[];
  removedIngredients?: string[];
  specialInstructions?: string;
  itemDecisionStatus: ItemDecisionStatus;
  unavailabilityReason?: string;
  replacementOffer?: {
    productId: string;
    productName: string;
    unitPrice: number;
    variation?: any;
    addOns?: any[];
  } | null;
}

export interface Order {
  _id: string;
  orderNumber: string;
  tableSessionId: string;
  tableId: string;
  tableNumber: number;
  status: OrderStatus;
  idempotencyKey?: string;
  items: OrderItem[];
  totalAmount: number;
  submittedAt: string;
  acceptedAt?: string | null;
  startedAt?: string | null;
  readyAt?: string | null;
  cancelledAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CartItem {
  id: string; // unique local ID for item line
  product: import('./menu.model').Product;
  quantity: number;
  selectedVariation?: ProductVariation | null;
  selectedAddOns: ProductAddOn[];
  removedIngredients: string[];
  specialInstructions: string;
  unitPrice: number;
  lineTotal: number;
}
