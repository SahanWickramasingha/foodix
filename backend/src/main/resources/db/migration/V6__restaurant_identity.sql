ALTER TABLE restaurant
    ADD COLUMN slug text,
    ADD COLUMN name text,
    ADD COLUMN logo text NOT NULL DEFAULT '',
    ADD COLUMN primary_color text NOT NULL DEFAULT '#ff7a00',
    ADD COLUMN secondary_color text NOT NULL DEFAULT '#050505',
    ADD COLUMN contact text NOT NULL DEFAULT '',
    ADD COLUMN address text NOT NULL DEFAULT '',
    ADD COLUMN currency text NOT NULL DEFAULT 'LKR',
    ADD COLUMN active boolean NOT NULL DEFAULT true;

-- Hex encoding gives every pre-existing ID a distinct, URL-safe slug. Keep
-- the original Foodix and development URLs readable.
UPDATE restaurant SET
    slug = CASE id WHEN 'foodix' THEN 'foodix' WHEN 'second-demo' THEN 'second-demo'
           ELSE 'r-' || encode(convert_to(id, 'UTF8'), 'hex') END,
    name = CASE id WHEN 'foodix' THEN 'Foodix' ELSE id END,
    contact = coalesce(settings->>'contact', ''),
    address = coalesce(settings->>'pickupAddress', '');

ALTER TABLE restaurant
    ALTER COLUMN slug SET NOT NULL,
    ALTER COLUMN name SET NOT NULL,
    ADD CONSTRAINT restaurant_slug_unique UNIQUE (slug),
    ADD CONSTRAINT restaurant_slug_format CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    ADD CONSTRAINT restaurant_name_present CHECK (length(btrim(name)) > 0),
    ADD CONSTRAINT restaurant_primary_color_hex CHECK (primary_color ~ '^#[0-9A-Fa-f]{6}$'),
    ADD CONSTRAINT restaurant_secondary_color_hex CHECK (secondary_color ~ '^#[0-9A-Fa-f]{6}$'),
    ADD CONSTRAINT restaurant_currency_code CHECK (currency ~ '^[A-Z]{3}$');
