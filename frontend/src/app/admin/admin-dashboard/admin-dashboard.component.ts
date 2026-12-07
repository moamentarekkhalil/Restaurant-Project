import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api.service';
import { SocketService } from '../../core/services/socket.service';
import { AdminAuthService } from '../../core/services/admin-auth.service';

@Component({
  selector: 'app-admin-dashboard',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  template: `
    <div class="admin-dashboard-container">
      <!-- Top Executive Header -->
      <header class="dashboard-header" style="margin-top: 80px">
        <div class="header-titles">
          <div class="tag-admin">EXECUTIVE MANAGEMENT</div>
          <h1>RoboBite Admin Dashboard</h1>
          <p class="subtitle">Good Food - Smart Service — Live financial audit, sales charts, inventory control, and admin access management.</p>
        </div>

        <div class="header-actions">
          <a routerLink="/staff/qr-codes" class="btn-qr-link">
            📱 Table QR Codes
          </a>
          <button class="btn-refresh-stats" (click)="loadStats()">
            🔄 Refresh
          </button>
        </div>
      </header>

      @if (isLoading()) {
        <div class="loading-state">
          <span class="spinner"></span> Loading comprehensive restaurant analytics...
        </div>
      } @else {
        <!-- 0. Staff & Admin Access Requests Panel (PRIMARY_ADMIN sees all; ADMIN sees Chef & Cashier) -->
        <section class="section-container admin-access-panel">
          <div class="section-title-row">
            <div class="access-title-group">
              <h2>🛡️ Staff & Admin Access Requests</h2>
              @if (pendingRequestsCount() > 0) {
                <span class="pending-alert-badge">{{ pendingRequestsCount() }} Pending Approval</span>
              }
            </div>
            <div style="display: flex; gap: 8px; flex-wrap: wrap;">
              <button class="btn-add-staff" (click)="openStaffModal()">➕ Add Chef / Cashier</button>
              <button class="btn-refresh-small" (click)="loadAccessRequests()">🔄 Refresh</button>
            </div>
          </div>

          @if (isLoadingRequests()) {
            <div class="access-loading">Loading staff & access requests...</div>
          } @else {
            @if (pendingRequestsList().length > 0) {
              <div class="pending-requests-grid">
                @for (req of pendingRequestsList(); track req._id) {
                  <div class="request-card">
                    <div class="request-info">
                      <div style="display: flex; align-items: center; gap: 8px; flex-wrap: wrap;">
                        <span class="request-name">{{ req.name }}</span>
                        <span class="role-badge" [class.chef]="req.role === 'CHEF'" [class.cashier]="req.role === 'CASHIER'">
                          {{ formatRoleLabel(req.role) }}
                        </span>
                      </div>
                      <div class="request-email">📧 {{ req.email }}</div>
                      @if (req.note) {
                        <div class="request-note">💬 {{ req.note }}</div>
                      }
                      <div class="request-date">Requested: {{ req.createdAt | date:'medium' }}</div>
                    </div>
                    <div class="request-actions">
                      @if (canManageTarget(req)) {
                        <button class="btn-approve" (click)="approveAdmin(req)">✅ Approve</button>
                        <button class="btn-reject" (click)="rejectAdmin(req)">❌ Reject</button>
                      } @else {
                        <span class="text-muted-sm">Primary Admin Only</span>
                      }
                    </div>
                  </div>
                }
              </div>
            } @else {
              <div class="no-pending-box">There are currently no new requests pending approval.</div>
            }

            <!-- Staff & Admin Roster -->
            <div class="products-stock-table-wrap" style="margin-top: 14px;">
              <table class="admin-table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Email</th>
                    <th>Portal Role</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  @for (adm of accessRequests(); track adm._id) {
                    <tr>
                      <td><strong>{{ adm.name }}</strong></td>
                      <td>{{ adm.email }}</td>
                      <td>
                        <span
                          class="role-badge"
                          [class.primary]="adm.role === 'PRIMARY_ADMIN'"
                          [class.chef]="adm.role === 'CHEF'"
                          [class.cashier]="adm.role === 'CASHIER'"
                        >
                          {{ formatRoleLabel(adm.role) }}
                        </span>
                      </td>
                      <td>
                        <span
                          class="access-status-badge"
                          [class.pending]="adm.status === 'PENDING'"
                          [class.approved]="adm.status === 'APPROVED'"
                          [class.rejected]="adm.status === 'REJECTED'"
                        >
                          {{ adm.status }}
                        </span>
                      </td>
                      <td>
                        @if (adm.role === 'PRIMARY_ADMIN') {
                          <span class="text-muted-sm">Owner Account</span>
                        } @else if (!canManageTarget(adm)) {
                          <span class="text-muted-sm">Primary Admin Only</span>
                        } @else {
                          <div style="display: flex; gap: 6px; flex-wrap: wrap;">
                            @if (adm.status !== 'APPROVED') {
                              <button class="btn-approve-sm" (click)="approveAdmin(adm)">Approve</button>
                            }
                            @if (adm.status === 'PENDING') {
                              <button class="btn-reject-sm" (click)="rejectAdmin(adm)">Reject</button>
                            }
                            <button class="btn-remove-admin-sm" (click)="removeAdmin(adm)">🗑️ Remove</button>
                          </div>
                        }
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }
        </section>

        @if (stats(); as s) {
        <!-- 1. Executive KPI Cards Grid -->
        <section class="kpi-grid">
          <!-- Total Revenue -->
          <div class="kpi-card revenue-card">
            <div class="kpi-top">
              <span class="kpi-label">TOTAL REVENUE (SETTLED)</span>
              <span class="kpi-icon">💰</span>
            </div>
            <div class="kpi-value">{{ s.overview.totalRevenue | number:'1.2-2' }} <span class="currency">EGP</span></div>
            <div class="kpi-sub">
              <span>Avg. Order Value: <strong>{{ s.overview.averageOrderValue }} EGP</strong></span>
            </div>
          </div>

          <!-- Cash Settlements -->
          <div class="kpi-card cash-card">
            <div class="kpi-top">
              <span class="kpi-label">CASH TRANSACTIONS</span>
              <span class="kpi-icon">💵</span>
            </div>
            <div class="kpi-value">{{ s.paymentStats.cashTotal | number:'1.2-2' }} <span class="currency">EGP</span></div>
            <div class="kpi-sub">
              <span>{{ s.paymentStats.cashCount }} orders paid via cash</span>
            </div>
          </div>

          <!-- Visa Settlements -->
          <div class="kpi-card visa-card">
            <div class="kpi-top">
              <span class="kpi-label">VISA / POS TERMINAL</span>
              <span class="kpi-icon">💳</span>
            </div>
            <div class="kpi-value">{{ s.paymentStats.visaTotal | number:'1.2-2' }} <span class="currency">EGP</span></div>
            <div class="kpi-sub">
              <span>{{ s.paymentStats.visaCount }} orders paid via card</span>
            </div>
          </div>

          <!-- Orders Volume & Fulfillment -->
          <div class="kpi-card volume-card">
            <div class="kpi-top">
              <span class="kpi-label">ORDERS FULFILLMENT</span>
              <span class="kpi-icon">📊</span>
            </div>
            <div class="kpi-value">{{ s.overview.ordersCount }} <span class="currency">Orders</span></div>
            <div class="kpi-sub pills-row">
              <span class="pill-ready">✓ {{ s.overview.readyOrdersCount }} Ready</span>
              @if (s.overview.cancelledOrdersCount > 0) {
                <span class="pill-cancel">✕ {{ s.overview.cancelledOrdersCount }} Cancelled</span>
              }
              @if (s.overview.inProgressOrdersCount > 0) {
                <span class="pill-prep"> {{ s.overview.inProgressOrdersCount }} Cooking</span>
              }
            </div>
          </div>
        </section>

        <!-- 2. Charts Section (Hourly Sales & Payment Split) -->
        <section class="charts-section">
          <!-- Chart A: Hourly Revenue Trend (Interactive SVG Bar Chart) -->
          <div class="chart-card hourly-chart-card">
            <div class="chart-header">
              <h3>Hourly Sales Distribution</h3>
              <span class="chart-badge">Today's Peak Hours</span>
            </div>

            <div class="svg-chart-wrapper">
              <svg viewBox="0 0 600 220" class="svg-bar-chart">
                <!-- Grid Lines -->
                <line x1="40" y1="30" x2="580" y2="30" stroke="#f1f5f9" stroke-width="1" />
                <line x1="40" y1="80" x2="580" y2="80" stroke="#f1f5f9" stroke-width="1" />
                <line x1="40" y1="130" x2="580" y2="130" stroke="#f1f5f9" stroke-width="1" />
                <line x1="40" y1="180" x2="580" y2="180" stroke="#e2e8f0" stroke-width="1.5" />

                <!-- Bar items -->
                @for (h of s.hourlyDistribution; track h.hour; let idx = $index) {
                  @let barWidth = 32;
                  @let barX = 55 + (idx * 43);
                  @let maxRev = getMaxHourlyRevenue(s.hourlyDistribution);
                  @let barHeight = maxRev > 0 ? (h.revenue / maxRev) * 140 : 4;
                  @let barY = 180 - barHeight;

                  <g class="bar-group">
                    <rect
                      [attr.x]="barX"
                      [attr.y]="barY"
                      [attr.width]="barWidth"
                      [attr.height]="barHeight"
                      rx="4"
                      class="bar-rect"
                      [class.has-sales]="h.revenue > 0"
                    />
                    @if (h.revenue > 0) {
                      <text [attr.x]="barX + (barWidth / 2)" [attr.y]="barY - 6" text-anchor="middle" class="bar-value">
                        {{ h.revenue }}
                      </text>
                    }
                    <text [attr.x]="barX + (barWidth / 2)" y="198" text-anchor="middle" class="bar-label">
                      {{ h.hour > 12 ? (h.hour - 12) + 'p' : h.hour + 'a' }}
                    </text>
                  </g>
                }
              </svg>
            </div>
            <div class="chart-footer-note">Grouping revenue by order submission hour throughout the operating day</div>
          </div>

          <!-- Chart B: Payment Method Distribution Doughnut & Category Breakdown -->
          <div class="chart-card split-chart-card">
            <div class="chart-header">
              <h3>Revenue Distribution by Payment</h3>
              <span class="chart-badge">Cash vs Card</span>
            </div>

            <div class="doughnut-container">
              @let cashPct = getPaymentPercentage(s.paymentStats.cashTotal, s.overview.totalRevenue);
              @let visaPct = 100 - cashPct;
              <div class="doughnut-visual">
                <svg viewBox="0 0 36 36" class="circular-chart">
                  <path class="circle-bg"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                  <path class="circle-cash"
                    [attr.stroke-dasharray]="cashPct + ', 100'"
                    d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
                  />
                </svg>
                <div class="doughnut-center-text">
                  <span class="center-pct">{{ cashPct }}%</span>
                  <span class="center-label">Cash</span>
                </div>
              </div>

              <div class="doughnut-legend">
                <div class="legend-row">
                  <span class="legend-dot cash-dot"></span>
                  <span class="legend-name">Cash:</span>
                  <strong>{{ s.paymentStats.cashTotal }} EGP ({{ cashPct }}%)</strong>
                </div>
                <div class="legend-row">
                  <span class="legend-dot visa-dot"></span>
                  <span class="legend-name">Visa (POS):</span>
                  <strong>{{ s.paymentStats.visaTotal }} EGP ({{ visaPct }}%)</strong>
                </div>
              </div>
            </div>

            <!-- Category Sales Share -->
            <div class="category-breakdown-sub">
              <h4>Category Sales Share</h4>
              <div class="cat-bars">
                @for (cat of s.categoryDistribution; track cat.name) {
                  @let catShare = s.overview.totalRevenue > 0 ? Math.round((cat.revenue / s.overview.totalRevenue) * 100) : 0;
                  <div class="cat-row">
                    <div class="cat-labels">
                      <span>{{ cat.name }}</span>
                      <strong>{{ cat.revenue }} EGP ({{ catShare }}%)</strong>
                    </div>
                    <div class="cat-progress-bg">
                      <div class="cat-progress-fill" [style.width.%]="catShare"></div>
                    </div>
                  </div>
                }
              </div>
            </div>
          </div>
        </section>

        <!-- 3. Tables Live Occupancy Matrix -->
        <section class="section-container">
          <div class="section-title-row">
            <h2>Branch Tables Live Matrix (4 Tables)</h2>
            <span class="status-summary">
              {{ s.overview.activeTablesCount }} of {{ s.overview.totalTables }} Tables Occupied
            </span>
          </div>

          <div class="tables-status-grid">
            @for (tbl of s.tablesSnapshot; track tbl.tableNumber) {
              <div class="table-admin-card" [class.active-table]="tbl.isOccupied">
                <div class="table-admin-head">
                  <span class="tbl-num-badge">Table {{ tbl.tableNumber }}</span>
                  <span class="tbl-state-badge" [class.occ]="tbl.isOccupied">
                    {{ tbl.isOccupied ? 'Occupied' : 'Available' }}
                  </span>
                </div>

                <div class="table-admin-body">
                  @if (tbl.isOccupied && tbl.session) {
                    <div class="tbl-stat">
                      <span>Active Orders:</span>
                      <strong>{{ tbl.session.ordersCount }}</strong>
                    </div>
                    <div class="tbl-stat">
                      <span>Live Bill Total:</span>
                      <strong class="highlight-price">{{ tbl.session.currentTotal }} EGP</strong>
                    </div>
                    <div class="tbl-stat">
                      <span>Dining Since:</span>
                      <span>{{ tbl.session.startedAt | date:'shortTime' }}</span>
                    </div>
                  } @else {
                    <div class="tbl-clean-note">
                      <span>Ready for next diners</span>
                    </div>
                  }
                </div>

                <div class="table-admin-foot">
                  <span class="qr-token-text">QR: {{ tbl.qrToken }}</span>
                </div>
              </div>
            }
          </div>
        </section>

        <!-- 4. Menu & Dishes Management -->
        <section class="section-container">
          <div class="section-title-row">
            <div>
              <h2>Live Menu & Dishes Management</h2>
              <span class="section-sub">Add new dishes, edit prices and photos, or remove dishes</span>
            </div>
            <button class="btn-add-new-dish" (click)="openAddModal()">
              ➕ Add New Dish
            </button>
          </div>

          <!-- Category Dropdown Filter Toolbar & Search Bar -->
          <div class="table-filters-toolbar">
            <div class="filter-group">
              <label class="filter-label">📁 Category:</label>
              <select
                class="category-dropdown-select"
                [ngModel]="selectedCategoryFilter()"
                (ngModelChange)="selectedCategoryFilter.set($event)"
              >
                <option value="ALL"> All Categories </option>
                @for (cat of availableCategories(); track cat._id) {
                  <option [value]="cat._id">{{ cat.name }}</option>
                }
              </select>
            </div>

            <div class="search-group">
              <label class="filter-label">🔍 Search:</label>
              <input
                type="search"
                placeholder="Search dish name..."
                class="search-input"
                [ngModel]="searchQuery()"
                (ngModelChange)="searchQuery.set($event)"
              />
            </div>
          </div>

          <div class="products-stock-table-wrap">
            <table class="admin-table">
              <thead>
                <tr>
                  <th>Dish Name & Photo</th>
                  <th>Category</th>
                  <th>Base Price</th>
                  <th>Variations</th>
                  <th style="text-align: right;">Actions</th>
                </tr>
              </thead>
              <tbody>
                @if (filteredProductsList().length === 0) {
                  <tr>
                    <td colspan="5" class="empty-table-cell">
                      No dishes found matching this category filter.
                    </td>
                  </tr>
                }
                @for (prod of filteredProductsList(); track prod._id) {
                  <tr>
                    <td>
                      <div class="dish-cell">
                        <img [src]="prod.image" alt="" class="dish-thumb" (error)="onThumbError($event)" />
                        <div>
                          <strong>{{ prod.name }}</strong>
                          <div class="dish-cat-desc">{{ prod.description | slice:0:50 }}...</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span class="category-pill">{{ getCategoryName(prod.categoryId) }}</span>
                    </td>
                    <td><strong>{{ prod.basePrice }} EGP</strong></td>
                    <td>
                      <span class="badge-vars">{{ prod.variations?.length || 0 }} Options</span>
                    </td>
                    <td style="text-align: right; white-space: nowrap;">
                      <button class="btn-edit-dish" (click)="openEditModal(prod)">
                        ✏️ Edit
                      </button>
                      <button
                        class="btn-delete-dish"
                        (click)="deleteProduct(prod._id, prod.name)"
                      >
                        🗑️ Delete
                      </button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </section>

        <!-- 5. Recent Financial Audit & Closed Sessions Log -->
        <section class="section-container">
          <div class="section-title-row">
            <h2>Recent Settlement Audit Log (Invoices)</h2>
            <span class="section-sub">Historical record of settled dine-in visits and payment confirmations</span>
          </div>

          <div class="products-stock-table-wrap">
            <table class="admin-table">
              <thead>
                <tr>
                  <th>Session ID</th>
                  <th>Table</th>
                  <th>Closed Time</th>
                  <th>Payment Method</th>
                  <th>Settled Total</th>
                  <th>POS Note / Ref</th>
                </tr>
              </thead>
              <tbody>
                @if (s.recentTransactions.length === 0) {
                  <tr>
                    <td colspan="6" style="text-align: center; color: var(--text-muted); padding: 30px;">
                      No settled sessions yet today. Closed sessions will appear here automatically.
                    </td>
                  </tr>
                } @else {
                  @for (tx of s.recentTransactions; track tx.sessionId) {
                    <tr>
                      <td><code class="code-id">#{{ tx.sessionId.slice(-6) }}</code></td>
                      <td><strong>Table {{ tx.tableNumber }}</strong></td>
                      <td>{{ tx.paidAt | date:'medium' }}</td>
                      <td>
                        <span class="pay-method-badge" [class.visa]="tx.method === 'VISA'">
                          {{ tx.method }}
                        </span>
                      </td>
                      <td><strong class="highlight-price">{{ tx.amount }} EGP</strong></td>
                      <td><span class="note-text">{{ tx.note || 'None' }}</span></td>
                    </tr>
                  }
                }
              </tbody>
            </table>
          </div>
        </section>
        }
      }

      <!-- Edit Product & Image Modal -->
      @if (editingProduct()) {
        <div class="modal-backdrop" (click)="closeEditModal()">
          <div class="edit-modal-card animate-fade-in" (click)="$event.stopPropagation()">
            <div class="modal-top">
              <h3>✏️ Edit Dish & Image</h3>
              <button class="btn-modal-close" (click)="closeEditModal()">✕</button>
            </div>

            <div class="modal-body-scroll">
              <!-- Live Image Preview -->
              <div class="image-preview-box">
                <div class="preview-label">Live Image Preview:</div>
                <img
                  [src]="editForm.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500'"
                  alt="Preview"
                  class="preview-img"
                  (error)="onThumbError($event)"
                />
              </div>

              <!-- Input: Image URL -->
              <div class="form-group">
                <label>Image URL:</label>
                <input
                  type="text"
                  [(ngModel)]="editForm.image"
                  placeholder="https://..."
                  class="form-control"
                />
                <small class="form-hint">You can copy any image URL from the internet and paste it here directly, and it will instantly appear in the menu.</small>
              </div>

              <!-- Input: Dish Name -->
              <div class="form-group">
                <label>Dish Name:</label>
                <input
                  type="text"
                  [(ngModel)]="editForm.name"
                  class="form-control"
                />
              </div>

              <!-- Input: Category Selection -->
              <div class="form-group">
                <label>Category:</label>
                <select [(ngModel)]="editForm.categoryId" class="form-control select-dropdown">
                  @for (cat of availableCategories(); track cat._id) {
                    <option [value]="cat._id">{{ cat.name }}</option>
                  }
                </select>
              </div>

              <!-- Input: Base Price -->
              <div class="form-group">
                <label>Base Price (EGP):</label>
                <input
                  type="number"
                  [(ngModel)]="editForm.basePrice"
                  class="form-control"
                />
              </div>

              <!-- Input: Description -->
              <div class="form-group">
                <label>Description:</label>
                <textarea
                  [(ngModel)]="editForm.description"
                  rows="3"
                  class="form-control"
                ></textarea>
              </div>
            </div>

            <div class="modal-footer">
              <button class="btn-cancel" (click)="closeEditModal()">Cancel</button>
              <button
                class="btn-save-dish"
                [disabled]="isSavingProduct()"
                (click)="saveProductChanges()"
              >
                {{ isSavingProduct() ? 'Saving...' : '💾 Save Changes' }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Add New Product Modal -->
      @if (isAddingProduct()) {
        <div class="modal-backdrop" (click)="closeAddModal()">
          <div class="edit-modal-card animate-fade-in" (click)="$event.stopPropagation()">
            <div class="modal-top">
              <h3>➕ Add New Dish</h3>
              <button class="btn-modal-close" (click)="closeAddModal()">✕</button>
            </div>

            <div class="modal-body-scroll">
              <!-- Live Image Preview -->
              <div class="image-preview-box">
                <div class="preview-label">Live Image Preview:</div>
                <img
                  [src]="newProductForm.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500'"
                  alt="Preview"
                  class="preview-img"
                  (error)="onThumbError($event)"
                />
              </div>

              <!-- Input: Dish Name -->
              <div class="form-group">
                <label>Dish Name *:</label>
                <input
                  type="text"
                  [(ngModel)]="newProductForm.name"
                  placeholder="e.g. Crispy Chicken Burger"
                  class="form-control"
                />
              </div>

              <!-- Input: Category Selection -->
              <div class="form-group">
                <label>Category *:</label>
                <select [(ngModel)]="newProductForm.categoryId" name="newProductCategory" class="form-control select-dropdown" required>
                  <option [ngValue]="''" disabled>-- Select Category --</option>
                  @for (cat of availableCategories(); track cat._id) {
                    <option [ngValue]="cat._id">{{ cat.name }}</option>
                  }
                </select>
              </div>

              <!-- Input: Base Price -->
              <div class="form-group">
                <label>Base Price (EGP) *:</label>
                <input
                  type="number"
                  [(ngModel)]="newProductForm.basePrice"
                  placeholder="e.g. 120"
                  class="form-control"
                />
              </div>

              <!-- Input: Image URL -->
              <div class="form-group">
                <label>Image URL:</label>
                <input
                  type="text"
                  [(ngModel)]="newProductForm.image"
                  placeholder="https://images.unsplash.com/..."
                  class="form-control"
                />
                <small class="form-hint">You can copy any image URL from the internet and paste it here, and it will instantly appear in the menu for customers.</small>
              </div>

              <!-- Input: Description -->
              <div class="form-group">
                <label>Description:</label>
                <textarea
                  [(ngModel)]="newProductForm.description"
                  rows="3"
                  placeholder=" Add a short description of the dish ..."
                  class="form-control"
                ></textarea>
              </div>
            </div>

            <div class="modal-footer">
              <button class="btn-cancel" (click)="closeAddModal()">Cancel </button>
              <button
                class="btn-save-dish"
                [disabled]="isSavingNewProduct() || !newProductForm.name.trim() || !newProductForm.categoryId || !newProductForm.basePrice || newProductForm.basePrice <= 0"
                (click)="saveNewProduct()"
              >
                {{ isSavingNewProduct() ? 'Adding...' : '➕ Add Dish' }}
              </button>
            </div>
          </div>
        </div>
      }

      <!-- Add Chef / Cashier Staff Modal -->
      @if (isAddingStaff()) {
        <div class="modal-backdrop" (click)="closeStaffModal()">
          <div class="edit-modal-card animate-fade-in" (click)="$event.stopPropagation()">
            <div class="modal-top">
              <h3>➕ Create Approved Chef / Cashier</h3>
              <button class="btn-modal-close" (click)="closeStaffModal()">✕</button>
            </div>
            <div class="modal-body-scroll">
              <div class="form-group">
                <label>Portal Role *:</label>
                <select [(ngModel)]="staffForm.role" class="form-control select-dropdown">
                  <option value="CHEF">👨‍🍳 Kitchen Chef</option>
                  <option value="CASHIER">💳 Cashier</option>
                </select>
              </div>
              <div class="form-group">
                <label>Full Name *:</label>
                <input type="text" [(ngModel)]="staffForm.name" placeholder="e.g. Chef Karim" class="form-control" />
              </div>
              <div class="form-group">
                <label>Email Address *:</label>
                <input type="email" [(ngModel)]="staffForm.email" placeholder="staff@robobite.com" class="form-control" />
              </div>
              <div class="form-group">
                <label>Password (min 6 chars) *:</label>
                <input type="password" [(ngModel)]="staffForm.password" placeholder="••••••" class="form-control" />
              </div>
              <div class="form-group">
                <label>Station / Shift Note:</label>
                <input type="text" [(ngModel)]="staffForm.note" placeholder="e.g. Morning Shift" class="form-control" />
              </div>
            </div>
            <div class="modal-footer">
              <button class="btn-cancel" (click)="closeStaffModal()">Cancel</button>
              <button
                class="btn-save-dish"
                [disabled]="isSavingStaff() || !staffForm.name.trim() || !staffForm.email.trim() || staffForm.password.length < 6"
                (click)="saveNewStaffAccount()"
              >
                {{ isSavingStaff() ? 'Creating...' : ' Create & Approve Account' }}
              </button>
            </div>
          </div>
        </div>
      }
    </div>
  `,
  styles: [`
    .admin-dashboard-container {
      max-width: 1240px;
      margin: 0 auto;
      padding: 24px 16px 80px;
    }

    .dashboard-header {
      display: flex;
      justify-content: space-between;
      align-items: flex-start;
      margin-bottom: 28px;
      flex-wrap: wrap;
      gap: 16px;
      border-bottom: 1px solid var(--border-subtle);
      padding-bottom: 20px;
    }

    .tag-admin {
      font-size: 0.75rem;
      font-weight: 800;
      color: var(--primary);
      letter-spacing: 0.08em;
      margin-bottom: 4px;
    }

    .dashboard-header h1 {
      font-size: 1.85rem;
      font-weight: 900;
      color: var(--text-primary);
    }

    .subtitle {
      font-size: 0.9rem;
      color: var(--text-secondary);
      margin-top: 2px;
    }

    .header-actions {
      display: flex;
      gap: 10px;
      align-items: center;
    }

    .btn-qr-link {
      background: white;
      border: 1px solid var(--border-subtle);
      color: var(--text-primary);
      padding: 10px 16px;
      border-radius: var(--radius-md);
      font-weight: 700;
      font-size: 0.88rem;
      text-decoration: none;
      box-shadow: var(--shadow-sm);
    }

    .btn-refresh-stats {
      background: var(--primary);
      color: white;
      padding: 10px 18px;
      border-radius: var(--radius-md);
      font-weight: 800;
      font-size: 0.88rem;
    }

    .loading-state {
      text-align: center;
      padding: 80px 20px;
      font-size: 1.1rem;
      color: var(--text-secondary);
      font-weight: 700;
    }

    /* KPI Cards Grid */
    .kpi-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
      gap: 18px;
      margin-bottom: 28px;
    }

    .kpi-card {
      background: white;
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-lg);
      padding: 20px;
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .kpi-top {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .kpi-label {
      font-size: 0.72rem;
      font-weight: 800;
      letter-spacing: 0.06em;
      color: var(--text-muted);
    }

    .kpi-icon {
      font-size: 1.4rem;
    }

    .kpi-value {
      font-size: 1.85rem;
      font-weight: 900;
      color: var(--text-primary);
      line-height: 1.1;
    }

    .currency {
      font-size: 0.95rem;
      color: var(--text-muted);
      font-weight: 700;
    }

    .kpi-sub {
      font-size: 0.82rem;
      color: var(--text-secondary);
      margin-top: 4px;
    }

    .revenue-card {
      border-left: 4px solid var(--primary);
    }

    .cash-card {
      border-left: 4px solid #059669;
    }

    .visa-card {
      border-left: 4px solid #2563eb;
    }

    .volume-card {
      border-left: 4px solid #8b5cf6;
    }

    .pills-row {
      display: flex;
      gap: 6px;
      flex-wrap: wrap;
    }

    .pill-ready {
      background: #ecfdf5;
      color: #059669;
      padding: 2px 8px;
      border-radius: var(--radius-sm);
      font-weight: 700;
      font-size: 0.75rem;
    }

    .pill-cancel {
      background: #fef2f2;
      color: #ef4444;
      padding: 2px 8px;
      border-radius: var(--radius-sm);
      font-weight: 700;
      font-size: 0.75rem;
    }

    .pill-prep {
      background: #fffbeb;
      color: #d97706;
      padding: 2px 8px;
      border-radius: var(--radius-sm);
      font-weight: 700;
      font-size: 0.75rem;
    }

    /* Charts Section */
    .charts-section {
      display: grid;
      grid-template-columns: 1.5fr 1fr;
      gap: 20px;
      margin-bottom: 32px;
    }

    @media (max-width: 900px) {
      .charts-section {
        grid-template-columns: 1fr;
      }
    }

    .chart-card {
      background: white;
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-lg);
      padding: 22px;
      box-shadow: var(--shadow-sm);
      display: flex;
      flex-direction: column;
    }

    .chart-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 16px;
    }

    .chart-header h3 {
      font-size: 1.1rem;
      font-weight: 800;
    }

    .chart-badge {
      font-size: 0.72rem;
      font-weight: 700;
      background: var(--bg-subtle);
      color: var(--text-secondary);
      padding: 3px 8px;
      border-radius: var(--radius-full);
    }

    .svg-chart-wrapper {
      width: 100%;
      height: 220px;
    }

    .svg-bar-chart {
      width: 100%;
      height: 100%;
    }

    .bar-rect {
      fill: #e2e8f0;
      transition: all 0.2s ease;
    }

    .bar-rect.has-sales {
      fill: var(--primary);
    }

    .bar-value {
      font-size: 10px;
      font-weight: 800;
      fill: var(--primary);
    }

    .bar-label {
      font-size: 9px;
      font-weight: 700;
      fill: #64748b;
    }

    .chart-footer-note {
      font-size: 0.78rem;
      color: var(--text-muted);
      margin-top: 10px;
      font-style: italic;
    }

    /* Doughnut & Split */
    .doughnut-container {
      display: flex;
      align-items: center;
      gap: 20px;
      margin-bottom: 20px;
    }

    .doughnut-visual {
      position: relative;
      width: 110px;
      height: 110px;
    }

    .circular-chart {
      display: block;
      margin: 0 auto;
      max-width: 100%;
      max-height: 100%;
    }

    .circle-bg {
      fill: none;
      stroke: #2563eb;
      stroke-width: 3.8;
    }

    .circle-cash {
      fill: none;
      stroke: #059669;
      stroke-width: 3.8;
      stroke-linecap: round;
      transition: stroke-dasharray 0.3s ease;
    }

    .doughnut-center-text {
      position: absolute;
      inset: 0;
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
    }

    .center-pct {
      font-size: 1rem;
      font-weight: 900;
      color: var(--text-primary);
    }

    .center-label {
      font-size: 0.65rem;
      font-weight: 700;
      color: var(--text-muted);
      text-transform: uppercase;
    }

    .doughnut-legend {
      display: flex;
      flex-direction: column;
      gap: 8px;
      font-size: 0.85rem;
    }

    .legend-row {
      display: flex;
      align-items: center;
      gap: 8px;
    }

    .legend-dot {
      width: 10px;
      height: 10px;
      border-radius: 50%;
    }

    .cash-dot { background: #059669; }
    .visa-dot { background: #2563eb; }

    /* Category share progress */
    .category-breakdown-sub {
      border-top: 1px solid var(--border-subtle);
      padding-top: 16px;
    }

    .category-breakdown-sub h4 {
      font-size: 0.88rem;
      font-weight: 800;
      margin-bottom: 10px;
    }

    .cat-bars {
      display: flex;
      flex-direction: column;
      gap: 8px;
    }

    .cat-labels {
      display: flex;
      justify-content: space-between;
      font-size: 0.8rem;
      margin-bottom: 3px;
    }

    .cat-progress-bg {
      height: 6px;
      background: var(--bg-subtle);
      border-radius: var(--radius-full);
      overflow: hidden;
    }

    .cat-progress-fill {
      height: 100%;
      background: var(--primary);
      border-radius: var(--radius-full);
    }

    /* Section Containers */
    .section-container {
      background: white;
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-lg);
      padding: 24px;
      margin-bottom: 28px;
      box-shadow: var(--shadow-sm);
    }

    .section-title-row {
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin-bottom: 18px;
      flex-wrap: wrap;
      gap: 8px;
    }

    .section-title-row h2 {
      font-size: 1.2rem;
      font-weight: 800;
    }

    .status-summary {
      font-size: 0.82rem;
      font-weight: 800;
      color: var(--primary);
      background: var(--primary-light);
      padding: 4px 12px;
      border-radius: var(--radius-full);
    }

    .section-sub {
      font-size: 0.82rem;
      color: var(--text-muted);
    }

    /* Tables Matrix */
    .tables-status-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
      gap: 16px;
    }

    .table-admin-card {
      background: #f8fafc;
      border: 2px solid var(--border-subtle);
      border-radius: var(--radius-md);
      padding: 16px;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }

    .table-admin-card.active-table {
      border-color: #f59e0b;
      background: #fffdfa;
    }

    .table-admin-head {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }

    .tbl-num-badge {
      font-weight: 800;
      font-size: 1rem;
    }

    .tbl-state-badge {
      font-size: 0.7rem;
      font-weight: 800;
      text-transform: uppercase;
      padding: 2px 8px;
      border-radius: var(--radius-full);
      background: #ecfdf5;
      color: #059669;
    }

    .tbl-state-badge.occ {
      background: #fef3c7;
      color: #b45309;
    }

    .table-admin-body {
      font-size: 0.85rem;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }

    .tbl-stat {
      display: flex;
      justify-content: space-between;
    }

    .highlight-price {
      color: var(--primary);
      font-weight: 800;
    }

    .tbl-clean-note {
      color: var(--text-muted);
      font-size: 0.8rem;
      padding: 10px 0;
      text-align: center;
    }

    .table-admin-foot {
      border-top: 1px dashed var(--border-subtle);
      padding-top: 6px;
      font-family: var(--font-mono);
      font-size: 0.72rem;
      color: var(--text-muted);
    }

    /* Tables & Inventory */
    .products-stock-table-wrap {
      overflow-x: auto;
    }

    .admin-table {
      width: 100%;
      border-collapse: collapse;
      font-size: 0.88rem;
    }

    .admin-table th {
      background: #f8fafc;
      text-align: left;
      padding: 12px 14px;
      font-weight: 800;
      color: var(--text-secondary);
      border-bottom: 2px solid var(--border-subtle);
    }

    .admin-table td {
      padding: 12px 14px;
      border-bottom: 1px solid var(--border-subtle);
      vertical-align: middle;
    }

    .out-of-stock-row {
      background: #fff8f8;
      opacity: 0.8;
    }

    .dish-cell {
      display: flex;
      align-items: center;
      gap: 12px;
    }

    .dish-thumb {
      width: 44px;
      height: 44px;
      border-radius: var(--radius-sm);
      object-fit: cover;
    }

    .dish-cat-desc {
      font-size: 0.75rem;
      color: var(--text-muted);
    }

    .badge-vars {
      background: var(--bg-subtle);
      padding: 3px 8px;
      border-radius: var(--radius-sm);
      font-size: 0.75rem;
      font-weight: 700;
      color: var(--text-secondary);
    }

    .stock-status-pill {
      font-size: 0.75rem;
      font-weight: 800;
      padding: 4px 10px;
      border-radius: var(--radius-full);
      background: #fee2e2;
      color: #dc2626;
    }

    .stock-status-pill.available {
      background: #ecfdf5;
      color: #059669;
    }

    .btn-add-new-dish {
      background: #059669;
      color: white;
      border: none;
      padding: 9px 18px;
      border-radius: var(--radius-md);
      font-weight: 700;
      font-size: 0.85rem;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: background 0.2s ease, transform 0.15s ease;
      box-shadow: 0 2px 6px rgba(5, 150, 105, 0.25);
    }

    .btn-add-new-dish:hover {
      background: #047857;
      transform: translateY(-1px);
    }

    .btn-delete-dish {
      background: #fee2e2;
      color: #dc2626;
      border: 1px solid #fca5a5;
      padding: 6px 12px;
      border-radius: var(--radius-sm);
      font-size: 0.8rem;
      font-weight: 700;
      cursor: pointer;
      transition: all 0.2s ease;
    }

    .btn-delete-dish:hover {
      background: #dc2626;
      color: white;
      border-color: #dc2626;
    }

    .category-pill {
      background: #f1f5f9;
      color: #334155;
      font-weight: 700;
      font-size: 0.75rem;
      padding: 4px 10px;
      border-radius: 6px;
      border: 1px solid #e2e8f0;
      display: inline-block;
    }

    .code-id {
      background: #f1f5f9;
      padding: 2px 6px;
      border-radius: 4px;
      font-family: var(--font-mono);
      font-size: 0.8rem;
    }

    .pay-method-badge {
      font-size: 0.75rem;
      font-weight: 800;
      padding: 3px 8px;
      border-radius: var(--radius-sm);
      background: #ecfdf5;
      color: #059669;
    }

    .pay-method-badge.visa {
      background: #eff6ff;
      color: #2563eb;
    }

    .note-text {
      font-size: 0.8rem;
      color: var(--text-muted);
      font-style: italic;
    }

    /* Sync & Edit Buttons */
    .btn-sync-seed {
      background: #4f46e5;
      color: white;
      border: none;
      padding: 10px 18px;
      border-radius: var(--radius-md);
      font-weight: 700;
      font-size: 0.85rem;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: background 0.2s ease;
    }

    .btn-sync-seed:hover:not(:disabled) {
      background: #4338ca;
    }

    .btn-edit-dish {
      background: #f1f5f9;
      color: #334155;
      border: 1px solid #cbd5e1;
      padding: 6px 12px;
      border-radius: var(--radius-sm);
      font-weight: 700;
      font-size: 0.8rem;
      cursor: pointer;
      margin-right: 8px;
      transition: all 0.2s ease;
    }

    .btn-edit-dish:hover {
      background: #e2e8f0;
      color: #0f172a;
    }

    /* Modal Backdrop & Card */
    .modal-backdrop {
      position: fixed;
      inset: 0;
      background: rgba(15, 23, 42, 0.65);
      backdrop-filter: blur(4px);
      z-index: 9999;
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 16px;
    }

    .edit-modal-card {
      background: white;
      width: 100%;
      max-width: 540px;
      border-radius: 16px;
      box-shadow: 0 20px 40px rgba(0, 0, 0, 0.25);
      overflow: hidden;
      display: flex;
      flex-direction: column;
      max-height: 90vh;
    }

    .modal-top {
      padding: 18px 24px;
      border-bottom: 1px solid #e2e8f0;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }

    .modal-top h3 {
      margin: 0;
      font-size: 1.15rem;
      color: #0f172a;
      font-weight: 800;
    }

    .btn-modal-close {
      background: #f1f5f9;
      border: none;
      width: 32px;
      height: 32px;
      border-radius: 50%;
      font-size: 1rem;
      color: #64748b;
      cursor: pointer;
    }

    .btn-modal-close:hover {
      background: #e2e8f0;
      color: #0f172a;
    }

    .modal-body-scroll {
      padding: 20px 24px;
      overflow-y: auto;
      display: flex;
      flex-direction: column;
      gap: 16px;
    }

    .image-preview-box {
      background: #f8fafc;
      border: 1px solid #e2e8f0;
      border-radius: 10px;
      padding: 12px;
      text-align: center;
    }

    .preview-label {
      font-size: 0.8rem;
      font-weight: 700;
      color: #64748b;
      margin-bottom: 8px;
    }

    .preview-img {
      width: 100%;
      height: 160px;
      object-fit: cover;
      border-radius: 8px;
      background: #e2e8f0;
    }

    .form-group {
      display: flex;
      flex-direction: column;
      gap: 6px;
    }

    .form-group label {
      font-size: 0.85rem;
      font-weight: 700;
      color: #1e293b;
    }

    .form-control {
      padding: 10px 14px;
      border: 1px solid #cbd5e1;
      border-radius: 8px;
      font-size: 0.9rem;
      font-family: inherit;
      outline: none;
      transition: border-color 0.2s ease;
    }

    .form-control:focus {
      border-color: #4f46e5;
      box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.15);
    }

    .form-hint {
      font-size: 0.75rem;
      color: #64748b;
    }

    .modal-footer {
      padding: 16px 24px;
      border-top: 1px solid #e2e8f0;
      display: flex;
      justify-content: flex-end;
      gap: 12px;
      background: #f8fafc;
    }

    .btn-cancel {
      background: white;
      border: 1px solid #cbd5e1;
      padding: 9px 18px;
      border-radius: 8px;
      font-weight: 700;
      font-size: 0.85rem;
      color: #475569;
      cursor: pointer;
    }

    .btn-save-dish {
      background: #059669;
      border: none;
      padding: 9px 20px;
      border-radius: 8px;
      font-weight: 700;
      font-size: 0.85rem;
      color: white;
      cursor: pointer;
    }

    .btn-save-dish:hover:not(:disabled) {
      background: #047857;
    }

    /* Table Filters Toolbar */
    .table-filters-toolbar {
      display: flex;
      flex-wrap: wrap;
      gap: 16px;
      margin-bottom: 16px;
      padding: 14px 18px;
      background: white;
      border: 1px solid var(--border-subtle);
      border-radius: var(--radius-lg);
      box-shadow: var(--shadow-sm);
      align-items: center;
      justify-content: space-between;
    }

    .filter-group, .search-group {
      display: flex;
      align-items: center;
      gap: 10px;
      flex: 1;
      min-width: 240px;
    }

    .filter-label {
      font-size: 0.82rem;
      font-weight: 700;
      color: var(--text-secondary);
      white-space: nowrap;
    }

    .category-dropdown-select, .search-input {
      padding: 9px 14px;
      border: 1.5px solid #cbd5e1;
      border-radius: 8px;
      font-size: 0.88rem;
      font-weight: 600;
      color: #0f172a;
      background-color: #ffffff;
      outline: none;
      flex: 1;
      transition: border-color 0.2s ease, box-shadow 0.2s ease;
    }

    .category-dropdown-select:focus, .search-input:focus {
      border-color: #4f46e5;
      box-shadow: 0 0 0 3px rgba(79, 70, 229, 0.15);
    }

    .select-dropdown {
      background-color: #ffffff !important;
      color: #0f172a !important;
      font-weight: 600;
      cursor: pointer;
    }

    .empty-table-cell {
      text-align: center;
      padding: 36px !important;
      color: var(--text-muted);
      font-size: 0.95rem;
    }

    /* Admin Access Requests Panel */
    .admin-access-panel {
      border: 1.5px solid #fde68a;
      background: #fffdf7;
    }

    .access-title-group {
      display: flex;
      align-items: center;
      gap: 10px;
      flex-wrap: wrap;
    }

    .pending-alert-badge {
      background: #ea580c;
      color: #ffffff;
      padding: 4px 10px;
      border-radius: 999px;
      font-size: 0.75rem;
      font-weight: 800;
    }

    .btn-refresh-small {
      background: #f1f5f9;
      border: 1px solid #cbd5e1;
      color: #0f172a;
      padding: 6px 12px;
      border-radius: 8px;
      font-size: 0.8rem;
      font-weight: 700;
      cursor: pointer;
    }

    .pending-requests-grid {
      display: grid;
      grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
      gap: 12px;
      margin-bottom: 14px;
    }

    .request-card {
      background: #ffffff;
      border: 1.5px solid #fdba74;
      border-radius: 12px;
      padding: 14px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
      box-shadow: 0 2px 6px rgba(234, 88, 12, 0.08);
    }

    .request-name { font-weight: 800; font-size: 1rem; color: #0f172a; }
    .request-email { font-size: 0.84rem; color: #334155; font-weight: 600; margin-top: 2px; }
    .request-note { font-size: 0.8rem; color: #64748b; margin-top: 4px; }
    .request-date { font-size: 0.74rem; color: #94a3b8; margin-top: 4px; }

    .request-actions {
      display: flex;
      gap: 8px;
    }

    .btn-approve, .btn-approve-sm {
      background: #16a34a;
      color: white;
      border: none;
      border-radius: 8px;
      font-weight: 800;
      cursor: pointer;
    }
    .btn-approve { padding: 8px 14px; font-size: 0.82rem; }
    .btn-approve-sm { padding: 4px 10px; font-size: 0.75rem; }

    .btn-reject, .btn-reject-sm {
      background: #dc2626;
      color: white;
      border: none;
      border-radius: 8px;
      font-weight: 800;
      cursor: pointer;
    }
    .btn-reject { padding: 8px 14px; font-size: 0.82rem; }
    .btn-reject-sm { padding: 4px 10px; font-size: 0.75rem; }

    .btn-remove-admin-sm {
      background: #f1f5f9;
      color: #dc2626;
      border: 1px solid #fecaca;
      padding: 4px 10px;
      border-radius: 8px;
      font-size: 0.75rem;
      font-weight: 700;
      cursor: pointer;
    }

    .no-pending-box {
      background: #f0fdf4;
      border: 1px solid #bbf7d0;
      color: #166534;
      padding: 10px 14px;
      border-radius: 10px;
      font-size: 0.86rem;
      font-weight: 700;
    }

    .role-badge {
      padding: 3px 9px;
      border-radius: 999px;
      font-size: 0.74rem;
      font-weight: 800;
      background: #e2e8f0;
      color: #334155;
    }
    .role-badge.primary { background: #fef3c7; color: #92400e; }
    .role-badge.chef { background: #e0f2fe; color: #0369a1; }
    .role-badge.cashier { background: #d1fae5; color: #065f46; }

    .btn-add-staff {
      background: #0f172a;
      color: #ffffff;
      border: none;
      padding: 7px 14px;
      border-radius: 8px;
      font-size: 0.8rem;
      font-weight: 800;
      cursor: pointer;
    }
    .btn-add-staff:hover { background: #1e293b; }

    .access-status-badge {
      padding: 3px 9px;
      border-radius: 999px;
      font-size: 0.72rem;
      font-weight: 800;
    }
    .access-status-badge.pending { background: #fef3c7; color: #92400e; }
    .access-status-badge.approved { background: #dcfce7; color: #166534; }
    .access-status-badge.rejected { background: #fee2e2; color: #991b1b; }
    .text-muted-sm { font-size: 0.78rem; color: #94a3b8; font-weight: 600; }
  `]
})
export class AdminDashboardComponent implements OnInit {
  private api = inject(ApiService);
  private socket = inject(SocketService);
  adminAuth = inject(AdminAuthService);

