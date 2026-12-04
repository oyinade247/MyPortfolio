CREATE TABLE projects (
    id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    slug          VARCHAR(120) NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
    title         VARCHAR(200) NOT NULL,
    summary       VARCHAR(400) NOT NULL,
    status        VARCHAR(12)  NOT NULL DEFAULT 'DRAFT' CHECK (status IN ('DRAFT', 'PUBLISHED')),
    sort_order    INTEGER      NOT NULL DEFAULT 0,
    featured      BOOLEAN      NOT NULL DEFAULT FALSE,
    hero_mode     VARCHAR(12)  NOT NULL DEFAULT 'AUTO' CHECK (hero_mode IN ('AUTO', 'SCREENSHOT', 'TOPOLOGY')),
    default_lens  VARCHAR(12)  NOT NULL DEFAULT 'EXECUTIVE' CHECK (default_lens IN ('EXECUTIVE', 'ARCHITECT')),
    started_on    DATE,
    completed_on  DATE,
    version       INTEGER      NOT NULL DEFAULT 0,
    created_at    TIMESTAMPTZ  NOT NULL DEFAULT now(),
    updated_at    TIMESTAMPTZ  NOT NULL DEFAULT now()
);
CREATE INDEX idx_projects_public ON projects (sort_order) WHERE status = 'PUBLISHED';

CREATE TABLE project_content (
    project_id  UUID PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,
    executive   JSONB NOT NULL DEFAULT '{}'::jsonb,
    architect   JSONB NOT NULL DEFAULT '{}'::jsonb,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE project_topology (
    project_id  UUID PRIMARY KEY REFERENCES projects(id) ON DELETE CASCADE,
    graph       JSONB NOT NULL DEFAULT '{"schemaVersion":1,"nodes":[],"edges":[]}'::jsonb,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE tags (
    id    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name  VARCHAR(60) NOT NULL,
    slug  VARCHAR(60) NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$')
);

CREATE TABLE project_tags (
    project_id  UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    tag_id      UUID NOT NULL REFERENCES tags(id) ON DELETE CASCADE,
    PRIMARY KEY (project_id, tag_id)
);
CREATE INDEX idx_project_tags_tag ON project_tags (tag_id);

CREATE TABLE project_links (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    project_id  UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    kind        VARCHAR(20)  NOT NULL CHECK (kind IN ('LIVE_DEMO', 'GITHUB', 'DOCS', 'OTHER')),
    label       VARCHAR(80),
    url         VARCHAR(500) NOT NULL CHECK (url ~ '^https://'),
    sort_order  INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE images (
    id             UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    cloudinary_id  VARCHAR(200) NOT NULL UNIQUE,
    secure_url     VARCHAR(500) NOT NULL,
    width          INTEGER NOT NULL,
    height         INTEGER NOT NULL,
    bytes          BIGINT  NOT NULL,
    format         VARCHAR(10) NOT NULL,
    alt_text       VARCHAR(300) NOT NULL DEFAULT '',
    created_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE project_images (
    project_id  UUID NOT NULL REFERENCES projects(id) ON DELETE CASCADE,
    image_id    UUID NOT NULL REFERENCES images(id) ON DELETE RESTRICT,
    role        VARCHAR(10) NOT NULL CHECK (role IN ('COVER', 'GALLERY')),
    sort_order  INTEGER NOT NULL DEFAULT 0,
    PRIMARY KEY (project_id, image_id)
);
CREATE UNIQUE INDEX uq_project_cover ON project_images (project_id) WHERE role = 'COVER';
