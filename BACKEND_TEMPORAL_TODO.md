# 🛠️ BACKEND & TEMPORAL TODO

## Overview
This file lists **EXACTLY** what needs to be added to the backend and Temporal workflows.
Organized by priority and phase.

---

# PHASE 1: AUTHENTICATION (Week 1-2) 🔴 CRITICAL

## Database Tables to Create

### 1. customers table
```sql
CREATE TABLE customers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(20) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  first_name VARCHAR(100),
  last_name VARCHAR(100),
  avatar_url VARCHAR(500),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 2. admin_users table
```sql
CREATE TABLE admin_users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role VARCHAR(50) NOT NULL, -- 'owner', 'manager', 'chef', 'delivery_staff'
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(20),
  is_active BOOLEAN DEFAULT true,
  last_login TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 3. admin_audit_log table
```sql
CREATE TABLE admin_audit_log (
  id SERIAL PRIMARY KEY,
  admin_id UUID REFERENCES admin_users(id),
  action VARCHAR(255) NOT NULL, -- 'created_order', 'updated_menu', etc
  resource_type VARCHAR(50), -- 'order', 'menu_item', 'customer'
  resource_id VARCHAR(255),
  changes JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## Backend Files to Create

### 1. src/middleware/auth.js
**Purpose:** JWT verification and authorization
```
- Function: verifyToken(req, res, next)
  - Extract JWT from Authorization header
  - Verify JWT signature
  - Attach user to req.user
  - Pass to next middleware

- Function: verifyAdmin(req, res, next)
  - Check if user is admin
  - Verify admin role
  - Pass or reject
```

### 2. src/middleware/errorHandler.js
**Purpose:** Centralized error handling
```
- Function: errorHandler(err, req, res, next)
  - Log error
  - Return standardized error response
  - HTTP status code mapping
```

### 3. src/services/authService.js
**Purpose:** Authentication business logic
```
- Function: hashPassword(password)
  - Use bcrypt to hash password
  - Return hash

- Function: comparePassword(password, hash)
  - Compare input with stored hash
  - Return true/false

- Function: generateTokens(userId, userType)
  - Generate JWT access token (15 min expiry)
  - Generate refresh token (7 day expiry)
  - Return { accessToken, refreshToken }

- Function: verifyToken(token)
  - Verify JWT signature
  - Return decoded payload

- Function: registerCustomer(email, phone, password, firstName, lastName)
  - Hash password
  - Insert into customers table
  - Generate tokens
  - Return customer + tokens

- Function: loginCustomer(emailOrPhone, password)
  - Find customer
  - Compare password
  - Generate tokens
  - Update last_login
  - Return customer + tokens

- Function: refreshToken(refreshToken)
  - Verify refresh token
  - Generate new access token
  - Return new token

- Function: registerAdmin(email, password, name, role, phone)
  - Hash password
  - Insert into admin_users table
  - Generate tokens
  - Return admin + tokens

- Function: loginAdmin(email, password)
  - Find admin
  - Compare password
  - Generate tokens
  - Update last_login
  - Return admin + tokens
```

### 4. src/routes/auth.js
**Purpose:** Authentication endpoints
```
Routes to create:

1. POST /api/auth/register
   - Body: { email, phone, password, firstName, lastName }
   - Call authService.registerCustomer()
   - Return: { data: { customer, accessToken, refreshToken } }
   - Error handling: duplicate email/phone, validation

2. POST /api/auth/login
   - Body: { emailOrPhone, password }
   - Call authService.loginCustomer()
   - Return: { data: { customer, accessToken, refreshToken } }
   - Error handling: invalid credentials, user not found

3. POST /api/auth/refresh
   - Body: { refreshToken }
   - Call authService.refreshToken()
   - Return: { data: { accessToken } }
   - Error handling: invalid token, token expired

4. GET /api/auth/verify
   - Headers: Authorization: Bearer <token>
   - Middleware: verifyToken
   - Return: { data: { user, userType } }

5. POST /api/auth/logout
   - Headers: Authorization: Bearer <token>
   - Clear tokens (if using blacklist)
   - Return: { message: 'Logged out successfully' }

6. POST /api/admin/auth/register
   - Body: { email, password, name, role, phone }
   - Middleware: verifyAdmin (only owner can create)
   - Call authService.registerAdmin()
   - Return: { data: { admin, accessToken, refreshToken } }

7. POST /api/admin/auth/login
   - Body: { email, password }
   - Call authService.loginAdmin()
   - Return: { data: { admin, accessToken, refreshToken } }
```

## npm Packages to Install
```bash
npm install bcrypt jsonwebtoken dotenv
```

## .env Variables to Add
```
JWT_SECRET=your-secret-key-here
JWT_ACCESS_EXPIRY=15m
JWT_REFRESH_EXPIRY=7d
```

## Update src/server.js
```
- Import auth middleware and routes
- Register /api/auth routes (BEFORE auth.js middleware)
- Apply verifyToken middleware to protected routes
- Add errorHandler middleware at the end
- Order: routes → errorHandler → listen()
```

---

# PHASE 2: ORDER ENHANCEMENTS (Week 2-3) 🟠 HIGH

## Database Tables to Create

### 1. customer_addresses table
```sql
CREATE TABLE customer_addresses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  label VARCHAR(50), -- 'Home', 'Work', 'Other'
  address_line_1 VARCHAR(255) NOT NULL,
  address_line_2 VARCHAR(255),
  city VARCHAR(100) NOT NULL,
  postal_code VARCHAR(20),
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  is_default BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 2. Update orders table (add customer_id)
```sql
ALTER TABLE orders ADD COLUMN customer_id UUID REFERENCES customers(id);
```

