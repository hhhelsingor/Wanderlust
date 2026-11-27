CREATE TABLE IF NOT EXISTS sources (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    url text,
    title text,
    source_type text,
    created_at timestamptz NOT NULL DEFAULT now(),
    updated_at timestamptz NOT NULL DEFAULT now(),
    CONSTRAINT sources_url_length CHECK (url IS NULL OR char_length(url) <= 2000),
    CONSTRAINT sources_title_length CHECK (title IS NULL OR char_length(title) <= 200),
    CONSTRAINT sources_type_length CHECK (source_type IS NULL OR char_length(source_type) <= 80),
    CONSTRAINT sources_not_empty CHECK (url IS NOT NULL OR title IS NOT NULL OR source_type IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS inspiration_sources (
    inspiration_id uuid NOT NULL REFERENCES inspirations(id) ON DELETE CASCADE,
    source_id uuid NOT NULL REFERENCES sources(id) ON DELETE CASCADE,
    created_at timestamptz NOT NULL DEFAULT now(),
    PRIMARY KEY (inspiration_id, source_id)
);

CREATE INDEX IF NOT EXISTS inspiration_sources_source_id_idx
    ON inspiration_sources (source_id);
