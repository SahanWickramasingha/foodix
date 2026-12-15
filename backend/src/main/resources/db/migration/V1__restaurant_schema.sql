CREATE TABLE restaurant (
    id text PRIMARY KEY,
    settings jsonb NOT NULL DEFAULT '{"openingHours":"","pickupAddress":"","pickupEnabled":false,"prepMinutes":0,"deliveryAreas":[]}'
);
CREATE TABLE dish (
    restaurant_id text NOT NULL REFERENCES restaurant,
    id integer NOT NULL,
    name text NOT NULL,
    category text NOT NULL,
    price_minor integer NOT NULL CHECK (price_minor >= 0),
    available boolean NOT NULL,
    image text NOT NULL,
    image_alt text NOT NULL,
    PRIMARY KEY (restaurant_id, id)
);
CREATE TABLE staff (
    username text PRIMARY KEY,
    restaurant_id text NOT NULL REFERENCES restaurant,
    password_hash text NOT NULL,
    role text NOT NULL CHECK (role IN ('OWNER', 'KITCHEN'))
);
CREATE TABLE kitchen_order (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    restaurant_id text NOT NULL REFERENCES restaurant,
    reference text NOT NULL,
    status text NOT NULL DEFAULT 'NEW' CHECK (status IN ('NEW','ACCEPTED','COMPLETED')),
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (restaurant_id, reference)
);
CREATE INDEX kitchen_order_queue ON kitchen_order (restaurant_id, created_at);
CREATE TABLE order_line (
    order_id bigint NOT NULL REFERENCES kitchen_order,
    line_number integer NOT NULL,
    dish_name text NOT NULL,
    quantity integer NOT NULL CHECK (quantity > 0),
    price_minor integer NOT NULL CHECK (price_minor >= 0),
    PRIMARY KEY (order_id, line_number)
);