## Backend Files to Create

### 1. src/routes/customers.js
**Purpose:** Customer profile and address management
```
Routes to create:

1. GET /api/customers/profile
   - Middleware: verifyToken
   - Return: { data: { customer } }

2. PUT /api/customers/profile
   - Middleware: verifyToken
   - Body: { firstName, lastName, phone, avatarUrl }
   - Update customer
   - Return: { data: { customer } }

3. GET /api/customers/addresses
   - Middleware: verifyToken
   - Return: { data: { addresses: [] } }

4. POST /api/customers/addresses
   - Middleware: verifyToken
   - Body: { label, addressLine1, addressLine2, city, postalCode, latitude, longitude, isDefault }
   - Insert into customer_addresses
   - Return: { data: { address } }

5. PUT /api/customers/addresses/:id
   - Middleware: verifyToken
   - Body: { label, addressLine1, addressLine2, city, postalCode, isDefault }
   - Update address
   - Return: { data: { address } }

6. DELETE /api/customers/addresses/:id
   - Middleware: verifyToken
   - Delete address
   - Return: { message: 'Address deleted' }

7. GET /api/customers/addresses/:id
   - Middleware: verifyToken
   - Return: { data: { address } }
```

### 2. src/routes/orders.js (Update existing)
```
Changes to existing routes:

1. POST /api/orders (UPDATE)
   - Add: customer_id from req.user.id
   - Add: delivery_address_id from request body
   - Add: payment_status field
   - Update Temporal workflow call to include these

2. GET /api/orders (UPDATE)
   - Add: customer_id filter (customers see only their orders)
   - Keep admin access (all orders if admin)

3. GET /api/orders/:id (UPDATE)
   - Check: user owns order OR user is admin
   - Return with customer details, address details
```

## WebSocket Setup

### 1. src/websockets/orderTracking.js
**Purpose:** Real-time order status updates
```
- Implement WebSocket connection handler
- Listen on /ws/orders/:id
- On order status change (from Temporal signal):
  - Send update to all connected clients watching that order
  - Send: { orderId, status, timestamp, updatedAt }
- Handle disconnections
- Validate user has access to order before allowing connection
```

## Update Temporal

### 1. src/temporal/workflows.js (UPDATE orderWorkflow)
```
Changes to orderWorkflow:
- Add customer_id parameter
- Add delivery_address_id parameter
- Add payment_status tracking
- When status changes:
  - Call notifyCustomer activity (send in-app notification)
  - Broadcast via WebSocket
  - Update in database
```

---

# PHASE 3: PAYMENT PROCESSING (Week 3-4) 🔴 CRITICAL

## Database Schema Changes

### 1. Update orders table
```sql
ALTER TABLE orders ADD COLUMN payment_gateway VARCHAR(50); -- 'stripe', 'razorpay'
ALTER TABLE orders ADD COLUMN payment_gateway_id VARCHAR(255);
ALTER TABLE orders ADD COLUMN payment_status VARCHAR(50) DEFAULT 'pending'; -- pending, processing, completed, failed, refunded
ALTER TABLE orders ADD COLUMN payment_method VARCHAR(50); -- 'card', 'upi', 'wallet'
```

### 2. Create payments table
```sql
CREATE TABLE payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES orders(id),
  customer_id UUID REFERENCES customers(id),
  amount_cents INTEGER NOT NULL, -- amount in cents
  currency VARCHAR(3) DEFAULT 'INR',
  payment_gateway VARCHAR(50) NOT NULL, -- 'stripe', 'razorpay'
  payment_gateway_id VARCHAR(255),
  payment_method VARCHAR(50),
  status VARCHAR(50) DEFAULT 'pending', -- pending, processing, completed, failed, refunded
  error_message TEXT,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## Temporal Workflow to Create

### NEW: paymentWorkflow
**File:** src/temporal/workflows.js
```
Workflow logic:

1. paymentWorkflow(orderId, customerId, amount, paymentGateway)
   
   Step 1: Call initiatePayment activity
     - Create payment record in database (status: pending)
     - Call payment gateway API (Stripe/Razorpay)
     - Get payment intent ID
   
   Step 2: Wait for payment signal
     - Listen for paymentConfirmed or paymentFailed signal
     - Signal format: { status: 'completed' | 'failed', transactionId }
   
   Step 3: If paymentConfirmed
     - Call markOrderPaid activity
     - Update payment status to 'completed'
     - Update order status to 'confirmed'
     - Continue to orderWorkflow or deliveryWorkflow
   
   Step 4: If paymentFailed
     - Call handlePaymentError activity
     - Update payment status to 'failed'
     - Cancel order
     - Return refund (if any)
   
   Retry policy: 3 retries, exponential backoff
   Timeout: 30 minutes
```

## Temporal Activities to Create

### NEW: src/temporal/paymentActivities.js
```
Activities to implement:

1. initiatePayment(orderId, customerId, amount, paymentGateway)
   - Insert payment record: status='pending'
   - If Stripe:
     - Create PaymentIntent
     - Store payment_gateway_id
   - If Razorpay:
     - Create Payment Order
     - Store payment_gateway_id
   - Return: { paymentIntentId, clientSecret }

2. markOrderPaid(orderId, paymentId, transactionId)
   - Update payments table: status='completed', payment_gateway_id=transactionId
   - Update orders table: payment_status='completed', status='confirmed'
   - Log success
   - Return: order data

3. handlePaymentError(orderId, paymentId, errorMessage)
   - Update payments table: status='failed', error_message=errorMessage
   - Update orders table: payment_status='failed', status='cancelled'
   - Update order_items: status='cancelled'
   - Call notifyCustomer activity (payment failed)
   - Return error details

