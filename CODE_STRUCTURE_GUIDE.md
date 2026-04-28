# 💻 CODE STRUCTURE & FILE ORGANIZATION

## 🗂️ Backend Directory Structure (After Implementation)

```
backend/
├── src/
│   ├── server.js                          (Update: add new routes)
│   ├── config.js                          (No change)
│   ├── db.js                              (No change)
│   ├── middleware/
│   │   ├── auth.js                        (NEW: JWT verification)
│   │   ├── errorHandler.js                (NEW: Error handling)
│   │   └── validation.js                  (NEW: Input validation)
│   ├── routes/
│   │   ├── menu.js                        (Already exists ✅)
│   │   ├── orders.js                      (Already exists ✅)
│   │   ├── auth.js                        (NEW: Authentication)
│   │   ├── customers.js                   (NEW: Customer endpoints)
│   │   ├── delivery.js                    (NEW: Delivery management)
│   │   ├── admin/
│   │   │   ├── orders.js                  (NEW: Admin order routes)
│   │   │   ├── menu.js                    (NEW: Admin menu routes)
│   │   │   ├── kds.js                     (NEW: Kitchen Display)
│   │   │   ├── analytics.js               (NEW: Analytics)
│   │   │   ├── support.js                 (NEW: Support tickets)
│   │   │   ├── delivery.js                (NEW: Delivery admin)
│   │   │   └── users.js                   (NEW: Admin user management)
│   ├── services/
│   │   ├── auth.service.js                (NEW: Auth logic)
│   │   ├── payment.service.js             (NEW: Payment processing)
│   │   ├── notification.service.js        (NEW: Notification sending)
│   │   ├── delivery.service.js            (NEW: Delivery logic)
│   │   ├── analytics.service.js           (NEW: Analytics queries)
│   │   └── geo.service.js                 (NEW: Geolocation/distance)
│   ├── utils/
│   │   ├── jwt.js                         (NEW: JWT token handling)
│   │   ├── errors.js                      (NEW: Custom error classes)
│   │   ├── validators.js                  (NEW: Input validators)
│   │   ├── logger.js                      (NEW: Logging utility)
│   │   └── constants.js                   (NEW: App constants)
│   ├── temporal/
│   │   ├── workflows.js                   (Update: add new workflows)
│   │   ├── activities.js                  (Update: add new activities)
│   │   ├── client.js                      (No change)
│   │   ├── worker.js                      (No change)
│   │   └── paymentActivities.js           (NEW)
│   │   └── deliveryActivities.js          (NEW)
│   │   └── notificationActivities.js      (NEW)
│   │   └── reviewActivities.js            (NEW)
│   │   └── refundActivities.js            (NEW)
│   └── websockets/
│       ├── orderTracking.js               (NEW: Real-time order updates)
│       ├── kds.js                         (NEW: Kitchen Display WebSocket)
│       └── notifications.js               (NEW: Real-time notifications)
├── db/
│   └── init/
│       ├── 001_schema.sql                 (Update: add new tables)
│       ├── 002_auth.sql                   (NEW: Auth schema)
│       ├── 003_customers.sql              (NEW: Customer schema)
│       ├── 004_delivery.sql               (NEW: Delivery schema)
│       ├── 005_menu.sql                   (NEW: Menu schema)
│       ├── 006_reviews.sql                (NEW: Reviews schema)
│       ├── 007_support.sql                (NEW: Support schema)
│       ├── 008_indexes.sql                (NEW: Performance indexes)
│       ├── 009_seed_menu.sql              (NEW: Seed menu data)
│       └── migrations/                    (NEW: Migration scripts)
│           ├── 001_migrate_menu.js
│           └── 002_add_delivery_fields.js
├── tests/
│   ├── auth.test.js                       (NEW)
│   ├── orders.test.js                     (NEW)
│   ├── payment.test.js                    (NEW)
│   └── delivery.test.js                   (NEW)
├── .env                                   (Update: add new vars)
├── docker-compose.yml                     (Update: add services)
└── package.json                           (Update: add dependencies)
```

---

## 📝 File Changes Summary

### 1. server.js Changes