  stats = signal<any | null>(null);
  isLoading = signal<boolean>(true);
  readonly Math = Math;

  // Edit Product / Image State
  editingProduct = signal<any | null>(null);
  editForm: {
    _id: string;
    name: string;
    image: string;
    basePrice: number;
    description: string;
    categoryId: string;
  } = {
      _id: '',
      name: '',
      image: '',
      basePrice: 0,
      description: '',
      categoryId: ''
    };
  isSavingProduct = signal<boolean>(false);
  isReloadingSeed = signal<boolean>(false);

  // Filter & Search signals
  selectedCategoryFilter = signal<string>('ALL');
  searchQuery = signal<string>('');

  filteredProductsList(): any[] {
    const list = this.stats()?.productsList || [];
    const catFilter = this.selectedCategoryFilter();
    const q = this.searchQuery().toLowerCase().trim();
    return list.filter((p: any) => {
      const catId = typeof p.categoryId === 'object' ? p.categoryId?._id : p.categoryId;
      const catMatch = catFilter === 'ALL' || catId === catFilter;
      const nameMatch = !q || (p.name || '').toLowerCase().includes(q);
      return catMatch && nameMatch;
    });
  }

  // Staff & Admin Access Requests State
  accessRequests = signal<any[]>([]);
  pendingRequestsCount = signal<number>(0);
  isLoadingRequests = signal<boolean>(false);