4. validatePaymentIntegrity(paymentId, amount, customerId)
   - Verify payment was actually processed
   - Check with payment gateway API
   - Return: true/false
```

## Backend Files to Create

### 1. src/services/paymentService.js
**Purpose:** Payment gateway integration
```
Functions to implement:

1. initStripePayment(orderId, customerId, amount, customerEmail)
   - Initialize Stripe Payment Intent
   - Return: { clientSecret, paymentIntentId }

2. initRazorpayPayment(orderId, customerId, amount, customerEmail, customerPhone)
   - Initialize Razorpay Order
   - Return: { orderId, amount, currency }

3. verifyStripePayment(paymentIntentId)
   - Call Stripe API
   - Check payment status
   - Return: { status, transactionId }

4. verifyRazorpayPayment(razorpayOrderId, razorpayPaymentId, razorpaySignature)
   - Verify Razorpay signature
   - Check payment status
   - Return: { status, transactionId }

5. initiateRefund(orderId, paymentId, amount)
   - Call payment gateway refund API
   - Return: { refundId, status }
```

### 2. src/routes/payments.js
**Purpose:** Payment endpoints
```
Routes to create:

1. POST /api/payments/initiate
   - Middleware: verifyToken
   - Body: { orderId, paymentGateway } -- 'stripe' or 'razorpay'
   - Get order from database
   - Call paymentService.init<Gateway>Payment()
   - Start paymentWorkflow (Temporal)
   - Return: { data: { clientSecret, paymentIntentId } } OR { orderId, amount }

2. POST /api/payments/confirm
   - Middleware: verifyToken
   - Body: { orderId, paymentGateway, paymentIntentId (Stripe) or razorpayPaymentId (Razorpay) }
   - Verify payment with gateway
   - Send paymentConfirmed signal to paymentWorkflow
   - Return: { data: { status: 'completed', order } }

3. POST /api/payments/webhook (Stripe OR Razorpay)
   - NO authentication (webhook from gateway)
   - Verify webhook signature
   - On payment_intent.succeeded:
     - Send paymentConfirmed signal to Temporal workflow
   - On payment_intent.payment_failed:
     - Send paymentFailed signal to Temporal workflow
   - Return: { received: true }

4. GET /api/payments/:id/status
   - Middleware: verifyToken
   - Get payment from database
   - Return: { data: { payment } }
```

## npm Packages to Install
```bash
npm install stripe razorpay
```

## .env Variables to Add
```
STRIPE_SECRET_KEY=sk_test_...
STRIPE_PUBLISHABLE_KEY=pk_test_...
STRIPE_WEBHOOK_SECRET=whsec_...

RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=...
RAZORPAY_WEBHOOK_SECRET=...

PAYMENT_GATEWAY=stripe  # or 'razorpay'
```

---

# PHASE 4: MENU DATABASE MIGRATION (Week 4-5) 🟡 MEDIUM

## Database Tables to Create

### 1. menu_categories table
```sql
CREATE TABLE menu_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL UNIQUE,
  description TEXT,
  image_url VARCHAR(500),
  display_order INTEGER DEFAULT 0,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 2. menu_items table
```sql
CREATE TABLE menu_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id UUID REFERENCES menu_categories(id),
  name VARCHAR(255) NOT NULL,
  description TEXT,
  price_cents INTEGER NOT NULL, -- in cents
  image_url VARCHAR(500),
  is_vegetarian BOOLEAN DEFAULT false,
  is_spicy BOOLEAN DEFAULT false,
  spice_level INTEGER, -- 1-5
  calories INTEGER,
  tags JSONB, -- ['gluten-free', 'vegan', 'organic']
  is_available BOOLEAN DEFAULT true,
  display_order INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_menu_items_category_id ON menu_items(category_id);
CREATE INDEX idx_menu_items_available ON menu_items(is_available);
```

### 3. menu_item_customizations table
```sql
CREATE TABLE menu_item_customizations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  menu_item_id UUID REFERENCES menu_items(id) ON DELETE CASCADE,
  name VARCHAR(100) NOT NULL, -- 'Size', 'Toppings', 'Sauce'
  options JSONB, -- [{ name: 'Small', priceChange: 0 }, { name: 'Large', priceChange: 100 }]
  is_required BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## Backend Files to Update

### 1. src/routes/menu.js (COMPLETE REWRITE)
```
Routes to update:

1. GET /api/menu (UPDATE)
   - Query from menu_items table (not hardcoded)
   - Add filters: category, is_vegetarian, is_spicy, search
   - Add pagination: limit, offset
   - Include customizations for each item
   - Return: { data: { items: [] } }

2. GET /api/menu/categories (UPDATE)
   - Query from menu_categories table (not hardcoded)
   - Return: { data: { categories: [] } }

3. GET /api/menu/search (UPDATE)
   - Search in menu_items by name, description, tags
   - Return: { data: { items: [] } }

4. GET /api/menu/:itemId (UPDATE)
   - Query by menu_items.id
   - Include customizations
   - Return: { data: { item } }
```

### 2. src/routes/admin/menu.js (NEW FILE)
**Purpose:** Admin menu management
```
Routes to create:

1. POST /api/admin/menu-items
   - Middleware: verifyAdmin (owner/manager only)
   - Body: { name, description, price, categoryId, imageUrl, isVegetarian, isSpicy, tags }
   - Insert into menu_items
   - Return: { data: { item } }

2. PUT /api/admin/menu-items/:id
   - Middleware: verifyAdmin
   - Body: { name, description, price, categoryId, imageUrl, isVegetarian, isSpicy, tags, isAvailable }
   - Update menu_items
   - Return: { data: { item } }

