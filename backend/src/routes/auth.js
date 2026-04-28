const { Router } = require('express');
const authService = require('../services/authService');
const { verifyToken, verifyAdmin, verifyAdminRole } = require('../middleware/auth');

const router = Router();

// ── Customer Auth ──────────────────────────────────────────────────────────

router.post('/customer/register', async (req, res, next) => {
  try {
    const { email, phone, password, firstName, lastName } = req.body;
    if (!email || !phone || !password) {
      return res.status(400).json({ message: 'email, phone, and password are required' });
    }
    if (password.length < 6) {
      return res.status(400).json({ message: 'Password must be at least 6 characters' });
    }

    const { customer, token, refreshToken } = await authService.registerCustomer(
      email, phone, password, firstName, lastName
    );

    res.status(201).json({
      data: {
        customerId: customer.id,
        email: customer.email,
        firstName: customer.firstName,
        lastName: customer.lastName,
        phone: customer.phone,
        loyaltyPoints: customer.loyaltyPoints || 0,
        token,
        refreshToken,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/customer/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'email and password are required' });
    }

    const { customer, token, refreshToken } = await authService.loginCustomer(email, password);

    res.json({
      data: {
        customerId: customer.id,
        email: customer.email,
        firstName: customer.firstName,
        lastName: customer.lastName,
        phone: customer.phone,
        loyaltyPoints: customer.loyaltyPoints || 0,
        token,
        refreshToken,
      },
    });
  } catch (err) {
    next(err);
  }
});

// ── Admin Auth ─────────────────────────────────────────────────────────────

router.post('/admin/login', async (req, res, next) => {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ message: 'email and password are required' });
    }

    const { admin, token, refreshToken } = await authService.loginAdmin(email, password);

    res.json({
      data: {
        adminId: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
        phone: admin.phone,
        token,
        refreshToken,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Only owners can create new admin accounts
router.post('/admin/register', verifyAdminRole('owner'), async (req, res, next) => {
  try {
    const { email, password, name, role, phone } = req.body;
    if (!email || !password || !name || !role) {
      return res.status(400).json({ message: 'email, password, name, and role are required' });
    }

    const { admin, token, refreshToken } = await authService.registerAdmin(
      email, password, name, role, phone
    );

    res.status(201).json({
      data: {
        adminId: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
        phone: admin.phone,
        token,
        refreshToken,
      },
    });
  } catch (err) {
    next(err);
  }
});

// ── Shared Auth ────────────────────────────────────────────────────────────

router.post('/refresh', async (req, res, next) => {
  try {
    const { refreshToken } = req.body;
    if (!refreshToken) {
      return res.status(400).json({ message: 'refreshToken is required' });
    }

    const { accessToken, refreshToken: newRefresh } = await authService.refreshAccessToken(refreshToken);

    res.json({
      data: {
        token: accessToken,
        refreshToken: newRefresh,
      },
    });
  } catch (err) {
    next(err);
  }
});

router.post('/logout', (req, res) => {
  // Tokens are stateless JWTs; client should discard them.
  // For blacklisting, store token in Redis/DB here.
  res.json({ message: 'Logged out successfully' });
});

router.get('/verify', verifyToken, (req, res) => {
  res.json({
    data: {
      userId: req.user.userId,
      userType: req.user.userType,
      role: req.user.role || null,
    },
  });
});

module.exports = router;