  // Add Chef / Cashier Modal State
  isAddingStaff = signal<boolean>(false);
  isSavingStaff = signal<boolean>(false);
  staffForm: { role: 'CHEF' | 'CASHIER'; name: string; email: string; password: string; note: string } = {
    role: 'CHEF',
    name: '',
    email: '',
    password: '',
    note: ''
  };

  pendingRequestsList(): any[] {
    return this.accessRequests().filter(r => r.status === 'PENDING');
  }

  formatRoleLabel(role: string): string {
    if (role === 'PRIMARY_ADMIN') return '👑 Primary Admin';
    if (role === 'CHEF') return '👨‍🍳 Chef (Kitchen)';
    if (role === 'CASHIER') return '💳 Cashier';
    return '🛡️ Admin';
  }

  canManageTarget(target: any): boolean {
    if (!target || target.role === 'PRIMARY_ADMIN') return false;
    if (this.adminAuth.isPrimaryAdmin()) return true;
    return target.role === 'CHEF' || target.role === 'CASHIER';
  }

  openStaffModal() {
    this.staffForm = { role: 'CHEF', name: '', email: '', password: '', note: '' };
    this.isAddingStaff.set(true);
  }

  closeStaffModal() {
    this.isAddingStaff.set(false);
  }

  saveNewStaffAccount() {
    if (!this.staffForm.name.trim() || !this.staffForm.email.trim() || this.staffForm.password.length < 6) return;
    this.isSavingStaff.set(true);
    this.api.createStaffAccount({
      role: this.staffForm.role,
      name: this.staffForm.name.trim(),
      email: this.staffForm.email.trim(),
      password: this.staffForm.password,
      note: this.staffForm.note.trim()
    }).subscribe({
      next: () => {
        this.isSavingStaff.set(false);
        this.closeStaffModal();
        this.loadAccessRequests();
        alert(`✅ تم إنشاء وتفعيل الحساب بنجاح: ${this.staffForm.email}`);
      },
      error: (err) => {
        this.isSavingStaff.set(false);
        alert(err.error?.message || 'Failed to create staff account');
      }
    });
  }

