CREATE TABLE IF NOT EXISTS experiments (
    id UUID PRIMARY KEY,
    prompt TEXT NOT NULL,
    mode VARCHAR(20) NOT NULL,
    delay_ms INTEGER NOT NULL DEFAULT 0,
    request_count INTEGER NOT NULL,
    started_at TIMESTAMPTZ NOT NULL,
    completed_at TIMESTAMPTZ NOT NULL,
    configuration JSONB NOT NULL,
    metrics JSONB NOT NULL,
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS experiment_requests (
    id BIGSERIAL PRIMARY KEY,
    experiment_id UUID NOT NULL
        REFERENCES experiments(id)
        ON DELETE CASCADE,
    request_number INTEGER NOT NULL,
    status_code INTEGER NOT NULL,
    success BOOLEAN NOT NULL,
    duration_ms NUMERIC(12, 2) NOT NULL,
    attempts INTEGER NOT NULL,
    circuit_state VARCHAR(20),
    circuit_state_before VARCHAR(20),
    circuit_state_after VARCHAR(20),
    created_at TIMESTAMPTZ DEFAULT CURRENT_TIMESTAMP,

    UNIQUE (experiment_id, request_number)
);

CREATE INDEX IF NOT EXISTS idx_experiments_created_at
ON experiments(created_at DESC);

CREATE INDEX IF NOT EXISTS idx_experiment_requests_experiment_id
ON experiment_requests(experiment_id);