3. DELETE /api/admin/menu-items/:id
   - Middleware: verifyAdmin
   - Delete menu_item
   - Return: { message: 'Item deleted' }

4. PUT /api/admin/menu-items/:id/toggle-availability
   - Middleware: verifyAdmin
   - Toggle is_available
   - Return: { data: { item } }

5. POST /api/admin/categories
   - Middleware: verifyAdmin
   - Body: { name, description, imageUrl, displayOrder }
   - Insert into menu_categories
   - Return: { data: { category } }

6. PUT /api/admin/categories/:id
   - Middleware: verifyAdmin
   - Update menu_categories
   - Return: { data: { category } }

7. DELETE /api/admin/categories/:id
   - Middleware: verifyAdmin
   - Delete category
   - Return: { message: 'Category deleted' }
```

## Database Migration Steps

```bash
1. Create new tables:
   psql -U postgres -d le_frais -c "CREATE TABLE menu_categories (...)"
   psql -U postgres -d le_frais -c "CREATE TABLE menu_items (...)"
   psql -U postgres -d le_frais -c "CREATE TABLE menu_item_customizations (...)"

2. Migrate hardcoded data:
   - Create INSERT statements from MENU_DATA array
   - Run: psql -U postgres -d le_frais -f db/init/004_menu_data.sql

3. Test queries work correctly

4. Delete hardcoded MENU_DATA from menu.js
```

---

# PHASE 5: KITCHEN DISPLAY SYSTEM (Week 5-6) 🟡 MEDIUM

## WebSocket Setup

### 1. src/websockets/kds.js (NEW FILE)
**Purpose:** Real-time kitchen order display
```
WebSocket endpoint: /ws/kds

Functionality:

1. On connection:
   - Verify user is kitchen staff (role: 'chef')
   - Subscribe to order updates
   - Send all active orders (status: 'confirmed')

2. On order status change:
   - Send to all connected kitchen clients
   - Format: {
       orderId,
       items: [{ name, quantity, customizations, notes }],
       orderType, -- 'Dine In' / 'Delivery' / 'Pickup'
       timeCreated,
       isUrgent -- if > 30 min old
     }

3. On order marked done:
   - Remove from kitchen display
   - Update order status via Temporal signal

4. Handle disconnections
```

## Backend Files to Create

### 1. src/routes/admin/kds.js (NEW FILE)
**Purpose:** Kitchen Display System endpoints
```
Routes to create:

1. GET /api/admin/kds/orders
   - Middleware: verifyAdmin (chef/manager only)
   - Return all active orders: status IN ['confirmed', 'preparing', 'ready']
   - Order by timeCreated ASC
   - Include order details, items, customizations
   - Return: { data: { orders: [] } }

2. PUT /api/admin/kds/orders/:id/mark-preparing
   - Middleware: verifyAdmin
   - Update order status to 'preparing'
   - Send signal to orderWorkflow
   - Broadcast via WebSocket
   - Return: { data: { order } }

3. PUT /api/admin/kds/orders/:id/mark-ready
   - Middleware: verifyAdmin
   - Update order status to 'ready'
   - Send signal to orderWorkflow
   - Notify delivery driver (if delivery) or customer (if pickup)
   - Broadcast via WebSocket
   - Return: { data: { order } }

4. GET /api/admin/kds/stats
   - Return: { data: { 
       totalOrders,
       pendingOrders,
       preparingOrders,
       readyOrders,
       averagePreparationTime
     } }
```

### 2. Update Temporal orderWorkflow
```
Add new signals:

- markPreparing signal: status → 'preparing'
- markReady signal: status → 'ready'
- markPickedUp signal: status → 'completed'

Broadcast each status change via WebSocket (src/websockets/orderTracking.js)
```

---

# PHASE 6: DELIVERY MANAGEMENT (Week 6-7) 🟠 HIGH

## Database Tables to Create

### 1. delivery_drivers table
```sql
CREATE TABLE delivery_drivers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name VARCHAR(100) NOT NULL,
  phone VARCHAR(20) UNIQUE NOT NULL,
  vehicle_type VARCHAR(50), -- 'bike', 'car', 'scooter'
  vehicle_number VARCHAR(50),
  is_active BOOLEAN DEFAULT true,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  current_orders INTEGER DEFAULT 0,
  completed_orders INTEGER DEFAULT 0,
  rating DECIMAL(3, 2),
  last_location_update TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 2. delivery_assignments table
```sql
CREATE TABLE delivery_assignments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES orders(id),
  driver_id UUID REFERENCES delivery_drivers(id),
  status VARCHAR(50), -- 'assigned', 'picked_up', 'in_transit', 'delivered', 'cancelled'
  assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  picked_up_at TIMESTAMP,
  delivered_at TIMESTAMP,
  distance_km DECIMAL(10, 2),
  estimated_delivery_time INTEGER, -- in minutes
  actual_delivery_time INTEGER,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_delivery_assignments_order_id ON delivery_assignments(order_id);
CREATE INDEX idx_delivery_assignments_driver_id ON delivery_assignments(driver_id);
```

### 3. Update orders table
```sql
ALTER TABLE orders ADD COLUMN driver_id UUID REFERENCES delivery_drivers(id);
ALTER TABLE orders ADD COLUMN delivery_address_id UUID REFERENCES customer_addresses(id);
ALTER TABLE orders ADD COLUMN estimated_delivery_time INTEGER; -- in minutes
```

## Temporal Workflow to Create