  ngOnInit() {
    this.adminAuth.fetchMe().subscribe({
      next: () => {
        this.socket.joinAdmin();
        this.loadAccessRequests();
      },
      error: () => { }
    });
    this.loadStats();
    this.listenToEvents();
  }

  loadAccessRequests() {
    this.isLoadingRequests.set(true);
    this.api.getAdminAccessRequests().subscribe({
      next: (data) => {
        this.accessRequests.set(data.requests || []);
        this.pendingRequestsCount.set(data.pendingCount || 0);
        this.isLoadingRequests.set(false);
      },
      error: (err) => {
        console.error('Failed to load access requests:', err);
        this.isLoadingRequests.set(false);
      }
    });
  }

  approveAdmin(reqItem: any) {
    this.api.approveAdminRequest(reqItem._id).subscribe({
      next: () => {
        this.loadAccessRequests();
        alert(`✅ تمت الموافقة على دخول الأدمن: ${reqItem.name} (${reqItem.email})`);
      },
      error: (err) => alert(err.error?.message || 'Failed to approve request')
    });
  }

  rejectAdmin(reqItem: any) {
    if (!confirm(`هل تريد رفض طلب "${reqItem.name}" (${reqItem.email})؟`)) return;
    this.api.rejectAdminRequest(reqItem._id).subscribe({
      next: () => {
        this.loadAccessRequests();
      },
      error: (err) => alert(err.error?.message || 'Failed to reject request')
    });
  }

