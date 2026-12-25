CREATE UNIQUE INDEX orders_manual_submission_key ON orders (business_id, checkout_hash)
  WHERE tracking_hash IS NULL AND checkout_hash IS NOT NULL;
