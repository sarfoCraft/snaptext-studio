import { readFile } from 'node:fs/promises';
import { webcrypto } from 'node:crypto';

if (!globalThis.crypto) globalThis.crypto = webcrypto;

const source = await readFile(new URL('../functions/api/tool-ratings.js', import.meta.url), 'utf8');
const api = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const knownTools = new Set(['word-to-pdf', 'pdf-to-word', 'pdf-to-csv', 'qfx-to-pdf', 'pentathlon-score-calculator']);
const rows = new Map();

const DB = {
  prepare(sql) {
    return {
      bind(...args) {
        return {
          async first() {
            if (sql.includes('SELECT slug FROM tool_slugs')) {
              return knownTools.has(args[0]) ? { slug: args[0] } : null;
            }
            if (sql.includes('SELECT COUNT(*) AS rating_count')) {
              const matches = [...rows.values()].filter((row) => row.slug === args[0]);
              return {
                rating_count: matches.length,
                average_rating: matches.length ? matches.reduce((sum, row) => sum + row.rating, 0) / matches.length : null,
              };
            }
            if (sql.includes('SELECT rating FROM tool_ratings')) {
              const row = rows.get(`${args[0]}|${args[1]}`);
              return row ? { rating: row.rating } : null;
            }
            throw new Error(`Unexpected D1 first query: ${sql}`);
          },
          async run() {
            if (sql.includes('INSERT INTO tool_ratings')) {
              rows.set(`${args[0]}|${args[1]}`, { slug: args[0], visitorHash: args[1], rating: args[2] });
              return { success: true };
            }
            throw new Error(`Unexpected D1 run query: ${sql}`);
          },
        };
      },
    };
  },
};

const env = { DB, RATING_HASH_SECRET: 'local-test-secret-value-at-least-32-characters' };
const visitorId = '123e4567-e89b-42d3-a456-426614174000';

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function post(payload, runtime = env) {
  return api.onRequestPost({
    request: new Request('https://wordtopdf.fun/api/tool-ratings', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(payload),
    }),
    env: runtime,
  });
}

let response = await post({ slug: 'pentathlon-score-calculator', rating: 4, visitorId });
let measurementData = await response.json();
assert(response.status === 200 && measurementData.slug === 'pentathlon-score-calculator' && measurementData.count === 1, 'Measurement calculator ratings allowlist test failed.');

response = await post({ slug: 'word-to-pdf', rating: 5, visitorId });
let data = await response.json();
assert(response.status === 200 && data.count === 1 && data.average === 5 && data.userRating === 5, 'Initial anonymous rating POST failed.');
assert(response.headers.get('x-robots-tag') === 'noindex, nofollow', 'API response must be noindex.');
const stored = [...rows.values()][0];
assert(stored.visitorHash !== visitorId && /^[a-f0-9]{64}$/.test(stored.visitorHash), 'Raw visitor ID must not be stored; expected HMAC-SHA-256.');

response = await api.onRequestGet({
  request: new Request('https://wordtopdf.fun/api/tool-ratings?slug=word-to-pdf', { headers: { 'X-WTD-Visitor-ID': visitorId } }),
  env,
});
data = await response.json();
assert(response.status === 200 && data.count === 1 && data.userRating === 5, 'Anonymous rating GET lookup failed.');

response = await post({ slug: 'word-to-pdf', rating: 3, visitorId });
data = await response.json();
assert(response.status === 200 && data.count === 1 && data.average === 3 && data.userRating === 3, 'Existing browser rating did not update in place.');

response = await post({ slug: 'word-to-pdf', rating: 0, visitorId });
assert(response.status === 400, 'Invalid rating value should be rejected.');
response = await post({ slug: 'not-a-real-tool', rating: 5, visitorId });
assert(response.status === 404, 'Unknown tool slug should be rejected.');

const oversizedStream = new ReadableStream({
  start(controller) {
    controller.enqueue(new TextEncoder().encode('x'.repeat(4096)));
    controller.close();
  },
});
response = await api.onRequestPost({
  request: new Request('https://wordtopdf.fun/api/tool-ratings', {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: oversizedStream,
    duplex: 'half',
  }),
  env,
});
assert(response.status === 413, 'Oversized streaming request without Content-Length must be rejected.');
response = await post({ slug: 'word-to-pdf', rating: 5, visitorId }, { DB });
assert(response.status === 503, 'API should stay unavailable without its server-side secret.');

console.log('PASS D1 API: anonymous POST/GET, HMAC-only visitor key, one-record update, input validation, bounded streaming body and noindex response.');