  removeAdmin(reqItem: any) {
    if (!confirm(`هل تريد حذف حساب الأدمن "${reqItem.email}" نهائياً؟`)) return;
    this.api.deleteAdminUser(reqItem._id).subscribe({
      next: () => {
        this.loadAccessRequests();
      },
      error: (err) => alert(err.error?.message || 'Failed to delete admin')
    });
  }

  loadStats() {
    this.isLoading.set(true);
    this.api.getAdminStats().subscribe({
      next: (data) => {
        this.stats.set(data);
        this.isLoading.set(false);
      },
      error: (err) => {
        console.error('Failed to load admin stats:', err);
        this.isLoading.set(false);
      }
    });
  }

  private listenToEvents() {
    // Whenever an order or payment completes, auto-refresh stats
    this.socket.onNewOrder$.subscribe(() => this.silentRefresh());
    this.socket.onOrderStatusUpdated$.subscribe(() => this.silentRefresh());
    this.socket.onPaymentCompleted$.subscribe(() => this.silentRefresh());
    this.socket.onSessionClosed$.subscribe(() => this.silentRefresh());
    this.socket.onAdminAccessUpdated$.subscribe(() => {
      this.loadAccessRequests();
    });
  }

  private silentRefresh() {
    this.api.getAdminStats().subscribe({
      next: (data) => this.stats.set(data),
      error: () => { }
    });
  }

