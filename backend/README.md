# 🚀 Le Frais Backend - Complete Setup Guide

## Table of Contents
1. [Architecture Overview](#architecture-overview)
2. [What is Temporal](#what-is-temporal)
3. [Prerequisites](#prerequisites)
4. [Installation & Setup](#installation--setup)
5. [Running the System](#running-the-system)
6. [API Endpoints](#api-endpoints)
7. [Understanding the Order Flow](#understanding-the-order-flow)
8. [Database Schema](#database-schema)
9. [Monitoring & Debugging](#monitoring--debugging)

---

## Architecture Overview

This backend system uses **Temporal workflows** to reliably manage restaurant orders. Here's the complete flow:

```
┌─────────────────┐
│  Flutter App    │
└────────┬────────┘
         │ POST /api/orders
         ▼
┌─────────────────┐
│  Node.js API    │◄─ Validates request
│  (Port 4000)    │
└────────┬────────┘
         │ Starts workflow
         ▼
┌─────────────────────────────────────────┐
│  Temporal Server (Port 7233)            │
│  - Stores workflow state                │
│  - Guarantees reliability               │
│  - Provides audit history               │
└────────┬────────────────────────────────┘
         │ Executes activities
         ▼
┌─────────────────────────────────────────┐
│  Temporal Worker (Node.js)              │
│  - Runs business logic (activities)     │
│  - Reads/writes database                │
└────────┬────────────────────────────────┘
         │
         ▼
┌──────────────────────┐
│   PostgreSQL DB      │
│   (app_db)           │
│   - Orders           │
│   - Order Items      │
└──────────────────────┘
```

---

## What is Temporal

### Simple Definition
Temporal is a **workflow execution engine** that runs your business processes reliably. Think of it as a "resilient task manager".

### Key Features
| Feature | Benefit |
|---------|---------|
| **Durable State** | If server crashes, workflow resumes from where it left off |
| **Automatic Retries** | Failed steps are retried with backoff (configurable) |
| **History** | Every step is logged for audit trails |
| **Scalability** | Handles thousands of concurrent workflows |
| **Visibility** | UI to monitor all workflows in real-time |

### What Temporal is NOT
- ❌ Not a database
- ❌ Not an API server
- ❌ Not a messaging queue (though it can replace some)
- ❌ Not authentication/authorization

---

## Prerequisites

Before starting, ensure you have installed:

| Tool | Version | Why |
|------|---------|-----|
| **Docker** | 24.0+ | To run Temporal + PostgreSQL |
| **Node.js** | 18.0+ | Backend runtime |
| **npm** | 9.0+ | Package manager |
| **Git** | 2.0+ | Version control |

### Verify Installation
```bash
docker --version
node --version
npm --version
git --version
```

---

## Installation & Setup

### Step 1: Navigate to Backend Folder

```bash
cd backend
```

### Step 2: Copy Environment File

```bash
cp .env.example .env
```

Your `.env` file should look like:
```env
PORT=4000
DB_HOST=localhost
DB_PORT=5432
DB_USER=app
DB_PASSWORD=app
DB_NAME=app_db
TEMPORAL_ADDRESS=localhost:7233
TEMPORAL_NAMESPACE=default
TEMPORAL_TASK_QUEUE=orders
```

### Step 3: Start Docker Containers

This starts **all infrastructure** (Temporal, PostgreSQL, pgAdmin):

```bash
docker compose up -d
```

This command starts:
- ✅ `app-postgres` (Your app database on port 5432)
- ✅ `temporal-postgres` (Temporal's database on port 5433)
- ✅ `temporal` (Workflow engine on port 7233)
- ✅ `temporal-ui` (Workflow UI on port 8233)
- ✅ `pgadmin` (Database admin UI on port 5050)

### Step 4: Install Node Packages

```bash
npm install
```

This installs Temporal SDK and Express dependencies.

### Step 5: Verify Docker Containers Are Running

```bash
docker ps
```

Expected output (should show 5 containers):
```
CONTAINER ID   IMAGE                             NAMES
xxx            temporalio/ui:2.26.2              temporal-ui
xxx            temporalio/auto-setup:1.24.2      temporal
xxx            postgres:15                       temporal-postgres
xxx            postgres:15                       le-frais-app-postgres
xxx            dpage/pgadmin4:8.5               le-frais-pgadmin
```

---

## Running the System

### Terminal 1: Start Temporal Worker

```bash
npm run dev:worker
```

Output should show:
```
Temporal worker started
```

### Terminal 2: Start Node.js API Server

```bash
npm run dev:api
```

Output should show:
```
API running on http://localhost:4000
```

### Verify Everything is Running

Open your browser:
- **Temporal UI**: http://localhost:8233
- **API Health Check**: http://localhost:4000/health
- **pgAdmin**: http://localhost:5050

---

## API Endpoints

### 1. Create Order

**Endpoint:** `POST /api/orders`

**Request:**
```json
{
  "orderType": "Dine In",
  "tableNumber": 3,
  "customerName": "Rahul",
  "phone": "9999999999",
  "items": [
    {
      "itemId": "m1",
      "name": "Veg Momos",
      "price": 120,
      "quantity": 2,
      "isVeg": true
    },
    {
      "itemId": "c3",
      "name": "Chilli Chicken",
      "price": 180,
      "quantity": 1,
      "isVeg": false
    }
  ]
}
```

**Response (201):**
```json
{
  "orderId": "550e8400-e29b-41d4-a716-446655440000"
}
```

**What Happens:**
1. Node API receives the order
2. Validates all fields
3. Generates unique `orderId`
4. Starts a Temporal workflow with that order
5. Workflow saves order to database
6. Returns order ID immediately

---

### 2. Update Order Status

**Endpoint:** `POST /api/orders/:id/status`

**Request:**
```json
{
  "status": "PREPARING"
}
```

**Response:**
```json
{
  "orderId": "550e8400-e29b-41d4-a716-446655440000",
  "status": "PREPARING"
}
```

**Valid Status Flow:**
```
PLACED → ACCEPTED → PREPARING → READY → SERVED/DELIVERED → COMPLETED
```

**What Happens:**
1. API calls Temporal workflow
2. Sends a **signal** to the workflow with new status
3. Workflow updates database
4. Returns immediately

---

### 3. Fetch Order

**Endpoint:** `GET /api/orders/:id`

**Response:**
```json
{
  "order": {
    "id": "550e8400-e29b-41d4-a716-446655440000",
    "order_type": "Dine In",
    "table_number": 3,
    "customer_name": "Rahul",
    "phone": "9999999999",
    "status": "PREPARING",
    "total_amount": 400,
    "created_at": "2026-04-23T10:30:00Z",
    "updated_at": "2026-04-23T10:35:00Z"
  },
  "items": [
    {
      "id": 1,
      "order_id": "550e8400-e29b-41d4-a716-446655440000",
      "item_id": "m1",
      "name": "Veg Momos",
      "price": 120,
      "quantity": 2,
      "is_veg": true
    },
    {
      "id": 2,
      "order_id": "550e8400-e29b-41d4-a716-446655440000",
      "item_id": "c3",
      "name": "Chilli Chicken",
      "price": 180,
      "quantity": 1,
      "is_veg": false
    }
  ]
}
```

---

## Understanding the Order Flow

### Scenario: Customer places a Dine-In order

#### 1️⃣ Customer places order (App → API)
```
Flutter app: POST /api/orders with Dine In order
```

#### 2️⃣ API validates & starts workflow (API → Temporal)
```
- Validate order payload
- Generate unique order ID
- Start Temporal workflow
- Return orderId to app immediately
```

#### 3️⃣ Temporal Workflow executes (Worker → Database)

**Workflow file:** `src/temporal/workflows.js`

```javascript
async function orderWorkflow(payload) {
  // Step 1: Save order to database
  await createOrder(payload);
  
  // Step 2: Wait for status updates (signals)
  while (true) {
    // Workflow pauses here, waiting for signals
    const nextStatus = statusQueue.shift();
    
    // Step 3: Update status in database
    await updateOrderStatus(orderId, nextStatus);
    
    // Step 4: Exit when complete
    if (nextStatus === 'COMPLETED') break;
  }
  
  return { orderId, status: 'COMPLETED' };
}
```

#### 4️⃣ Status updates flow

When kitchen accepts order:
```
Admin updates status → API call: POST /api/orders/:id/status?status=ACCEPTED
  ↓
Temporal worker receives signal
  ↓
Updates DB: UPDATE orders SET status='ACCEPTED'
  ↓
Workflow continues waiting for next signal
```

#### 5️⃣ Complete workflow

```
PLACED (saved) → ACCEPTED (kitchen) → PREPARING (cooking) → READY (done) 
  ↓
Deliver/Serve → COMPLETED (finished)
```

---

## Database Schema

### Orders Table

```sql
CREATE TABLE orders (
  id UUID PRIMARY KEY,
  order_type TEXT NOT NULL,           -- 'Dine In', 'Pickup', 'Delivery', 'Quick Bill'
  table_number INT,                    -- NULL for non-dine-in orders
  customer_name TEXT,                  -- NULL for Dine In
  phone TEXT,                          -- NULL for Dine In
  delivery_address TEXT,               -- Only for Delivery
  status TEXT NOT NULL,                -- 'PLACED', 'ACCEPTED', etc.
  total_amount INT NOT NULL,           -- Price in paise (₹100 = 10000)
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);
```

### Order Items Table

```sql
CREATE TABLE order_items (
  id SERIAL PRIMARY KEY,
  order_id UUID NOT NULL,              -- Foreign key to orders
  item_id TEXT NOT NULL,               -- Menu item ID
  name TEXT NOT NULL,                  -- Item name
  price INT NOT NULL,                  -- Price in paise
  quantity INT NOT NULL,               -- Quantity ordered
  is_veg BOOLEAN                       -- Vegetarian flag
);
```

---

## Monitoring & Debugging

### 1. View Workflows in Temporal UI

Open: **http://localhost:8233**

You can:
- ✅ See all running workflows
- ✅ View workflow history
- ✅ Check workflow details
- ✅ Replay workflows (for testing)

### 2. View Database via pgAdmin

Open: **http://localhost:5050**

**Login:**
- Email: `admin@local.test`
- Password: `admin`

**Steps:**
1. Click "Add New Server"
2. Name: `app-db`
3. Host: `le-frais-app-postgres`
4. Port: `5432`
5. Username: `app`
6. Password: `app`
7. Database: `app_db`

### 3. Check Logs

**Worker logs:**
```bash
# See workflow execution logs
docker logs temporal
```

**API logs:**
```bash
# See API request logs
# (shown in Terminal 2 where you ran npm run dev:api)
```

### 4. Common Issues

| Issue | Solution |
|-------|----------|
| `Connection refused` (7233) | Run `docker compose up -d` |
| `Database connection failed` | Check Docker containers: `docker ps` |
| `Activity failed with retries` | Check worker logs for error details |
| `Workflow stuck` | Check Temporal UI for workflow state |

---

## Next Steps

1. ✅ Backend setup complete
2. ⏳ Connect Flutter app to API (update `http://localhost:4000`)
3. ⏳ Test full order flow
4. ⏳ Add authentication (JWT)
5. ⏳ Add kitchen dashboard
6. ⏳ Add payment integration

---

## Summary for Your Officials

**What we've built:**
- ✅ Node.js REST API (port 4000)
- ✅ Temporal workflow engine for reliable order processing
- ✅ PostgreSQL database with order tracking
- ✅ pgAdmin UI for database management
- ✅ Full order lifecycle (PLACED → COMPLETED)

**Why Temporal:**
- Workflows survive server crashes
- Automatic retries on failures
- Complete audit history
- Scalable to thousands of orders

**What's next:**
- Connect Flutter app to API
- Add real-time status updates
- Add kitchen dashboard
- Add payment processing
