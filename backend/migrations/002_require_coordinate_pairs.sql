ALTER TABLE inspirations
    DROP CONSTRAINT IF EXISTS inspirations_check,
    DROP CONSTRAINT IF EXISTS inspirations_coordinates_check;

ALTER TABLE inspirations
    ADD CONSTRAINT inspirations_coordinates_check CHECK (
        (latitude IS NULL AND longitude IS NULL)
        OR (
            latitude IS NOT NULL AND longitude IS NOT NULL
            AND latitude BETWEEN -90 AND 90
            AND longitude BETWEEN -180 AND 180
        )
    );
