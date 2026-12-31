// Run with jsdom available: node tests/i18n.test.cjs
const { JSDOM } = require('jsdom');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const assert = require('node:assert/strict');
const root = path.resolve(__dirname, '..');
const languages = ['de', 'en', 'fr', 'es'];
const pages = ['tv/index.html', 'tv/datenschutz.html', 'index.html', 'vergleich/index.html', 'produkte/index.html', 'downloads/index.html', 'tracker/index.html', 'view/index.html', 'stream/index.html', 'convert/index.html', 'performance/index.html', 'mobile/index.html', 'phone/index.html', 'watch/index.html', 'light/index.html', 'keepersync/index.html', 'impressum.html', 'datenschutz.html', 'terms.html', 'cookies.html', 'light/privacy.html', 'keepersync/datenschutz.html'];
function load(page, language, blockedStorage = false, hash = '') {
  const dom = new JSDOM(fs.readFileSync(path.join(root, page), 'utf8'), { url: `https://coderapp.app/${page}${hash}`, runScripts: 'outside-only' });
  const { window } = dom;
  Object.defineProperty(window.navigator, 'language', { value: language });
  if (blockedStorage) Object.defineProperty(window, 'localStorage', { get() { throw new Error('Storage disabled'); } });
  else window.localStorage.setItem('coder-language', language);
  for (const script of window.document.querySelectorAll('script[src]')) {
    const source = script.getAttribute('src').split('?')[0];
    if (/^https?:/.test(source)) continue;
    const filename = source.startsWith('/') ? path.join(root, source) : path.resolve(root, path.dirname(page), source);
    vm.runInContext(fs.readFileSync(filename, 'utf8'), dom.getInternalVMContext(), { filename });
  }
  return dom;
}
let cases = 0;
for (const page of pages) {
  for (const blocked of [false, true]) {
    const dom = load(page, 'fr', blocked);
    const { document } = dom.window;
    assert.equal(document.documentElement.lang, 'fr', `${page}: initial language`);
    for (const lang of languages) {
      const button = document.querySelector(`[data-lang="${lang}"], [data-legal-lang="${lang}"]`);
      assert.ok(button, `${page}: missing ${lang} switch`);
      button.click();
      assert.equal(document.documentElement.lang, lang, page);
      assert.equal(button.getAttribute('aria-pressed'), 'true', page);
      const dict = vm.runInContext(`typeof translations !== 'undefined' ? translations['${lang}'] : legalSharedTranslations['${lang}']`, dom.getInternalVMContext());
      for (const el of document.querySelectorAll('[data-i18n], [data-legal-i18n]')) {
        const key = el.dataset.i18n || el.dataset.legalI18n;
        assert.ok(dict[key], `${page}/${lang}: missing ${key}`);
        assert.equal(el.textContent, dict[key], `${page}/${lang}/${key}`);
      }
      for (const el of document.querySelectorAll('[data-i18n-attr], [data-legal-i18n-attr]')) {
        for (const pair of (el.dataset.i18nAttr || el.dataset.legalI18nAttr).split(',')) {
          const [attr, key] = pair.split(':').map(v => v.trim());
          assert.ok(dict[key], `${page}/${lang}: missing attribute ${key}`);
          assert.equal(el.getAttribute(attr), dict[key]);
        }
      }
      const sections = [...document.querySelectorAll('[data-legal-section]')];
      if (sections.length) {
        assert.equal(sections.length, 4, page);
        const visible = sections.filter(el => !el.hidden);
        assert.equal(visible.length, 1, page);
        assert.equal(visible[0].lang, lang, page);
        assert.equal(document.title, `${visible[0].querySelector('h1').textContent} | Coder`);
      } else {
        assert.equal(document.title, dict[document.body.dataset.pageTitleKey]);
        assert.equal(document.querySelector('meta[name="description"]').content, dict[document.body.dataset.metaDescriptionKey]);
      }
      if (page === 'index.html' || page === 'light/index.html') {
        const claims = document.querySelectorAll('[data-i18n="homeLightIntro"], [data-i18n="homeStoryLight"], main.light-page');
        for (const claim of claims) {
          assert.doesNotMatch(claim.textContent, /highlights?|temps forts|mejores momentos|destacados/i);
        }
      }
      if (page === 'light/index.html') {
        assert.doesNotMatch(dict.lightMetaDescription, /highlights?/i);
        assert.deepEqual([...document.querySelectorAll('#light-tour .light-feature h3')].map(h => h.dataset.i18n),
          ['lightTagTitle', 'lightPresentationTitle', 'lightShareTitle']);
        assert.match(dict.lightShareText, /Coder Performance Analytics.*Coder View/);
        assert.match(dict.lightShareXML, /XML/);
        assert.match(dict.lightShareXML, /Sportscode/);
        assert.deepEqual([...document.querySelectorAll('#light-share a')].map(a => a.pathname), ['/performance/', '/view/']);
        assert.equal(document.querySelector('img[src*="highlights"]'), null);
      }
      cases++;
    }
    dom.window.close();
  }
}
for (const page of ['tv/datenschutz.html', 'light/privacy.html', 'keepersync/datenschutz.html']) {
  const dom = load(page, 'de', false, '#en');
  assert.equal(dom.window.document.documentElement.lang, 'en');
  dom.window.document.querySelector('[data-legal-lang="es"]').click();
  assert.equal(dom.window.location.hash, '#es');
  dom.window.close();
}
console.log(`PASS: ${pages.length} pages × 4 languages × normal/blocked storage = ${cases} language checks; privacy deep links verified.`);