  getMaxHourlyRevenue(hours: any[]): number {
    return Math.max(1, ...hours.map(h => h.revenue || 0));
  }

  getPaymentPercentage(cashAmt: number, totalAmt: number): number {
    if (!totalAmt || totalAmt === 0) return 50;
    return Math.round((cashAmt / totalAmt) * 100);
  }

  // Add Product State
  isAddingProduct = signal<boolean>(false);
  isSavingNewProduct = signal<boolean>(false);
  newProductForm = {
    name: '',
    categoryId: '',
    basePrice: null as number | null,
    image: '',
    description: ''
  };

  availableCategories(): any[] {
    return this.stats()?.categories || [];
  }

  getCategoryName(catId: any): string {
    if (!catId) return '';
    if (typeof catId === 'object' && catId.name) return catId.name;
    const found = this.availableCategories().find(c => c._id === catId);
    return found ? found.name : '';
  }

  deleteProduct(productId: string, productName: string) {
    if (!confirm(`هل أنت متأكد من حذف الصنف "${productName}" نهائياً من المنيو؟`)) {
      return;
    }

    this.api.deleteProduct(productId).subscribe({
      next: () => {
        const current = this.stats();
        if (current && current.productsList) {
          const updated = current.productsList.filter((p: any) => p._id !== productId);
          this.stats.set({ ...current, productsList: updated });
        }
        alert(`✓ تم حذف الصنف "${productName}" بنجاح.`);
      },
      error: (err) => {
        alert(err.error?.message || 'Failed to delete product');
      }
    });
  }

