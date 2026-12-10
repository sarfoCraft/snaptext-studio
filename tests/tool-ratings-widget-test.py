#!/usr/bin/env python3
"""Browser test for the anonymous tool-rating widget using a mocked fetch API."""
from __future__ import annotations
from pathlib import Path
from playwright.sync_api import sync_playwright
import os
import sys

ROOT = Path(sys.argv[1]).resolve() if len(sys.argv) > 1 else Path(__file__).resolve().parents[1]

HTML = '''<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Rating test</title>
<script type="application/ld+json">{"@context":"https://schema.org","@type":["SoftwareApplication","WebApplication"],"name":"Test Tool"}</script>
</head><body><main><section class="tool-rating-card" data-tool-rating data-tool-slug="word-to-pdf" aria-labelledby="tool-rating-title">
<h2 id="tool-rating-title">Rate this tool</h2><p>Was this tool useful?</p><div data-rating-summary aria-live="polite">Loading community rating…</div>
<div role="group" aria-label="Rate this tool">''' + ''.join(
    f'<button type="button" data-rating-value="{n}" aria-label="{n} {"star" if n == 1 else "stars"}" aria-pressed="false">★</button>' for n in range(1, 6)
) + '''</div><p data-rating-message role="status" aria-live="polite">Choose 1 to 5 stars.</p>
<button type="button" data-rating-submit disabled>Submit rating</button></section></main></body></html>'''


def main():
    with sync_playwright() as p:
        launch_args = {'args': ['--no-sandbox', '--disable-dev-shm-usage']}
        if os.environ.get('CHROMIUM_EXECUTABLE'):
            launch_args['executable_path'] = os.environ['CHROMIUM_EXECUTABLE']
        browser = p.chromium.launch(**launch_args)
        page = browser.new_page()
        errors = []
        page.on('pageerror', lambda error: errors.append(str(error)))
        page.set_content(HTML, wait_until='domcontentloaded')
        page.evaluate('''() => {
          const store = new Map();
          Object.defineProperty(window, 'localStorage', { configurable: true, value: {
            getItem: key => store.has(key) ? store.get(key) : null,
            setItem: (key, value) => store.set(key, String(value)),
            removeItem: key => store.delete(key),
            clear: () => store.clear()
          }});
          const saved = new Map();
          window.fetch = async (url, options = {}) => {
            const parsed = new URL(url, 'https://wordtopdf.fun');
            if (parsed.pathname !== '/api/tool-ratings') return { ok: false, json: async () => ({error:'Unexpected endpoint'}) };
            if ((options.method || 'GET').toUpperCase() === 'GET') {
              const visitor = options.headers?.['X-WTD-Visitor-ID'] || options.headers?.['x-wtd-visitor-id'];
              return { ok: true, json: async () => ({slug:'word-to-pdf', count:12, average:4.5, userRating:saved.get(visitor) || null}) };
            }
            const body = JSON.parse(options.body || '{}');
            saved.set(body.visitorId, Number(body.rating));
            return { ok: true, json: async () => ({slug:body.slug, count:13, average:4.5, userRating:Number(body.rating)}) };
          };
        }''')
        page.add_script_tag(path=str(ROOT / 'assets/js/tool-ratings.js'))
        widget = page.locator('[data-tool-rating][data-tool-slug="word-to-pdf"]')
        summary = widget.locator('[data-rating-summary]')
        page.get_by_text('4.5 / 5 · 12 ratings', exact=True).wait_for(state='visible', timeout=5000)
        submit = widget.locator('[data-rating-submit]')
        assert submit.is_disabled(), 'Submit should be disabled until a star is selected.'
        widget.locator('[data-rating-value="5"]').click()
        assert submit.is_enabled(), 'Submit should enable after a star is selected.'
        submit.click()
        page.get_by_text('Thank you — your rating has been saved.', exact=True).wait_for(state='visible', timeout=5000)
        assert '13 ratings' in summary.inner_text(), summary.inner_text()
        assert submit.is_disabled(), 'Submit should disable after the rating is saved.'
        schema = page.locator('script[type="application/ld+json"]').first.evaluate('(el) => JSON.parse(el.textContent)')
        assert schema.get('aggregateRating', {}).get('ratingValue') == 4.5, schema
        assert schema.get('aggregateRating', {}).get('ratingCount') == 13, schema
        assert not errors, errors
        print('[PASS] Anonymous rating loads, submits, updates the average/count and adds matching AggregateRating JSON-LD.')
        browser.close()


if __name__ == '__main__':
    main()
