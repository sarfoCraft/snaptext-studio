from pathlib import Path
from bs4 import BeautifulSoup
from playwright.sync_api import sync_playwright
import re, sys

ROOT=Path(__file__).resolve().parents[1]
PAGES=[
 'pentathlon-score-calculator','pentathlon-calculator','pentathlon-points-calculator','100m-wind-conversion','track-wind-calculator','mens-d1-800m-time',
 'kg-to-lbs','inches-to-mm','inch-to-cm','inches-to-mm-chart','inches-to-cm-chart','fluid-oz-to-ml','metric-mass-converter','mass-to-volume-calculator','acres-to-square-feet',
 'es/cm-a-pulgadas','es/galones-a-litros','es/libras-a-kilos','ar/pounds-a-kilograms-ar','he/kilograms-to-pounds-he','zh/ounces-to-pounds-zh'
]

def local_dom(slug):
    path=ROOT/slug/'index.html'; soup=BeautifulSoup(path.read_text(encoding='utf-8'),'html.parser')
    for node in soup.find_all('script'): node.decompose()
    for node in soup.find_all(['img','iframe','source']): node.decompose()
    return str(soup)

def main():
    failures=[]
    with sync_playwright() as p:
        browser=p.chromium.launch(args=['--no-sandbox','--disable-dev-shm-usage'])
        for slug in PAGES:
            page=browser.new_page(); errors=[]; page.on('pageerror',lambda e:errors.append(str(e)))
            try:
                page.set_content(local_dom(slug),wait_until='domcontentloaded')
                page.add_script_tag(path=str(ROOT/'assets/js/measurement-tools.js'))
                page.wait_for_timeout(25)
                assert page.locator('h1').count()==1, 'Expected one H1'
                assert page.locator('[data-measurement-tool]').count()==1, 'Missing calculator workspace'
                assert not errors, 'Page errors: '+str(errors)
                # Regression checks for the shared validation fix. Empty numeric fields must not silently calculate as zero.
                t=page.locator('[data-measurement-tool]').get_attribute('data-tool-type')
                if t=='kg-lb':
                    page.locator('#weightValue').fill(''); page.locator('#weightConvert').click(); assert 'non-negative' in page.locator('#weightResult').inner_text().lower()
                    page.locator('#weightValue').fill('1'); page.locator('#weightConvert').click(); assert '2.204623' in page.locator('#weightResult').inner_text()
                elif t in ('inches-mm','inch-cm','inch-chart-mm','inch-chart-cm'):
                    page.locator('#inchValue').fill(''); page.locator('#inchConvert').click(); assert 'valid' in page.locator('#inchResult').inner_text().lower()
                    page.locator('#inchValue').fill('18'); page.locator('#inchConvert').click(); assert ('457.2' in page.locator('#inchResult').inner_text()) if t in ('inches-mm','inch-chart-mm') else ('45.72' in page.locator('#inchResult').inner_text())
                    if t.startswith('inch-chart'):
                        assert page.locator('#inchChart tbody tr').count()==27, 'Chart should have 25 whole values and two distinct special values'
                        assert page.locator('#inchChart tbody tr').filter(has_text=re.compile(r'^18\s')).count()==1, '18-inch row duplicated'
                elif t=='fluid-oz':
                    page.locator('#fluidOzValue').fill(''); page.locator('#fluidOzConvert').click(); assert 'non-negative' in page.locator('#fluidOzResult').inner_text().lower()
                    page.locator('#fluidOzValue').fill('2.8'); page.locator('#fluidOzConvert').click(); assert '82.8059' in page.locator('#fluidOzResult').inner_text()
                elif t=='metric-mass':
                    page.locator('#metricMassValue').fill(''); page.locator('#metricMassConvert').click(); assert 'non-negative' in page.locator('#metricMassResult').inner_text().lower()
                    page.locator('#metricMassValue').fill('1'); page.locator('#metricMassFrom').select_option('cg'); page.locator('#metricMassTo').select_option('mg'); page.locator('#metricMassConvert').click(); assert '10 mg' in page.locator('#metricMassResult').inner_text()
                elif t=='mass-volume':
                    page.locator('#mvMass').fill(''); page.locator('#mvConvert').click(); assert 'density' in page.locator('#mvResult').inner_text().lower()
                    page.locator('#mvMass').fill('1000'); page.locator('#mvUnit').select_option('mg'); page.locator('#mvDensity').fill('1'); page.locator('#mvConvert').click(); assert '1 mL' in page.locator('#mvResult').inner_text()
                elif t=='acres':
                    page.locator('#acreValue').fill(''); page.locator('#acreConvert').click(); assert 'non-negative' in page.locator('#acreResult').inner_text().lower()
                    page.locator('#acreValue').fill('64'); page.locator('#acreConvert').click(); assert '2,787,840' in page.locator('#acreResult').inner_text()
                elif t=='wind-convert':
                    page.locator('#windValue').fill(''); page.locator('#windConvert').click(); assert 'valid' in page.locator('#windResult').inner_text().lower()
                    page.locator('#windValue').fill('2.03'); page.locator('#windConvert').click(); assert '+2.1 m/s' in page.locator('#windResult').inner_text()
                elif t=='track-wind':
                    page.locator('#trackWindValue').fill(''); page.locator('#trackWindCalculate').click(); assert 'valid' in page.locator('#trackWindResult').inner_text().lower()
                    page.locator('#trackWindValue').fill('2.03'); page.locator('#trackWindCalculate').click(); assert '+2.1 m/s' in page.locator('#trackWindResult').inner_text()
                elif t=='d1-800':
                    page.locator('#d1800Time').fill(''); page.locator('#d1800Check').click(); assert 'valid time' in page.locator('#d1800Result').inner_text().lower()
                    page.locator('#d1800Time').fill('1:54.20'); page.locator('#d1800Check').click(); assert 'within the published general d1 recruiting range' in page.locator('#d1800Result').inner_text().lower()
                elif t=='pentathlon-multi':
                    page.locator('#pentathlonCalculate').click(); assert 'incomplete' in page.locator('#pentathlonResult').inner_text().lower()
                    assert page.locator('#pentathlonFields label').count()==5, 'Each event should have a separate label'
                    assert page.locator('#pentathlonFields label label').count()==0, 'Nested labels are invalid HTML'
                elif t=='pentathlon-single':
                    page.locator('#singleMark').fill(''); page.locator('#singleCalculate').click(); assert 'enter a performance' in page.locator('#singleResult').inner_text().lower()
                elif t=='cm-inch-es':
                    page.locator('#spanishCm').fill(''); page.locator('#spanishCmConvert').click(); assert 'válida' in page.locator('#spanishCmResult').inner_text().lower()
                elif t=='gallon-liter-es':
                    page.locator('#gallonValue').fill(''); page.locator('#gallonConvert').click(); assert 'no negativo' in page.locator('#gallonResult').inner_text().lower()
                elif t=='oz-lb-zh':
                    page.locator('#ozLbValue').fill(''); page.locator('#ozLbConvert').click(); assert '非负' in page.locator('#ozLbResult').inner_text()
                print('PASS',slug)
            except Exception as e:
                failures.append((slug,str(e))); print('FAIL',slug,str(e))
            finally: page.close()
        browser.close()
    print(f'Checked {len(PAGES)} calculator pages; failures={len(failures)}')
    if failures: sys.exit(1)

if __name__=='__main__': main()
