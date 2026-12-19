-- The catalogue uses pack units that were missing in the original schema.
ALTER TABLE products ADD COLUMN unit TEXT NOT NULL DEFAULT 'per pack';
CREATE UNIQUE INDEX IF NOT EXISTS unique_owner ON staff_users(role) WHERE role='owner';
