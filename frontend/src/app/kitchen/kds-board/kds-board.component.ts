import { Component, OnInit, OnDestroy, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ApiService } from '../../core/services/api.service';
import { SocketService } from '../../core/services/socket.service';
import { KitchenAuthService } from '../../core/services/kitchen-auth.service';
import { Order, OrderStatus } from '../../core/models/order.model';
import { KdsOrderCardComponent } from '../kds-order-card/kds-order-card.component';
import { KdsUnavailableModalComponent } from '../kds-unavailable-modal/kds-unavailable-modal.component';
import { KdsTicketPrintComponent } from '../kds-ticket-print/kds-ticket-print.component';
import { KdsHistoryComponent } from '../kds-history/kds-history.component';

@Component({
  selector: 'app-kds-board',
  standalone: true,
  imports: [
    CommonModule,
    KdsOrderCardComponent,
    KdsUnavailableModalComponent,
    KdsTicketPrintComponent,
    KdsHistoryComponent
  ],
  template: `
    <div class="kds-screen">
      <!-- KDS Top Landscape Control Bar -->
      <header class="kds-header">
        <div class="header-left">
          <div class="station-tag"> KITCHEN DISPLAY SYSTEM</div>
        </div>

        <div class="header-right">
          <!-- Filter Tabs -->
          <div class="filter-pills">
            <button
              class="pill"
              [class.active]="currentFilter() === 'ALL'"
              (click)="setFilter('ALL')"
            >
              All ({{ activeOrders().length }})
            </button>
            <button
              class="pill"
              [class.active]="currentFilter() === 'SUBMITTED'"
              (click)="setFilter('SUBMITTED')"
            >
              New ({{ countByStatus('SUBMITTED') }})
            </button>
            <button
              class="pill"
              [class.active]="currentFilter() === 'IN_PROGRESS'"
              (click)="setFilter('IN_PROGRESS')"
            >
              Cooking ({{ countByStatus('IN_PROGRESS') }})
            </button>
          </div>

          <!-- History Button -->
          <button class="btn-history" (click)="showHistory.set(true)">
            📜 History
          </button>

          @if (kitchenAuth.currentChef(); as chef) {
            <span class="chef-pill">👨‍🍳 {{ chef.name }}</span>
          }
          <button class="btn-logout-kds" (click)="kitchenAuth.logout()">
            🚪 Logout
          </button>
        </div>
      </header>

      <!-- Active Orders Carousel / Grid (Arrival Order FIFO) -->
      <main class="kds-main-grid">
        @if (isLoading()) {
          <div class="empty-kds">
            <span class="spinner"></span> Loading orders...
          </div>
        } @else if (filteredOrders().length === 0) {
          <div class="empty-kds">
            <h2>All Orders Cleared!</h2>
            <p>New orders will automatically pop up in real time via Socket.IO</p>
          </div>
        } @else {
          <div class="orders-track">
            @for (order of filteredOrders(); track order._id) {
              <div class="kds-card-column animate-fade-in">
                <app-kds-order-card
                  [order]="order"
                  (transition)="handleTransition(order._id, $event)"
                  (flagUnavailable)="openUnavailableModal($event)"
                  (printTicket)="printTicketForOrder($event)"
                ></app-kds-order-card>
              </div>
            }
          </div>
        }
      </main>

      <!-- Out of Stock / Unavailability Modal -->
      @if (flaggingOrder()) {
        <app-kds-unavailable-modal
          [order]="flaggingOrder()!"
          (close)="flaggingOrder.set(null)"
          (itemFlagged)="refreshOrders()"
        ></app-kds-unavailable-modal>
      }

      <!-- Kitchen History Modal -->
      @if (showHistory()) {
        <app-kds-history (close)="showHistory.set(false)"></app-kds-history>
      }

      <!-- Printable Ticket Component (Hidden except during window.print()) -->
      @if (printingOrder()) {
        <app-kds-ticket-print [order]="printingOrder()!"></app-kds-ticket-print>
      }
    </div>
  `,
  styles: [`
    .kds-screen {
      background: #0b0f19;
      color: #f8fafc;
      min-height: 100vh;
      display: flex;
      flex-direction: column;
    }

    .kds-header {
      background: #0f172a;
      border-bottom: 2px solid #1e293b;
      padding: 12px 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 16px;
    }

    .header-left {
      display: flex;
      align-items: center;
      gap: 20px;
    }

    .station-tag {
      font-size: 1.15rem;
      font-weight: 900;
      color: #38bdf8;
      letter-spacing: 0.05em;
    }

    .order-counter {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .count-badge {
      background: #ef4444;
      color: white;
      font-size: 1rem;
      font-weight: 900;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
    }

    .count-label {
      font-size: 0.85rem;
      color: #94a3b8;
      font-weight: 600;
    }

    .header-right {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .filter-pills {
      display: flex;
      background: #1e293b;
      padding: 4px;
      border-radius: var(--radius-md);
      gap: 4px;
    }

    .filter-pills .pill {
      background: none;
      color: #94a3b8;
      padding: 6px 12px;
      border-radius: var(--radius-sm);
      font-size: 0.82rem;
      font-weight: 700;
      transition: all 0.15s ease;
    }

    .filter-pills .pill.active {
      background: #38bdf8;
      color: #0f172a;
    }

    .btn-history {
      background: #1e293b;
      color: #f8fafc;
      padding: 8px 16px;
      border-radius: var(--radius-md);
      font-weight: 700;
      font-size: 0.85rem;
      border: 1px solid #334155;
    }

    .chef-pill {
      background: #0c4a6e;
      color: #bae6fd;
      padding: 6px 12px;
      border-radius: 999px;
      font-size: 0.8rem;
      font-weight: 800;
    }

    .btn-logout-kds {
      background: #7f1d1d;
      color: #fecaca;
      border: 1px solid #991b1b;
      padding: 7px 14px;
      border-radius: var(--radius-md);
      font-size: 0.82rem;
      font-weight: 800;
      cursor: pointer;
    }

    .kds-main-grid {
      flex: 1;
      padding: 20px;
      overflow-x: auto;
      overflow-y: hidden;
    }

    .orders-track {
      display: flex;
      gap: 20px;
      align-items: flex-start;
      height: calc(100vh - 110px);
    }

    .kds-card-column {
      width: 340px;
      flex-shrink: 0;
      height: 100%;
      display: flex;
      flex-direction: column;
    }

    .kds-card-column app-kds-order-card {
      height: 100%;
      display: flex;
      flex-direction: column;
    }

    .empty-kds {
      text-align: center;
      margin: 100px auto;
      color: #64748b;
    }

    .chef-icon {
      font-size: 4rem;
      display: block;
      margin-bottom: 16px;
    }

    .empty-kds h2 {
      font-size: 1.8rem;
      color: #f8fafc;
      margin-bottom: 8px;
    }

    .empty-kds p {
      font-size: 1rem;
      color: #94a3b8;
    }
  `]
})
export class KdsBoardComponent implements OnInit, OnDestroy {
  private api = inject(ApiService);
  private socket = inject(SocketService);
  kitchenAuth = inject(KitchenAuthService);

