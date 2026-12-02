CREATE TABLE IF NOT EXISTS lab_audit (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    session_id uuid NOT NULL,
    occurred_at timestamptz NOT NULL DEFAULT clock_timestamp(),
    action text NOT NULL CHECK (action IN ('visit', 'theme', 'language', 'chat', 'simulation')),
    source text NOT NULL CHECK (source IN ('web', 'voice', 'text', 'streamlit')),
    value text
);

CREATE INDEX IF NOT EXISTS lab_audit_session_idx
    ON lab_audit (session_id, occurred_at DESC, id DESC);
