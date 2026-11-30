import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import { test } from 'node:test';
import { ICONS } from '../js/core/pixelArt.js';
import { LANGUAGE_CODES, pagePath, PAGES, TOOLS } from '../js/core/site.js';
import { GLYPHS } from '../js/modules/motd/font.js';
import de from '../js/i18n/de.js';
import en from '../js/i18n/en.js';
import { renderAll } from '../tools/pages.mjs';
import { SITE_URL } from '../tools/site.config.mjs';

const root = new URL('../', import.meta.url);
const read = (path) => readFileSync(new URL(path, root), 'utf8').replaceAll('\r\n', '\n');
const files = renderAll();
const languagePages = LANGUAGE_CODES.flatMap((language) =>
  Object.keys(PAGES).map((page) => ({ language, page, file: `${pagePath(language, page)}index.html` })));
const dictionaries = { de, en };

test('generated files are up to date (run "npm run build")', () => {
  for (const [path, content] of Object.entries(files)) assert.equal(read(path), content, path);
});

test('every page exists in every language and every tool has a card', () => {
  for (const { file } of languagePages) assert.ok(files[file], file);
  for (const page of Object.keys(PAGES)) assert.ok(ICONS[PAGES[page].icon], page);
  for (const tool of TOOLS) assert.ok(en.pages.home.tools[tool] && de.pages.home.tools[tool], tool);
});

test('each page has one h1, its own title and description, and valid structured data', () => {
  const titles = new Set();
  const descriptions = new Set();
  for (const { language, page, file } of languagePages) {
    const html = files[file];
    const { title, description } = dictionaries[language].pages[page];
    assert.equal(html.match(/<h1[\s>]/g).length, 1, file);
    assert.ok(title.length <= 60, `${file} title: ${title.length}`);
    const filled = html.match(/<meta name="description" content="([^"]*)"/)[1];
    assert.ok(filled.length >= 100 && filled.length <= 170, `${file} description: ${filled.length}`);
    assert.ok(!html.includes('{latest}') && !html.includes('{first}'), file);
    const json = JSON.parse(html.match(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/)[1]);
    assert.ok(json['@graph'].some((node) => node['@type'] === 'FAQPage'), file);
    assert.ok(html.includes(`<link rel="canonical" href="${SITE_URL}${pagePath(language, page)}">`), file);
    titles.add(title);
    descriptions.add(description);
  }
  assert.equal(titles.size, languagePages.length, 'titles must be unique');
  assert.equal(descriptions.size, languagePages.length, 'descriptions must be unique');
});

test('every page has a description and a tab name with plain hyphens', () => {
  for (const [file, html] of Object.entries(files)) {
    if (!file.endsWith('.html')) continue;
    assert.match(html, /<meta name="description" content="[^"]{100,170}">/, file);
    assert.doesNotMatch(html.match(/<title>([^<]*)<\/title>/)[1], /[\u2013\u2014]|--/, file);
  }
  for (const { notFound, pages } of Object.values(dictionaries)) {
    // the app sets these titles again after loading
    for (const { title } of [notFound, ...Object.values(pages)]) assert.doesNotMatch(title, /[\u2013\u2014]|--/);
  }
});

test('the sitemap lists every language page', () => {
  const listed = [...files['sitemap.xml'].matchAll(/<loc>([^<]+)</g)].map(([, url]) => url).sort();
  assert.deepEqual(listed, languagePages.map(({ language, page }) => SITE_URL + pagePath(language, page)).sort());
});

test('every local link, file and image resolves', () => {
  const missing = [];
  const check = (path, from) => {
    const target = path === '' || path.endsWith('/') ? `${path}index.html` : path;
    if (!files[target] && !existsSync(new URL(target, root))) missing.push(`${from}: ${path}`);
  };
  for (const [file, html] of Object.entries(files)) {
    if (!file.endsWith('.html')) continue;
    for (const [, url] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
      if (/^(https?:|data:|#)/.test(url)) continue;
      // the error page links from the domain root, all others relatively
      const { pathname } = new URL(url, `file:///site/${file}`);
      check(pathname.replace('/site/', '').replace(new URL(SITE_URL).pathname, ''), file);
    }
  }
  for (const [, url] of Object.values(files).join('').matchAll(/(?:content="|<image:loc>|"image": ")(https:[^"<]+\.(?:png|webp))/g)) {
    check(url.replace(SITE_URL, ''), 'meta');
  }
  for (const [, url] of read('css/styles.css').matchAll(/url\("\.\.\/([^"]+)"\)/g)) check(url, 'css');
  assert.deepEqual(missing, []);
});

test('the error page works under any address and stays out of search results', () => {
  const html = files['404.html'];
  const base = new URL(SITE_URL).pathname;
  assert.ok(html.includes('<meta name="robots" content="noindex">'));
  assert.ok(!html.includes('rel="canonical"'));
  for (const [, url] of html.matchAll(/\s(?:href|src)="([^"]+)"/g)) {
    assert.ok(/^(https?:|#)/.test(url) || url.startsWith(base), `not absolute: ${url}`);
  }
  assert.deepEqual(Object.keys(de.notFound), Object.keys(en.notFound));
});

test('both languages offer the same pages', () => {
  for (const { page } of languagePages) {
    assert.deepEqual(Object.keys(de.pages[page]), Object.keys(en.pages[page]), page);
  }
});

test('the pixel font covers all headings and buttons', () => {
  for (const dictionary of [de, en]) {
    const texts = [
      dictionary.site.name,
      ...Object.values(dictionary.categories),
      ...Object.values(dictionary.pages).flatMap((page) => [
        page.h1, page.faqTitle, page.stepsTitle ?? '', page.shotsTitle ?? '', page.toolsTitle ?? '', page.featuresTitle ?? '',
        ...Object.values(page.faq).map((entry) => entry.q),
        ...Object.values(page.steps ?? {}).map((step) => step.title),
        ...Object.values(page.features ?? {}).map((feature) => feature.title),
        ...Object.values(page.tools ?? {}).flatMap((tool) => [tool.title, tool.button]),
      ]),
      dictionary.notFound.h1, dictionary.notFound.button,
      dictionary.export.button,dictionary.serverIcon.download, dictionary.serverIcon.title,
      dictionary.motdPage.editorTitle, dictionary.motdPage.outputTitle, dictionary.motdPage.useInEditor,
      dictionary.copy.action, dictionary.copy.done, dictionary.colorPage.sample,
    ];
    for (const char of texts.join('')) assert.ok(char === ' ' || GLYPHS.has(char), `no glyph for "${char}"`);
  }
});
