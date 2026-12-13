-- Add the 21 sports and measurement calculator pages to the existing anonymous ratings allowlist.
-- Apply once to the existing Cloudflare D1 database after deploying v1.2.4.
INSERT OR IGNORE INTO tool_slugs (slug) VALUES
  ('pentathlon-score-calculator'),
  ('pentathlon-calculator'),
  ('pentathlon-points-calculator'),
  ('100m-wind-conversion'),
  ('track-wind-calculator'),
  ('mens-d1-800m-time'),
  ('kg-to-lbs'),
  ('inches-to-mm'),
  ('inch-to-cm'),
  ('inches-to-mm-chart'),
  ('inches-to-cm-chart'),
  ('fluid-oz-to-ml'),
  ('metric-mass-converter'),
  ('mass-to-volume-calculator'),
  ('acres-to-square-feet'),
  ('cm-a-pulgadas'),
  ('galones-a-litros'),
  ('libras-a-kilos'),
  ('pounds-a-kilograms-ar'),
  ('kilograms-to-pounds-he'),
  ('ounces-to-pounds-zh');