const comparison = load('vergleich/index.html', 'de');
const { document, Event } = comparison.window;
const table = document.querySelector('#comparison-table');
const selector = document.querySelector('#group-filter');
const diff = document.querySelector('#differences');
const allRows = Array.from(table.querySelectorAll('tbody tr'));
const visibleRows = () => Array.from(table.querySelectorAll('tbody:not([hidden]) tr:not([hidden])'));
assert.equal(selector.options.length, table.tBodies.length + 1);
assert.equal(visibleRows().length, 53);
const featureRow = key => table.querySelector(`[data-i18n="${key}"]`).closest('tr');
function checkAvailability(key, light, analytics) {
  const cells = featureRow(key).querySelectorAll('td span');
  assert.deepEqual([...cells].map(cell => cell.dataset.i18n), [light, analytics], key);
  for (const cell of cells) {
    assert.equal(cell.className, cell.dataset.i18n === 'compareYes' ? 'included' : 'unavailable', key);
  }
}
for (const key of ['compareScore', 'compareBackup', 'compareKeys', 'compareGamepad', 'compareMobileXml', 'compareXml',
  'compareColour', 'compareDrawingTools', 'compareKeying', 'compareView']) {
  checkAvailability(key, 'compareYes', 'compareYes');
}
for (const key of ['compareTodos', 'compareHighlights', 'compareControl', 'compareAnalysis',
  'compareBoards', 'compareLiveStats', 'compareHeatmap', 'comparePassNetwork', 'compareZones',
  'compareReporting', 'compareAdvancedXml', 'compareWebDAV', 'compareWheels']) {
  checkAvailability(key, 'compareNo', 'compareYes');
}
for (const key of ['compare3D', 'compareTracking']) {
  const row = featureRow(key);
  assert.equal(row.parentElement.id, 'group-present');
  const [light, analytics] = row.querySelectorAll('td');
  assert.ok(light.querySelector('.unavailable[data-i18n="compareNo"]'));
  assert.equal(analytics.querySelector('.included'), null);
  const link = analytics.querySelector('a');
  assert.equal(link.getAttribute('href'), '/tracker/#features');
  assert.match(link.textContent, /Coder Tracker/);
  assert.ok(link.querySelector('[data-i18n="compareRequiresTracker"]'));
}
assert.equal(featureRow('compareControl').parentElement.id, 'group-modules');
assert.equal(featureRow('compareView').parentElement.id, 'group-projects');
assert.match(featureRow('compareView').textContent, /Coder View[\s\S]*Spieler und Trainer/);
assert.equal(featureRow('compareMobileXml').parentElement.id, 'group-export');
assert.match(featureRow('compareMobileXml').textContent, /XML.*Coder Phone.*Coder Mobile/);
assert.equal(featureRow('compareAdvancedXml').previousElementSibling, featureRow('compareXml'));
assert.match(featureRow('compareAdvancedXml').textContent, /Match-ID.*Spieler-IDs.*Realzeitstempel.*UTC/);
assert.equal(featureRow('compareGamepad').parentElement.id, 'group-control');
assert.deepEqual([...table.querySelectorAll('#group-stats strong')].map(el => el.dataset.i18n),
  ['compareLiveStats', 'compareHeatmap', 'comparePassNetwork', 'compareZones', 'compareReporting']);
const statsNote = table.querySelector('#group-stats [scope="rowgroup"] [data-i18n="compareScenesText"]');
assert.match(statsNote.textContent, /jeder Statistik und jedem KPI/);
diff.click();
assert.equal(visibleRows().length, 30);
for (const row of allRows) {
  const values = Array.from(row.querySelectorAll('td'), cell => cell.textContent);
  assert.equal(values.length, 2);
  assert.equal(row.hidden, values[0] === values[1]);
}
for (const body of table.tBodies) {
  selector.value = body.id;
  selector.dispatchEvent(new Event('change'));
  const visible = visibleRows();
  assert.ok(visible.length && visible.every(row => row.parentElement === body));
  const heading = visible[0].querySelector('th[scope="rowgroup"]');
  if (body.id === 'group-stats') {
    assert.ok(heading.contains(statsNote));
    assert.equal(visible.length, 5);
  }
  assert.equal(heading.rowSpan, visible.length);
  assert.equal(document.querySelector('#feature-count').textContent, '(' + visible.length + ')');
  for (const language of languages) {
    document.querySelector(`[data-lang="${language}"]`).click();
    assert.equal(selector.selectedOptions[0].textContent, heading.querySelector('span').textContent);
  }
}
selector.value = '';
selector.dispatchEvent(new Event('change'));
diff.click();
assert.deepEqual(visibleRows(), allRows);
for (const body of table.tBodies) {
  assert.equal(body.rows[0].cells[0].rowSpan, body.rows.length);
}
comparison.window.close();
console.log('PASS: Comparison groups, differences, translated filters and reset verified.');

for (const page of ['index.html', 'light/index.html', 'performance/index.html']) {
  const dom = load(page, 'de');
  const doc = dom.window.document;
  const link = doc.querySelector('[data-i18n="compareShort"]').closest('a');
  assert.equal(link.getAttribute('href'), '/vergleich/', page);
  assert.equal(link.hasAttribute('aria-controls'), false, page);
  assert.equal(doc.querySelector('#funktionsvergleich, #comparison-table'), null, page);
  dom.window.close();
}
console.log('PASS: Home and both product pages link directly to the full comparison.');
