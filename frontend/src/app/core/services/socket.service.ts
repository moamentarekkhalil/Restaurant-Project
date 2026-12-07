import { Injectable, NgZone, inject } from '@angular/core';
import { Observable, Subject } from 'rxjs';
import { io, Socket } from 'socket.io-client';
import { environment } from '../../../environments/environment';
import { Order } from '../models/order.model';

@Injectable({
  providedIn: 'root'
})
export class SocketService {
  private socket!: Socket;
  private zone = inject(NgZone);

  // Real-time Event Subjects
  private newOrderSubject = new Subject<Order>();
  private orderStatusUpdatedSubject = new Subject<Order>();
  private orderModifiedSubject = new Subject<Order>();
  private orderCancelledSubject = new Subject<Order>();
  private itemUnavailableSubject = new Subject<{ orderId: string; affectedItem: any }>();
  private itemDecisionResolvedSubject = new Subject<{ orderId: string; resolvedItem: any; order: Order }>();
  private sessionUpdatedSubject = new Subject<any>();
  private paymentCompletedSubject = new Subject<any>();
  private sessionClosedSubject = new Subject<any>();
  private adminAccessUpdatedSubject = new Subject<any>();

  public onNewOrder$ = this.newOrderSubject.asObservable();
  public onOrderStatusUpdated$ = this.orderStatusUpdatedSubject.asObservable();
  public onOrderModified$ = this.orderModifiedSubject.asObservable();
  public onOrderCancelled$ = this.orderCancelledSubject.asObservable();
  public onItemUnavailable$ = this.itemUnavailableSubject.asObservable();
  public onItemDecisionResolved$ = this.itemDecisionResolvedSubject.asObservable();
  public onSessionUpdated$ = this.sessionUpdatedSubject.asObservable();
  public onPaymentCompleted$ = this.paymentCompletedSubject.asObservable();
  public onSessionClosed$ = this.sessionClosedSubject.asObservable();
  public onAdminAccessUpdated$ = this.adminAccessUpdatedSubject.asObservable();

  constructor() {
    this.connect();
  }

  private connect() {
    this.socket = io(environment.socketUrl, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
      reconnectionDelay: 1000
    });

    this.socket.on('connect', () => {
      console.log('[SocketService] Connected with ID:', this.socket.id);
    });

    this.socket.on('new-order', (order: Order) => {
      this.zone.run(() => this.newOrderSubject.next(order));
    });

    this.socket.on('order-created', (order: Order) => {
      this.zone.run(() => this.newOrderSubject.next(order));
    });

    this.socket.on('order-status-updated', (order: Order) => {
      this.zone.run(() => this.orderStatusUpdatedSubject.next(order));
    });

    this.socket.on('order-modified', (order: Order) => {
      this.zone.run(() => this.orderModifiedSubject.next(order));
    });

    this.socket.on('order-cancelled', (order: Order) => {
      this.zone.run(() => this.orderCancelledSubject.next(order));
    });

    this.socket.on('item-unavailable', (data: any) => {
      this.zone.run(() => this.itemUnavailableSubject.next(data));
    });

    this.socket.on('item-decision-resolved', (data: any) => {
      this.zone.run(() => this.itemDecisionResolvedSubject.next(data));
    });

    this.socket.on('session-updated', (session: any) => {
      this.zone.run(() => this.sessionUpdatedSubject.next(session));
    });

    this.socket.on('payment-completed', (data: any) => {
      this.zone.run(() => this.paymentCompletedSubject.next(data));
    });

    this.socket.on('session-closed', (data: any) => {
      this.zone.run(() => this.sessionClosedSubject.next(data));
    });

    this.socket.on('admin-access-updated', (data: any) => {
      this.zone.run(() => this.adminAccessUpdatedSubject.next(data));
    });
  }

  // Room subscriptions
  joinSession(sessionId: string) {
    if (this.socket && sessionId) {
      this.socket.emit('join-session', sessionId);
    }
  }

  leaveSession(sessionId: string) {
    if (this.socket && sessionId) {
      this.socket.emit('leave-session', sessionId);
    }
  }

  joinKitchen() {
    if (this.socket) {
      this.socket.emit('join-kitchen');
    }
  }

  joinCashier() {
    if (this.socket) {
      this.socket.emit('join-cashier');
    }
  }

  joinAdmin() {
    if (this.socket) {
      this.socket.emit('join-admin');
    }
  }
}
