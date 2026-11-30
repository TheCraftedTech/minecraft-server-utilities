import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { GLYPHS } from '../js/modules/motd-preview/font.js';
import de from '../js/i18n/de.js';
import en from '../js/i18n/en.js';
import { LANGUAGES, renderAll, SITE_URL } from '../tools/pages.mjs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8').replaceAll('\r\n', '\n');
const files = renderAll();

test('generated files are up to date (run "npm run build")', () => {
  for (const [path, content] of Object.entries(files)) assert.equal(read(path), content, path);
});

test('each page has one h1, sensible snippet lengths and valid structured data', () => {
  for (const { file, dictionary } of Object.values(LANGUAGES)) {
    const html = files[file];
    assert.equal(html.match(/<h1[\s>]/g).length, 1, file);
    assert.ok(dictionary.app.documentTitle.length <= 60, `${file} title too long`);
    const description = html.match(/<meta name="description" content="([^"]*)"/)[1];
    assert.ok(description.length >= 100 && description.length <= 170, `${file} description: ${description.length}`);
    const json = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert.deepEqual(json['@graph'].map((node) => node['@type']), ['WebApplication', 'FAQPage']);
    assert.ok(!html.includes('{latest}') && !html.includes('{first}'), file);
  }
});

test('every referenced local file exists', () => {
  const references = new Set();
  for (const { file, base } of Object.values(LANGUAGES)) {
    for (const [, url] of files[file].matchAll(/\s(?:href|src)="([^"#]+)"/g)) {
      if (!/^(https?:|data:|\.\/?$|\.\.\/$)/.test(url) && !url.endsWith('/')) references.add(url.replace(base, ''));
    }
  }
  for (const [, url] of files['sitemap.xml'].matchAll(/<image:loc>([^<]+)</g)) references.add(url.replace(SITE_URL, ''));
  for (const [, url] of files['index.html'].matchAll(/property="og:image" content="([^"]+)"/g)) references.add(url.replace(SITE_URL, ''));
  references.add('assets/og-image-de.png');
  for (const [, url] of read('css/styles.css').matchAll(/url\("\.\.\/([^"]+)"\)/g)) references.add(url);
  for (const path of references) assert.ok(existsSync(new URL(path, root)), path);
});

test('the pixel font covers all headings and buttons', () => {
  for (const dictionary of [de, en]) {
    const texts = [
      dictionary.hero.title, dictionary.app.brand,
      ...Object.values(dictionary.categories),
      ...Object.values(dictionary.landing.features).map((feature) => feature.title),
      ...Object.values(dictionary.landing.faq).map((entry) => entry.q),
      dictionary.landing.faqTitle, dictionary.landing.shotsTitle, dictionary.landing.stepsTitle,
      dictionary.export.button, dictionary.serverIcon.download, dictionary.serverIcon.title,
    ];
    for (const char of texts.join('')) assert.ok(char === ' ' || GLYPHS.has(char), `no glyph for "${char}"`);
  }
});
