# Gourmet Dine-In — Restaurant Ordering & Management System

A full-stack, database-driven, real-time web application built with **Angular (Standalone Components)**, **Node.js/Express**, **MongoDB (Mongoose ODM)**, and **Socket.IO**. Designed specifically for a single-branch dine-in restaurant with four physical tables.

---

## 1. System Overview & Interfaces

The system synchronizes three dedicated interfaces with a single central backend and database:

1. **Customer Ordering Website**:
   - Accessed via a physical table QR token (e.g. `tbl-token-table-1`).
   - Mobile-first, responsive food ordering experience.
   - Category filtering across 6 categories (Fried Chicken, Pizza, Casseroles, Grills, Shawarma, Drinks).
   - Product customization modal (variations, add-ons, removable ingredients, special instructions).
   - Cart drawer with subtotal calculations and double-submission (idempotency) protection.
   - Live Order Tracking: visual stepper (`SUBMITTED` → `ACCEPTED` → `IN_PROGRESS` → `READY`), order cancellation/modification before `IN_PROGRESS`.
   - Real-time Item Unavailability decision popup if the kitchen runs out of an item.

2. **Kitchen Display System (KDS)**:
   - Dedicated landscape touchscreen interface for the chef.
   - Live order stream in FIFO arrival order.
   - Touch targets for single-tap workflow: `Accept Order` → `Start Cooking` → `Mark Ready`.
   - Dynamic elapsed time ticker (`5m ago`, turns red if over 15 minutes).
   - Real-time "Out of Stock" button to flag an item unavailable with optional chef replacement suggestion.
   - Printable 80mm kitchen order ticket via browser print.
   - Kitchen history screen for completed and cancelled orders.

3. **Cashier Management Interface**:
   - 4-table real-time occupancy monitor (Available vs Occupied).
   - Session inspection showing orders, items, and status breakdown.
   - Server-enforced checkout eligibility: blocks settlement if any order is still being cooked or if an item decision is pending.
   - Ready-only invoice summation (excludes cancelled orders).
   - Cash vs Visa payment confirmation with POS terminal reference logging.
   - Session closure and immediate table release for incoming guests.

---

## 2. Technology Stack

- **Frontend**: Angular 18 (Standalone Components, Signals, RxJS), SCSS design tokens, responsive mobile-first & landscape layouts.
- **Backend**: Node.js, Express.js, Socket.IO 4.
- **Database**: MongoDB with Mongoose ODM (includes embedded MongoDB runner `mongodb-memory-server` for zero-configuration local runs, fully compatible with standalone MongoDB or MongoDB Atlas via `MONGODB_URI`).
- **Testing**: Node.js built-in native test runner (`node:test`, `node:assert/strict`) and Supertest for HTTP integration.

---

## 3. Physical Restaurant Setup

- **Branch**: 1 physical location.
- **Tables**: 4 physical dining tables (`Table 1`, `Table 2`, `Table 3`, `Table 4`).
- **Capacity**: Equal capacity per booth.
- **Model**: Dine-in only. No takeaway, no delivery, no customer login or registration.
- **Pricing**: Taxes included in listed prices; 0 service fee.

---

## 4. Key Business Concepts & Rules

- **Table**: Physical furniture. Has a permanent QR token. Holds 1 active session at most.
- **Table Session**: Represents a dining visit. Started on first scan of an unoccupied table. Companion diners scanning the same table join the identical active session. One final payment covers all ready orders in the session.
- **Order**: Created whenever customer submits a cart. Belongs to the session. Snapshot prices are locked server-side.
- **Modification/Cancellation Rule**: Customers can cancel or change items only while order status is `SUBMITTED` or `ACCEPTED`. Once `IN_PROGRESS`, the backend rejects modifications.
- **Post-Submission Unavailability**: If an ingredient runs out, the chef flags the item as `UNAVAILABLE_AWAITING_DECISION`. The customer receives a real-time modal with options:
  - Option A: Remove item (order total recalculates).
  - Option B: Accept chef's alternative replacement dish.
  An unhandled item decision blocks cashier checkout.
