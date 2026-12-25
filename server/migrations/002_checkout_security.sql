ALTER TABLE orders ADD COLUMN tracking_hash TEXT UNIQUE;
ALTER TABLE requests ADD COLUMN tracking_hash TEXT UNIQUE;
ALTER TABLE orders ADD COLUMN checkout_hash TEXT;
ALTER TABLE requests ADD COLUMN checkout_hash TEXT;
ALTER TABLE requests ADD COLUMN items_json TEXT;
ALTER TABLE orders ADD COLUMN payment_source TEXT NOT NULL DEFAULT 'legacy';
ALTER TABLE requests ADD COLUMN payment_source TEXT NOT NULL DEFAULT 'legacy';
CREATE TABLE test_payments (
  reference TEXT PRIMARY KEY,
  business_id INTEGER NOT NULL REFERENCES businesses(id) ON DELETE CASCADE,
  amount INTEGER NOT NULL CHECK (amount >= 0),
  method TEXT NOT NULL CHECK (method IN ('Test card', 'Test transfer')),
  status TEXT NOT NULL CHECK (status IN ('paid', 'pending', 'failed')),
  expires_at TIMESTAMPTZ NOT NULL,
  consumed_at TIMESTAMPTZ
);
CREATE INDEX test_payments_expiry ON test_payments (expires_at);
CREATE TABLE rate_limits (
  bucket TEXT PRIMARY KEY,
  attempts INTEGER NOT NULL,
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX rate_limits_expiry ON rate_limits (expires_at);
