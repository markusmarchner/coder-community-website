const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const header = fs.readFileSync(path.join(root, 'includes/header.html'), 'utf8').trim();
const footer = fs.readFileSync(path.join(root, 'includes/footer.html'), 'utf8').trim();
const check = process.argv.includes('--check');
const pages = [
  'index.html', 'vergleich/index.html', 'produkte/index.html', 'downloads/index.html', 'light/index.html',
  'performance/index.html', 'tracker/index.html', 'phone/index.html', 'mobile/index.html',
  'watch/index.html', 'view/index.html', 'tv/index.html', 'stream/index.html',
  'convert/index.html', 'keepersync/index.html',
];
const productPrivacy = {
  'tv/index.html': '<a href="/tv/datenschutz.html" data-i18n="tvPrivacyCta">CoderTV-Datenschutz lesen</a>',
  'keepersync/index.html': '<a href="/keepersync/datenschutz.html" data-i18n="ks99">KeeperSync-Datenschutz</a>',
};

// Derive the short comparison from the published table so the values stay in sync.
function comparisonPreview() {
  const { JSDOM } = require('jsdom');
  const source = fs.readFileSync(path.join(root, 'vergleich/index.html'), 'utf8');
  const document = new JSDOM(source).window.document;
  const table = document.querySelector('#comparison-table');
  const products = [...table.tHead.querySelectorAll('th:has(a)')].map(th => th.outerHTML);
  const features = ['compareAngles', 'compareCodes', 'compareSources', 'compareDashboard', 'compareMulti', 'compareClips'];
  const rows = features.map(key => {
    const row = table.querySelector(`th[scope="row"][data-i18n="${key}"]`).closest('tr');
    const cells = [...row.querySelectorAll('th[scope="row"], td')];
    return '            <tr>' + cells.map(cell => cell.outerHTML).join('') + '</tr>';
  });
  return `<!-- comparison preview -->
      <section class="comparison compare-preview catalog-shell" id="funktionsvergleich" aria-labelledby="comparison-heading" tabindex="-1">
        <header>
          <h2 id="comparison-heading" data-i18n="compareHeading">Funktionen im Vergleich</h2>
          <a class="home-story-link" href="#compare-link"><span data-i18n="compareClose">Einklappen</span><span aria-hidden="true">↑</span></a>
        </header>
        <table id="comparison-table" aria-labelledby="comparison-heading">
          <thead>
            <tr>
              <th scope="col" class="feature" data-i18n="compareFeature">Funktion</th>
              ${products.join('\n              ')}
            </tr>
          </thead>
          <tbody>
${rows.join('\n')}
          </tbody>
        </table>
        <a class="home-story-link" href="/vergleich/"><span data-i18n="compareFull">Alle Funktionen vergleichen</span><span aria-hidden="true">→</span></a>
      </section>
      <!-- /comparison preview -->`;
}

const preview = comparisonPreview();
const previewPages = new Set(['index.html', 'light/index.html', 'performance/index.html']);
const previewPattern = /<!-- comparison preview -->[\s\S]*?<!-- \/comparison preview -->/;

for (const page of pages) {
  const file = path.join(root, page);
  const original = fs.readFileSync(file, 'utf8');
  const headerPattern = /<header\b[^>]*\bsite-header\b[^>]*>[\s\S]*?<\/header>/;
  const footerPattern = /<footer\b[^>]*\bsite-footer\b[^>]*>[\s\S]*?<\/footer>/;
  if (!headerPattern.test(original) || !footerPattern.test(original)) {
    throw new Error(`Missing site header or footer in ${page}`);
  }
  const privacyLink = productPrivacy[page];
  const pageFooter = footer.replace(/<!-- product privacy -->\n/, privacyLink ? `        ${privacyLink}\n` : '');
  let updated = original.replace(headerPattern, header).replace(footerPattern, pageFooter);
  if (previewPages.has(page)) {
    if (!previewPattern.test(updated)) throw new Error(`Missing comparison preview in ${page}`);
    updated = updated.replace(previewPattern, preview);
  }
  if (updated === original) continue;
  if (check) {
    console.error(`${page} layout is out of date. Run npm run sync-layout.`);
    process.exitCode = 1;
  } else {
    fs.writeFileSync(file, updated);
  }
}