- **Session Closure & Payment**: Cashier can only close a session when:
  1. Session is `ACTIVE`.
  2. All orders are in final states (`READY` or `CANCELLED`).
  3. No item decision is unresolved.
  Payment completes the session and frees the table for the next diners.

---

## 5. Project Directory Structure

```text
d:\Website\
├── backend/
│   ├── config/
│   │   ├── db.js                 # MongoDB connection & zero-config in-memory fallback
│   │   └── env.js                # Environment variables parser
│   ├── models/
│   │   ├── Table.js              # Physical table schema & QR tokens
│   │   ├── TableSession.js       # Dining session schema with payment embed
│   │   ├── Order.js              # Order & historical snapshot item schema
│   │   ├── Category.js           # Menu category schema
│   │   └── Product.js            # Dishes, variations, add-ons, ingredients
│   ├── controllers/
│   │   ├── customerController.js # QR resolve, menu, order submission, decisions
│   │   ├── kitchenController.js  # KDS queue, order transitions, item flags
│   │   └── cashierController.js  # Tables overview, checkout, invoice
│   ├── routes/
│   │   ├── customerRoutes.js
│   │   ├── kitchenRoutes.js
│   │   └── cashierRoutes.js
│   ├── services/
│   │   ├── orderService.js       # Order lifecycle, status validation, idempotency
│   │   ├── pricingService.js     # Server-side pricing truth engine
│   │   ├── qrService.js          # QR resolution & concurrency session protection
│   │   └── sessionService.js     # Invoice summation & session closure
│   ├── sockets/
│   │   └── socketManager.js      # Socket.IO rooms and event broadcast hub
│   ├── middleware/
│   │   └── errorHandler.js       # Centralized error handler
│   ├── utils/
│   │   ├── apiResponse.js
│   │   └── orderNumberGenerator.js
│   ├── seed/
│   │   └── seedData.js           # 4 tables, 6 categories, realistic menu dishes
│   ├── tests/
│   │   ├── pricing.test.js
│   │   ├── qrAndSession.test.js
│   │   ├── orderLifecycle.test.js
│   │   ├── itemUnavailability.test.js
│   │   ├── cashierAndPayment.test.js
│   │   └── e2eScenario.test.js   # 20-Step comprehensive E2E lifecycle test
│   ├── .env.example
│   ├── app.js                    # Express app & middleware
│   ├── server.js                 # HTTP + Socket.IO server startup
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── app/
│   │   │   ├── core/
│   │   │   │   ├── models/       # TypeScript domain models
│   │   │   │   └── services/     # ApiService, SocketService, CartService, SessionState
│   │   │   ├── shared/
│   │   │   │   ├── navbar/       # Responsive navigation & quick portal switcher
│   │   │   │   └── status-badge/ # Consistent status tags
│   │   │   ├── customer/
│   │   │   │   ├── qr-landing/   # 4 Tables QR scanner & selection screen
│   │   │   │   ├── menu-view/    # Category pills, appetizing food cards
│   │   │   │   ├── product-modal/# Variations, add-ons, removable ingredients
│   │   │   │   ├── cart-drawer/  # Cart, subtotal, idempotency order placement
│   │   │   │   ├── order-tracker/# Stepper, live orders, cancel/modify actions
│   │   │   │   └── item-decision-modal/# Real-time out-of-stock resolution
│   │   │   ├── kitchen/
│   │   │   │   ├── kds-board/    # Landscape touchscreen order cards
│   │   │   │   ├── kds-order-card/# Fast action buttons, elapsed timer
│   │   │   │   ├── kds-unavailable-modal/# Out of stock flag trigger
│   │   │   │   ├── kds-ticket-print/# Printable kitchen receipt ticket
│   │   │   │   └── kds-history/  # Completed/cancelled orders log
│   │   │   └── cashier/
│   │   │       ├── cashier-overview/# 4-Table live occupancy dashboard
│   │   │       ├── cashier-session-modal/# Settle bill, Cash/Visa, blocker alerts
│   │   │       └── cashier-invoice/     # Detailed printable invoice slip
│   │   │   ├── app.routes.ts
│   │   │   ├── app.config.ts
│   │   │   └── app.component.ts
│   │   ├── environments/
│   │   └── styles.scss           # Design system tokens & print styles
│   ├── angular.json
│   └── package.json
└── README.md
```

