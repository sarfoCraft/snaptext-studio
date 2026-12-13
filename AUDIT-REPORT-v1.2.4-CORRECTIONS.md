# WordToPDF v1.2.4 correction report

## Completed in source
- Fixed empty numeric input validation in all measurement calculator types.
- Removed duplicate 18-inch row from both inch chart renderers.
- Rebuilt pentathlon event fields without nested labels and added explicit label associations.
- Escaped user-entered pentathlon performance text before HTML insertion.
- Added all 21 measurement calculators to the home search catalogue and workflow coverage matrix.
- Added a 21-page browser regression test to both GitHub Actions workflows.
- Updated homepage, About, Terms and Privacy wording for the wider product scope.
- Kept AdSense and display advertising disabled; documented account-side CMP and approval requirements.
- Added social preview image for the measurement tools hub.
- Updated version markers and cache-busting references to v1.2.4.
- Updated sitemap lastmod for the pages changed in this release.

## Explicitly not completed (requires account/production access)
- GitHub branch upload, pull-request creation and merge.
- Cloudflare Pages preview or production deployment, cache settings, WAF rules and live header tests.
- Google Search Console indexing and manual-action checks.
- AdSense site approval, Policy Center review, live ads.txt verification and CMP configuration in the publisher account.
- Real business/legal entity details have not been invented or added.

## Validation to run
- `node --check assets/js/measurement-tools.js`
- `python tests/measurement-tools-regression.py`
- `python tests/release-static-audit.py .`
- Full GitHub Actions quality workflow.