```javascript
// ADD these imports at top
const authRouter = require('./routes/auth');
const customersRouter = require('./routes/customers');
const adminOrdersRouter = require('./routes/admin/orders');
const adminMenuRouter = require('./routes/admin/menu');
const kdsRouter = require('./routes/admin/kds');
const deliveryRouter = require('./routes/delivery');
const analyticsRouter = require('./routes/admin/analytics');
const supportRouter = require('./routes/admin/support');

// ADD middleware AFTER express.json()
app.use(require('./middleware/errorHandler'));

// ADD routes AFTER existing routes
app.use('/api/auth', authRouter);
app.use('/api/customers', authMiddleware, customersRouter);      // Requires auth
app.use('/api/delivery', deliveryRouter);                         // For tracking
app.use('/api/admin/orders', adminAuthMiddleware, adminOrdersRouter);
app.use('/api/admin/menu', adminAuthMiddleware, adminMenuRouter);
app.use('/api/admin/kds', adminAuthMiddleware, kdsRouter);
app.use('/api/admin/analytics', adminAuthMiddleware, analyticsRouter);
app.use('/api/admin/support', adminAuthMiddleware, supportRouter);

// ADD WebSocket support
const WebSocket = require('ws');
const setupOrderTrackingWS = require('./websockets/orderTracking');
const setupKDSWS = require('./websockets/kds');

const server = app.listen(config.port, () => {
  // ... existing console.log code ...
  
  // Setup WebSocket
  const wss = new WebSocket.Server({ server });
  setupOrderTrackingWS(wss);
  setupKDSWS(wss);
});
```

---

### 2. Database Schema Changes

**File: db/init/001_schema.sql (EXISTING)**

```sql
-- ADD these fields to orders table
ALTER TABLE orders ADD COLUMN (
  customer_id UUID REFERENCES customers(id),
  driver_id UUID,
  driver_phone TEXT,
  driver_location POINT,
  estimated_delivery_time TIMESTAMPTZ,
  delivery_started_at TIMESTAMPTZ,
  payment_gateway TEXT,
  payment_gateway_id TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
```

**File: db/init/002_auth.sql (NEW)**

```sql
CREATE TABLE customers (
  id UUID PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  phone VARCHAR(20) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  first_name TEXT,
  last_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE admin_users (
  id UUID PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password_hash TEXT NOT NULL,
  role TEXT CHECK (role IN ('OWNER', 'MANAGER', 'CHEF', 'DELIVERY')),
  name TEXT NOT NULL,
  is_active BOOLEAN DEFAULT TRUE,
  last_login TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_customers_email ON customers(email);
CREATE INDEX idx_customers_phone ON customers(phone);
CREATE INDEX idx_admin_users_email ON admin_users(email);
```

**File: db/init/003_customers.sql (NEW)**

```sql
CREATE TABLE customer_addresses (
  id UUID PRIMARY KEY,
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  label TEXT,
  street_address TEXT NOT NULL,
  city TEXT NOT NULL,
  postal_code TEXT NOT NULL,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  is_default BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE customer_favorites (
  id SERIAL PRIMARY KEY,
  customer_id UUID NOT NULL REFERENCES customers(id) ON DELETE CASCADE,
  menu_item_id TEXT NOT NULL,
  added_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE(customer_id, menu_item_id)
);

CREATE INDEX idx_customer_addresses_customer ON customer_addresses(customer_id);
CREATE INDEX idx_customer_favorites_customer ON customer_favorites(customer_id);
```

**File: db/init/004_delivery.sql (NEW)**

```sql
CREATE TABLE delivery_drivers (
  id UUID PRIMARY KEY,
  name TEXT NOT NULL,
  phone TEXT NOT NULL UNIQUE,
  vehicle_type TEXT CHECK (vehicle_type IN ('BIKE', 'CAR', 'AUTO')),
  license_plate TEXT,
  is_active BOOLEAN DEFAULT TRUE,
  current_location POINT,
  rating DECIMAL(3, 2),
  total_deliveries INT DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE delivery_assignments (
  id UUID PRIMARY KEY,
  order_id UUID NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  driver_id UUID NOT NULL REFERENCES delivery_drivers(id),
  assigned_at TIMESTAMPTZ DEFAULT NOW(),
  picked_up_at TIMESTAMPTZ,
  delivered_at TIMESTAMPTZ,
  status TEXT CHECK (status IN ('ASSIGNED', 'PICKED_UP', 'DELIVERED', 'FAILED'))
);

CREATE INDEX idx_delivery_drivers_active ON delivery_drivers(is_active);
CREATE INDEX idx_delivery_assignments_driver ON delivery_assignments(driver_id);
CREATE INDEX idx_delivery_assignments_order ON delivery_assignments(order_id);
```

**File: db/init/005_menu.sql (NEW)**

