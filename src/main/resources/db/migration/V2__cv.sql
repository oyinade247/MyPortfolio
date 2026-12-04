-- One active CV at a time. The single row is enforced by the CHECK on id.
CREATE TABLE cv_document (
    id             INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    cloudinary_id  VARCHAR(200) NOT NULL,
    secure_url     VARCHAR(500) NOT NULL,
    bytes          BIGINT NOT NULL,
    uploaded_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);
