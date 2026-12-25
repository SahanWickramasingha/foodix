ALTER TABLE kitchen_order DROP CONSTRAINT kitchen_order_status_check;
ALTER TABLE kitchen_order ADD CHECK (status IN
    ('NEW','ACCEPTED','PREPARING','READY','OUT_FOR_DELIVERY','COMPLETED'));
CREATE TABLE order_status_event (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    order_id bigint NOT NULL REFERENCES kitchen_order,
    status text NOT NULL,
    changed_by text NOT NULL REFERENCES staff(username),
    changed_at timestamptz NOT NULL DEFAULT current_timestamp
);
