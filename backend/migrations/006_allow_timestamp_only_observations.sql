ALTER TABLE observations
    DROP CONSTRAINT IF EXISTS observations_statement_not_empty;

ALTER TABLE observations
    ALTER COLUMN statement DROP NOT NULL;