  activeOrders = signal<Order[]>([]);
  isLoading = signal<boolean>(true);
  currentFilter = signal<string>('ALL');

  flaggingOrder = signal<Order | null>(null);
  printingOrder = signal<Order | null>(null);
  showHistory = signal<boolean>(false);

  ngOnInit() {
    this.socket.joinKitchen();
    this.loadActiveOrders();
    this.setupSocketListeners();
  }

  ngOnDestroy() {
    // Socket persists
  }

  loadActiveOrders() {
    this.isLoading.set(true);
    this.api.getKitchenActiveOrders().subscribe({
      next: (orders) => {
        this.activeOrders.set(orders);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Failed to load active orders:', err);
        this.isLoading.set(false);
      }
    });
  }

  refreshOrders() {
    this.api.getKitchenActiveOrders().subscribe({
      next: (orders) => this.activeOrders.set(orders),
      error: (err) => console.error(err)
    });
  }

  private setupSocketListeners() {
    // New order arrives
    this.socket.onNewOrder$.subscribe((newOrder) => {
      this.activeOrders.update(orders => {
        const exists = orders.some(o => o._id === newOrder._id);
        if (exists) return orders;
        return [...orders, newOrder];
      });
    });

    // Status updated (Accepted, In Progress, Ready, Cancelled)
    this.socket.onOrderStatusUpdated$.subscribe((updatedOrder) => {
      if (updatedOrder.status === 'READY' || updatedOrder.status === 'CANCELLED') {
        // Remove from active queue
        this.activeOrders.update(orders => orders.filter(o => o._id !== updatedOrder._id));
      } else {
        // Update status in place
        this.activeOrders.update(orders =>
          orders.map(o => o._id === updatedOrder._id ? updatedOrder : o)
        );
      }
    });

    // Order modified by customer
    this.socket.onOrderModified$.subscribe((modOrder) => {
      this.activeOrders.update(orders =>
        orders.map(o => o._id === modOrder._id ? modOrder : o)
      );
    });

    // Order cancelled
    this.socket.onOrderCancelled$.subscribe((cancelledOrder) => {
      this.activeOrders.update(orders =>
        orders.filter(o => o._id !== cancelledOrder._id)
      );
    });

    // Item decision resolved
    this.socket.onItemDecisionResolved$.subscribe(() => {
      this.refreshOrders();
    });
  }

  setFilter(filter: string) {
    this.currentFilter.set(filter);
  }

  countByStatus(status: OrderStatus): number {
    return this.activeOrders().filter(o => o.status === status).length;
  }

  filteredOrders() {
    const f = this.currentFilter();
    if (f === 'ALL') return this.activeOrders();
    return this.activeOrders().filter(o => o.status === f);
  }

  handleTransition(orderId: string, targetStatus: OrderStatus) {
    if (targetStatus === 'ACCEPTED') {
      this.api.acceptKitchenOrder(orderId).subscribe({
        next: (res) => this.updateOrderInList(res),
        error: (err) => alert(err.error?.message || 'Failed to accept order')
      });
    } else if (targetStatus === 'IN_PROGRESS') {
      this.api.startKitchenOrder(orderId).subscribe({
        next: (res) => this.updateOrderInList(res),
        error: (err) => alert(err.error?.message || 'Failed to start preparation')
      });
    } else if (targetStatus === 'READY') {
      this.api.readyKitchenOrder(orderId).subscribe({
        next: (res) => {
          // Remove ready order from active screen
          this.activeOrders.update(orders => orders.filter(o => o._id !== orderId));
        },
        error: (err) => alert(err.error?.message || 'Failed to mark ready')
      });
    }
  }

  private updateOrderInList(updated: Order) {
    this.activeOrders.update(orders =>
      orders.map(o => o._id === updated._id ? updated : o)
    );
  }

  openUnavailableModal(order: Order) {
    this.flaggingOrder.set(order);
  }

  printTicketForOrder(order: Order) {
    this.printingOrder.set(order);
    setTimeout(() => {
      window.print();
    }, 200);
  }
}
