-- DEMO DATA for local development only. Delete these in the admin whenever you like.
-- Titles and summaries start with "Demo" so they are easy to spot and remove.

INSERT INTO projects (id, slug, title, summary, status, sort_order, featured, hero_mode, default_lens, started_on, completed_on, version) VALUES
  ('44444444-4444-4444-4444-444444444441', 'demo-payments-reconciliation', 'Demo: Payments Reconciliation',
   'Demo project. Matches bank statements to ledger entries in near real time.', 'PUBLISHED', 3, TRUE, 'AUTO', 'EXECUTIVE', '2024-06-03', '2024-12-15', 0),
  ('44444444-4444-4444-4444-444444444442', 'demo-edge-cache-gateway', 'Demo: Edge Cache Gateway',
   'Demo project. A cache layer in front of a catalogue API, with tag-based purges.', 'PUBLISHED', 4, FALSE, 'AUTO', 'ARCHITECT', '2024-02-12', NULL, 0),
  ('44444444-4444-4444-4444-444444444443', 'demo-design-token-pipeline', 'Demo: Design Token Pipeline',
   'Demo project. Turns design tokens into themed CSS, Android and iOS packages on every commit.', 'PUBLISHED', 5, FALSE, 'TOPOLOGY', 'EXECUTIVE', '2025-07-01', NULL, 0);

INSERT INTO project_tags (project_id, tag_id) VALUES
  ('44444444-4444-4444-4444-444444444441', 'a0000000-0000-0000-0000-000000000001'),
  ('44444444-4444-4444-4444-444444444441', 'a0000000-0000-0000-0000-000000000002'),
  ('44444444-4444-4444-4444-444444444441', 'a0000000-0000-0000-0000-000000000004'),
  ('44444444-4444-4444-4444-444444444442', 'a0000000-0000-0000-0000-000000000002'),
  ('44444444-4444-4444-4444-444444444442', 'a0000000-0000-0000-0000-000000000004'),
  ('44444444-4444-4444-4444-444444444443', 'a0000000-0000-0000-0000-000000000005'),
  ('44444444-4444-4444-4444-444444444443', 'a0000000-0000-0000-0000-000000000003');

INSERT INTO project_content (project_id, executive, architect) VALUES
  ('44444444-4444-4444-4444-444444444441',
   '{"headline":"Finance teams close the month in hours, not days","businessImpact":["Unmatched payments down 92 percent in the first quarter","Month-end close shortened from four days to one"],"metrics":[{"label":"Match rate","value":"99.2%"},{"label":"Latency","value":"< 2 min"}],"markdown":"Demo content. Bank files arrive every 15 minutes and are matched against ledger entries with a scoring model and clear rules."}'::jsonb,
   '{"markdown":"Demo content. Matching runs as a streaming job. Unmatched items go to a review queue with a full audit trail.","adrs":[{"id":"ADR-007","title":"Rules first, model second","status":"accepted","context":"Auditors need explainable matches.","decision":"Deterministic rules run first. A scoring model handles what remains.","consequences":"Every match has a reason code."}],"schemaHighlights":[{"table":"statement_lines","note":"Append only, partitioned by value date"}],"concurrency":"Each bank account has a single partition key, so matching never races itself.","caching":"Rule sets are cached per tenant and invalidated on publish."}'::jsonb),
  ('44444444-4444-4444-4444-444444444442',
   '{"headline":"Catalogue reads at the edge","businessImpact":["Origin load down by 70 percent at peak"],"metrics":[{"label":"Cache hit","value":"94%"}],"markdown":"Demo content. Product pages stay fast even during launches."}'::jsonb,
   '{"markdown":"Demo content. The gateway caches responses by surrogate key. Writes publish a purge event that clears only the affected keys.","adrs":[{"id":"ADR-002","title":"Surrogate keys over TTL only","status":"accepted","context":"TTL alone serves stale prices for minutes.","decision":"Tag responses by product and purge on change.","consequences":"Purge events must be idempotent."}],"schemaHighlights":[],"concurrency":"Purges are coalesced per key within a 200 ms window.","caching":"Stale-while-revalidate for 30 seconds on catalogue pages.","payloadExamples":[{"title":"Cached response","method":"GET","path":"/v1/products/42","request":{"headers":{"Accept":"application/json"}},"response":{"id":42,"name":"Demo kettle","price":4999,"cache":{"status":"HIT","ageSeconds":12}}}]}'::jsonb),
  ('44444444-4444-4444-4444-444444444443',
   '{"headline":"One source of truth for every screen","businessImpact":["Design and engineering share one token file"],"markdown":"Demo content. Tokens are edited in one place and built for web, Android and iOS."}'::jsonb,
   '{"markdown":"Demo content. A build step validates tokens, then emits platform packages. CI blocks any change that breaks contrast rules.","adrs":[],"schemaHighlights":[],"concurrency":"","caching":""}'::jsonb);