  openAddModal() {
    this.newProductForm = {
      name: '',
      categoryId: '',
      basePrice: null,
      image: '',
      description: ''
    };
    this.isAddingProduct.set(true);
  }

  closeAddModal() {
    this.isAddingProduct.set(false);
  }

  saveNewProduct() {
    if (!this.newProductForm.name.trim() || !this.newProductForm.categoryId || !this.newProductForm.basePrice || Number(this.newProductForm.basePrice) <= 0) {
      alert('يرجى ملء اسم الصنف، واختيار القسم من القائمة (لا يمكن إرسال Select Category)، وتحديد السعر الأساسي.');
      return;
    }

    this.isSavingNewProduct.set(true);
    this.api.createProduct({
      name: this.newProductForm.name,
      categoryId: this.newProductForm.categoryId,
      basePrice: Number(this.newProductForm.basePrice),
      image: this.newProductForm.image || 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500',
      description: this.newProductForm.description
    }).subscribe({
      next: (createdProduct) => {
        this.isSavingNewProduct.set(false);
        const current = this.stats();
        if (current && current.productsList) {
          this.stats.set({
            ...current,
            productsList: [createdProduct, ...current.productsList]
          });
        }
        this.closeAddModal();
        alert(`✓ تمت إضافة الصنف الجديد "${createdProduct.name}" بنجاح!`);
      },
      error: (err) => {
        this.isSavingNewProduct.set(false);
        alert(err.error?.message || 'Failed to create product');
      }
    });
  }

