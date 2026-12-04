-- Local development seed data. Loaded only with the "local" profile.

INSERT INTO tags (id, name, slug) VALUES
  ('a0000000-0000-0000-0000-000000000001', 'Java', 'java'),
  ('a0000000-0000-0000-0000-000000000002', 'Spring Boot', 'spring-boot'),
  ('a0000000-0000-0000-0000-000000000003', 'React', 'react'),
  ('a0000000-0000-0000-0000-000000000004', 'PostgreSQL', 'postgresql'),
  ('a0000000-0000-0000-0000-000000000005', 'TypeScript', 'typescript');

INSERT INTO projects (id, slug, title, summary, status, sort_order, featured, hero_mode, default_lens, started_on, completed_on, version) VALUES
  ('11111111-1111-1111-1111-111111111111', 'order-ledger', 'Order Ledger Service',
   'Idempotent order ingestion with an outbox, sized for 3k requests per second.',
   'PUBLISHED', 1, TRUE, 'AUTO', 'EXECUTIVE', '2025-01-06', '2025-09-30', 0),
  ('22222222-2222-2222-2222-222222222222', 'realtime-ops-console', 'Realtime Ops Console',
   'Operations dashboard fed by a WebSocket gateway. No screenshots yet, so the topology leads.',
   'PUBLISHED', 2, FALSE, 'AUTO', 'ARCHITECT', '2025-04-01', NULL, 0),
  ('33333333-3333-3333-3333-333333333333', 'draft-experiment', 'Draft Experiment',
   'Not published. Only visible in the admin.',
   'DRAFT', 3, FALSE, 'AUTO', 'EXECUTIVE', NULL, NULL, 0);

INSERT INTO project_tags (project_id, tag_id) VALUES
  ('11111111-1111-1111-1111-111111111111', 'a0000000-0000-0000-0000-000000000001'),
  ('11111111-1111-1111-1111-111111111111', 'a0000000-0000-0000-0000-000000000002'),
  ('11111111-1111-1111-1111-111111111111', 'a0000000-0000-0000-0000-000000000004'),
  ('22222222-2222-2222-2222-222222222222', 'a0000000-0000-0000-0000-000000000003'),
  ('22222222-2222-2222-2222-222222222222', 'a0000000-0000-0000-0000-000000000005'),
  ('33333333-3333-3333-3333-333333333333', 'a0000000-0000-0000-0000-000000000003');

INSERT INTO project_content (project_id, executive, architect) VALUES
  ('11111111-1111-1111-1111-111111111111',
   '{"headline":"Orders never get lost or double-counted","businessImpact":["Zero duplicate charges during a retry storm in load testing","Settlement reconciliation dropped from hours to minutes"],"metrics":[{"label":"Throughput","value":"3k TPS"},{"label":"Uptime","value":"99.95%"}],"markdown":"Clients retry freely. The service accepts each order exactly once, so downstream billing stays correct under retries."}'::jsonb,
   '{"markdown":"Writes go to an orders table and an outbox table in one transaction. A relay publishes outbox rows to the broker, which removes the dual-write problem.","adrs":[{"id":"ADR-003","title":"Outbox over dual-write","status":"accepted","context":"Writing to the database and the broker separately can lose or duplicate events.","decision":"Write the event to an outbox table in the same transaction, then relay it.","consequences":"Events arrive at least once, so consumers must be idempotent."}],"schemaHighlights":[{"table":"orders","note":"Partitioned by month on created_at"},{"table":"outbox","note":"Polled in batches of 500 by the relay"}],"concurrency":"Idempotency keys are unique per tenant. Conflicting inserts return the stored result.","caching":"Order status reads are cached for 2 seconds. Writes never read from the cache."}'::jsonb),
  ('22222222-2222-2222-2222-222222222222',
   '{"headline":"Live operations at a glance","businessImpact":["Incidents are spotted in seconds instead of at the next poll"],"metrics":[{"label":"Latency","value":"< 300 ms"}],"markdown":"Operators see live queue depth and service health without refreshing."}'::jsonb,
   '{"markdown":"A WebSocket gateway fans out events from Kafka to browsers. Each client subscribes to topics, and the gateway enforces per-topic authorization.","adrs":[{"id":"ADR-001","title":"Gateway fan-out over per-client consumers","status":"accepted","context":"Per-client consumers do not scale past a few hundred dashboards.","decision":"One consumer group feeds an in-memory router with topic subscriptions.","consequences":"A slow client must not block others, so each socket has a bounded send buffer."}],"schemaHighlights":[],"concurrency":"One writer per socket. Subscriptions are guarded by a read-write lock.","caching":"Last known state per topic is kept in memory for instant replay on subscribe."}'::jsonb);