INSERT INTO project_topology (project_id, graph) VALUES
  ('44444444-4444-4444-4444-444444444441',
   '{"schemaVersion":1,"nodes":[{"id":"bank","type":"external","label":"Bank files","position":{"x":0,"y":60},"data":{"tech":[],"description":"SFTP drops every 15 minutes.","link":null}},{"id":"ingest","type":"service","label":"Ingest","position":{"x":280,"y":60},"data":{"tech":["Java"],"description":"Parses and validates statements.","link":null}},{"id":"match","type":"service","label":"Matcher","position":{"x":560,"y":0},"data":{"tech":["Spring Boot"],"description":"Rules first, then a scoring model.","link":null}},{"id":"db","type":"db","label":"PostgreSQL","position":{"x":840,"y":60},"data":{"tech":["PostgreSQL"],"description":"Ledger and match history.","link":null}},{"id":"review","type":"client","label":"Review queue","position":{"x":560,"y":140},"data":{"tech":["React"],"description":"Analysts resolve unmatched items.","link":null}}],"edges":[{"id":"e1","source":"bank","target":"ingest","label":"sftp","protocol":"HTTP"},{"id":"e2","source":"ingest","target":"match","label":"events","protocol":"AMQP"},{"id":"e3","source":"match","target":"db","label":"writes","protocol":"SQL"},{"id":"e4","source":"match","target":"review","label":"unmatched","protocol":"WS"}]}'::jsonb),
  ('44444444-4444-4444-4444-444444444442',
   '{"schemaVersion":1,"nodes":[{"id":"client","type":"client","label":"Shoppers","position":{"x":0,"y":80},"data":{"tech":[],"description":"Browsers and apps.","link":null}},{"id":"edge","type":"service","label":"Cache gateway","position":{"x":300,"y":80},"data":{"tech":["Spring Boot"],"description":"Surrogate key cache.","link":null}},{"id":"cache","type":"cache","label":"Cache","position":{"x":600,"y":0},"data":{"tech":[],"description":"Hot responses.","link":null}},{"id":"origin","type":"service","label":"Catalogue API","position":{"x":600,"y":160},"data":{"tech":["Java"],"description":"Source of truth.","link":null}}],"edges":[{"id":"e1","source":"client","target":"edge","label":"GET","protocol":"HTTP"},{"id":"e2","source":"edge","target":"cache","label":"lookup","protocol":"gRPC"},{"id":"e3","source":"edge","target":"origin","label":"miss","protocol":"HTTP"}]}'::jsonb),
  ('44444444-4444-4444-4444-444444444443',
   '{"schemaVersion":1,"nodes":[{"id":"figma","type":"external","label":"Design tool","position":{"x":0,"y":60},"data":{"tech":[],"description":"Exports tokens as JSON.","link":null}},{"id":"repo","type":"service","label":"Token repo","position":{"x":260,"y":60},"data":{"tech":["Git"],"description":"Single source of truth.","link":null}},{"id":"build","type":"service","label":"Build","position":{"x":520,"y":60},"data":{"tech":["Node"],"description":"Validates and emits packages.","link":null}},{"id":"web","type":"client","label":"Web CSS","position":{"x":800,"y":0},"data":{"tech":["CSS"],"description":"","link":null}},{"id":"android","type":"client","label":"Android","position":{"x":800,"y":60},"data":{"tech":["Kotlin"],"description":"","link":null}},{"id":"ios","type":"client","label":"iOS","position":{"x":800,"y":120},"data":{"tech":["Swift"],"description":"","link":null}}],"edges":[{"id":"e1","source":"figma","target":"repo","label":"push","protocol":"HTTP"},{"id":"e2","source":"repo","target":"build","label":"ci","protocol":"HTTP"},{"id":"e3","source":"build","target":"web","label":"css","protocol":null},{"id":"e4","source":"build","target":"android","label":"aar","protocol":null},{"id":"e5","source":"build","target":"ios","label":"swiftpm","protocol":null}]}'::jsonb);

INSERT INTO images (id, cloudinary_id, secure_url, width, height, bytes, format, alt_text) VALUES
  ('b0000000-0000-0000-0000-000000000002', 'portfolio/demo-payments', 'https://placehold.co/1600x1000/111111/F2F2F2/png?text=Payments+Demo', 1600, 1000, 52000, 'png', 'Demo cover: payments reconciliation dashboard'),
  ('b0000000-0000-0000-0000-000000000003', 'portfolio/demo-cache', 'https://placehold.co/1600x1000/1a1a1a/F2F2F2/png?text=Cache+Gateway+Demo', 1600, 1000, 52000, 'png', 'Demo cover: cache gateway metrics');

INSERT INTO project_images (project_id, image_id, role, sort_order) VALUES
  ('44444444-4444-4444-4444-444444444441', 'b0000000-0000-0000-0000-000000000002', 'COVER', 0),
  ('44444444-4444-4444-4444-444444444442', 'b0000000-0000-0000-0000-000000000003', 'COVER', 0);

INSERT INTO project_links (project_id, kind, label, url, sort_order) VALUES
  ('44444444-4444-4444-4444-444444444441', 'LIVE_DEMO', 'Live demo', 'https://example.com/demo-payments', 0),
  ('44444444-4444-4444-4444-444444444441', 'GITHUB', 'Source', 'https://github.com/example/demo-payments', 1),
  ('44444444-4444-4444-4444-444444444443', 'DOCS', 'Token spec', 'https://example.com/demo-tokens', 0);
