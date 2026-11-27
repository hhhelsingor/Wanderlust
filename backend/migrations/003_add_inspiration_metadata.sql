ALTER TABLE inspirations
    ADD COLUMN IF NOT EXISTS categories text[] NOT NULL DEFAULT '{}',
    ADD COLUMN IF NOT EXISTS tags text[] NOT NULL DEFAULT '{}';

ALTER TABLE inspirations
    DROP CONSTRAINT IF EXISTS inspirations_categories_check,
    DROP CONSTRAINT IF EXISTS inspirations_tags_check;

ALTER TABLE inspirations
    ADD CONSTRAINT inspirations_categories_check CHECK (
        cardinality(categories) <= 50
        AND array_position(categories, '') IS NULL
    ),
    ADD CONSTRAINT inspirations_tags_check CHECK (
        cardinality(tags) <= 50
        AND array_position(tags, '') IS NULL
    );
