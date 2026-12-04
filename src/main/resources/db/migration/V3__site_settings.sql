-- Site-wide text that the admin can edit. One row only.
CREATE TABLE site_settings (
    id             INTEGER PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    heading_line1  VARCHAR(120) NOT NULL,
    heading_line2  VARCHAR(120) NOT NULL,
    availability   VARCHAR(120) NOT NULL,
    profile_name   VARCHAR(120) NOT NULL,
    headline       VARCHAR(240) NOT NULL,
    github_url     VARCHAR(300),
    linkedin_url   VARCHAR(300),
    updated_at     TIMESTAMPTZ NOT NULL DEFAULT now()
);

INSERT INTO site_settings (id, heading_line1, heading_line2, availability, profile_name, headline)
VALUES (1, 'Backend engineering,', 'Java and React.', 'Available for backend roles',
        'Favour Oyinade Adedokun', 'Backend engineer building with Java and React');
