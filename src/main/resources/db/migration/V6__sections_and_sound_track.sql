-- Admin can show or hide home-page sections, and upload a background sound track.
ALTER TABLE site_settings
    ADD COLUMN show_stack       BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN show_works       BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN show_experience  BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN show_contracts   BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN show_links       BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN show_photo       BOOLEAN NOT NULL DEFAULT TRUE,
    ADD COLUMN sound_cloudinary_id VARCHAR(200),
    ADD COLUMN sound_url        VARCHAR(500);
