// אורז את האתר לקובץ HTML יחיד, בשתי גרסאות.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { root } from './load.mjs';
const read = (f) => readFileSync(new URL(f, root), 'utf8');
const html = read('index.html')
  .replace(/<link rel="stylesheet" href="([^"]+)">/, (_, f) => `<style>\n${read(f)}</style>`)
  .replace(/<script src="([^"]+)"><\/script>/g, (_, f) => `<script>\n${read(f).replace(/<\/script/g, '<\\/script')}</script>`);
const save = (name, text) => {
  writeFileSync(new URL(`dist/${name}`, root), text);
  console.log(`dist/${name}, ${Math.round(Buffer.byteLength(text) / 1024)} KB`);
};
mkdirSync(new URL('dist/', root), { recursive: true });
// להורדה: כולל את ה-SDK כטקסט, שרץ רק אחרי שמכניסים מפתח API.
save('complexity-study-guide.html', html.replace('</body>', () => `<script type="text/plain" id="sdk">${read('vendor/anthropic.js').replace(/<\/script/g, '<\\/script')}</script>\n</body>`));
// ל-claude.ai: שם התשובות מגיעות מהפלטפורמה, ואין צורך ב-SDK או בהרשאת הרשת.
save('index.html', html.replace(/<meta http-equiv="Content-Security-Policy"[^>]*>\n/, ''));
