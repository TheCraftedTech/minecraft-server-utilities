/** Writes the HTML pages, sitemap and manifest. Run:  npm run build */
import { mkdirSync, writeFileSync } from 'node:fs';
import { renderAll } from './pages.mjs';

for (const [path, content] of Object.entries(renderAll())) {
  const target = new URL(`../${path}`, import.meta.url);
  mkdirSync(new URL('.', target), { recursive: true });
  writeFileSync(target, content);
  console.log(path);
}