```sql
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
  prep_time INT,
  tags TEXT[],
  rating DECIMAL(2, 1),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE TABLE menu_item_customizations (
  id UUID PRIMARY KEY,
  menu_item_id TEXT NOT NULL REFERENCES menu_items(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  is_required BOOLEAN DEFAULT FALSE,
  multi_select BOOLEAN DEFAULT FALSE,
  options JSONB
);

CREATE INDEX idx_menu_items_category ON menu_items(category_id);
CREATE INDEX idx_menu_items_available ON menu_items(is_available);
```

---

### 3. Middleware Files (NEW)

**File: src/middleware/auth.js**

```javascript
const jwt = require('jsonwebtoken');
const { config } = require('../config');

function authMiddleware(req, res, next) {
  const token = req.headers.authorization?.split(' ')[1];
  
  if (!token) {
    return res.status(401).json({ error: 'Missing authorization token' });
  }
  
  try {
    const decoded = jwt.verify(token, config.jwtSecret);
    req.user = decoded;
    next();
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ error: 'Token expired', code: 'TOKEN_EXPIRED' });
    }
    return res.status(401).json({ error: 'Invalid token' });
  }
}

function adminAuthMiddleware(req, res, next) {
  authMiddleware(req, res, () => {
    if (req.user.role !== 'ADMIN' && req.user.role !== 'OWNER' && req.user.role !== 'MANAGER') {
      return res.status(403).json({ error: 'Insufficient permissions' });
    }
    next();
  });
}

module.exports = { authMiddleware, adminAuthMiddleware };
```

---

### 4. New Route Files (Sample)

**File: src/routes/auth.js (NEW)**

```javascript
const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { pool } = require('../db');
const { config } = require('../config');
const crypto = require('crypto');

const router = express.Router();

// POST /api/auth/register
router.post('/register', async (req, res) => {
  const { email, phone, password, firstName, lastName } = req.body;
  
  if (!email || !phone || !password) {
    return res.status(400).json({ error: 'Missing required fields' });
  }
  
  try {
    const hashedPassword = await bcrypt.hash(password, 10);
    const customerId = crypto.randomUUID();
    
    await pool.query(
      `INSERT INTO customers (id, email, phone, password_hash, first_name, last_name)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [customerId, email, phone, hashedPassword, firstName || null, lastName || null]
    );
    
    const token = jwt.sign(
      { userId: customerId, email, role: 'CUSTOMER' },
      config.jwtSecret,
      { expiresIn: '7d' }
    );
    
    return res.status(201).json({
      data: {
        customerId,
        token,
        expiresIn: '7d'
      }
    });
  } catch (err) {
    if (err.code === '23505') {
      return res.status(409).json({ error: 'Email or phone already registered' });
    }
    return res.status(500).json({ error: 'Registration failed' });
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  
  if (!email || !password) {
    return res.status(400).json({ error: 'Missing email or password' });
  }
  
  try {
    const result = await pool.query(
      'SELECT id, password_hash FROM customers WHERE email = $1',
      [email]
    );
    
    if (result.rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    
    const customer = result.rows[0];
    const passwordMatch = await bcrypt.compare(password, customer.password_hash);
    
    if (!passwordMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }
    
    const token = jwt.sign(
      { userId: customer.id, email, role: 'CUSTOMER' },
      config.jwtSecret,
      { expiresIn: '7d' }
    );
    
    return res.json({
      data: {
        customerId: customer.id,
        token,
        expiresIn: '7d'
      }
    });
  } catch (err) {
    return res.status(500).json({ error: 'Login failed' });
  }
});

module.exports = router;
```

---

### 5. Temporal Workflows (NEW)

**File: src/temporal/paymentWorkflow.js (NEW)**

```javascript
const { proxyActivities, defineSignal, setHandler } = require('@temporalio/workflow');

const {
  initiatePayment,
  markOrderPaid,
  markOrderPaymentFailed,
  handlePaymentError,
} = proxyActivities({
  startToCloseTimeout: '30s',
  retry: { maximumAttempts: 3 },
});

const paymentConfirmedSignal = defineSignal('paymentConfirmed');
const paymentFailedSignal = defineSignal('paymentFailed');

async function paymentWorkflow(payload) {
  const { orderId, amount, paymentMethod, customerId } = payload;
  let paymentConfirmed = false;
  let paymentFailed = false;

  setHandler(paymentConfirmedSignal, () => {
    paymentConfirmed = true;
  });

  setHandler(paymentFailedSignal, () => {
    paymentFailed = true;
  });

  try {
    // Initiate payment
    const paymentId = await initiatePayment({
      orderId,
      amount,
      paymentMethod,
      customerId,
    });

    // Wait for payment confirmation (max 5 minutes)
    const maxAttempts = 300; // 5 mins with 1-sec polling
    let attempts = 0;

    while (!paymentConfirmed && !paymentFailed && attempts < maxAttempts) {
      await new Promise(resolve => setTimeout(resolve, 1000));
      attempts++;
    }

    if (paymentConfirmed) {
      await markOrderPaid(orderId, paymentId);
      return { orderId, paymentId, status: 'PAID' };
    } else {
      await markOrderPaymentFailed(orderId, 'Payment timeout or failed');
      return { orderId, status: 'PAYMENT_FAILED' };
    }
  } catch (err) {
    await handlePaymentError(orderId, err);
    throw err;
  }
}

