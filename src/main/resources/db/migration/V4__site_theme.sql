-- Admin-controlled display settings. NULL colours mean "use the design default".
ALTER TABLE site_settings
    ADD COLUMN headline_scale NUMERIC(3, 2) NOT NULL DEFAULT 1.00 CHECK (headline_scale BETWEEN 0.60 AND 1.40),
    ADD COLUMN body_px        INTEGER NOT NULL DEFAULT 16 CHECK (body_px BETWEEN 13 AND 20),
    ADD COLUMN color_canvas   VARCHAR(7) CHECK (color_canvas ~ '^#[0-9A-Fa-f]{6}$'),
    ADD COLUMN color_text     VARCHAR(7) CHECK (color_text ~ '^#[0-9A-Fa-f]{6}$'),
    ADD COLUMN color_meta     VARCHAR(7) CHECK (color_meta ~ '^#[0-9A-Fa-f]{6}$'),
    ADD COLUMN color_accent   VARCHAR(7) CHECK (color_accent ~ '^#[0-9A-Fa-f]{6}$');
