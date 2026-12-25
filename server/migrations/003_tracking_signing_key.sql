CREATE TABLE checkout_signing_key (
  singleton BOOLEAN PRIMARY KEY CHECK (singleton),
  secret TEXT NOT NULL
);
INSERT INTO checkout_signing_key VALUES (
  true, replace(gen_random_uuid()::text || gen_random_uuid()::text, '-', '')
);
