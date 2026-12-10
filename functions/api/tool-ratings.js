const JSON_HEADERS = {
  "content-type": "application/json; charset=utf-8",
  "cache-control": "no-store, max-age=0",
  "x-content-type-options": "nosniff",
  "x-robots-tag": "noindex, nofollow",
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), { status, headers: JSON_HEADERS });
}

function validSlug(value) {
  return typeof value === "string" && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(value) && value.length <= 80;
}

function validVisitorId(value) {
  return typeof value === "string" && /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

async function hashVisitorId(visitorId, secret) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(visitorId));
  return Array.from(new Uint8Array(signature), (byte) => byte.toString(16).padStart(2, "0")).join("");
}

async function configured(env) {
  if (!env.DB || typeof env.DB.prepare !== "function" || !env.RATING_HASH_SECRET || env.RATING_HASH_SECRET.length < 32) {
    return false;
  }
  return true;
}

async function knownTool(env, slug) {
  const row = await env.DB.prepare("SELECT slug FROM tool_slugs WHERE slug = ?1 LIMIT 1").bind(slug).first();
  return Boolean(row);
}

async function ratingSummary(env, slug, visitorHash = null) {
  const stats = await env.DB.prepare(
    "SELECT COUNT(*) AS rating_count, AVG(rating) AS average_rating FROM tool_ratings WHERE tool_slug = ?1",
  ).bind(slug).first();
  let userRating = null;
  if (visitorHash) {
    const own = await env.DB.prepare(
      "SELECT rating FROM tool_ratings WHERE tool_slug = ?1 AND visitor_hash = ?2 LIMIT 1",
    ).bind(slug, visitorHash).first();
    if (own) userRating = Number(own.rating);
  }
  const count = Number(stats?.rating_count || 0);
  const average = count ? Math.round(Number(stats.average_rating) * 10) / 10 : null;
  return { slug, count, average, userRating };
}

export async function onRequestGet({ request, env }) {
  try {
    if (!(await configured(env))) return json({ error: "Ratings are not configured yet." }, 503);
    const url = new URL(request.url);
    const slug = url.searchParams.get("slug");
    const visitorId = request.headers.get("x-wtd-visitor-id");
    if (!validSlug(slug)) return json({ error: "Invalid tool." }, 400);
    if (!(await knownTool(env, slug))) return json({ error: "Unknown tool." }, 404);
    const visitorHash = validVisitorId(visitorId) ? await hashVisitorId(visitorId, env.RATING_HASH_SECRET) : null;
    return json(await ratingSummary(env, slug, visitorHash));
  } catch (error) {
    return json({ error: "Unable to load ratings right now." }, 500);
  }
}

export async function onRequestPost({ request, env }) {
  try {
    if (!(await configured(env))) return json({ error: "Ratings are not configured yet." }, 503);
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > 2048) return json({ error: "Request is too large." }, 413);
    const contentType = request.headers.get("content-type") || "";
    if (!contentType.toLowerCase().includes("application/json")) return json({ error: "JSON is required." }, 415);
    const rawBody = await request.text();
    if (rawBody.length > 2048) return json({ error: "Request is too large." }, 413);
    let body;
    try { body = JSON.parse(rawBody); } catch { return json({ error: "Invalid JSON." }, 400); }
    const slug = body?.slug;
    const rating = Number(body?.rating);
    const visitorId = body?.visitorId;
    if (!validSlug(slug)) return json({ error: "Invalid tool." }, 400);
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) return json({ error: "Choose a rating from 1 to 5." }, 400);
    if (!validVisitorId(visitorId)) return json({ error: "Invalid anonymous visitor ID." }, 400);
    if (!(await knownTool(env, slug))) return json({ error: "Unknown tool." }, 404);
    const visitorHash = await hashVisitorId(visitorId, env.RATING_HASH_SECRET);
    await env.DB.prepare(
      `INSERT INTO tool_ratings (tool_slug, visitor_hash, rating)
       VALUES (?1, ?2, ?3)
       ON CONFLICT(tool_slug, visitor_hash) DO UPDATE SET
         rating = excluded.rating,
         updated_at = strftime('%Y-%m-%dT%H:%M:%fZ','now')`,
    ).bind(slug, visitorHash, rating).run();
    return json(await ratingSummary(env, slug, visitorHash));
  } catch (error) {
    return json({ error: "Unable to save your rating right now." }, 500);
  }
}
