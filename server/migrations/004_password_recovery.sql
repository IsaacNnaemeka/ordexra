CREATE TABLE password_reset_tokens (
  business_id INTEGER PRIMARY KEY REFERENCES business_credentials(business_id) ON DELETE CASCADE,
  token_hash TEXT NOT NULL UNIQUE,
  expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX password_reset_expiry ON password_reset_tokens (expires_at);