---

## 6. REST API Reference

### Customer Endpoints
| Method | Route | Description |
|---|---|---|
| `GET` | `/api/customer/session/resolve/:qrToken` | Resolves table QR token; returns table & active session (creates one if table is free) |
| `GET` | `/api/customer/menu` | Loads active categories and dishes with variations and add-ons |
| `POST` | `/api/customer/orders` | Submits new order with idempotency protection & server price calculation |
| `GET` | `/api/customer/sessions/:sessionId/orders` | Retrieves all orders for the current dining table session |
| `PUT` | `/api/customer/orders/:orderId` | Modifies items in an existing order (allowed only before `IN_PROGRESS`) |
| `POST` | `/api/customer/orders/:orderId/cancel` | Cancels an order (allowed only before `IN_PROGRESS`) |
| `POST` | `/api/customer/orders/:orderId/items/:itemId/decision` | Submits customer resolution for unavailable item (`REMOVE` or `REPLACE`) |

### Kitchen Endpoints
| Method | Route | Description |
|---|---|---|
| `GET` | `/api/kitchen/orders/active` | Retrieves active queue (`SUBMITTED`, `ACCEPTED`, `IN_PROGRESS`) in FIFO order |
| `POST` | `/api/kitchen/orders/:orderId/accept` | Transitions order from `SUBMITTED` → `ACCEPTED` |
| `POST` | `/api/kitchen/orders/:orderId/start` | Transitions order from `ACCEPTED` → `IN_PROGRESS` |
| `POST` | `/api/kitchen/orders/:orderId/ready` | Transitions order from `IN_PROGRESS` → `READY` |
| `POST` | `/api/kitchen/orders/:orderId/items/:itemId/unavailable` | Flags an item unavailable with kitchen reason & suggested replacement |
| `GET` | `/api/kitchen/orders/history` | Retrieves recently completed and cancelled orders |

### Cashier Endpoints
| Method | Route | Description |
|---|---|---|
| `GET` | `/api/cashier/tables` | Retrieves 4-table occupancy overview, order counts, live totals |
| `GET` | `/api/cashier/sessions/:sessionId` | Detailed invoice calculation, all session orders, and checkout eligibility check |
| `POST` | `/api/cashier/sessions/:sessionId/pay` | Validates prerequisites, records Cash/Visa payment, marks session `COMPLETED`, frees table |

---

## 7. Socket.IO Real-Time Architecture

Clients connect to `http://localhost:5000` and automatically join rooms:
- `session_${sessionId}`: Joined by all diner devices at that table.
- `kitchen`: Joined by the kitchen display.
- `cashier`: Joined by the cashier console.

### Broadcast Events
- `new-order`: Broadcast to `kitchen` and `cashier` when an order is placed.
- `order-created`: Sent to `session_${sessionId}`.
- `order-status-updated`: Broadcast to `kitchen`, `cashier`, and table session when chef advances order status.
- `order-modified`: Notifies kitchen, cashier, and diners of customer item adjustments.
- `order-cancelled`: Notifies kitchen, cashier, and diners of order cancellation.
- `item-unavailable`: Alerts the diner's session immediately when kitchen marks an item out of stock.
- `item-decision-resolved`: Broadcast when diner chooses to remove or replace an unavailable item.
- `session-updated`: Updates cashier overview when a new session starts.
- `payment-completed` / `session-closed`: Signals cashier and table diners that the bill is paid and session is closed.

