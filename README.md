# WordToPDF.fun — v1.2.3

Static website source for WordToPDF.fun. The site is deployed from the repository root to Cloudflare Pages.

## Deploy

- Upload/extract the complete repository into the GitHub repository root.
- Keep the Cloudflare Pages build output directory set to `.` (repository root).
- No build command is required for this static build.
- Deploy the commit, then wait for Cloudflare Pages to finish publishing.

## Production-readiness checks

After deployment, open **GitHub Actions → WordToPDF Production Readiness → Run workflow** and enter the deployed URL (default: `https://wordtopdf.fun`). The workflow checks Cloudflare headers, strict CSP, service-worker caching, live robots.txt and sitemap integrity, canonical/indexability of all 217 tool pages, real invoice draft persistence after browser reload, PDF.js 6.5.438 and Mammoth 1.13.1 fixture conversions, and PageSpeed Insights metrics. PageSpeed rate-limit responses are recorded as warnings. Tool-function smoke results are reported separately from global CSP violations, with per-route failure reasons. The separate Quality Checks workflow runs source-level checks on pushes and pull requests.

For more details, see:

- [v1.2.3 release notes](RELEASE-NOTES-v1.2.3.md)
- [v1.2.3 local audit report](AUDIT-REPORT-v1.2.3.md)
- [Third-party notices](THIRD-PARTY-NOTICES.md)
- [Dependency inventory](dependency-versions.json)
- [Project rights notice](LICENSE)
- [Test instructions](tests/README.md)
- [Dependency versions](dependency-versions.json)

**Important:** The 217-page test verifies page initialization and UI presence, not full conversion output for every individual tool. See `tests/workflow-coverage.csv` for the remaining tool-specific output assertions. Do not treat the release as production-approved until the live workflow passes and tool-specific output assertions are completed for each tool.


## Run the local test suite

Install the pinned Python dependencies, then run the core regression and representative browser checks:

```bash
python -m pip install -r tests/requirements.txt
node tests/engine-regression.cjs .
python tests/tool-page-smoke.py . 0 3
python tests/tool-page-smoke.py . 1 3
python tests/tool-page-smoke.py . 2 3
python tests/representative-tool-regression.py .
python tests/sanitizer-test.py
python tests/tool-ratings-widget-test.py .
node tests/ratings-api-test.mjs
python tests/csp-and-dependency-test.py
python tests/release-static-audit.py .
```

The three-shard tool-page smoke test is run as three commands in GitHub Actions. These checks do not mean all 217 tools have individual output fixtures; see `tests/workflow-coverage.csv`.

## Cloudflare production settings to verify

### Service-worker browser cache

The repository now sends `Cache-Control: no-store, max-age=0, must-revalidate` for `/sw.js`. The previous live response was `Cache-Control: max-age=14400` (four hours), which is consistent with Cloudflare's default Browser Cache TTL. In the Cloudflare dashboard, open **Caching → Configuration → Browser Cache TTL** and select **Respect Existing Headers**. If a Cache Rule explicitly overrides browser TTL, add a more specific exception for `/sw.js` or change that rule to respect the origin. After deployment, purge the `/sw.js` URL and verify its response header. Purging clears Cloudflare edge cache, not files already cached in visitors’ browsers; a visitor who received the old four-hour TTL may keep that copy until it expires.

### Ratings API rate limit (Free plan)

Add one Cloudflare WAF rate-limiting rule for the ratings endpoint: expression `http.request.uri.path eq "/api/tool-ratings" and not cf.client.bot`, counting characteristic **IP**, threshold **20 requests per 10 seconds**, action **Block** for **10 seconds**. The Free plan includes one rate-limiting rule; its available expression fields are limited, so this rule counts both GET and POST requests to the endpoint. This is intentionally a conservative ceiling for a lightweight rating widget.

The Pages Function also enforces a 2 KB streaming request-body limit, including requests without a `Content-Length` header. Do not expose `RATING_HASH_SECRET` in source control.

### Cloudflare Web Analytics and CSP

The strict CSP now permits the Cloudflare Web Analytics beacon host `static.cloudflareinsights.com`. The site's existing `connect-src 'self' https:` allows the beacon to send its metrics to the proxied site's `/cdn-cgi/rum` endpoint. Keep the CSP test enabled; do not solve the warning by adding `unsafe-inline` or `unsafe-eval`.

## Anonymous tool ratings (Cloudflare Pages + D1)

Every canonical tool page now includes a five-star rating widget. Visitors do not need an account. The browser creates a random anonymous ID and the Pages Function stores only an HMAC of that ID, the tool slug, the star rating and timestamps. A visitor can update their rating from the same browser. This is one rating per browser ID, not a guaranteed one-per-human system; clearing browser storage or using another browser can create another anonymous ID.

**The ratings API is not active until the Cloudflare D1 setup below is completed.** The static widget will show an unavailable message until the database and secret are bound.

1. Deploy this repository using **Cloudflare Pages Git integration**. Keep the `functions/` directory at the repository root. A static-only drag-and-drop upload will not deploy the Pages Function.
2. In Cloudflare, create a D1 database named `wordtopdf-ratings` (or another name you prefer).
3. Run the SQL in `migrations/0001_tool_ratings.sql` against that D1 database. It creates the rating tables and seeds the 217 approved tool slugs.
4. In **Workers & Pages → your Pages project → Settings → Functions → D1 database bindings**, add a binding with variable name `DB` and select the database.
5. In the Pages project's environment variables/secrets, add a **secret** named `RATING_HASH_SECRET`. Use a randomly generated value with at least 32 characters. Do not commit this secret to GitHub.
6. Redeploy the Pages project after adding the binding and secret. Then test a rating on a tool page and verify the count changes after refresh.

The API does not collect names, email addresses, written comments or raw IP addresses. Ratings are not displayed as testimonials. Once genuine ratings exist, the widget adds matching `AggregateRating` data to the page's SoftwareApplication/WebApplication JSON-LD. Do not manually add or fabricate rating values.

To review the live totals in the D1 console, run:

```sql
SELECT tool_slug, COUNT(*) AS rating_count, ROUND(AVG(rating), 2) AS average_rating
FROM tool_ratings
GROUP BY tool_slug
ORDER BY rating_count DESC, tool_slug ASC;
```

