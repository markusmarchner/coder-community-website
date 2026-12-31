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
  const updated = original.replace(headerPattern, header).replace(footerPattern, pageFooter);
  if (updated === original) continue;
  if (check) {
    console.error(`${page} layout is out of date. Run npm run sync-layout.`);
    process.exitCode = 1;
  } else {
    fs.writeFileSync(file, updated);
  }
}