  openEditModal(product: any) {
    this.editForm = {
      _id: product._id,
      name: product.name,
      image: product.image || '',
      basePrice: product.basePrice,
      description: product.description || '',
      categoryId: typeof product.categoryId === 'object' ? (product.categoryId?._id || '') : (product.categoryId || '')
    };
    this.editingProduct.set(product);
  }

  closeEditModal() {
    this.editingProduct.set(null);
  }

  saveProductChanges() {
    if (!this.editForm._id) return;
    this.isSavingProduct.set(true);
    this.api.updateProduct(this.editForm._id, {
      name: this.editForm.name,
      image: this.editForm.image,
      basePrice: this.editForm.basePrice,
      description: this.editForm.description,
      categoryId: this.editForm.categoryId
    }).subscribe({
      next: () => {
        this.isSavingProduct.set(false);
        // Update product in local state
        const current = this.stats();
        if (current && current.productsList) {
          const updated = current.productsList.map((p: any) =>
            p._id === this.editForm._id ? { ...p, ...this.editForm } : p
          );
          this.stats.set({ ...current, productsList: updated });
        }
        this.closeEditModal();
        alert(`✓ تم حفظ الصورة وتعديلات الصنف بنجاح: ${this.editForm.name}`);
      },
      error: (err) => {
        this.isSavingProduct.set(false);
        alert(err.error?.message || 'Failed to update product');
      }
    });
  }

  reloadSeedMenu() {
    if (!confirm('هل تريد إعادة مزامنة وتحميل المنيو بالكامل من ملف seedData.js؟')) return;
    this.isReloadingSeed.set(true);
    this.api.reloadMenuFromSeed().subscribe({
      next: () => {
        this.isReloadingSeed.set(false);
        this.loadStats();
        alert('✓ تمت مزامنة المنيو وكافة الصور من ملف seedData.js بنجاح!');
      },
      error: (err) => {
        this.isReloadingSeed.set(false);
        alert(err.error?.message || 'Failed to reload menu from seed');
      }
    });
  }

  onThumbError(event: Event) {
    const img = event.target as HTMLImageElement;
    img.src = 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500&auto=format&fit=crop&q=60';
  }
}
