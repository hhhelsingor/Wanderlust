CREATE TABLE IF NOT EXISTS observations (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    inspiration_id uuid NOT NULL,
    source_id uuid NOT NULL,
    statement text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT observations_statement_not_empty CHECK (char_length(btrim(statement)) > 0),
    CONSTRAINT observations_association_fk
        FOREIGN KEY (inspiration_id, source_id)
        REFERENCES inspiration_sources (inspiration_id, source_id)
        ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS observation_timestamps (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    observation_id uuid NOT NULL REFERENCES observations(id) ON DELETE CASCADE,
    seconds integer NOT NULL CHECK (seconds >= 0),
    created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS observations_association_idx
    ON observations (inspiration_id, source_id, created_at);

CREATE INDEX IF NOT EXISTS observation_timestamps_observation_idx
    ON observation_timestamps (observation_id, seconds);
