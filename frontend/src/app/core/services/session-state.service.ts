import { Injectable, signal, inject } from '@angular/core';
import { Table } from '../models/table.model';
import { TableSession } from '../models/session.model';
import { Order } from '../models/order.model';
import { ApiService } from './api.service';
import { SocketService } from './socket.service';

@Injectable({
  providedIn: 'root'
})
export class SessionStateService {
  private api = inject(ApiService);
  private socket = inject(SocketService);

  public currentTable = signal<Table | null>(null);
  public currentSession = signal<TableSession | null>(null);
  public sessionOrders = signal<Order[]>([]);
  public isLoadingOrders = signal<boolean>(false);
  public pendingUnavailableItem = signal<{ orderId: string; item: any } | null>(null);

  constructor() {
    this.listenToSocketEvents();
  }

  initSession(table: Table, session: TableSession) {
    this.currentTable.set(table);
    this.currentSession.set(session);

    // Join table session room
    this.socket.joinSession(session._id);

    // Load session orders
    this.loadOrders(session._id);
  }

  loadOrders(sessionId: string) {
    this.isLoadingOrders.set(true);
    this.api.getSessionOrders(sessionId).subscribe({
      next: (orders) => {
        this.sessionOrders.set(orders);
        this.isLoadingOrders.set(false);
        this.checkPendingUnavailableItems(orders);
      },
      error: (err) => {
        console.error('Failed to load session orders:', err);
        this.isLoadingOrders.set(false);
      }
    });
  }

  private checkPendingUnavailableItems(orders: Order[]) {
    for (const order of orders) {
      if (order.status !== 'CANCELLED' && order.status !== 'READY') {
        const awaiting = order.items.find(i => i.itemDecisionStatus === 'UNAVAILABLE_AWAITING_DECISION');
        if (awaiting) {
          this.pendingUnavailableItem.set({ orderId: order._id, item: awaiting });
          return;
        }
      }
    }
    this.pendingUnavailableItem.set(null);
  }

  private listenToSocketEvents() {
    // When a new order is created in this session
    this.socket.onNewOrder$.subscribe((order) => {
      const sess = this.currentSession();
      if (sess && order.tableSessionId === sess._id) {
        this.sessionOrders.update(orders => {
          const exists = orders.some(o => o._id === order._id);
          if (exists) return orders.map(o => o._id === order._id ? order : o);
          return [...orders, order];
        });
      }
    });

    // When order status is updated (ACCEPTED, IN_PROGRESS, READY)
    this.socket.onOrderStatusUpdated$.subscribe((order) => {
      const sess = this.currentSession();
      if (sess && order.tableSessionId === sess._id) {
        this.sessionOrders.update(orders =>
          orders.map(o => o._id === order._id ? order : o)
        );
      }
    });

    // When order is modified
    this.socket.onOrderModified$.subscribe((order) => {
      const sess = this.currentSession();
      if (sess && order.tableSessionId === sess._id) {
        this.sessionOrders.update(orders =>
          orders.map(o => o._id === order._id ? order : o)
        );
      }
    });

    // When order is cancelled
    this.socket.onOrderCancelled$.subscribe((order) => {
      const sess = this.currentSession();
      if (sess && order.tableSessionId === sess._id) {
        this.sessionOrders.update(orders =>
          orders.map(o => o._id === order._id ? order : o)
        );
      }
    });

    // Real-time notification of item unavailable
    this.socket.onItemUnavailable$.subscribe(({ orderId, affectedItem }) => {
      this.pendingUnavailableItem.set({ orderId, item: affectedItem });
      // Refresh orders
      const sess = this.currentSession();
      if (sess) this.loadOrders(sess._id);
    });

    // Real-time notification of resolved item decision
    this.socket.onItemDecisionResolved$.subscribe(({ orderId, resolvedItem, order }) => {
      this.pendingUnavailableItem.set(null);
      const sess = this.currentSession();
      if (sess) this.loadOrders(sess._id);
    });

    // When session is closed by cashier
    this.socket.onSessionClosed$.subscribe(() => {
      // Clear session state
      this.currentSession.set(null);
      this.sessionOrders.set([]);
    });
  }
}
