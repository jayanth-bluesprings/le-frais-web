# ⚡ MOBILE vs WEB - QUICK REFERENCE

## 🎯 WHAT GOES WHERE?

### 📱 MOBILE APP (Customer-facing)
- **User Authentication** - Login/Signup
- **Browse Menu** - View items, search, filter
- **Shopping Cart** - Add items, customize
- **Checkout** - Delivery address, payment
- **Order Tracking** - Real-time status + live delivery map
- **Order History** - Past orders, reorder
- **Reviews** - Rate items and orders
- **Favorites** - Save liked items
- **Push Notifications** - Order updates, promos
- **Support** - Report issues, chat support
- **Profile** - Account settings, addresses

### 🖥️ WEB ADMIN DASHBOARD
- **Admin Login** - Role-based access
- **Orders Management** - View all orders, manual updates, assign drivers
- **Kitchen Display System (KDS)** - Real-time order board for kitchen staff
- **Menu Management** - Add/edit/delete items, set prices, availability
- **Delivery Management** - Assign drivers, track deliveries, manage fleet
- **Analytics Dashboard** - Sales, revenue, top items, peak hours
- **Customer Management** - View customer history, loyalty points
- **Support Tickets** - Handle complaints, process refunds
- **Staff Management** - Manage admin users, roles, permissions

---

## 🗄️ DATABASE CHANGES

### New Tables for MOBILE

```sql
customers                    -- User accounts
customer_addresses          -- Delivery addresses
customer_favorites          -- Saved menu items
push_tokens                 -- Device tokens for notifications
notifications              -- Notification history
reviews                    -- Item/order reviews
```

### New Tables for WEB ADMIN

```sql
admin_users                 -- Admin accounts
admin_audit_log            -- Track admin actions
menu_categories            -- Menu organization
menu_items                 -- Menu database (migrated from hardcoded)
menu_item_customizations   -- Item options
delivery_drivers           -- Driver fleet
delivery_assignments       -- Order → Driver mapping
support_tickets            -- Customer issues
support_responses          -- Support replies
refunds                    -- Refund records
```

### Tables Used by BOTH

```sql
orders                      -- Current table (add delivery fields)
order_items                 -- Current table (no changes)
```

---

## 🔌 API ENDPOINTS

### Authentication (Both)
```
✅ POST   /api/auth/register
✅ POST   /api/auth/login
✅ POST   /api/auth/refresh
✅ GET    /api/auth/verify
✅ POST   /api/auth/logout
```

### Mobile ONLY Endpoints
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

GET    /api/orders/:id/tracking
GET    /api/orders/:id/estimated-time
POST   /api/orders/:id/review

POST   /api/notifications/subscribe
GET    /api/notifications
```

### Web Admin ONLY Endpoints
```
GET    /api/admin/orders (different from mobile)
PUT    /api/admin/orders/:id/status
PUT    /api/admin/orders/:id/assign-driver
DELETE /api/admin/orders/:id

GET    /api/admin/menu-items
POST   /api/admin/menu-items
PUT    /api/admin/menu-items/:id
DELETE /api/admin/menu-items/:id

GET    /api/admin/kds/orders
PUT    /api/admin/kds/orders/:id/mark-done

GET    /api/admin/delivery/active
GET    /api/admin/delivery/drivers
POST   /api/admin/delivery/assign

GET    /api/admin/analytics/dashboard
GET    /api/admin/analytics/sales
GET    /api/admin/analytics/customers

GET    /api/admin/support/tickets
POST   /api/admin/support/tickets/:id/reply
PUT    /api/admin/support/tickets/:id/resolve

POST   /api/admin/refunds
```

### Both Use (Different purposes)
```
GET    /api/menu                 -- Mobile: Browse | Web: Admin view
GET    /api/menu/categories      -- Mobile: Browse | Web: Admin view
GET    /api/menu/search          -- Mobile: Search | Web: Admin search
GET    /api/menu/:itemId         -- Mobile: View   | Web: Admin view

GET    /api/orders               -- Mobile: My orders | Web: All orders
POST   /api/orders               -- Mobile: Create | Web: Create (manual)
GET    /api/orders/:id           -- Mobile: Track  | Web: View details
```

---

## ⏱️ TEMPORAL WORKFLOWS

### Current (Working)
```
✅ orderWorkflow       -- Order lifecycle management
  ├─ createOrder activity
  └─ updateOrderStatus activity
```

### New Workflows Needed

| Workflow | Mobile | Web Admin | Purpose |
|----------|--------|-----------|---------|
| paymentWorkflow | YES | (view) | Process payments, retry on failure |
| deliveryAssignmentWorkflow | YES | YES | Assign drivers, notify, track ETA |
| notificationWorkflow | YES | YES | Send push notifications to devices |
| reviewWorkflow | YES | - | Save reviews, update ratings |
| refundWorkflow | - | YES | Process refunds after payment |
| orderCancellationWorkflow | YES | YES | Handle cancellations, refunds |
| scheduledRemindersWorkflow | - | - | Periodic notifications, cleanup |

**Total new workflows:** 7

---

## 📊 PRIORITY ROADMAP

### MVP (Core Features) - 4 Weeks
```
Week 1-2: Authentication
  ├─ customers table
  ├─ JWT auth
  ├─ Mobile login/signup
  └─ Web admin login