---

## 8. Local Setup & Execution Guide

### Prerequisites
- Node.js 18+ or Node.js 20+ (portable Node v20.18.0 included in `d:\tools\nodejs`).
- No external MongoDB installation required (zero-config in-memory MongoDB starts automatically if `MONGODB_URI` is omitted).

### Step 1: Start Backend
```powershell
cd d:\Website\backend
npm start
```
The server connects to MongoDB, seeds the 4 tables and menu items, and listens on `http://localhost:5000`.

### Step 2: Start Frontend
In a second terminal:
```powershell
cd d:\Website\frontend
npm start
```
Open your browser at `http://localhost:4200`.

### Direct Navigation URLs
- **Customer Table Landing / QR Selector**: `http://localhost:4200/`
- **Table 1 Menu & Ordering**: `http://localhost:4200/table/tbl-token-table-1`
- **Table 2 Menu & Ordering**: `http://localhost:4200/table/tbl-token-table-2`
- **Table 3 Menu & Ordering**: `http://localhost:4200/table/tbl-token-table-3`
- **Table 4 Menu & Ordering**: `http://localhost:4200/table/tbl-token-table-4`
- **Kitchen Display System (KDS)**: `http://localhost:4200/kitchen`
- **Cashier Management Interface**: `http://localhost:4200/cashier`

---

## 9. Automated Testing & Verification

The test suite contains **31 automated tests across 6 test suites**, executing directly against the MongoDB layer and Express REST APIs:

```powershell
cd d:\Website\backend
npm test
```

### Verified Test Suites (31 passed, 0 failed):
1. **Cashier Checkout & Payment**: Verifies that only `READY` orders contribute to the invoice, blocks checkout when orders are in-progress, and verifies table freeing upon payment.
2. **20-Step End-to-End Lifecycle Scenario**:
   - Customer scans Table 1 QR → new session created.
   - Customer submits Order 1 → Kitchen receives Order 1.
   - Kitchen accepts it → status transitions to `ACCEPTED`.
   - Kitchen starts cooking → status transitions to `IN_PROGRESS`.
   - Customer attempts to modify order → **backend blocks modification**.
   - Kitchen marks Order 1 ready.
   - Second diner scans Table 1 QR → **same active session reused**.
   - Second customer submits Order 2 → Kitchen receives Order 2.
   - Order 2 progresses to `READY`.
   - Cashier views both orders, calculates invoice accurately.
   - Cashier confirms payment → session completes & Table 1 freed.
   - Fresh scan on Table 1 creates a new session.
3. **Item Unavailability Post-Submission**: Chef flags item out of stock, customer receives notification, customer removes item or accepts suggested replacement, and order subtotal updates.
4. **Order Lifecycle & Modifications**: Validates allowable state transitions and prevents illegal skips (e.g. `SUBMITTED` directly to `READY`).
5. **Idempotency Protection**: Verifies that repeated submissions with the same idempotency key return the original order without creating duplicate orders.
6. **Server-Side Pricing Engine**: Guarantees that client-side manipulated prices are ignored and all calculations enforce database prices, variation adjustments, and add-on prices.

---

## 10. Honest Security Limitations & Assumptions

### No-Login Operational Interface Disclosure
As explicitly instructed by the project specification, **no username/password authentication or login pages** were implemented for the Kitchen Display System or Cashier Interface.

**Security Limitations**:
- Hiding cashier or kitchen buttons from customer screens does **not** constitute identity authentication. Anyone on the local network who accesses `/cashier` or `/kitchen` can perform cashier or kitchen operations.
- Operational endpoints (`/api/kitchen/*` and `/api/cashier/*`) should be deployed behind internal network firewalls, VPNs, or private VLANs (e.g. POS subnet) in production.
- QR tokens (e.g. `tbl-token-table-1`) grant access only to that specific table's session.
- Database credentials and environment variables are strictly isolated in `.env` and never exposed to the frontend bundle.
