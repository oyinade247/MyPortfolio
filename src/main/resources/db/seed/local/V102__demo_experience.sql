-- DEMO DATA for local development only. Edit or delete these in the admin.

INSERT INTO experiences (kind, organization, role, location, starts_on, ends_on, summary, stack, sort_order) VALUES
  ('EMPLOYMENT', 'Demo Co. (ATS Services)', 'Backend Engineer', 'Lagos, NG', '2024-03-01', NULL,
   'Demo entry. Owns payment and ledger services, and mentors two junior engineers.', '["Java", "Spring Boot", "PostgreSQL", "Kafka"]'::jsonb, 1),
  ('EMPLOYMENT', 'Demo Labs', 'Software Engineer', 'Remote', '2022-01-10', '2024-02-15',
   'Demo entry. Built internal tooling and the first version of the reporting API.', '["Java", "React", "TypeScript"]'::jsonb, 2),
  ('CONTRACT', 'Demo Client: Fintech Startup', 'Contract Backend Developer', 'Remote', '2025-02-01', '2025-06-30',
   'Demo entry. Delivered a settlement API and its test suite in four months.', '["Spring Boot", "Testcontainers", "Redis"]'::jsonb, 1),
  ('CONTRACT', 'Demo Client: Retail', 'Frontend Contractor', 'Remote', '2023-05-01', '2023-08-31',
   'Demo entry. Rebuilt a checkout flow in React with accessibility fixes throughout.', '["React", "TypeScript", "Vite"]'::jsonb, 2);

INSERT INTO site_links (label, url, sort_order) VALUES
  ('Blog (demo)', 'https://example.com/blog', 1),
  ('Resume site (demo)', 'https://example.com/resume', 2);

UPDATE site_settings
SET photo_url = 'https://placehold.co/800x1000/1a1a1a/f2f2f2/png?text=Photo',
    photo_alt = 'Demo portrait placeholder'
WHERE id = 1;