Week 3: Payment Integration
  ├─ Select payment gateway
  ├─ paymentWorkflow
  ├─ Mobile payment screen
  └─ Webhook handling

Week 4: Basic Admin Dashboard
  ├─ admin_users table
  ├─ Orders management view
  ├─ Manual status updates
  └─ Basic analytics
```

### Phase 2 (Enhanced Features) - 4 Weeks
```
Week 5: Menu Management
  ├─ menu_categories table
  ├─ menu_items table
  ├─ Admin menu builder
  └─ Dynamic menu serving

Week 6: Kitchen Display System
  ├─ KDS API routes
  ├─ WebSocket /ws/kds
  ├─ Real-time order board
  └─ Audio alerts

Week 7: Delivery System
  ├─ delivery_drivers table
  ├─ deliveryAssignmentWorkflow
  ├─ Mobile live tracking
  └─ Admin driver management

Week 8: Notifications
  ├─ Push tokens registration
  ├─ notificationWorkflow
  ├─ Mobile notifications
  └─ FCM/APNS integration
```

### Phase 3 (Polish) - 4 Weeks
```
Week 9: Reviews & Ratings
  ├─ Reviews table
  ├─ reviewWorkflow
  ├─ Mobile rate screen
  └─ Rating display

Week 10: Analytics
  ├─ Dashboard queries
  ├─ Web admin analytics UI
  ├─ Charts & graphs
  └─ Export (CSV/PDF)

Week 11: Support & Refunds
  ├─ support_tickets table
  ├─ refundWorkflow
  ├─ Support ticket UI
  └─ Refund processing

Week 12: Polish
  ├─ Performance optimization
  ├─ Security audit
  ├─ Load testing
  └─ Documentation
```

---

## 📈 IMPLEMENTATION EFFORT

### Backend Development Hours
```
Authentication         : 20 hrs
Payment Integration    : 30 hrs (depends on gateway)
Order Management       : 15 hrs
Menu System           : 20 hrs
Kitchen Display       : 15 hrs
Delivery System       : 25 hrs (complex geo-location)
Notifications         : 20 hrs
Analytics             : 25 hrs
Support/Refunds       : 20 hrs
Reviews/Ratings       : 15 hrs
Database/Migrations   : 15 hrs
Testing/Deployment    : 40 hrs
─────────────────────────────
TOTAL                : 255 hrs ≈ 6-8 weeks (1 senior dev)
```

### Temporal Workflows
```
paymentWorkflow            : 10 hrs
deliveryAssignmentWorkflow : 15 hrs
notificationWorkflow       : 8 hrs
reviewWorkflow            : 8 hrs
refundWorkflow            : 10 hrs
orderCancellationWorkflow : 8 hrs
scheduledRemindersWorkflow: 8 hrs
─────────────────────────────
TOTAL                     : 67 hrs ≈ 2 weeks (1 senior dev)
```

---

## 🔐 Security Considerations

### What You MUST Implement

1. **JWT Token Management**
   - Refresh tokens
   - Token expiration (15 min access, 7 day refresh)
   - Secure storage on mobile

2. **Payment Security**
   - Never store card numbers
   - Use PCI-compliant gateway (Stripe/Razorpay)
   - Webhook signature verification

3. **Data Privacy**
   - Hash passwords (bcrypt)
   - Encrypt sensitive fields
   - GDPR compliance for EU customers

4. **Authorization**
   - Role-based access control (RBAC)
   - Verify user owns order before allowing view
   - Admin routes require role='ADMIN'

5. **API Security**
   - Rate limiting (100 req/min per IP)
   - SQL injection prevention (use parameterized queries ✅ already done)
   - CORS properly configured
   - HTTPS only in production

---

## 🚀 DEPLOYMENT CHECKLIST

Before going live:

```
Infrastructure
☐ PostgreSQL production setup
☐ Temporal production setup
☐ Redis for caching (optional but recommended)
☐ Payment gateway account
☐ FCM/APNS credentials

Secrets & Configs
☐ Environment variables (.env setup)
☐ Database credentials
☐ Payment gateway API keys
☐ JWT secret key (long & random)
☐ SMS provider credentials

Monitoring
☐ Error logging (Sentry/LogRocket)
☐ Performance monitoring (New Relic)
☐ Database backup strategy
☐ Log retention policy

Legal
☐ Privacy Policy
☐ Terms of Service
☐ Refund Policy

Testing
☐ Load testing (1000+ concurrent users)
☐ Failure scenarios
☐ Payment edge cases
☐ Temporal failure/replay scenarios
```

---

## 📞 QUICK DECISION TREE

**Q: Should this be mobile or web?**

- Customer sees menu, adds items, pays → **MOBILE**
- Manager views all orders, assigns drivers → **WEB ADMIN**
- Customer views past orders → **BOTH** (different implementations)
- Chef marks order ready → **WEB ADMIN (KDS)**
- Driver sees delivery assignments → **MOBILE (driver app - future)**
- Admin manages menu prices → **WEB ADMIN**
- Customer rates items → **MOBILE**
- Admin views sales analytics → **WEB ADMIN**
- Customer receives notifications → **MOBILE**
- Admin sends promotions → **WEB ADMIN**

