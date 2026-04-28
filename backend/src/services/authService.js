const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { pool } = require('../db');
const { config } = require('../config');

const SALT_ROUNDS = 10;

function hashPassword(password) {
  return bcrypt.hash(password, SALT_ROUNDS);
}

function comparePassword(password, hash) {
  return bcrypt.compare(password, hash);
}

function generateTokens(userId, userType, extra = {}) {
  const payload = { userId, userType, ...extra };
  const accessToken = jwt.sign(payload, config.jwt.secret, {
    expiresIn: config.jwt.accessExpiry,
  });
  const refreshToken = jwt.sign(
    { userId, userType, type: 'refresh' },
    config.jwt.secret,
    { expiresIn: config.jwt.refreshExpiry }
  );
  return { accessToken, refreshToken };
}

async function registerCustomer(email, phone, password, firstName, lastName) {
  const existing = await pool.query(
    'SELECT id FROM customers WHERE email = $1 OR phone = $2',
    [email.toLowerCase(), phone]
  );
  if (existing.rows.length > 0) {
    const err = new Error('Email or phone already registered');
    err.status = 409;
    err.errorCode = 'DUPLICATE_CUSTOMER';
    throw err;
  }

  const passwordHash = await hashPassword(password);
  const result = await pool.query(
    `INSERT INTO customers (email, phone, password_hash, first_name, last_name)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, email, phone, first_name AS "firstName", last_name AS "lastName",
               avatar_url AS "avatarUrl", loyalty_points AS "loyaltyPoints", created_at AS "createdAt"`,
    [email.toLowerCase(), phone, passwordHash, firstName || null, lastName || null]
  );

  const customer = result.rows[0];
  const { accessToken, refreshToken } = generateTokens(customer.id, 'customer');
  return { customer, token: accessToken, refreshToken };
}

async function loginCustomer(email, password) {
  const result = await pool.query(
    `SELECT id, email, phone, password_hash, first_name AS "firstName", last_name AS "lastName",
            avatar_url AS "avatarUrl", loyalty_points AS "loyaltyPoints",
            is_active AS "isActive", created_at AS "createdAt"
     FROM customers WHERE email = $1`,
    [email.toLowerCase()]
  );

  if (result.rows.length === 0) {
    const err = new Error('Invalid email or password');
    err.status = 401;
    err.errorCode = 'INVALID_CREDENTIALS';
    throw err;
  }

  const customer = result.rows[0];
  if (!customer.isActive) {
    const err = new Error('Account is deactivated');
    err.status = 401;
    err.errorCode = 'ACCOUNT_INACTIVE';
    throw err;
  }

  const valid = await comparePassword(password, customer.password_hash);
  if (!valid) {
    const err = new Error('Invalid email or password');
    err.status = 401;
    err.errorCode = 'INVALID_CREDENTIALS';
    throw err;
  }

  await pool.query('UPDATE customers SET last_login = NOW() WHERE id = $1', [customer.id]);

  const { password_hash, isActive, ...safeCustomer } = customer;
  const { accessToken, refreshToken } = generateTokens(customer.id, 'customer');
  return { customer: safeCustomer, token: accessToken, refreshToken };
}

async function refreshAccessToken(refreshToken) {
  let decoded;
  try {
    decoded = jwt.verify(refreshToken, config.jwt.secret);
  } catch (err) {
    const e = new Error('Invalid or expired refresh token');
    e.status = 401;
    e.errorCode = 'INVALID_REFRESH_TOKEN';
    throw e;
  }

  if (decoded.type !== 'refresh') {
    const err = new Error('Invalid token type');
    err.status = 401;
    err.errorCode = 'INVALID_TOKEN_TYPE';
    throw err;
  }

  const extra = decoded.role ? { role: decoded.role } : {};
  const tokens = generateTokens(decoded.userId, decoded.userType, extra);
  return tokens;
}

async function registerAdmin(email, password, name, role, phone) {
  const validRoles = ['owner', 'manager', 'chef', 'delivery_staff'];
  if (!validRoles.includes(role)) {
    const err = new Error(`Invalid role. Must be one of: ${validRoles.join(', ')}`);
    err.status = 400;
    err.errorCode = 'INVALID_ROLE';
    throw err;
  }

  const existing = await pool.query(
    'SELECT id FROM admin_users WHERE email = $1',
    [email.toLowerCase()]
  );
  if (existing.rows.length > 0) {
    const err = new Error('Email already registered');
    err.status = 409;
    err.errorCode = 'DUPLICATE_ADMIN';
    throw err;
  }

  const passwordHash = await hashPassword(password);
  const result = await pool.query(
    `INSERT INTO admin_users (email, password_hash, name, role, phone)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING id, email, name, role, phone, is_active AS "isActive", created_at AS "createdAt"`,
    [email.toLowerCase(), passwordHash, name, role, phone || null]
  );

  const admin = result.rows[0];
  const { accessToken, refreshToken } = generateTokens(admin.id, 'admin', { role: admin.role });
  return { admin, token: accessToken, refreshToken };
}

async function loginAdmin(email, password) {
  const result = await pool.query(
    `SELECT id, email, password_hash, name, role, phone,
            is_active AS "isActive", created_at AS "createdAt"
     FROM admin_users WHERE email = $1`,
    [email.toLowerCase()]
  );

  if (result.rows.length === 0) {
    const err = new Error('Invalid email or password');
    err.status = 401;
    err.errorCode = 'INVALID_CREDENTIALS';
    throw err;
  }

  const admin = result.rows[0];
  if (!admin.isActive) {
    const err = new Error('Account is deactivated');
    err.status = 401;
    err.errorCode = 'ACCOUNT_INACTIVE';
    throw err;
  }

  const valid = await comparePassword(password, admin.password_hash);
  if (!valid) {
    const err = new Error('Invalid email or password');
    err.status = 401;
    err.errorCode = 'INVALID_CREDENTIALS';
    throw err;
  }

  await pool.query('UPDATE admin_users SET last_login = NOW() WHERE id = $1', [admin.id]);

  const { password_hash, isActive, ...safeAdmin } = admin;
  const { accessToken, refreshToken } = generateTokens(admin.id, 'admin', { role: safeAdmin.role });
  return { admin: safeAdmin, token: accessToken, refreshToken };
}

module.exports = {
  hashPassword,
  comparePassword,
  generateTokens,
  registerCustomer,
  loginCustomer,
  refreshAccessToken,
  registerAdmin,
  loginAdmin,
};