module.exports = { paymentWorkflow };
```

---

## 🔧 Environment Variables (.env)

```bash
# Database
DATABASE_URL=postgresql://user:password@localhost:5432/le_frais
TEMPORAL_DB_URL=postgresql://user:password@localhost:5433/temporal

# API
PORT=4000
NODE_ENV=development
LOG_LEVEL=debug

# JWT
JWT_SECRET=your-super-secret-key-generate-random-long-string-here

# Temporal
TEMPORAL_NAMESPACE=default
TEMPORAL_ADDRESS=localhost:7233
TEMPORAL_TASK_QUEUE=orders

# Payment Gateway
PAYMENT_GATEWAY=stripe            # or razorpay
STRIPE_SECRET_KEY=sk_test_xxxx
STRIPE_PUBLIC_KEY=pk_test_xxxx

# Notifications
FCM_SERVER_KEY=your-fcm-key      # For Android push
APNS_KEY_ID=your-apns-key        # For iOS push
APNS_TEAM_ID=your-team-id

# Email/SMS
TWILIO_ACCOUNT_SID=xxxxx
TWILIO_AUTH_TOKEN=xxxxx
TWILIO_PHONE_NUMBER=+1234567890

SENDGRID_API_KEY=xxxxx

# Redis (Optional for caching)
REDIS_URL=redis://localhost:6379

# Geo/Maps
GOOGLE_MAPS_API_KEY=xxxxx
```

---

## 📦 Package.json Updates

```json
{
  "dependencies": {
    "express": "^4.19.2",
    "pg": "^8.12.0",
    "cors": "^2.8.5",
    "dotenv": "^16.4.5",
    "@temporalio/client": "^1.11.6",
    "@temporalio/worker": "^1.11.6",
    "@temporalio/workflow": "^1.11.6",
    
    // NEW DEPENDENCIES
    "jsonwebtoken": "^9.1.2",
    "bcrypt": "^5.1.1",
    "ws": "^8.15.0",
    "stripe": "^13.0.0",        // or razorpay
    "firebase-admin": "^12.0.0", // FCM
    "twilio": "^4.1.0",
    "@sendgrid/mail": "^7.7.0",
    "redis": "^4.6.0",
    "uuid": "^9.0.1"
  },
  "devDependencies": {
    "jest": "^29.7.0",
    "supertest": "^6.3.3"
  },
  "scripts": {
    "dev:api": "node src/server.js",
    "dev:worker": "node src/temporal/worker.js",
    "test": "jest",
    "migrate": "node db/migrations/index.js"
  }
}
```

---

## 🚀 Migration Path

### Step 1: Setup New Infrastructure
```bash
npm install bcrypt jsonwebtoken ws stripe firebase-admin
```

### Step 2: Create New Databases & Tables
```bash
# Run SQL migrations in order
psql -U postgres -d le_frais -f db/init/002_auth.sql
psql -U postgres -d le_frais -f db/init/003_customers.sql
psql -U postgres -d le_frais -f db/init/004_delivery.sql
psql -U postgres -d le_frais -f db/init/005_menu.sql
# ... etc
```

### Step 3: Add Authentication Middleware
- Implement JWT verification
- Update all protected routes

### Step 4: Migrate Menu Data
```bash
# Run migration script to move hardcoded menu to database
node db/migrations/001_migrate_menu.js
```

### Step 5: Add New Routes Gradually
- Start with auth routes
- Then customer routes
- Then admin routes

### Step 6: Implement Temporal Workflows
- Add payment workflow
- Add delivery workflow
- Add notification workflow

### Step 7: Add WebSocket Support
- Real-time order tracking
- Kitchen Display System

---

## ✅ Testing Checklist

```
[ ] Unit tests for auth service
[ ] Unit tests for payment workflow
[ ] Integration tests for order flow
[ ] Load tests (1000+ concurrent users)
[ ] Payment failure scenarios
[ ] Temporal workflow failure recovery
[ ] Database migration rollback
[ ] WebSocket connection/disconnect
[ ] JWT token expiration/refresh
```

