# 🏗️ LE FRAIS BACKEND - COMPLETE IMPLEMENTATION PLAN

> **Last Updated:** April 28, 2026  
> **Status:** Comprehensive roadmap for full restaurant system  
> **Target:** Mobile + Web + Admin Dashboard

---

## 📊 TABLE OF CONTENTS

1. [Current State Analysis](#current-state-analysis)
2. [Mobile App Requirements](#mobile-app-requirements)
3. [Web Admin Dashboard Requirements](#web-admin-dashboard-requirements)
4. [Database Schema Additions](#database-schema-additions)
5. [New API Routes](#new-api-routes)
6. [Temporal Workflows](#temporal-workflows)
7. [Implementation Roadmap](#implementation-roadmap)

---

## 🔍 CURRENT STATE ANALYSIS

### ✅ What's Already Implemented

```
BACKEND STRUCTURE (Working)
├── API Server (Port 4000)
│   ├── GET  /api/menu (26 items across 6 categories) ✅
│   ├── GET  /api/menu/categories ✅
│   ├── GET  /api/menu/search ✅
│   ├── GET  /api/menu/:itemId ✅
│   ├── GET  /api/orders (with filters) ✅
│   ├── GET  /api/orders/:id ✅
│   ├── GET  /api/orders/stats ✅
│   └── POST /api/orders (create order) ✅
├── Database (PostgreSQL)
│   ├── orders table ✅
│   └── order_items table ✅
└── Temporal
    ├── orderWorkflow ✅
    ├── createOrder activity ✅
    └── updateOrderStatus activity ✅
```

### ❌ What's Missing

```
MISSING FEATURES (High Priority)
├── Authentication & Authorization (NO JWT/Login system)
├── Customer Management (NO user accounts)
├── Payment Integration (NO real payment processing)
├── Delivery Management (NO delivery tracking)
├── Kitchen Display System (NO KDS)
├── Notification System (NO SMS/Email/Push)
├── Admin Dashboard Backend (NO admin features)
└── Real-time Updates (NO WebSocket)
```

---

## 👱 MOBILE APP REQUIREMENTS

### Priority 1: Authentication & User Management

**Purpose:** Customer login, registration, profile management

#### New API Routes:
```
POST   /api/auth/register        → Create customer account
POST   /api/auth/login           → Customer login (JWT token)
POST   /api/auth/refresh         → Refresh JWT token
GET    /api/auth/verify          → Verify token validity
POST   /api/auth/logout          → Logout and invalidate token
``` 

#### Database Tables Needed:
```sql
CREATE TABLE customers (
  id UUID PRIMARY KEY,
  email VARCHAR UNIQUE NOT NULL,
  phone VARCHAR UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  first_name TEXT,
  last_name TEXT,
  avatar_url TEXT,
  default_address_id UUID,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### What Mobile Needs:
- ✅ Sign up screen
- ✅ Login screen
- ✅ Profile screen
- ✅ Edit profile
- ✅ Store JWT token securely (flutter_secure_storage)
- ✅ Auto-refresh token on 401
- ✅ Logout functionality

---

### Priority 2: Customer Addresses

**Purpose:** Delivery address management

#### New API Routes:
```
GET    /api/customers/addresses           → List saved addresses
POST   /api/customers/addresses           → Add new address
PUT    /api/customers/addresses/:id       → Update address
DELETE /api/customers/addresses/:id       → Delete address
```

#### Database Table:
```sql
CREATE TABLE customer_addresses (
  id UUID PRIMARY KEY,
  customer_id UUID NOT NULL REFERENCES customers(id),
  label TEXT (e.g., "Home", "Office"),
  street_address TEXT NOT NULL,
  city TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  latitude DECIMAL,
  longitude DECIMAL,
  is_default BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### What Mobile Needs:
- ✅ Save multiple delivery addresses
- ✅ Set default address
- ✅ Edit/delete saved addresses
- ✅ Use GPS for location picker
- ✅ Autocomplete address suggestions (Google Places API)

---

### Priority 3: Real-time Order Tracking

**Purpose:** Live order status updates for mobile customers

#### New API Routes:
```
GET    /api/orders/:id/tracking           → Get real-time order status
GET    /api/orders/:id/estimated-time     → Get delivery ETA
```

#### WebSocket (New - Real-time):
```
SUBSCRIBE /ws/orders/:id                  → Subscribe to order updates
MESSAGE format:
{
  "type": "STATUS_UPDATE",
  "orderId": "uuid",
  "status": "CONFIRMED|PREPARING|READY|OUT_FOR_DELIVERY|DELIVERED",
  "estimatedTime": 15,
  "driverLocation": { "lat": 12.34, "lng": 56.78 }
}
```

#### Database Changes:
```sql
-- Add to orders table
ALTER TABLE orders ADD COLUMN (
  driver_id UUID,
  driver_phone TEXT,
  driver_location POINT,
  estimated_delivery_time TIMESTAMPTZ,
  delivery_started_at TIMESTAMPTZ
);
```

#### What Mobile Needs:
- ✅ Order status timeline (PLACED → CONFIRMED → PREPARING → READY → OUT_FOR_DELIVERY → DELIVERED)
- ✅ Real-time location updates (if delivery)
- ✅ Estimated delivery time countdown
- ✅ Driver contact info when order is out for delivery
- ✅ Receipt details (items, charges breakdown)
- ✅ Push notifications on status change
- ✅ Call/WhatsApp driver button

---

### Priority 4: Ratings & Reviews

**Purpose:** Customer feedback on orders

#### New API Routes:
```
POST   /api/orders/:id/review              → Submit order review
GET    /api/reviews/menu/:itemId           → Get reviews for menu item
GET    /api/customers/my-reviews           → Get my reviews
```

#### Database Table:
```sql
CREATE TABLE reviews (
  id UUID PRIMARY KEY,
  order_id UUID REFERENCES orders(id),
  customer_id UUID REFERENCES customers(id),
  menu_item_id TEXT,
  rating INT (1-5),
  comment TEXT,
  images TEXT[] (review photos),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_reviews_menu_item ON reviews(menu_item_id);
CREATE INDEX idx_reviews_customer ON reviews(customer_id);
```

#### What Mobile Needs:
- ✅ Rate order after delivery
- ✅ Rate individual items
- ✅ Add photo/comment
- ✅ View menu ratings/reviews
- ✅ Most helpful reviews sorting

---

### Priority 5: Favorites & Wishlists

**Purpose:** Quick reorder functionality

#### New API Routes:
```
GET    /api/customers/favorites            → Get saved favorite items
POST   /api/customers/favorites/:itemId    → Add to favorites
DELETE /api/customers/favorites/:itemId    → Remove from favorites
```

#### Database Table:
```sql
CREATE TABLE customer_favorites (
  id SERIAL PRIMARY KEY,
  customer_id UUID NOT NULL REFERENCES customers(id),
  menu_item_id TEXT NOT NULL,
  added_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(customer_id, menu_item_id)
);
```

#### What Mobile Needs:
- ✅ Favorite button on menu items
- ✅ "My Favorites" tab in menu
- ✅ Quick add favorites to cart

---

### Priority 6: Order History & Reorder

**Purpose:** View past orders and quick reorder

#### New API Routes:
```
GET    /api/customers/orders               → Get my order history (paginated)
POST   /api/customers/orders/:id/reorder   → Reorder from history
```

#### What Mobile Needs:
- ✅ Order history with search/filter (status, date range)
- ✅ Reorder button for past orders
- ✅ Order details (items, total, date, status)
- ✅ Reorder with modifications

---

### Priority 7: Notifications

**Purpose:** Keep customers informed

#### New API Routes:
```
POST   /api/notifications/subscribe        → Register device for push notifications
GET    /api/notifications                  → Get notification history
```

#### Database Table:
```sql
CREATE TABLE push_tokens (
  id SERIAL PRIMARY KEY,
  customer_id UUID REFERENCES customers(id),
  token TEXT NOT NULL UNIQUE,
  platform TEXT ('ANDROID', 'iOS'),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE notifications (
  id UUID PRIMARY KEY,
  customer_id UUID REFERENCES customers(id),
  type TEXT ('ORDER_STATUS', 'PROMO', 'REMINDER'),
  title TEXT,
  message TEXT,
  data JSONB,
  read BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);
```

#### What Mobile Needs:
- ✅ Register FCM/APNS tokens
- ✅ Receive push notifications
- ✅ Notification history screen
- ✅ In-app notifications

---

## 🖥️ WEB ADMIN DASHBOARD REQUIREMENTS

### Priority 1: Admin Authentication

**Purpose:** Secure admin login

#### New API Routes:
```
POST   /api/admin/login                    → Admin login
POST   /api/admin/logout                   → Admin logout
```

#### Database Tables:
```sql
CREATE TABLE admin_users (
  id UUID PRIMARY KEY,
  email VARCHAR UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT ('OWNER', 'MANAGER', 'CHEF', 'DELIVERY'),
  name TEXT,
  permissions JSONB,
  last_login TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE admin_audit_log (
  id SERIAL PRIMARY KEY,
  admin_id UUID REFERENCES admin_users(id),
  action TEXT,
  entity_type TEXT,
  entity_id TEXT,
  timestamp TIMESTAMPTZ DEFAULT NOW()
);
```

#### What Web Admin Needs:
- ✅ Login page
- ✅ Role-based access control (OWNER, MANAGER, CHEF, DELIVERY_PARTNER)
- ✅ Dashboard with different views per role

---

### Priority 2: Orders Management

**Purpose:** Full order lifecycle management

#### New API Routes:
```
GET    /api/admin/orders                   → List all orders (filters, sorting)
GET    /api/admin/orders/:id               → Get order details
PUT    /api/admin/orders/:id/status        → Update order status manually
PUT    /api/admin/orders/:id/assign-driver → Assign delivery driver
DELETE /api/admin/orders/:id               → Cancel order
GET    /api/admin/orders/export            → Export orders (CSV)
```

#### What Web Admin Needs:
- ✅ Orders list view (today, week, month)
- ✅ Filter: status, order type, date range, customer
- ✅ Sort: by date, total, status
- ✅ Manual status update (for issues)
- ✅ Assign drivers for delivery
- ✅ Cancel order with reason
- ✅ Print invoice/receipt
- ✅ Export to CSV

---

### Priority 3: Kitchen Display System (KDS)

**Purpose:** Real-time kitchen orders display

#### New API Routes:
```
GET    /api/admin/kds/orders               → Get pending orders for kitchen
PUT    /api/admin/kds/orders/:id/mark-done → Mark order as ready
POST   /api/admin/kds/print                → Print order ticket
```

#### WebSocket:
```
SUBSCRIBE /ws/kds                          → Real-time order updates for kitchen
MESSAGE format:
{
  "type": "ORDER_PLACED",
  "orderId": "uuid",
  "items": [...],
  "orderType": "Dine In",
  "specialInstructions": "..."
}
```

#### What Web Admin Needs:
- ✅ Real-time orders board (PLACED, PREPARING, READY)
- ✅ Color coding by order type
- ✅ Timer showing how long order is pending
- ✅ Mark complete button
- ✅ Print order tickets
- ✅ Audio/visual alerts for new orders

---

### Priority 4: Menu Management

**Purpose:** Manage menu items dynamically

#### New API Routes:
```
GET    /api/admin/menu-items               → Get all menu items
POST   /api/admin/menu-items               → Add new menu item
PUT    /api/admin/menu-items/:id           → Update menu item
DELETE /api/admin/menu-items/:id           → Delete menu item
PUT    /api/admin/menu-items/:id/toggle    → Toggle availability
GET    /api/admin/categories               → Get all categories
POST   /api/admin/categories               → Add category
```

#### Database Changes:
```sql
-- Migrate menu from hardcoded to database
CREATE TABLE menu_categories (
  id UUID PRIMARY KEY,
  name TEXT UNIQUE NOT NULL,
  description TEXT,
  display_order INT,
  active BOOLEAN DEFAULT TRUE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE menu_items (
  id TEXT PRIMARY KEY,
  category_id UUID REFERENCES menu_categories(id),
  name TEXT NOT NULL,
  description TEXT,
  price INT NOT NULL,
  image_url TEXT,
  is_veg BOOLEAN,
  is_available BOOLEAN DEFAULT TRUE,
  is_spicy BOOLEAN,
  prep_time INT (minutes),
  tags TEXT[] ('BESTSELLER', "CHEF'S PICK", 'NEW', 'SPICY'),
  rating DECIMAL(2,1),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE menu_item_customizations (
  id UUID PRIMARY KEY,
  menu_item_id TEXT REFERENCES menu_items(id),
  title TEXT,
  is_required BOOLEAN,
  multi_select BOOLEAN,
  options JSONB
);
```

#### What Web Admin Needs:
- ✅ Menu builder interface
- ✅ Add/edit/delete items
- ✅ Upload item photos
- ✅ Set prices, availability
- ✅ Manage categories
- ✅ Add customization options
- ✅ Bulk enable/disable items

---

### Priority 5: Analytics & Reporting

**Purpose:** Business insights

#### New API Routes:
```
GET    /api/admin/analytics/dashboard      → Dashboard metrics
GET    /api/admin/analytics/sales          → Sales by date/category/item
GET    /api/admin/analytics/customers      → Customer analytics
GET    /api/admin/analytics/peak-hours     → Peak ordering times
GET    /api/admin/analytics/export         → Export reports
```

#### What Web Admin Needs:
- ✅ Revenue dashboard (today, week, month, year)
- ✅ Top selling items
- ✅ Sales by category
- ✅ Customer count metrics
- ✅ Average order value
- ✅ Peak hours analysis
- ✅ Charts & graphs
- ✅ Export reports (PDF, CSV)

---

### Priority 6: Delivery Management

**Purpose:** Track and manage deliveries

#### New API Routes:
```
GET    /api/admin/delivery/active          → Get active deliveries
GET    /api/admin/delivery/drivers         → Get driver list
POST   /api/admin/delivery/assign          → Assign order to driver
GET    /api/admin/delivery/tracking/:id    → Track delivery
```

#### Database Tables:
```sql
CREATE TABLE delivery_drivers (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  vehicle_type TEXT ('BIKE', 'CAR', 'AUTO'),
  license_plate TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  current_location POINT,
  rating DECIMAL(2,1),
  total_deliveries INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE delivery_assignments (
  id UUID PRIMARY KEY,
  order_id UUID REFERENCES orders(id),
  driver_id UUID REFERENCES delivery_drivers(id),
  assigned_at TIMESTAMPTZ DEFAULT NOW(),
  picked_up_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  status TEXT ('ASSIGNED', 'PICKED_UP', 'DELIVERED', 'FAILED')
);
```

#### What Web Admin Needs:
- ✅ Delivery assignments view
- ✅ Driver availability status
- ✅ Real-time tracking on map
- ✅ Assign orders to drivers
- ✅ Driver ratings/reviews
- ✅ Delivery metrics (on-time rate, avg delivery time)

---

### Priority 7: Support & Refunds

**Purpose:** Handle customer issues

#### New API Routes:
```
GET    /api/admin/support/tickets          → Get support tickets
POST   /api/admin/support/tickets/:id/reply → Reply to ticket
PUT    /api/admin/support/tickets/:id/resolve → Mark resolved
POST   /api/admin/refunds                  → Process refund
```

#### Database Tables:
```sql
CREATE TABLE support_tickets (
  id UUID PRIMARY KEY,
  order_id UUID REFERENCES orders(id),
  customer_id UUID REFERENCES customers(id),
  subject TEXT,
  message TEXT,
  attachments TEXT[],
  status TEXT ('OPEN', 'RESOLVED', 'CLOSED'),
  priority TEXT ('LOW', 'MEDIUM', 'HIGH', 'URGENT'),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  resolved_at TIMESTAMPTZ
);

CREATE TABLE support_responses (
  id UUID PRIMARY KEY,
  ticket_id UUID REFERENCES support_tickets(id),
  admin_id UUID REFERENCES admin_users(id),
  message TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE refunds (
  id UUID PRIMARY KEY,
  order_id UUID REFERENCES orders(id),
  reason TEXT,
  amount INT,
  status TEXT ('PENDING', 'APPROVED', 'COMPLETED', 'REJECTED'),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  completed_at TIMESTAMPTZ
);
```

#### What Web Admin Needs:
- ✅ Support ticket inbox
- ✅ Respond to tickets
- ✅ Track resolution status
- ✅ Process refunds
- ✅ View refund history

---

## 📦 DATABASE SCHEMA ADDITIONS

### Summary of New Tables

```sql
-- USER MANAGEMENT
customers
admin_users
admin_audit_log

-- ORDERING FEATURES
customer_addresses
customer_favorites
push_tokens
notifications

-- MENU MANAGEMENT
menu_categories (NEW)
menu_items (migrated from hardcoded)
menu_item_customizations

-- REVIEWS
reviews

-- DELIVERY
delivery_drivers
delivery_assignments

-- SUPPORT
support_tickets
support_responses
refunds

-- ANALYTICS (can be computed on-the-fly or denormalized)
-- No new table needed - use views/queries on existing data
```

### Indexes to Create

```sql
CREATE INDEX idx_customers_email ON customers(email);
CREATE INDEX idx_customers_phone ON customers(phone);
CREATE INDEX idx_orders_customer_id ON orders(customer_id);
CREATE INDEX idx_orders_status ON orders(status);
CREATE INDEX idx_orders_created_at ON orders(created_at DESC);
CREATE INDEX idx_menu_items_category ON menu_items(category_id);
CREATE INDEX idx_menu_items_available ON menu_items(is_available);
CREATE INDEX idx_reviews_customer ON reviews(customer_id);
CREATE INDEX idx_reviews_item ON reviews(menu_item_id);
CREATE INDEX idx_delivery_assignments_driver ON delivery_assignments(driver_id);
```

---

## 🌐 NEW API ROUTES SUMMARY

### Authentication Routes (MOBILE + WEB)
```
POST   /api/auth/register
POST   /api/auth/login
POST   /api/auth/refresh
GET    /api/auth/verify
POST   /api/auth/logout
```

### Customer Routes (MOBILE ONLY)
```
GET    /api/customers/addresses
POST   /api/customers/addresses
PUT    /api/customers/addresses/:id
DELETE /api/customers/addresses/:id
GET    /api/customers/favorites
POST   /api/customers/favorites/:itemId
DELETE /api/customers/favorites/:itemId
GET    /api/customers/orders
POST   /api/customers/orders/:id/reorder
GET    /api/customers/my-reviews
```

### Order Routes (Both, different purposes)
```
-- Mobile (Customer):
GET    /api/orders/:id
GET    /api/orders/:id/tracking
GET    /api/orders/:id/estimated-time
POST   /api/orders/:id/review

-- Web (Admin):
GET    /api/admin/orders
GET    /api/admin/orders/:id
PUT    /api/admin/orders/:id/status
PUT    /api/admin/orders/:id/assign-driver
DELETE /api/admin/orders/:id
```

### Menu Routes (Both)
```
-- Mobile/Web (Read):
GET    /api/menu
GET    /api/menu/categories
GET    /api/menu/search
GET    /api/menu/:itemId

-- Web Admin (Write):
GET    /api/admin/menu-items
POST   /api/admin/menu-items
PUT    /api/admin/menu-items/:id
DELETE /api/admin/menu-items/:id
PUT    /api/admin/menu-items/:id/toggle
```

### KDS Routes (WEB ADMIN ONLY)
```
GET    /api/admin/kds/orders
PUT    /api/admin/kds/orders/:id/mark-done
POST   /api/admin/kds/print
```

### Analytics Routes (WEB ADMIN ONLY)
```
GET    /api/admin/analytics/dashboard
GET    /api/admin/analytics/sales
GET    /api/admin/analytics/customers
GET    /api/admin/analytics/peak-hours
GET    /api/admin/analytics/export
```

### Delivery Routes (WEB ADMIN ONLY)
```
GET    /api/admin/delivery/active
GET    /api/admin/delivery/drivers
POST   /api/admin/delivery/assign
GET    /api/admin/delivery/tracking/:id
```

### Support Routes (WEB ADMIN ONLY)
```
GET    /api/admin/support/tickets
POST   /api/admin/support/tickets/:id/reply
PUT    /api/admin/support/tickets/:id/resolve
POST   /api/admin/refunds
```

### Admin Routes (WEB ADMIN ONLY)
```
POST   /api/admin/login
POST   /api/admin/logout
```

---

## ⏱️ TEMPORAL WORKFLOWS

### Current Workflows

```
1. orderWorkflow
   - Listens for status changes via signals
   - Updates order status in database
   - Completes when order is COMPLETED
```

### New Workflows Needed

#### 1. Payment Processing Workflow
```javascript
async function paymentWorkflow(payload) {
  // payload: { orderId, amount, paymentMethod, customerId }
  
  try {
    // Activity: Initiate payment (gateway call)
    const paymentId = await initiatePayment(payload);
    
    // Wait for payment confirmation (webhook signal)
    const paymentResult = await waitForPaymentSignal(paymentId);
    
    if (paymentResult.success) {
      // Activity: Update order payment status
      await markOrderPaid(orderId, paymentId);
      
      // Signal order workflow to proceed
      await signalOrderWorkflow(orderId, 'CONFIRMED');
      
      return { orderId, paymentId, status: 'PAID' };
    } else {
      // Activity: Handle payment failure
      await markOrderPaymentFailed(orderId, paymentResult.reason);
      return { orderId, status: 'PAYMENT_FAILED' };
    }
  } catch (err) {
    // Activity: Retry or refund
    await handlePaymentError(orderId, err);
    throw err;
  }
}
```

**Activities:**
- `initiatePayment(payload)` - Call payment gateway
- `markOrderPaid(orderId, paymentId)` - Update database
- `markOrderPaymentFailed(orderId, reason)` - Log failure
- `handlePaymentError(orderId, err)` - Cleanup

**Used By:** Mobile (during checkout)

---

#### 2. Delivery Assignment Workflow
```javascript
async function deliveryAssignmentWorkflow(payload) {
  // payload: { orderId, customerLocation, deliveryAddress }
  
  try {
    // Activity: Find nearest available driver
    const driver = await findNearestDriver(customerLocation);
    
    if (!driver) {
      // Activity: Notify admin about unavailable drivers
      await sendAdminNotification({
        type: 'NO_DRIVERS_AVAILABLE',
        orderId,
        address: deliveryAddress
      });
      
      // Activity: Queue order for later
      await queueOrderForDelivery(orderId);
      
      // Wait for manual assignment signal
      driver = await waitForDriverAssignmentSignal();
    }
    
    // Activity: Assign to driver
    await assignOrderToDriver(orderId, driver.id);
    
    // Activity: Notify driver
    await notifyDriver(driver.id, orderId);
    
    // Activity: Notify customer
    await notifyCustomer(orderId, {
      type: 'DELIVERY_ASSIGNED',
      driverName: driver.name,
      driverPhone: driver.phone,
      eta: calculateETA(driver.location, deliveryAddress)
    });
    
    return { orderId, driverId: driver.id, status: 'ASSIGNED' };
  } catch (err) {
    await handleAssignmentError(orderId, err);
    throw err;
  }
}
```

**Activities:**
- `findNearestDriver(location)` - Query drivers by geo-location
- `sendAdminNotification(data)` - Alert admin
- `queueOrderForDelivery(orderId)` - Save for later
- `assignOrderToDriver(orderId, driverId)` - Update database
- `notifyDriver(driverId, orderId)` - Push notification to driver app
- `notifyCustomer(orderId, data)` - Push notification to customer

**Used By:** Web Admin, Mobile

---

#### 3. Notification Workflow
```javascript
async function notificationWorkflow(payload) {
  // payload: { customerId, type, data }
  
  try {
    // Activity: Get customer's push tokens
    const tokens = await getPushTokens(customerId);
    
    if (tokens.length === 0) {
      // Activity: Save as in-app notification only
      await saveInAppNotification(customerId, payload);
      return { customerId, type: 'IN_APP_ONLY' };
    }
    
    // Activity: Send push notifications to all devices
    const results = await Promise.all(
      tokens.map(token => 
        sendPushNotification(token, {
          title: payload.title,
          body: payload.message,
          data: payload.data
        })
      )
    );
    
    // Activity: Save notification record
    await saveNotificationRecord(customerId, payload, results);
    
    return { customerId, status: 'SENT', results };
  } catch (err) {
    // Activity: Log notification error
    await logNotificationError(customerId, payload, err);
    throw err;
  }
}
```

**Activities:**
- `getPushTokens(customerId)` - Fetch device tokens
- `sendPushNotification(token, message)` - FCM/APNS call
- `saveInAppNotification(customerId, payload)` - Store in DB
- `saveNotificationRecord(...)` - Log sent notifications
- `logNotificationError(...)` - Error tracking

**Used By:** All workflows (for customer notifications)

---

#### 4. Review Workflow
```javascript
async function reviewWorkflow(payload) {
  // payload: { orderId, customerId, rating, comment, images }
  
  try {
    // Activity: Save review to database
    const reviewId = await saveReview(payload);
    
    // Activity: Update menu item rating (compute average)
    await updateMenuItemRating(payload.menuItemId);
    
    // Activity: Award loyalty points to customer
    await addLoyaltyPoints(payload.customerId, 10);
    
    // Activity: Notify customer if they left a high-quality review
    if (payload.comment && payload.comment.length > 50) {
      await notifyCustomer(payload.customerId, {
        type: 'REVIEW_APPRECIATED',
        message: 'Thanks for your detailed review!'
      });
    }
    
    return { reviewId, status: 'SAVED' };
  } catch (err) {
    await logReviewError(payload, err);
    throw err;
  }
}
```

**Activities:**
- `saveReview(payload)` - Store review
- `updateMenuItemRating(itemId)` - Recalculate average rating
- `addLoyaltyPoints(customerId, points)` - Update customer points
- `notifyCustomer(customerId, notification)` - Send message

**Used By:** Mobile (after order delivered)

---

#### 5. Refund Processing Workflow
```javascript
async function refundWorkflow(payload) {
  // payload: { refundId, orderId, reason, amount }
  
  try {
    // Activity: Get order and payment details
    const order = await getOrderDetails(payload.orderId);
    const payment = await getPaymentDetails(order.paymentId);
    
    // Activity: Process refund with payment gateway
    const refundResult = await processRefund({
      paymentId: payment.id,
      amount: payload.amount,
      reason: payload.reason
    });
    
    if (refundResult.success) {
      // Activity: Update refund status
      await markRefundCompleted(payload.refundId, refundResult.refundId);
      
      // Activity: Notify customer
      await notifyCustomer(order.customerId, {
        type: 'REFUND_PROCESSED',
        amount: payload.amount,
        message: 'Your refund has been processed'
      });
      
      return { refundId: payload.refundId, status: 'COMPLETED' };
    } else {
      // Activity: Handle refund failure
      await markRefundFailed(payload.refundId, refundResult.error);
      throw new Error(`Refund failed: ${refundResult.error}`);
    }
  } catch (err) {
    await logRefundError(payload, err);
    throw err;
  }
}
```

**Activities:**
- `getOrderDetails(orderId)` - Fetch order
- `getPaymentDetails(paymentId)` - Fetch payment info
- `processRefund(data)` - Call payment gateway
- `markRefundCompleted(refundId, gatewayRefundId)` - Update DB
- `notifyCustomer(customerId, notification)` - Send notification
- `markRefundFailed(refundId, error)` - Log failure
- `logRefundError(payload, err)` - Error tracking

**Used By:** Web Admin (support team)

---

#### 6. Order Cancellation Workflow
```javascript
async function orderCancellationWorkflow(payload) {
  // payload: { orderId, reason, cancelledBy (customer|admin|system) }
  
  try {
    // Activity: Get order details
    const order = await getOrderDetails(payload.orderId);
    
    // Check if order can be cancelled (status not PREPARING, READY, etc.)
    if (!canCancelOrder(order.status)) {
      // Activity: Notify that cancellation failed
      await notifyCustomer(order.customerId, {
        type: 'CANCELLATION_FAILED',
        message: 'Order is already being prepared. Please contact support.'
      });
      return { orderId: payload.orderId, status: 'CANNOT_CANCEL' };
    }
    
    // Activity: Update order status
    await updateOrderStatus(payload.orderId, 'CANCELLED');
    
    // Activity: Initiate refund if paid
    if (order.paymentStatus === 'PAID') {
      await startRefundWorkflow({
        orderId: payload.orderId,
        reason: 'Order Cancelled',
        amount: order.total
      });
    }
    
    // Activity: Notify customer
    await notifyCustomer(order.customerId, {
      type: 'ORDER_CANCELLED',
      reason: payload.reason,
      message: 'Your order has been cancelled'
    });
    
    // Activity: Notify admin (if cancelled by customer/system)
    if (payload.cancelledBy !== 'admin') {
      await sendAdminNotification({
        type: 'ORDER_CANCELLED',
        orderId: payload.orderId,
        reason: payload.reason
      });
    }
    
    return { orderId: payload.orderId, status: 'CANCELLED' };
  } catch (err) {
    await logCancellationError(payload, err);
    throw err;
  }
}
```

**Activities:**
- `getOrderDetails(orderId)` - Fetch order
- `canCancelOrder(status)` - Check if cancellable
- `updateOrderStatus(orderId, status)` - Update DB
- `startRefundWorkflow(payload)` - Trigger refund
- `notifyCustomer(customerId, notification)` - Send message
- `sendAdminNotification(data)` - Alert admin
- `logCancellationError(payload, err)` - Error tracking

**Used By:** Mobile (customer), Web Admin

---

#### 7. Scheduled Reminders Workflow
```javascript
async function scheduledRemindersWorkflow() {
  // Runs periodically (every 1 hour)
  
  try {
    // Activity: Find orders placed 30 mins ago still PLACED
    const pendingOrders = await findPendingOrders(30);
    
    for (const order of pendingOrders) {
      // Activity: Notify customer their order is pending
      await notifyCustomer(order.customerId, {
        type: 'ORDER_PENDING',
        orderId: order.id,
        message: 'Your order is still being prepared'
      });
    }
    
    // Activity: Find customers with abandoned carts
    const abandonedCarts = await findAbandonedCarts(24); // 24 hours old
    
    for (const cart of abandonedCarts) {
      // Activity: Send reminder email/notification
      await notifyCustomer(cart.customerId, {
        type: 'ABANDONED_CART',
        message: 'You have unpurchased items in your cart'
      });
    }
    
    return { processed: pendingOrders.length + abandonedCarts.length };
  } catch (err) {
    await logSchedulerError(err);
    throw err;
  }
}
```

**Activities:**
- `findPendingOrders(minutesAgo)` - Query database
- `notifyCustomer(customerId, notification)` - Send notification
- `findAbandonedCarts(hoursAgo)` - Query database
- `logSchedulerError(err)` - Error tracking

**Used By:** System (automatic)

---

## 🗺️ IMPLEMENTATION ROADMAP

### Phase 1: Core Authentication (Week 1-2)
**Goal:** Enable user accounts and login

**Deliverables:**
- [ ] Create customers table
- [ ] Create admin_users table
- [ ] Implement JWT authentication
- [ ] API routes: /api/auth/*
- [ ] Mobile: Login/Registration screens
- [ ] Web: Admin login

**Temporal:**
- No new workflows needed

**Database:**
```sql
customers
admin_users
admin_audit_log
```

---

### Phase 2: Order Management Enhancement (Week 2-3)
**Goal:** Upgrade from simple order tracking

**Deliverables:**
- [ ] Create customer_addresses table
- [ ] API routes: /api/customers/addresses/*
- [ ] Real-time WebSocket for order tracking
- [ ] API: /api/orders/:id/tracking
- [ ] Mobile: Address management screen
- [ ] Mobile: Live tracking UI

**Temporal:**
- No new workflows (enhance existing orderWorkflow)

**Database:**
```sql
customer_addresses
```

---

### Phase 3: Payment Integration (Week 3-4)
**Goal:** Real payment processing

**Deliverables:**
- [ ] Select payment gateway (Stripe/Razorpay/etc)
- [ ] Implement paymentWorkflow
- [ ] API for payment status
- [ ] Mobile: Payment screen
- [ ] Webhook handling for payment confirmations

**Temporal:**
- [ ] paymentWorkflow
- [ ] Payment activities

**Database:**
- Add to orders table: payment_gateway, payment_gateway_id

---

### Phase 4: Menu Management System (Week 4-5)
**Goal:** Dynamic menu management

**Deliverables:**
- [ ] Create menu_categories table
- [ ] Migrate hardcoded menu to database
- [ ] Create menu_items table
- [ ] Create menu_item_customizations table
- [ ] API routes: /api/admin/menu-items/*
- [ ] API routes: /api/admin/categories/*
- [ ] Web Admin: Menu builder interface

**Temporal:**
- No new workflows

**Database:**
```sql
menu_categories
menu_items (migrated from hardcoded)
menu_item_customizations
```

---

### Phase 5: Kitchen Display System (Week 5-6)
**Goal:** Real-time kitchen operations

**Deliverables:**
- [ ] API routes: /api/admin/kds/*
- [ ] WebSocket: /ws/kds
- [ ] Web Admin: KDS interface
- [ ] Audio/visual alerts on new orders
- [ ] Order status updates real-time

**Temporal:**
- No new workflows

**Database:**
- No changes

---

### Phase 6: Delivery System (Week 6-7)
**Goal:** Delivery management and tracking

**Deliverables:**
- [ ] Create delivery_drivers table
- [ ] Create delivery_assignments table
- [ ] Implement deliveryAssignmentWorkflow
- [ ] API routes: /api/admin/delivery/*
- [ ] Web Admin: Driver management
- [ ] Web Admin: Map tracking
- [ ] Mobile: Live delivery tracking with driver location

**Temporal:**
- [ ] deliveryAssignmentWorkflow
- [ ] Delivery activities

**Database:**
```sql
delivery_drivers
delivery_assignments
```

---

### Phase 7: Reviews & Ratings (Week 7-8)
**Goal:** Customer feedback system

**Deliverables:**
- [ ] Create reviews table
- [ ] Implement reviewWorkflow
- [ ] API routes: /api/orders/:id/review
- [ ] Mobile: Rate order screen
- [ ] Mobile: View reviews screen
- [ ] Web Admin: Review moderation

**Temporal:**
- [ ] reviewWorkflow
- [ ] Rating calculation activities

**Database:**
```sql
reviews
```

---

### Phase 8: Notifications System (Week 8-9)
**Goal:** Push notifications and notifications history

**Deliverables:**
- [ ] Create push_tokens table
- [ ] Create notifications table
- [ ] Implement notificationWorkflow
- [ ] FCM/APNS integration
- [ ] Mobile: Register for push
- [ ] Mobile: Notifications screen
- [ ] Web Admin: Send notifications UI

**Temporal:**
- [ ] notificationWorkflow
- [ ] Notification activities

**Database:**
```sql
push_tokens
notifications
```

---

### Phase 9: Analytics & Reporting (Week 9-10)
**Goal:** Business intelligence dashboard

**Deliverables:**
- [ ] API routes: /api/admin/analytics/*
- [ ] Dashboard queries optimized with indexes
- [ ] Web Admin: Analytics dashboard
- [ ] Charts and graphs (Chart.js/Recharts)
- [ ] Export functionality (CSV/PDF)

**Temporal:**
- No new workflows (could add scheduled analytics job)

**Database:**
- Only need indexes, no new tables

---

### Phase 10: Support & Refunds (Week 10-11)
**Goal:** Customer support system

**Deliverables:**
- [ ] Create support_tickets table
- [ ] Create support_responses table
- [ ] Create refunds table
- [ ] Implement refundWorkflow
- [ ] API routes: /api/admin/support/*
- [ ] API routes: /api/admin/refunds
- [ ] Mobile: Support request screen
- [ ] Web Admin: Support ticket system

**Temporal:**
- [ ] refundWorkflow
- [ ] Refund activities

**Database:**
```sql
support_tickets
support_responses
refunds
```

---

### Phase 11: Loyalty & Favorites (Week 11-12)
**Goal:** Customer retention features

**Deliverables:**
- [ ] Create customer_favorites table
- [ ] API routes: /api/customers/favorites/*
- [ ] Mobile: Favorites screen
- [ ] Reorder functionality

**Temporal:**
- No new workflows

**Database:**
```sql
customer_favorites
```

---

### Phase 12: Polish & Optimization (Week 12-13)
**Goal:** Performance and UX refinement

**Deliverables:**
- [ ] Performance optimization (indexes, caching)
- [ ] Error handling and logging
- [ ] Rate limiting
- [ ] Security audit (SQL injection, XSS, etc)
- [ ] Load testing
- [ ] Documentation
- [ ] Deployment setup (Docker Compose)

---

## 📋 SUMMARY TABLE

| Feature | Mobile | Web Admin | Database | Temporal | Priority |
|---------|--------|-----------|----------|----------|----------|
| Authentication | ✅ | ✅ | ✅ | - | P0 |
| Order Creation | ✅ | - | ✅ | - | P0 |
| Order Tracking | ✅ | ✅ | ✅ | - | P0 |
| Menu Management | ✅ (read) | ✅ (write) | ✅ | - | P1 |
| Addresses | ✅ | - | ✅ | - | P1 |
| Payment Processing | ✅ | ✅ (view) | ✅ | ✅ | P1 |
| Kitchen Display | - | ✅ | ✅ | - | P2 |
| Delivery Management | ✅ (track) | ✅ (assign) | ✅ | ✅ | P2 |
| Reviews & Ratings | ✅ | - | ✅ | ✅ | P2 |
| Notifications | ✅ | ✅ (send) | ✅ | ✅ | P2 |
| Analytics | - | ✅ | - | - | P3 |
| Support Tickets | ✅ | ✅ | ✅ | - | P3 |
| Refunds | ✅ | ✅ | ✅ | ✅ | P3 |
| Favorites | ✅ | - | ✅ | - | P3 |
| Loyalty Points | ✅ | ✅ (view) | ✅ | ✅ | P4 |

---

## 🎯 QUICK START - NEXT STEPS

1. **Immediately start:** Phase 1 (Authentication)
   - This unblocks all other features
   - Required for both mobile and web

2. **Parallel track:** Database schema additions
   - Create all new tables
   - Add indexes
   - Set up migrations

3. **Then proceed:** Payment integration (Phase 3)
   - Select payment gateway
   - Implement paymentWorkflow
   - Most critical for revenue

4. **While that's in flight:** Menu management (Phase 4)
   - Move from hardcoded to database
   - Admin control over menu

5. **Finally:** Kitchen Display + Delivery + Reviews
   - These complete the core experience

---

**Total Estimated Timeline:** 12-13 weeks for full implementation
**MVP Timeline:** 4 weeks (Phases 1-3: Auth, Order Management, Payments)
**Recommended Release:** Phase 1-6 (8 weeks) for public beta