### NEW: deliveryAssignmentWorkflow
**File:** src/temporal/workflows.js
```
Workflow logic:

1. deliveryAssignmentWorkflow(orderId, deliveryAddressId, restaurantLocation)
   
   Step 1: Wait for order ready signal
     - Order must be in 'ready' status from kitchen
   
   Step 2: Call findNearestDriver activity
     - Get drivers within 5km of restaurant
     - Filter by current_orders < max_orders
     - Rank by distance
   
   Step 3: Call assignOrderToDriver activity
     - Assign order to driver
     - Create delivery_assignment record
     - Send notification to driver
   
   Step 4: Wait for driver status signals
     - picked_up signal
     - in_transit signal
     - delivered signal
   
   Step 5: On delivered signal
     - Call completeDelivery activity
     - Update order status to 'delivered'
     - Update driver stats
   
   Retry policy: 2 retries (if driver rejects)
   Timeout: 2 hours
```

## Temporal Activities to Create

### NEW: src/temporal/deliveryActivities.js
```
Activities to implement:

1. findNearestDriver(restaurantLat, restaurantLon, orderDeliveryLat, orderDeliveryLon)
   - Query delivery_drivers with is_active=true and current_orders < 5
   - Calculate distance from restaurant to each driver
   - Calculate distance from driver to delivery address
   - Filter by distance <= 5km from restaurant
   - Return: [{ driverId, distance, eta }] sorted by distance

2. assignOrderToDriver(orderId, driverId, customerPhone, deliveryAddress)
   - Update delivery_drivers: current_orders += 1
   - Create delivery_assignment: status='assigned'
   - Call notifyDriver activity
   - Return: { assignmentId, driverId }

3. notifyDriver(driverId, orderId, pickupLocation, deliveryLocation, customerPhone)
   - Send SMS/Push notification to driver
   - Include: order details, pickup location, delivery location, customer contact
   - Store notification record
   - Return: { notificationId }

4. updateDriverLocation(driverId, latitude, longitude)
   - Update delivery_drivers: latitude, longitude, last_location_update
   - Broadcast via WebSocket to customers tracking this order
   - Return: { updated: true }

5. calculateETA(driverLat, driverLon, deliveryLat, deliveryLon)
   - Call Google Maps API OR simple distance calculation
   - Return: { eta_minutes, distance_km }

6. completeDelivery(assignmentId, orderId, driverId)
   - Update delivery_assignments: status='delivered', delivered_at=now
   - Update orders: status='delivered'
   - Update delivery_drivers: current_orders -= 1, completed_orders += 1
   - Call sendDeliveryCompletedNotification activity
   - Return: { updated: true }
```

## Backend Files to Create

### 1. src/routes/admin/delivery.js (NEW FILE)
**Purpose:** Admin delivery management
```
Routes to create:

1. GET /api/admin/delivery/drivers
   - Middleware: verifyAdmin (manager/owner only)
   - Return: { data: { drivers: [] } }

2. POST /api/admin/delivery/drivers
   - Middleware: verifyAdmin
   - Body: { name, phone, vehicleType, vehicleNumber }
   - Insert into delivery_drivers
   - Return: { data: { driver } }

3. PUT /api/admin/delivery/drivers/:id
   - Middleware: verifyAdmin
   - Update driver details
   - Return: { data: { driver } }

4. PUT /api/admin/delivery/drivers/:id/toggle-active
   - Middleware: verifyAdmin
   - Toggle is_active
   - Return: { data: { driver } }

5. GET /api/admin/delivery/assignments
   - Middleware: verifyAdmin
   - Filter by status, date range
   - Return: { data: { assignments: [] } }

6. GET /api/admin/delivery/assignments/:id
   - Middleware: verifyAdmin
   - Return: { data: { assignment } }

7. GET /api/admin/delivery/active
   - Return active deliveries (status: 'assigned', 'picked_up', 'in_transit')
   - Include driver location
   - Return: { data: { deliveries: [] } }
```

### 2. src/services/geolocationService.js (NEW FILE)
**Purpose:** Location-based calculations
```
Functions:

1. calculateDistance(lat1, lon1, lat2, lon2)
   - Use Haversine formula
   - Return: distance in km

2. calculateETA(lat1, lon1, lat2, lon2)
   - Simple: distance / avg_speed (assume 30 km/h in city)
   - Return: minutes

3. findNearbyDrivers(lat, lon, radiusKm)
   - Query delivery_drivers
   - Filter by distance from (lat, lon)
   - Return: [{ id, distance }]
```

### 3. Update src/websockets/orderTracking.js
```
Add driver location updates:
- On updateDriverLocation activity:
  - Send { driverId, latitude, longitude } to customers tracking this order
```

---

# PHASE 7: REVIEWS & RATINGS (Week 7-8) 🟡 MEDIUM

## Database Table to Create

### 1. reviews table
```sql
CREATE TABLE reviews (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES orders(id),
  menu_item_id UUID REFERENCES menu_items(id),
  customer_id UUID REFERENCES customers(id),
  rating INTEGER NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title VARCHAR(255),
  comment TEXT,
  is_verified_purchase BOOLEAN DEFAULT true,
  helpful_count INTEGER DEFAULT 0,
  unhelpful_count INTEGER DEFAULT 0,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_reviews_menu_item_id ON reviews(menu_item_id);
CREATE INDEX idx_reviews_customer_id ON reviews(customer_id);
```

## Temporal Workflow to Create

