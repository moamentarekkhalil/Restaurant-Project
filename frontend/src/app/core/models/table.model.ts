export interface Table {
  _id: string;
  tableNumber: number;
  qrToken: string;
  isActive: boolean;
  currentSessionId?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface TableOverviewItem {
  tableId: string;
  tableNumber: number;
  qrToken: string;
  isActive: boolean;
  isOccupied: boolean;
  activeSessionId: string | null;
  startedAt: string | null;
  ordersCount: number;
  nonFinalOrdersCount: number;
  sessionTotal: number;
  paymentStatus: 'UNPAID' | 'PAID' | 'N/A';
}