INSERT INTO project_topology (project_id, graph) VALUES
  ('11111111-1111-1111-1111-111111111111',
   '{"schemaVersion":1,"nodes":[{"id":"api","type":"service","label":"Orders API","position":{"x":0,"y":0},"data":{"tech":["Spring Boot"],"description":"Accepts orders, enforces idempotency keys.","link":null}},{"id":"db","type":"db","label":"PostgreSQL","position":{"x":320,"y":0},"data":{"tech":["PostgreSQL"],"description":"Orders and outbox in one transaction.","link":null}},{"id":"relay","type":"service","label":"Outbox relay","position":{"x":320,"y":160},"data":{"tech":["Java"],"description":"Polls the outbox and publishes events.","link":null}},{"id":"broker","type":"queue","label":"Event broker","position":{"x":640,"y":160},"data":{"tech":[],"description":"Downstream consumers subscribe here.","link":null}}],"edges":[{"id":"e1","source":"api","target":"db","label":"writes","protocol":"SQL"},{"id":"e2","source":"relay","target":"db","label":"polls","protocol":"SQL"},{"id":"e3","source":"relay","target":"broker","label":"publishes","protocol":"AMQP"}]}'::jsonb),
  ('22222222-2222-2222-2222-222222222222',
   '{"schemaVersion":1,"nodes":[{"id":"ops","type":"client","label":"Ops dashboard","position":{"x":0,"y":80},"data":{"tech":["React"],"description":"Browser client.","link":null}},{"id":"gw","type":"service","label":"WS gateway","position":{"x":300,"y":80},"data":{"tech":["Spring Boot"],"description":"Fan-out with topic authorization.","link":null}},{"id":"kafka","type":"queue","label":"Kafka","position":{"x":600,"y":80},"data":{"tech":[],"description":"Source of operational events.","link":null}}],"edges":[{"id":"e1","source":"ops","target":"gw","label":"subscribe","protocol":"WS"},{"id":"e2","source":"kafka","target":"gw","label":"consume","protocol":"gRPC"}]}'::jsonb),
  ('33333333-3333-3333-3333-333333333333', '{"schemaVersion":1,"nodes":[],"edges":[]}'::jsonb);

INSERT INTO project_links (project_id, kind, label, url, sort_order) VALUES
  ('11111111-1111-1111-1111-111111111111', 'GITHUB', 'Source', 'https://github.com/example/order-ledger', 0),
  ('22222222-2222-2222-2222-222222222222', 'GITHUB', 'Source', 'https://github.com/example/ops-console', 0);

INSERT INTO images (id, cloudinary_id, secure_url, width, height, bytes, format, alt_text) VALUES
  ('b0000000-0000-0000-0000-000000000001', 'portfolio/seed-order-ledger',
   'https://placehold.co/1600x900/0A0A0A/F2F2F2/png?text=Order+Ledger',
   1600, 900, 48000, 'png', 'Placeholder cover for the Order Ledger service');

INSERT INTO project_images (project_id, image_id, role, sort_order) VALUES
  ('11111111-1111-1111-1111-111111111111', 'b0000000-0000-0000-0000-000000000001', 'COVER', 0);
