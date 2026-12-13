# Cloudflare Pages production checklist — v1.2.4

1. Confirm the GitHub production branch and Pages build settings (root directory `.`; no build command; output directory `.` for this static project).
2. Upload the v1.2.4 source to the existing feature branch and wait for GitHub Quality Checks.
3. Create a preview deployment and test `/`, `/tools/`, `/measurement-tools/`, all 21 calculator routes, `/robots.txt`, `/sitemap.xml`, `/ads.txt`, `/privacy-policy/`, `/terms/` and `/contact/`.
4. Check response headers on representative pages: CSP, HSTS, X-Content-Type-Options, Referrer-Policy and cache-control.
5. Set Browser Cache TTL to Respect Existing Headers, or use a specific `/sw.js` rule that respects `Cache-Control: no-store`. Purge `/sw.js` after deployment.
6. Verify `/ads.txt` returns HTTP 200 and the expected plain-text publisher line.
7. Check redirects for retired aliases and confirm final destinations return 200.
8. Confirm no JavaScript errors in the browser console and test keyboard operation on pentathlon checkboxes and all calculator fields.
9. Merge the feature branch only after preview QA.
10. Run the manually triggered Production Readiness workflow against `https://wordtopdf.fun`.
11. Check Google Search Console sitemap processing and URL Inspection after production deployment. Google indexing is decided by Google and is not guaranteed by sitemap submission.
12. Keep AdSense disabled until the separate AdSense readiness checklist is completed.
