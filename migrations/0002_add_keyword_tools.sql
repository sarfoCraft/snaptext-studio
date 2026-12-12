-- Add the two new keyword-driven tools to the existing ratings allowlist.
-- Apply once to the Cloudflare D1 database after deploying the new source.
INSERT OR IGNORE INTO tool_slugs (slug) VALUES
  ('pdf-to-csv'),
  ('qfx-to-pdf');
