# WordToPDF.fun — v1.2.2

Static website source for WordToPDF.fun. The site is deployed from the repository root to Cloudflare Pages.

## Deploy

- Upload/extract the complete repository into the GitHub repository root.
- Keep the Cloudflare Pages build output directory set to `.` (repository root).
- No build command is required for this static build.
- Deploy the commit, then wait for Cloudflare Pages to finish publishing.

## Production-readiness checks

After deployment, open **GitHub Actions → WordToPDF Production Readiness → Run workflow** and enter the deployed URL (default: `https://wordtopdf.fun`). The workflow checks Cloudflare headers, the hash-based CSP and immutable hashed-asset cache policy, all 217 tool-page initializations, real invoice draft persistence after browser reload, PDF.js 6.5.438 and Mammoth 1.13.1 real fixture conversions, and PageSpeed Insights metrics.

For more details, see:

- [v1.2.2 release notes](RELEASE-NOTES-v1.2.2.md)
- [v1.2.2 local audit report](AUDIT-REPORT-v1.2.2.md)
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

