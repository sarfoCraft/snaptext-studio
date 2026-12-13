from pathlib import Path
from playwright.sync_api import sync_playwright
import os
import json

ROOT = Path(__file__).resolve().parents[1]
CATALOG = (ROOT / 'assets/js/home-tool-catalog.json').read_text(encoding='utf-8')
CATALOG_ROWS = json.loads(CATALOG)
assert len(CATALOG_ROWS) == 239, f'Expected 239 canonical tool routes, found {len(CATALOG_ROWS)}'
assert len({row[2] for row in CATALOG_ROWS}) == 239, 'Homepage catalogue contains duplicate routes'
CASES = [
    ('pentathlon', '/pentathlon-score-calculator/'),
    ('تحويل الوزن من الباوند الى الكيلوغرام', '/ar/pounds-a-kilograms-ar/'),
    ('קילוגרמים לפאונד', '/he/kilograms-to-pounds-he/'),
    ('盎司 和 磅', '/zh/ounces-to-pounds-zh/'),
    ('conversor cm a inches', '/es/cm-a-pulgadas/'),
]


def main():
    launch = {'args': ['--no-sandbox', '--disable-dev-shm-usage']}
    if os.environ.get('CHROMIUM_EXECUTABLE'):
        launch['executable_path'] = os.environ['CHROMIUM_EXECUTABLE']
    with sync_playwright() as p:
        browser = p.chromium.launch(**launch)
        page = browser.new_page()
        page.route(
            'https://wordtopdf.fun/assets/js/home-tool-catalog.json*',
            lambda route: route.fulfill(status=200, content_type='application/json', body=CATALOG),
        )
        page.set_content(
            '<base href="https://wordtopdf.fun/">'
            '<input id="homeToolSearch">'
            '<section id="homeSearchResults" hidden><ul id="homeSearchList"></ul>'
            '<div id="homeSearchStatus"></div><a id="homeSearchAll"></a></section>'
            '<section id="homeRecent" hidden><ul id="homeRecentList"></ul>'
            '<button id="homeClearRecent"></button></section>'
        )
        page.add_script_tag(path=str(ROOT / 'assets/js/home-search.js'))
        for query, expected in CASES:
            page.locator('#homeToolSearch').fill(query)
            page.wait_for_timeout(400)
            links = page.locator('#homeSearchList a').evaluate_all(
                '(els) => els.map(e => e.getAttribute("href"))'
            )
            status = page.locator('#homeSearchStatus').inner_text()
            assert expected in links, f'{query!r} did not find {expected}; status={status!r}; links={links}'
            print('PASS homepage search:', query, '->', expected)
        browser.close()


if __name__ == '__main__':
    main()