### NEW: reviewWorkflow
**File:** src/temporal/workflows.js
```
Workflow logic:

1. reviewWorkflow(orderId, customerId)
   
   Step 1: Wait for review signal
     - Customer submits review after delivery
     - Signal: { menuItemId, rating, title, comment }
   
   Step 2: Call saveReview activity
     - Insert review into database
     - Mark purchase as verified
   
   Step 3: Call updateMenuItemRating activity
     - Calculate average rating for menu item
     - Update menu_items table
   
   Step 4: (Optional) Call addLoyaltyPoints activity
     - Award points for review (future feature)
   
   Timeout: 30 days (after 30 days, cancel)
```

## Temporal Activities to Create

### NEW: src/temporal/reviewActivities.js
```
Activities:

1. saveReview(orderId, customerId, menuItemId, rating, title, comment)
   - Insert into reviews table
   - is_verified_purchase=true
   - Return: { reviewId }

2. updateMenuItemRating(menuItemId)
   - Calculate AVG(rating) from reviews
   - Update menu_items: rating = AVG(rating)
   - Return: { newRating }

3. addLoyaltyPoints(customerId, points)
   - Update customers: loyalty_points += points
   - Return: { totalPoints }
```

## Backend Files to Create

### 1. src/routes/reviews.js (NEW FILE)
**Purpose:** Review endpoints
```
Routes:

1. POST /api/orders/:id/review
   - Middleware: verifyToken
   - Body: { menuItemId, rating, title, comment }
   - Check: user owns order AND order is delivered
   - Send reviewSubmitted signal to reviewWorkflow
   - Return: { message: 'Review submitted' }

2. GET /api/reviews/menu/:itemId
   - Query reviews by menu_item_id
   - Order by created_at DESC
   - Return: { data: { reviews: [] } }

3. GET /api/customers/my-reviews
   - Middleware: verifyToken
   - Query reviews by customer_id
   - Return: { data: { reviews: [] } }

4. PUT /api/reviews/:id
   - Middleware: verifyToken
   - Check: user owns review
   - Update review
   - Trigger updateMenuItemRating activity
   - Return: { data: { review } }

5. DELETE /api/reviews/:id
   - Middleware: verifyToken
   - Check: user owns review
   - Delete review
   - Trigger updateMenuItemRating activity
   - Return: { message: 'Review deleted' }
```

---

# PHASE 8: NOTIFICATIONS (Week 8-9) 🟡 MEDIUM

## Database Tables to Create

### 1. push_tokens table
```sql
CREATE TABLE push_tokens (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
  device_token VARCHAR(255) NOT NULL,
  device_type VARCHAR(50), -- 'ios', 'android', 'web'
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 2. notifications table
```sql
CREATE TABLE notifications (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID REFERENCES customers(id) ON DELETE CASCADE,
  title VARCHAR(255) NOT NULL,
  body TEXT,
  type VARCHAR(50), -- 'order_update', 'promo', 'reminder'
  related_order_id UUID REFERENCES orders(id),
  is_read BOOLEAN DEFAULT false,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  read_at TIMESTAMP
);
```

## Temporal Workflow to Create

### NEW: notificationWorkflow
**File:** src/temporal/workflows.js
```
Workflow logic:

1. notificationWorkflow(customerId, title, body, type, relatedOrderId)
   
   Step 1: Call getPushTokens activity
     - Get all active push tokens for customer
   
   Step 2: Call sendPushNotification activity
     - For each push token:
       - Send via FCM (Android) or APNS (iOS)
   
   Step 3: Call saveNotificationRecord activity
     - Save in database
   
   Retry: 3 retries on failure
```

## Temporal Activities to Create

### NEW: src/temporal/notificationActivities.js
```
Activities:

1. getPushTokens(customerId)
   - Query push_tokens where customer_id = customerId AND is_active = true
   - Return: [{ token, deviceType }]

2. sendPushNotification(tokens, title, body, data)
   - For each token:
     - If iOS: send via APNS
     - If Android: send via FCM
   - Handle failures
   - Return: { sent: count, failed: count }

3. saveNotificationRecord(customerId, title, body, type, relatedOrderId)
   - Insert into notifications table
   - Return: { notificationId }

4. sendSMSNotification(phone, message)
   - Send via Twilio (optional)
   - Return: { smsSid }

5. sendEmailNotification(email, subject, body)
   - Send via SendGrid (optional)
   - Return: { messageId }
```

## Backend Files to Create

### 1. src/services/notificationService.js (NEW FILE)
**Purpose:** Notification gateway
```
Functions:

1. triggerNotification(customerId, title, body, type, relatedOrderId)
   - Start notificationWorkflow (Temporal)
   - Return: { workflowId }

2. sendOrderStatusNotification(orderId, status)
   - Get order and customer
   - Build title/body based on status
   - Call triggerNotification
   - Messages:
     - confirmed: "Order confirmed! Your food is being prepared."
     - preparing: "Chef is preparing your order"
     - ready: "Your order is ready for pickup!"
     - in_transit: "Driver is on the way with your order"
     - delivered: "Order delivered. Thanks for ordering!"

3. sendPromoNotification(title, body, targetCustomers)
   - Send to all/selected customers
   - Call triggerNotification for each
```

### 2. src/routes/notifications.js (NEW FILE)
**Purpose:** Notification endpoints
```
Routes:

1. POST /api/notifications/subscribe
   - Middleware: verifyToken
   - Body: { deviceToken, deviceType }
   - Insert into push_tokens
   - Return: { message: 'Subscribed' }

2. POST /api/notifications/unsubscribe
   - Middleware: verifyToken
   - Body: { deviceToken }
   - Mark as inactive in push_tokens
   - Return: { message: 'Unsubscribed' }

3. GET /api/notifications
   - Middleware: verifyToken
   - Query notifications where customer_id = req.user.id
   - Order by created_at DESC
   - Limit: 50
   - Return: { data: { notifications: [] } }

