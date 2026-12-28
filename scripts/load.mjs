// טוען את קובצי הנתונים של האתר (סקריפטים רגילים) אל תוך Node.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
export const root = new URL('..', import.meta.url);
export const scripts = [...readFileSync(new URL('index.html', root), 'utf8').matchAll(/<script src="([^"]+)"/g)].map((m) => m[1]);
export function load() {
  const window = {};
  const ctx = vm.createContext({ window, get CSG() { return window.CSG; }, localStorage: { getItem: () => null, setItem() {} } });
  for (const f of scripts.filter((s) => s.startsWith('data/') || s === 'js/core.js' || s === 'js/figures.js' || s === 'js/lab.js'))
    vm.runInContext(readFileSync(new URL(f, root), 'utf8'), ctx, { filename: f });
  return window.CSG;
}
