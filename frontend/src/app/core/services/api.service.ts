import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../models/api-response.model';
import { Table, TableOverviewItem } from '../models/table.model';
import { TableSession, SessionDetailsResponse } from '../models/session.model';
import { MenuResponse } from '../models/menu.model';
import { Order } from '../models/order.model';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  // ---------------- Customer API ----------------
  getCustomerTables(): Observable<TableOverviewItem[]> {
    return this.http
      .get<ApiResponse<TableOverviewItem[]>>(`${this.apiUrl}/customer/tables`)
      .pipe(map(res => res.data));
  }

  resolveQrToken(qrToken: string): Observable<{ table: Table; session: TableSession; isNewSession: boolean }> {
    return this.http
      .get<ApiResponse<{ table: Table; session: TableSession; isNewSession: boolean }>>(
        `${this.apiUrl}/customer/session/resolve/${qrToken}`
      )
      .pipe(map(res => res.data));
  }

  getMenu(): Observable<MenuResponse> {
    return this.http
      .get<ApiResponse<MenuResponse>>(`${this.apiUrl}/customer/menu`)
      .pipe(map(res => res.data));
  }

  submitOrder(payload: {
    tableSessionId: string;
    items: any[];
    idempotencyKey?: string;
  }): Observable<{ order: Order; isDuplicate: boolean }> {
    return this.http
      .post<ApiResponse<{ order: Order; isDuplicate: boolean }>>(
        `${this.apiUrl}/customer/orders`,
        payload
      )
      .pipe(map(res => res.data));
  }

  getSessionOrders(sessionId: string): Observable<Order[]> {
    return this.http
      .get<ApiResponse<Order[]>>(`${this.apiUrl}/customer/sessions/${sessionId}/orders`)
      .pipe(map(res => res.data));
  }

  modifyOrder(orderId: string, items: any[]): Observable<Order> {
    return this.http
      .put<ApiResponse<Order>>(`${this.apiUrl}/customer/orders/${orderId}`, { items })
      .pipe(map(res => res.data));
  }

  cancelOrder(orderId: string, reason?: string): Observable<Order> {
    return this.http
      .post<ApiResponse<Order>>(`${this.apiUrl}/customer/orders/${orderId}/cancel`, { reason })
      .pipe(map(res => res.data));
  }

  respondToItemDecision(
    orderId: string,
    itemId: string,
    action: 'REMOVE' | 'REPLACE',
    replacementDetails?: any
  ): Observable<{ order: Order; resolvedItem: any }> {
    return this.http
      .post<ApiResponse<{ order: Order; resolvedItem: any }>>(
        `${this.apiUrl}/customer/orders/${orderId}/items/${itemId}/decision`,
        { action, replacementDetails }
      )
      .pipe(map(res => res.data));
  }

  // ---------------- Kitchen API ----------------
  getKitchenActiveOrders(): Observable<Order[]> {
    return this.http
      .get<ApiResponse<Order[]>>(`${this.apiUrl}/kitchen/orders/active`)
      .pipe(map(res => res.data));
  }

  acceptKitchenOrder(orderId: string): Observable<Order> {
    return this.http
      .post<ApiResponse<Order>>(`${this.apiUrl}/kitchen/orders/${orderId}/accept`, {})
      .pipe(map(res => res.data));
  }

  startKitchenOrder(orderId: string): Observable<Order> {
    return this.http
      .post<ApiResponse<Order>>(`${this.apiUrl}/kitchen/orders/${orderId}/start`, {})
      .pipe(map(res => res.data));
  }

  readyKitchenOrder(orderId: string): Observable<Order> {
    return this.http
      .post<ApiResponse<Order>>(`${this.apiUrl}/kitchen/orders/${orderId}/ready`, {})
      .pipe(map(res => res.data));
  }

  markKitchenItemUnavailable(
    orderId: string,
    itemId: string,
    reason: string,
    replacementProductId?: string | null
  ): Observable<{ order: Order; affectedItem: any }> {
    return this.http
      .post<ApiResponse<{ order: Order; affectedItem: any }>>(
        `${this.apiUrl}/kitchen/orders/${orderId}/items/${itemId}/unavailable`,
        { reason, replacementProductId }
      )
      .pipe(map(res => res.data));
  }

  getKitchenOrderHistory(limit = 30): Observable<Order[]> {
    return this.http
      .get<ApiResponse<Order[]>>(`${this.apiUrl}/kitchen/orders/history?limit=${limit}`)
      .pipe(map(res => res.data));
  }

  // ---------------- Cashier API ----------------
  getCashierTablesOverview(): Observable<TableOverviewItem[]> {
    return this.http
      .get<ApiResponse<TableOverviewItem[]>>(`${this.apiUrl}/cashier/tables`)
      .pipe(map(res => res.data));
  }

  getCashierSessionDetails(sessionId: string): Observable<SessionDetailsResponse> {
    return this.http
      .get<ApiResponse<SessionDetailsResponse>>(`${this.apiUrl}/cashier/sessions/${sessionId}`)
      .pipe(map(res => res.data));
  }

  confirmCashierPayment(
    sessionId: string,
    method: 'CASH' | 'VISA',
    cashierNote?: string
  ): Observable<any> {
    return this.http
      .post<ApiResponse<any>>(`${this.apiUrl}/cashier/sessions/${sessionId}/pay`, {
        method,
        cashierNote
      })
      .pipe(map(res => res.data));
  }

  // ---------------- Admin API ----------------
  getAdminStats(): Observable<any> {
    return this.http
      .get<ApiResponse<any>>(`${this.apiUrl}/admin/stats`)
      .pipe(map(res => res.data));
  }

  toggleProductAvailability(productId: string, isAvailable: boolean): Observable<any> {
    return this.http
      .patch<ApiResponse<any>>(`${this.apiUrl}/admin/products/${productId}/availability`, {
        isAvailable
      })
      .pipe(map(res => res.data));
  }

  updateProduct(productId: string, data: any): Observable<any> {
    return this.http
      .put<ApiResponse<any>>(`${this.apiUrl}/admin/products/${productId}`, data)
      .pipe(map(res => res.data));
  }

  createProduct(data: any): Observable<any> {
    return this.http
      .post<ApiResponse<any>>(`${this.apiUrl}/admin/products`, data)
      .pipe(map(res => res.data));
  }

  deleteProduct(productId: string): Observable<any> {
    return this.http
      .delete<ApiResponse<any>>(`${this.apiUrl}/admin/products/${productId}`)
      .pipe(map(res => res.data));
  }

  getCategories(): Observable<any[]> {
    return this.http
      .get<ApiResponse<any[]>>(`${this.apiUrl}/admin/categories`)
      .pipe(map(res => res.data));
  }

  reloadMenuFromSeed(): Observable<any> {
    return this.http
      .post<ApiResponse<any>>(`${this.apiUrl}/admin/menu/reload-seed`, {})
      .pipe(map(res => res.data));
  }

  getAdminAccessRequests(): Observable<{ requests: any[]; pendingCount: number }> {
    return this.http
      .get<ApiResponse<{ requests: any[]; pendingCount: number }>>(`${this.apiUrl}/admin/access-requests`)
      .pipe(map(res => res.data));
  }

  approveAdminRequest(adminId: string): Observable<any> {
    return this.http
      .post<ApiResponse<any>>(`${this.apiUrl}/admin/access-requests/${adminId}/approve`, {})
      .pipe(map(res => res.data));
  }

  rejectAdminRequest(adminId: string): Observable<any> {
    return this.http
      .post<ApiResponse<any>>(`${this.apiUrl}/admin/access-requests/${adminId}/reject`, {})
      .pipe(map(res => res.data));
  }

  deleteAdminUser(adminId: string): Observable<any> {
    return this.http
      .delete<ApiResponse<any>>(`${this.apiUrl}/admin/access-requests/${adminId}`)
      .pipe(map(res => res.data));
  }

  createStaffAccount(data: {
    name: string;
    email: string;
    password: string;
    role: 'CHEF' | 'CASHIER';
    note?: string;
  }): Observable<any> {
    return this.http
      .post<ApiResponse<any>>(`${this.apiUrl}/admin/staff-accounts`, data)
      .pipe(map(res => res.data));
  }
}
