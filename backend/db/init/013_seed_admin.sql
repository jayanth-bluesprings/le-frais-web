-- =============================================================
-- Phase 13: Seed default backoffice admin account
-- Email    : admin@123.com
-- Password : admin
-- Role     : owner
-- Safe to re-run: ON CONFLICT DO UPDATE
-- =============================================================

INSERT INTO admin_users (email, password_hash, name, role, is_active)
VALUES (
  'admin@123.com',
  '$2b$10$KRAwcdto2r4BCvtn5k/TnefDfI1stK4Md6PLrVQcGAd2GNSoFwTnq',
  'Le Frais Admin',
  'owner',
  true
)
ON CONFLICT (email) DO UPDATE
  SET password_hash = EXCLUDED.password_hash,
      name          = EXCLUDED.name,
      role          = EXCLUDED.role,
      is_active     = true,
      updated_at    = NOW();