4. PUT /api/notifications/:id/mark-read
   - Middleware: verifyToken
   - Update notifications: is_read=true
   - Return: { data: { notification } }

5. POST /api/admin/notifications/send (ADMIN ONLY)
   - Middleware: verifyAdmin (manager/owner)
   - Body: { title, body, targetCustomers } -- targetCustomers: 'all' or array of IDs
   - Call notificationService.sendPromoNotification()
   - Return: { message: 'Notification sent' }
```

## npm Packages to Install
```bash
npm install firebase-admin twilio @sendgrid/mail
```

## .env Variables to Add
```
FIREBASE_PROJECT_ID=...
FIREBASE_PRIVATE_KEY=...
FIREBASE_CLIENT_EMAIL=...

TWILIO_ACCOUNT_SID=...
TWILIO_AUTH_TOKEN=...
TWILIO_PHONE_NUMBER=...

SENDGRID_API_KEY=...
SENDGRID_FROM_EMAIL=...
```

---

# PHASE 9: ANALYTICS & REPORTING (Week 9-10) 🟡 MEDIUM

## Backend Files to Create

### 1. src/routes/admin/analytics.js (NEW FILE)
**Purpose:** Analytics endpoints
```
Routes:

1. GET /api/admin/analytics/dashboard
   - Middleware: verifyAdmin
   - Query params: { startDate, endDate } -- defaults to today
   - Return: {
       data: {
         totalOrders,
         totalRevenue,
         averageOrderValue,
         totalCustomers,
         newCustomersToday,
         averageDeliveryTime,
         peakHour
       }
     }

2. GET /api/admin/analytics/sales
   - Middleware: verifyAdmin
   - Query params: { period } -- 'today', 'week', 'month', 'year'
   - Return: {
       data: {
         totalSales,
         orderCount,
         averageOrderValue,
         trend: [{ date, sales, orders }]
       }
     }

3. GET /api/admin/analytics/items
   - Middleware: verifyAdmin
   - Return top 10 selling items:
     - { itemId, name, quantity, revenue }

4. GET /api/admin/analytics/customers
   - Middleware: verifyAdmin
   - Return:
     - { totalCustomers, newCustomers, repeatCustomers, churnedCustomers }

5. GET /api/admin/analytics/peak-hours
   - Return: { peakHours: [{ hour, orderCount }] for each hour of day }

6. GET /api/admin/analytics/export
   - Query params: { format } -- 'csv' or 'pdf', { startDate, endDate }
   - Generate export file
   - Return: file download
```

### 2. src/services/analyticsService.js (NEW FILE)
**Purpose:** Analytics calculations
```
Functions:

1. getDashboardMetrics(startDate, endDate)
   - Query orders table
   - Calculate all metrics
   - Return: { metrics }

2. getSalesTrend(period)
   - Query orders grouped by date/week/month
   - Calculate running totals
   - Return: [{ date, sales, orders }]

3. getTopSellingItems(limit, startDate, endDate)
   - JOIN orders, order_items, menu_items
   - GROUP BY menu_item_id
   - ORDER BY SUM(quantity) DESC
   - Return: [{ itemId, name, quantity, revenue }]

4. getCustomerMetrics(startDate, endDate)
   - New customers: COUNT WHERE created_at in range
   - Repeat customers: COUNT WHERE orders > 1
   - Return: metrics

5. getPeakHours()
   - GROUP orders BY hour(created_at)
   - Return: [{ hour, count }]
```

---

# PHASE 10: SUPPORT & REFUNDS (Week 10-11) 🟡 MEDIUM

## Database Tables to Create

### 1. support_tickets table
```sql
CREATE TABLE support_tickets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  customer_id UUID REFERENCES customers(id),
  order_id UUID REFERENCES orders(id),
  subject VARCHAR(255) NOT NULL,
  description TEXT NOT NULL,
  status VARCHAR(50) DEFAULT 'open', -- 'open', 'in_progress', 'resolved', 'closed'
  priority VARCHAR(50) DEFAULT 'medium', -- 'low', 'medium', 'high', 'urgent'
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  resolved_at TIMESTAMP,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX idx_support_tickets_customer_id ON support_tickets(customer_id);
CREATE INDEX idx_support_tickets_status ON support_tickets(status);
```

### 2. support_responses table
```sql
CREATE TABLE support_responses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  ticket_id UUID REFERENCES support_tickets(id),
  responder_id UUID REFERENCES admin_users(id),
  message TEXT NOT NULL,
  attachments JSONB,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

### 3. refunds table
```sql
CREATE TABLE refunds (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id UUID REFERENCES orders(id),
  payment_id UUID REFERENCES payments(id),
  support_ticket_id UUID REFERENCES support_tickets(id),
  amount_cents INTEGER NOT NULL,
  reason VARCHAR(255),
  status VARCHAR(50) DEFAULT 'pending', -- 'pending', 'processing', 'completed', 'failed'
  requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  processed_at TIMESTAMP,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
```

## Temporal Workflow to Create

### NEW: refundWorkflow
**File:** src/temporal/workflows.js
```
Workflow logic:

1. refundWorkflow(orderId, paymentId, amount, reason)
   
   Step 1: Call initiateRefund activity
     - Call payment gateway API
     - Create refund record
   
   Step 2: Wait for refund confirmation
     - Payment gateway processes refund
   
   Step 3: Call markRefundCompleted activity
     - Update refund status
     - Notify customer
   
   Retry: 3 retries
   Timeout: 5 days (gateway processing)
```

## Temporal Activities to Create

