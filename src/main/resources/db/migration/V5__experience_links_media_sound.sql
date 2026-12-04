-- Work history: employment and contract entries, edited by the admin.
CREATE TABLE experiences (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    kind          VARCHAR(12) NOT NULL CHECK (kind IN ('EMPLOYMENT', 'CONTRACT')),
    organization  VARCHAR(120) NOT NULL,
    role          VARCHAR(120) NOT NULL,
    location      VARCHAR(120),
    starts_on     DATE NOT NULL,
    ends_on       DATE,
    summary       VARCHAR(1000),
    stack         JSONB NOT NULL DEFAULT '[]'::jsonb,
    sort_order    INTEGER NOT NULL DEFAULT 0,
    created_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ NOT NULL DEFAULT now(),
    CHECK (ends_on IS NULL OR ends_on >= starts_on)
);

-- Extra links shown on the site (GitHub and LinkedIn stay in site_settings).
CREATE TABLE site_links (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    label       VARCHAR(60) NOT NULL,
    url         VARCHAR(300) NOT NULL CHECK (url ~ '^https://'),
    sort_order  INTEGER NOT NULL DEFAULT 0
);

-- Profile photo, sound switch.
ALTER TABLE site_settings
    ADD COLUMN photo_cloudinary_id VARCHAR(200),
    ADD COLUMN photo_url           VARCHAR(500),
    ADD COLUMN photo_alt           VARCHAR(200) NOT NULL DEFAULT '',
    ADD COLUMN sound_enabled       BOOLEAN NOT NULL DEFAULT FALSE;
