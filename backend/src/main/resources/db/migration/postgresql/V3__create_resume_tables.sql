-- PostgreSQL-specific tables. The document payloads are stored as TEXT holding
-- serialized JSON so the same mapping works on both PostgreSQL (prod) and H2 (dev).

CREATE TABLE resumes (
    id           UUID         PRIMARY KEY,
    user_id      UUID         NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    title        VARCHAR(160) NOT NULL,
    template_key VARCHAR(40)  NOT NULL,
    data         TEXT         NOT NULL,
    is_primary   BOOLEAN      NOT NULL DEFAULT FALSE,
    created_at   TIMESTAMP WITH TIME ZONE NOT NULL,
    updated_at   TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX ix_resumes_user_updated ON resumes (user_id, updated_at DESC);

CREATE TABLE resume_versions (
    id         UUID         PRIMARY KEY,
    resume_id  UUID         NOT NULL REFERENCES resumes (id) ON DELETE CASCADE,
    label      VARCHAR(80)  NOT NULL,
    data       TEXT         NOT NULL,
    created_at TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX ix_resume_versions_resume ON resume_versions (resume_id, created_at DESC);

CREATE TABLE tailor_runs (
    id               UUID        PRIMARY KEY,
    user_id          UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    resume_id        UUID        NOT NULL REFERENCES resumes (id) ON DELETE CASCADE,
    job_description  TEXT        NOT NULL,
    match_score      INTEGER,
    missing_keywords TEXT,
    reasons          TEXT,
    created_at       TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX ix_tailor_runs_user ON tailor_runs (user_id, created_at DESC);

CREATE TABLE ai_generations (
    id                UUID        PRIMARY KEY,
    user_id           UUID        NOT NULL REFERENCES users (id) ON DELETE CASCADE,
    resume_id         UUID        REFERENCES resumes (id) ON DELETE SET NULL,
    type              VARCHAR(32) NOT NULL,
    provider          VARCHAR(64),
    model             VARCHAR(64),
    prompt_tokens     INTEGER,
    completion_tokens INTEGER,
    status            VARCHAR(24) NOT NULL,
    created_at        TIMESTAMP WITH TIME ZONE NOT NULL
);

CREATE INDEX ix_ai_generations_user ON ai_generations (user_id, created_at DESC);
