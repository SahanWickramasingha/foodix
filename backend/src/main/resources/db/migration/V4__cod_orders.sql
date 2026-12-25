ALTER TABLE kitchen_order
  ADD COLUMN request_key uuid,
  ADD COLUMN request_payload jsonb,
  ADD COLUMN delivery_fee_minor integer NOT NULL DEFAULT 0 CHECK (delivery_fee_minor >= 0),
  ADD COLUMN cash_status text NOT NULL DEFAULT 'UNCOLLECTED' CHECK (cash_status IN ('UNCOLLECTED','COLLECTED')),
  ADD UNIQUE (restaurant_id, request_key);
