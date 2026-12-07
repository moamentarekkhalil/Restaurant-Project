export interface PaymentRecord {
  method: 'CASH' | 'VISA';
  amount: number;
  paidAt: string;
  cashierNote?: string;
}

export interface TableSession {
  _id: string;
  tableId: string;
  tableNumber: number;
  status: 'ACTIVE' | 'COMPLETED';
  totalAmount: number;
  payment?: PaymentRecord | null;
  startedAt: string;
  closedAt?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface SessionDetailsResponse {
  session: TableSession;
  table: {
    _id: string;
    tableNumber: number;
    qrToken: string;
    isActive: boolean;
  };
  orders: import('./order.model').Order[];
  readyOrdersCount: number;
  cancelledOrdersCount: number;
  invoiceTotal: number;
  canCheckout: boolean;
  blockerReasons: string[];
}
