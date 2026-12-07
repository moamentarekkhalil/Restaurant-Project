import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterModule } from '@angular/router';
import { ApiService } from '../../core/services/api.service';
import { SessionStateService } from '../../core/services/session-state.service';
import { CartService } from '../../core/services/cart.service';
import { Category, Product } from '../../core/models/menu.model';
import { CartItem } from '../../core/models/order.model';
import { ProductModalComponent } from '../product-modal/product-modal.component';
import { CartDrawerComponent } from '../cart-drawer/cart-drawer.component';
import { ItemDecisionModalComponent } from '../item-decision-modal/item-decision-modal.component';

@Component({
  selector: 'app-menu-view',
  standalone: true,
  imports: [
    CommonModule,
    RouterModule,
    ProductModalComponent,
    CartDrawerComponent,
    ItemDecisionModalComponent
  ],
  template: `
    <div class="menu-container">
      <!-- Session Resolution Loading / Error State -->
      @if (isResolvingSession()) {
        <div class="session-loading" style="margin-top: 100px;">
          <span class="spinner"></span> Connecting to Table Session...
        </div>
      } @else if (sessionError()) {
        <div class="session-error-card" style="margin-top: 100px;">
          <h2>⚠️ Table Access Error</h2>
          <p>{{ sessionError() }}</p>
          <a routerLink="/" class="btn-return">Select Available Table</a>
        </div>
      } @else {
        <!-- Table Greeting Header & Welcome Banner -->
        <div class="table-welcome-banner animate-fade-in" style="margin-top: 100px;">
          <div class="welcome-top">
            <span class="table-chip">Table {{ sessionState.currentTable()?.tableNumber }}</span>
            <span class="dine-in-badge">Dine-In Menu</span>
          </div>
          <h1 class="welcome-title">Welcome to Table {{ sessionState.currentTable()?.tableNumber }}</h1>
          <p class="welcome-sub">
            Order directly from your phone. Select your items, customize toppings, and your dishes will be prepared fresh by our chef.
          </p>
          <div class="welcome-actions">
            <a [routerLink]="['/table', qrToken, 'track']" class="btn-orders-tracker">
              <span>Table Orders Tracker</span>
              @if (sessionState.sessionOrders().length > 0) {
                <span class="orders-count-badge">{{ sessionState.sessionOrders().length }}</span>
              }
            </a>
          </div>
        </div>

        <!-- Real-Time Item Decision Alert if Chef flagged an item unavailable -->
        @if (sessionState.pendingUnavailableItem(); as pending) {
          <app-item-decision-modal
            [itemData]="pending"
            (resolved)="onItemDecisionResolved()"
          ></app-item-decision-modal>
        }

        <!-- Category Horizontal Pills -->
        <div class="categories-bar">
          <button
            class="cat-pill"
            [class.active]="selectedCategoryId() === 'ALL'"
            (click)="selectCategory('ALL')"
          >
            All Items
          </button>
          @for (cat of categories(); track cat._id) {
            <button
              class="cat-pill"
              [class.active]="selectedCategoryId() === cat._id"
              (click)="selectCategory(cat._id)"
            >
              {{ cat.name }}
            </button>
          }
        </div>

        <!-- Dishes Grid -->
        <div class="dishes-grid">
          @for (product of filteredProducts(); track product._id) {
            <div class="dish-card" (click)="openCustomization(product)">
              <div class="dish-img-wrap">
                <img
                  [src]="product.image"
                  [alt]="product.name"
                  class="dish-card-img"
                  loading="lazy"
                  (error)="onImgError($event)"
                />
                @if (product.variations && product.variations.length > 0) {
                  <span class="var-badge">Options Available</span>
                }
              </div>

              <div class="dish-info">
                <div class="dish-name-row">
                  <h3 class="dish-name">{{ product.name }}</h3>
                </div>
                <p class="dish-description">{{ product.description }}</p>

                <div class="dish-bottom">
                  <div class="dish-price">{{ product.basePrice }} EGP</div>
                  <button class="btn-add-dish" (click)="$event.stopPropagation(); openCustomization(product)">
                    + Add
                  </button>
                </div>
              </div>
            </div>
          }
        </div>

        <!-- Floating Cart Bar (Bottom Sticky) -->
        @if (cart.itemCount() > 0) {
          <div class="floating-cart-bar animate-fade-in" (click)="openCartDrawer()">
            <div class="cart-left">
              <span class="cart-count-badge">{{ cart.itemCount() }}</span>
              <span class="cart-label">View Order Cart</span>
            </div>
            <div class="cart-right">
              <span class="cart-price">{{ cart.cartTotal() }} EGP</span>
              <span class="cart-arrow">→</span>
            </div>
          </div>
        }

        <!-- Product Customization Modal -->
        @if (activeProduct()) {
          <app-product-modal
            [product]="activeProduct()!"
            (close)="activeProduct.set(null)"
            (add)="onAddToCart($event)"
          ></app-product-modal>
        }

        <!-- Cart Drawer -->
        @if (isCartOpen()) {
          <app-cart-drawer
            (close)="isCartOpen.set(false)"
            (orderSubmitted)="onOrderPlaced()"
          ></app-cart-drawer>
        }
      }
    </div>
  `,
  styles: [`
    .menu-container {
      max-width: 900px;
      margin: 0 auto;
      padding: 16px 16px 90px;
    }

    .session-loading {
      text-align: center;
      padding: 60px 20px;
      font-size: 1.1rem;
      font-weight: 700;
      color: var(--text-secondary);
    }

    .session-error-card {
      background: white;
      border: 1px solid #fecaca;
      border-radius: var(--radius-lg);
      padding: 30px 20px;
      text-align: center;
      max-width: 480px;
      margin: 40px auto;
    }

    .session-error-card h2 {
      color: #dc2626;
      margin-bottom: 10px;
    }

    .btn-return {
      display: inline-block;
      margin-top: 18px;
      background: var(--primary);
      color: white;
      padding: 10px 18px;
      border-radius: var(--radius-md);
      font-weight: 700;
      text-decoration: none;
    }

    .table-welcome-banner {
      background: linear-gradient(135deg, #1e293b 0%, #0f172a 100%);
      color: white;
      padding: 20px 22px;
      border-radius: var(--radius-lg);
      margin-bottom: 20px;
      box-shadow: var(--shadow-sm);
    }

    .welcome-top {
      display: flex;
      gap: 8px;
      align-items: center;
      margin-bottom: 10px;
    }

    .dine-in-badge {
      background: rgba(255, 255, 255, 0.15);
      color: #e2e8f0;
      font-size: 0.72rem;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: var(--radius-full);
      text-transform: uppercase;
    }

    .welcome-title {
      font-size: 1.45rem;
      font-weight: 900;
      letter-spacing: -0.01em;
      margin-bottom: 6px;
    }

    .welcome-sub {
      font-size: 0.88rem;
      color: #94a3b8;
      line-height: 1.45;
      margin-bottom: 14px;
    }

    .welcome-actions {
      display: flex;
      justify-content: flex-start;
    }

    .table-chip {
      background: var(--primary);
      color: white;
      font-size: 0.75rem;
      font-weight: 800;
      padding: 3px 10px;
      border-radius: var(--radius-full);
      text-transform: uppercase;
      letter-spacing: 0.05em;
    }

    .btn-orders-tracker {
      display: flex;
      align-items: center;
      gap: 6px;
      background: white;
      border: 1px solid var(--border-subtle);
      padding: 8px 14px;
      border-radius: var(--radius-full);
      font-size: 0.82rem;
      font-weight: 700;
      color: var(--text-primary);
      text-decoration: none;
      box-shadow: var(--shadow-sm);
    }

    .orders-count-badge {
      background: var(--primary);
      color: white;
      width: 20px;
      height: 20px;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.75rem;
    }

    /* Category Pill Slider */
    .categories-bar {
      display: flex;
      gap: 8px;
      overflow-x: auto;
      padding-bottom: 8px;
      margin-bottom: 20px;
      scrollbar-width: none;
    }

    .categories-bar::-webkit-scrollbar {
      display: none;
    }

    .cat-pill {
      white-space: nowrap;
      padding: 8px 16px;
      border-radius: var(--radius-full);
      font-size: 0.85rem;
      font-weight: 700;
      background: white;
      color: var(--text-secondary);
      border: 1px solid var(--border-subtle);
      transition: all 0.15s ease;
    }

    .cat-pill.active {
      background: var(--primary);
      color: white;
      border-color: var(--primary);
      box-shadow: 0 4px 10px rgba(220, 38, 38, 0.25);
    }

    /* Dishes Grid */
    .dishes-grid {
      display: grid;
      grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
      gap: 16px;
    }

    .dish-card {
      background: white;
      border-radius: var(--radius-lg);
      border: 1px solid var(--border-subtle);
      overflow: hidden;
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
      cursor: pointer;
      transition: transform 0.15s ease, box-shadow 0.15s ease;
    }

    .dish-card:hover {
      transform: translateY(-2px);
      box-shadow: var(--shadow-md);
    }

    .dish-img-wrap {
      height: 160px;
      position: relative;
      background-color: #f1f5f9;
      overflow: hidden;
    }

    .dish-card-img {
      width: 100%;
      height: 100%;
      object-fit: cover;
      display: block;
      transition: transform 0.25s ease;
    }

    .dish-card:hover .dish-card-img {
      transform: scale(1.05);
    }

    .var-badge {
      position: absolute;
      bottom: 8px;
      left: 8px;
      background: rgba(15, 23, 42, 0.75);
      color: white;
      font-size: 0.7rem;
      font-weight: 700;
      padding: 3px 8px;
      border-radius: var(--radius-sm);
    }

    .dish-info {
      padding: 14px;
      display: flex;
      flex-direction: column;
      flex: 1;
      gap: 8px;
    }

    .dish-name {
      font-size: 1rem;
      font-weight: 700;
      color: var(--text-primary);
    }

    .dish-description {
      font-size: 0.8rem;
      color: var(--text-secondary);
      line-height: 1.4;
      display: -webkit-box;
      -webkit-line-clamp: 2;
      -webkit-box-orient: vertical;
      overflow: hidden;
    }

    .dish-bottom {
      margin-top: auto;
      display: flex;
      justify-content: space-between;
      align-items: center;
      padding-top: 6px;
    }

    .dish-price {
      font-size: 1.05rem;
      font-weight: 800;
      color: var(--primary);
    }

    .btn-add-dish {
      background: var(--primary-light);
      color: var(--primary-dark);
      padding: 6px 12px;
      border-radius: var(--radius-md);
      font-weight: 700;
      font-size: 0.85rem;
    }

    .btn-add-dish:hover {
      background: var(--primary);
      color: white;
    }

    /* Floating Cart Sticky Bar */
    .floating-cart-bar {
      position: fixed;
      bottom: 16px;
      left: 16px;
      right: 16px;
      max-width: 600px;
      margin: 0 auto;
      background: var(--primary);
      color: white;
      padding: 14px 20px;
      border-radius: var(--radius-full);
      box-shadow: 0 10px 25px rgba(220, 38, 38, 0.4);
      display: flex;
      justify-content: space-between;
      align-items: center;
      cursor: pointer;
      z-index: 90;
    }

    .cart-left {
      display: flex;
      align-items: center;
      gap: 10px;
    }

    .cart-count-badge {
      background: white;
      color: var(--primary);
      font-weight: 800;
      width: 24px;
      height: 24px;
      border-radius: 50%;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      font-size: 0.85rem;
    }

    .cart-label {
      font-weight: 700;
      font-size: 0.95rem;
    }

    .cart-right {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .cart-price {
      font-weight: 800;
      font-size: 1.1rem;
    }

    .cart-arrow {
      font-size: 1.2rem;
    }
  `]
})
export class MenuViewComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private api = inject(ApiService);
  sessionState = inject(SessionStateService);
  cart = inject(CartService);

  qrToken = '';
  isResolvingSession = signal<boolean>(true);
  sessionError = signal<string | null>(null);

  categories = signal<Category[]>([]);
  products = signal<Product[]>([]);
  selectedCategoryId = signal<string>('ALL');

  activeProduct = signal<Product | null>(null);
  isCartOpen = signal<boolean>(false);

  ngOnInit() {
    this.route.params.subscribe(params => {
      this.qrToken = params['qrToken'];
      if (this.qrToken) {
        this.resolveTableSession(this.qrToken);
      }
    });

    this.loadMenu();
  }

  resolveTableSession(token: string) {
    this.isResolvingSession.set(true);
    this.sessionError.set(null);

    this.api.resolveQrToken(token).subscribe({
      next: (res) => {
        this.sessionState.initSession(res.table, res.session);
        this.isResolvingSession.set(false);
      },
      error: (err) => {
        this.isResolvingSession.set(false);
        this.sessionError.set(err.error?.message || 'Could not resolve table QR token.');
      }
    });
  }

  loadMenu() {
    this.api.getMenu().subscribe({
      next: (menu) => {
        this.categories.set(menu.categories);
        this.products.set(menu.products);
      },
      error: (err) => console.error('Menu load error:', err)
    });
  }

  selectCategory(catId: string) {
    this.selectedCategoryId.set(catId);
  }

  filteredProducts() {
    const catId = this.selectedCategoryId();
    if (catId === 'ALL') return this.products();
    return this.products().filter(p => {
      const cId = typeof p.categoryId === 'string' ? p.categoryId : p.categoryId?._id;
      return cId === catId;
    });
  }

  openCustomization(product: Product) {
    this.activeProduct.set(product);
  }

  onAddToCart(item: CartItem) {
    this.cart.addToCart(item);
  }

  openCartDrawer() {
    this.isCartOpen.set(true);
  }

  onOrderPlaced() {
    // Refresh session orders immediately
    const sess = this.sessionState.currentSession();
    if (sess) {
      this.sessionState.loadOrders(sess._id);
    }
  }

  onImgError(event: Event) {
    const target = event.target as HTMLImageElement;
    target.src = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format&fit=crop&q=60';
  }

  onItemDecisionResolved() {
    const sess = this.sessionState.currentSession();
    if (sess) {
      this.sessionState.loadOrders(sess._id);
    }
  }
}
