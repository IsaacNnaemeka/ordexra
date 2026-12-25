ALTER TABLE orders ADD COLUMN customer_email TEXT;
ALTER TABLE orders ADD COLUMN fulfilment TEXT CHECK (fulfilment IN ('pickup', 'delivery', 'dine-in'));
ALTER TABLE orders ADD COLUMN delivery_address TEXT;
ALTER TABLE orders ADD COLUMN delivery_fee INTEGER CHECK (delivery_fee >= 0);
ALTER TABLE orders ADD COLUMN checkout_request_hash TEXT;

CREATE UNIQUE INDEX orders_storefront_submission_key ON orders (business_id, checkout_hash)
  WHERE fulfilment IS NOT NULL AND checkout_hash IS NOT NULL;
