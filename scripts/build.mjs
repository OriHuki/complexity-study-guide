// אורז את האתר לקובץ HTML יחיד: dist/complexity-study-guide.html
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { root } from './load.mjs';
const read = (f) => readFileSync(new URL(f, root), 'utf8');
const html = read('index.html')
  .replace(/<link rel="stylesheet" href="([^"]+)">/, (_, f) => `<style>\n${read(f)}</style>`)
  .replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>\n${read(f).replace(/<\/script/g, '<\\/script')}</script>`);
mkdirSync(new URL('dist/', root), { recursive: true });
writeFileSync(new URL('dist/complexity-study-guide.html', root), html);
console.log(`dist/complexity-study-guide.html, ${Math.round(Buffer.byteLength(html) / 1024)} KB`);
