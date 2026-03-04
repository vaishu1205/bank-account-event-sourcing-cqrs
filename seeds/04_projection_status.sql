CREATE TABLE IF NOT EXISTS projection_status (
    projection_name VARCHAR(255) PRIMARY KEY NOT NULL,
    last_processed_event_number_global BIGINT NOT NULL DEFAULT 0,
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT NOW()
);

INSERT INTO projection_status (projection_name, last_processed_event_number_global)
VALUES ('AccountSummaries', 0), ('TransactionHistory', 0)
ON CONFLICT (projection_name) DO NOTHING;