### NEW: src/temporal/refundActivities.js
```
Activities:

1. initiateRefund(paymentId, amount, reason)
   - Get payment details
   - Call payment gateway API
   - Create refund record: status='pending'
   - Return: { refundId, gatewayRefundId }

2. markRefundCompleted(refundId, orderId)
   - Update refund: status='completed'
   - Update order: status='refunded'
   - Call notifyCustomerRefund activity
   - Return: { refundId }

3. notifyCustomerRefund(customerId, refundAmount)
   - Send notification: "Refund of $X processed"
   - Send email confirmation
   - Return: { notificationId }
```

## Backend Files to Create

### 1. src/routes/support.js (NEW FILE)
**Purpose:** Customer support endpoints
```
Routes:

1. POST /api/support/tickets
   - Middleware: verifyToken
   - Body: { orderId, subject, description, priority }
   - Check: user owns order
   - Insert into support_tickets
   - Return: { data: { ticket } }

2. GET /api/support/tickets/:id
   - Middleware: verifyToken
   - Return: { data: { ticket, responses: [] } }

3. POST /api/support/tickets/:id/reply
   - Middleware: verifyToken
   - Body: { message }
   - Insert into support_responses
   - Notify admin
   - Return: { data: { response } }

4. PUT /api/support/tickets/:id/close
   - Middleware: verifyToken
   - Close ticket
   - Return: { data: { ticket } }
```

### 2. src/routes/admin/support.js (NEW FILE)
**Purpose:** Admin support management
```
Routes:

1. GET /api/admin/support/tickets
   - Middleware: verifyAdmin
   - Filter by: status, priority, date
   - Return: { data: { tickets: [] } }

2. GET /api/admin/support/tickets/:id
   - Middleware: verifyAdmin
   - Return: { data: { ticket, responses: [] } }

3. POST /api/admin/support/tickets/:id/reply
   - Middleware: verifyAdmin
   - Body: { message }
   - Insert into support_responses
   - Notify customer
   - Return: { data: { response } }

4. PUT /api/admin/support/tickets/:id
   - Middleware: verifyAdmin
   - Body: { status, priority }
   - Update ticket
   - Return: { data: { ticket } }

5. POST /api/admin/refunds
   - Middleware: verifyAdmin (manager/owner)
   - Body: { orderId, amount, reason }
   - Create refund
   - Start refundWorkflow
   - Return: { data: { refund } }

6. GET /api/admin/refunds
   - Middleware: verifyAdmin
   - Filter by status, date
   - Return: { data: { refunds: [] } }
```

---

# SUMMARY: ALL TEMPORAL WORKFLOWS

| Workflow | Purpose | Trigger | Duration |
|----------|---------|---------|----------|
| **orderWorkflow** ✅ (exists) | Order lifecycle management | Order created | Until delivered/cancelled |
| **paymentWorkflow** ❌ | Payment processing | Checkout initiated | 30 minutes |
| **deliveryAssignmentWorkflow** ❌ | Delivery assignment | Order ready | Until delivered/cancelled |
| **notificationWorkflow** ❌ | Send notifications | Status change triggered | 1 minute |
| **reviewWorkflow** ❌ | Review collection | After delivery | 30 days |
| **refundWorkflow** ❌ | Refund processing | Support ticket/manual | 5 days |
| **orderCancellationWorkflow** ❌ | Order cancellation | Customer cancels | Until processed |
| **scheduledRemindersWorkflow** ❌ | Reminders | Scheduled | Repeating |

---

# SUMMARY: ALL BACKEND FILES TO CREATE

## Middleware
- [ ] src/middleware/auth.js
- [ ] src/middleware/errorHandler.js

## Services
- [ ] src/services/authService.js
- [ ] src/services/paymentService.js
- [ ] src/services/geolocationService.js
- [ ] src/services/notificationService.js
- [ ] src/services/analyticsService.js

## Routes (Mobile)
- [ ] src/routes/auth.js (update)
- [ ] src/routes/customers.js (new)
- [ ] src/routes/orders.js (update)
- [ ] src/routes/menu.js (rewrite with DB)
- [ ] src/routes/reviews.js (new)
- [ ] src/routes/support.js (new)
- [ ] src/routes/notifications.js (new)

## Routes (Admin)
- [ ] src/routes/admin/menu.js
- [ ] src/routes/admin/kds.js
- [ ] src/routes/admin/delivery.js
- [ ] src/routes/admin/analytics.js
- [ ] src/routes/admin/support.js
- [ ] src/routes/admin/users.js

## WebSockets
- [ ] src/websockets/orderTracking.js (new)
- [ ] src/websockets/kds.js (new)
- [ ] src/websockets/notifications.js (optional)

## Temporal
- [ ] src/temporal/paymentActivities.js
- [ ] src/temporal/deliveryActivities.js
- [ ] src/temporal/notificationActivities.js
- [ ] src/temporal/reviewActivities.js
- [ ] src/temporal/refundActivities.js
- [ ] src/temporal/workflows.js (update with 6 new workflows)

## Database Migrations
- [ ] db/init/002_auth.sql (customers, admin_users, audit_log)
- [ ] db/init/003_orders_update.sql (add customer_id, payment fields)
- [ ] db/init/004_menu.sql (menu_categories, menu_items, customizations)
- [ ] db/init/005_delivery.sql (drivers, assignments)
- [ ] db/init/006_reviews.sql (reviews table)
- [ ] db/init/007_notifications.sql (push_tokens, notifications)
- [ ] db/init/008_support.sql (tickets, responses, refunds)
- [ ] db/init/009_addresses.sql (customer_addresses)

## Configuration
- [ ] Update .env with all new variables
- [ ] Update package.json with all new dependencies

---

# DONE! Start from PHASE 1 this week! 🚀
