-- Block 3.11: dedicated sequence for human-readable order numbers.
-- Format in webhooks.ts: DUH-<year>-<4-digit-padded nextval>.
CREATE SEQUENCE order_number_seq START WITH 1 INCREMENT BY 1;
