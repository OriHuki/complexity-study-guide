// בדיקת הרדוקציות שבאתר בכוח גס: על מופעים קטנים אקראיים משווים את התשובה במקור לתשובה ביעד.
// זו לא הוכחה, אבל היא תופסת טעויות ב-k, בכיוון ובגאדג'טים.
let seed = 7;
const rnd = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
const int = (a, b) => a + Math.floor(rnd() * (b - a + 1));
const bits = (m) => { let c = 0; while (m) { m &= m - 1; c++; } return c; };
const range = (n) => [...Array(n).keys()];

const G = (n) => ({ n, a: range(n).map(() => Array(n).fill(false)) });
const add = (g, u, v) => { g.a[u][v] = g.a[v][u] = true; };
const graph = (n, p = 0.5) => { const g = G(n); for (let i = 0; i < n; i++) for (let j = i + 1; j < n; j++) if (rnd() < p) add(g, i, j); return g; };
const grow = (g, m) => { const h = G(g.n + m); edges(g).forEach(([u, v]) => add(h, u, v)); return h; };
const edges = (g) => { const e = []; for (let i = 0; i < g.n; i++) for (let j = i + 1; j < g.n; j++) if (g.a[i][j]) e.push([i, j]); return e; };
const subsets = (n, f) => { for (let m = 0; m < 1 << n; m++) if (f(m)) return true; return false; };
const has = (m, i) => (m >> i) & 1;
const indep = (g, m) => edges(g).every(([u, v]) => !(has(m, u) && has(m, v)));
const clique = (g, m) => { for (let i = 0; i < g.n; i++) for (let j = i + 1; j < g.n; j++) if (has(m, i) && has(m, j) && !g.a[i][j]) return false; return true; };
const missed = (g, m) => edges(g).filter(([u, v]) => !has(m, u) && !has(m, v)).length;
const IS = (g, k) => subsets(g.n, (m) => bits(m) === k && indep(g, m));
const CLIQUE = (g, k) => subsets(g.n, (m) => bits(m) === k && clique(g, m));
const VC = (g, k) => subsets(g.n, (m) => bits(m) === k && missed(g, m) === 0);

const dig = (n, p = 0.3) => { const a = range(n).map((i) => range(n).map((j) => i !== j && rnd() < p)); return { n, a }; };
const dist = (g, s, t, skip = -1) => { const d = Array(g.n).fill(Infinity); if (s === skip) return Infinity; d[s] = 0; const q = [s]; while (q.length) { const u = q.shift(); for (let v = 0; v < g.n; v++) if (v !== skip && g.a[u][v] && d[v] === Infinity) { d[v] = d[u] + 1; q.push(v); } } return d[t]; };
const cyclic = (g) => range(g.n).some((v) => range(g.n).some((u) => g.a[v][u] && dist(g, u, v) < Infinity));
const perms = function* (a, k = 0) { if (k === a.length) yield a; for (let i = k; i < a.length; i++) { [a[k], a[i]] = [a[i], a[k]]; yield* perms(a, k + 1); [a[k], a[i]] = [a[i], a[k]]; } };
const hamPath = (g, s, t) => { for (const p of perms(range(g.n))) if (p[0] === s && p[g.n - 1] === t && p.every((v, i) => !i || g.a[p[i - 1]][v])) return true; return false; };
const hamCycle = (g) => { for (const p of perms(range(g.n))) if (p[0] === 0 && p.every((v, i) => g.a[p[(i + g.n - 1) % g.n]][v])) return true; return false; };

// נוסחה: רשימת פסוקיות, ליטרל = [משתנה, חיובי?]
const cnf = (n, m, k) => range(m).map(() => { const v = range(n); for (let i = 0; i < k; i++) { const j = int(i, n - 1); [v[i], v[j]] = [v[j], v[i]]; } return v.slice(0, k).map((x) => [x, rnd() < 0.5]); });
const lit = (a, [x, p]) => !!has(a, x) === p;
const sat = (f, a) => f.filter((c) => c.some((l) => lit(a, l))).length;
const maxSat = (f, n) => Math.max(...range(1 << n).map((a) => sat(f, a)));
const count = (f, n) => range(1 << n).filter((a) => sat(f, a) === f.length).length;
const subsetSum = (A, t) => subsets(A.length, (m) => A.reduce((s, x, i) => s + (has(m, i) ? x : 0), 0) === t);

const memo = new Map();
const binom = (a, b) => { if (b < 0 || b > a) return 0n; const id = a * 4096 + b; if (!memo.has(id)) memo.set(id, b === 0 || b === a ? 1n : binom(a - 1, b - 1) * BigInt(a) / BigInt(b)); return memo.get(id); };

const tests = {
  'IS ↔ VC (n-k)': () => { const g = graph(6), k = int(0, 6); return [IS(g, k), VC(g, 6 - k)]; },
  'IS → IS בגודל זוגי': () => { const g = graph(5), k = int(1, 4), h = G(10); edges(g).forEach(([u, v]) => { for (const i of [0, 1]) for (const j of [0, 1]) add(h, 2 * u + i, 2 * v + j); }); return [IS(g, k), IS(h, 2 * k)]; },
  'IS → IS בדרגות זוגיות': () => { const g = graph(6), k = int(1, 5), h = grow(g, 3); add(h, 6, 7); add(h, 7, 8); add(h, 6, 8); range(6).forEach((v) => { if (g.a[v].filter(Boolean).length % 2) add(h, v, 6); }); if (h.a.some((r) => r.filter(Boolean).length % 2)) throw Error('דרגה אי-זוגית'); return [IS(g, k), IS(h, k + 1)]; },
  'CLIQUE → קליקה מאוזנת': () => { const g = graph(5), k = int(1, 4), h = grow(g, k); for (let i = 5; i < 5 + k; i++) for (let j = 0; j < i; j++) add(h, i, j); return [CLIQUE(g, k), subsets(h.n, (m) => bits(m) === 2 * k && bits(m & 31) === k && clique(h, m))]; },
  'CLIQUE → קרוב ל-k-קליקה': () => { const g = graph(5), k = int(2, 5), h = grow(g, 4); for (let i = 5; i < 9; i++) for (let j = 0; j < i; j++) if (!((i === 6 && j === 5) || (i === 8 && j === 7))) add(h, i, j); return [CLIQUE(g, k), subsets(9, (m) => bits(m) === k + 4 && bits(m) * (bits(m) - 1) / 2 - edges(h).filter(([u, v]) => has(m, u) && has(m, v)).length <= 2)]; },
  'VC → Almost-VC (קשת אחת, k)': () => { const g = graph(6), k = int(1, 5), h = grow(g, 2); add(h, 6, 7); return [VC(g, k), subsets(8, (m) => bits(m) === k && missed(h, m) <= 1)]; },
  'VC → Almost-VC (שתי קשתות, k+1)': () => { const g = graph(6), k = int(1, 5), h = grow(g, 4); add(h, 6, 7); add(h, 8, 9); return [VC(g, k), subsets(10, (m) => bits(m) === k + 1 && missed(h, m) <= 1)]; },
  'VC → Min-Weight-SAT': () => { const g = graph(6), k = int(0, 6), f = edges(g).map((e) => e.map((v) => [v, true])); return [subsets(6, (m) => bits(m) <= k && !missed(g, m)), range(64).some((a) => sat(f, a) === f.length && bits(a) <= k)]; },
  'HAM-PATH → HAM-CYCLE': () => { const g = dig(5, 0.45), h = { n: 6, a: range(6).map((i) => range(6).map((j) => (i < 5 && j < 5 ? g.a[i][j] : (i === 4 && j === 5) || (i === 5 && j === 0)))) }; return [hamPath(g, 0, 4), hamCycle(h)]; },
  '3SAT → NAE-4SAT': () => { const f = cnf(4, int(10, 40), 3); return [count(f, 4) > 0, range(32).some((a) => f.every((c) => { const v = [...c.map((l) => lit(a, l)), !!has(a, 4)]; return v.some(Boolean) && !v.every(Boolean); }))]; },
  'SAT → יותר ממחצית ההשמות': () => { const f = cnf(4, int(10, 40), 3); return [count(f, 4) > 0, range(32).filter((a) => has(a, 4) || sat(f, a) === f.length).length > 16]; },
  'gap-3SAT → gap-4SAT': () => { const m = int(4, 12), f = cnf(4, m, 3), h = f.flatMap((c) => [[...c, [4, true]], [...c, [4, false]]]); return [m + maxSat(f, 4), maxSat(h, 5)]; },
  'SUBSET-SUM → יעד 2024t+11': () => { const A = range(6).map(() => int(1, 20)), t = int(1, 60); return [subsetSum(A, t), subsetSum([...A.map((x) => 2024 * x), 11], 2024 * t + 11)]; },
  'SUBSET-SUM → PARTITION': () => { const A = range(6).map(() => int(1, 15)), S = A.reduce((a, b) => a + b), t = int(0, S); return [subsetSum(A, t), subsetSum([...A, 2 * S - t, S + t], 2 * S)]; },
  '3COLOR → 3-צביעה שוויונית': () => { const g = graph(4, 0.8), col = (h, eq) => { const c = Array(h.n).fill(0), go = (i) => { if (i === h.n) return !eq || [0, 1, 2].every((x) => c.filter((y) => y === x).length * 3 === h.n); for (let x = 0; x < 3; x++) { if (range(i).every((j) => !h.a[i][j] || c[j] !== x)) { c[i] = x; if (go(i + 1)) return true; } } return false; }; return go(0); }; return [col(g), col(grow(g, 8), true)]; },
  'PATH → CYCLE (גרף מדורג)': () => { const n = 4, g = dig(n, 0.35), id = (v, i) => i * n + v, h = { n: n * n, a: range(n * n).map(() => Array(n * n).fill(false)) }; for (let i = 0; i < n; i++) { for (let u = 0; u < n; u++) for (let v = 0; v < n; v++) if (i < n - 1 && g.a[u][v]) h.a[id(u, i)][id(v, i + 1)] = true; h.a[id(n - 1, i)][id(0, 0)] = true; } return [dist(g, 0, n - 1) < Infinity, cyclic(h)]; },
  'אין-PATH → כל המסלולים דרך u': () => { const g = dig(5), h = { n: 6, a: [...g.a.map((r) => [...r, false]), Array(6).fill(false)] }; return [dist(g, 0, 4) === Infinity, dist(h, 0, 4, 5) === Infinity]; },
  'אין-PATH → מרחק לפחות n': () => { const g = dig(5); return [dist(g, 0, 4) === Infinity, dist(g, 0, 4) >= 5]; },
  'PATH → 2SAT לא ספיקה': () => { const g = dig(5), L = (v) => (v === 0 ? [0, true] : v === 4 ? [0, false] : [v, true]), no = ([x, p]) => [x, !p], f = [[[0, true], [0, true]]]; for (let u = 0; u < 5; u++) for (let v = 0; v < 5; v++) if (g.a[u][v]) f.push([no(L(u)), L(v)]); return [dist(g, 0, 4) < Infinity, count(f, 4) === 0]; },
  'VC → VC בדרגה לפחות d (d=3)': () => { const d = 3, n = 5, g = graph(n), k = int(0, 4), h = grow(g, 2 * d); for (let i = 0; i < d; i++) { for (let j = 0; j < d; j++) add(h, n + i, n + d + j); for (let v = 0; v < n; v++) add(h, n + i, v); } if (h.a.some((r) => r.filter(Boolean).length < d)) throw Error('דרגה נמוכה מדי'); return [VC(g, k), VC(h, k + d)]; },
  'PATH → DFA לא שקולים': () => { const n = 5, g = dig(n), D1 = { start: 0, acc: (q) => q === n - 1, go: (q, c) => (q < n && g.a[q][c] ? c : n) }, D2 = { start: 0, acc: () => false, go: () => 0 }; const seen = new Set(), q = [[D1.start, D2.start]]; let differ = false; while (q.length) { const [x, y] = q.pop(); if (seen.has(`${x},${y}`)) continue; seen.add(`${x},${y}`); if (D1.acc(x) !== D2.acc(y)) differ = true; range(n).forEach((c) => q.push([D1.go(x, c), D2.go(y, c)])); } return [dist(g, 0, n - 1) < Infinity, differ]; },
  'זיווג מושלם ↔ דטרמיננטה סימבולית': () => { const n = 4, P = 2147483629n, b = range(n).map(() => range(n).map(() => rnd() < 0.4)); const X = b.map((r) => r.map((e) => (e ? BigInt(int(1, 1e9)) : 0n))); let pm = false, det = 0n; for (const p of perms(range(n))) { let inv = 0; p.forEach((x, i) => range(i).forEach((j) => { if (p[j] > x) inv++; })); if (p.every((c, r) => b[r][c])) pm = true; det += (inv % 2 ? -1n : 1n) * p.reduce((m, c, r) => m * X[r][c], 1n); } return [pm, det % P !== 0n]; },
  'IS → IS בשני עותקים, k זוגי': () => { const g = graph(5), k = int(1, 4), h = G(10); edges(g).forEach(([u, v]) => { for (const i of [0, 5]) for (const j of [0, 5]) add(h, u + i, v + j); }); if (h.a.some((r) => r.filter(Boolean).length % 2)) throw Error('דרגה אי-זוגית'); return [IS(g, k), IS(h, 2 * k)]; },
  'CLIQUE → קליקה מגוונת': () => { const n = 4, g = graph(n), k = int(2, 4), h = G(n * k); edges(g).forEach(([u, v]) => { for (let i = 0; i < k; i++) for (let j = 0; j < k; j++) if (i !== j) add(h, i * n + u, j * n + v); }); const go = (i, c) => i === k || range(n).some((v) => c.every((u) => h.a[u][i * n + v]) && go(i + 1, [...c, i * n + v])); return [CLIQUE(g, k), go(0, [])]; },
  'HAM-PATH → המילטון+1': () => { const n = 5, g = dig(n, 0.45), a = range(n + 1).map((i) => range(n + 1).map((j) => (i < n && j < n ? g.a[i][j] : (i === 4 && j === n) || (i === n && j === 4)))), c = Array(n + 1).fill(0); c[0] = 1; const go = (u) => (u === 4 && c.every(Boolean)) || range(n + 1).some((v) => { if (!a[u][v] || c[v] === 2 || (c[v] === 1 && c.includes(2))) return false; c[v]++; const r = go(v); c[v]--; return r; }); return [hamPath(g, 0, 4), go(0)]; },
  'IS → כוכב אחרי מחיקה': () => { const g = graph(6), k = int(2, 5), h = grow(g, 1); range(6).forEach((v) => add(h, v, 6)); return [IS(g, k), range(7).some((c) => subsets(7, (m) => bits(m) === k && !has(m, c) && indep(h, m) && range(7).every((v) => !has(m, v) || h.a[c][v])))]; },
  'VC → כיסוי עם קודקוד נתון': () => { const g = graph(6), k = int(0, 5), h = grow(g, 1); range(6).forEach((v) => add(h, v, 6)); return [VC(g, k), subsets(7, (m) => has(m, 6) && bits(m) <= k + 1 && !missed(h, m))]; },
  'VC → כיסוי של חצי מהקשתות': () => { const g = graph(4), k = int(0, 3), e = edges(g).length, h = grow(g, 2 * e); for (let i = 0; i < e; i++) add(h, 4 + 2 * i, 5 + 2 * i); return [VC(g, k), subsets(h.n, (m) => bits(m) <= k && missed(h, m) <= e)]; },
  'PARTITION → שלוש קבוצות במשקל שווה': () => { const A = range(5).map(() => int(1, 8)), T = A.reduce((a, b) => a + b), W = [...A.map((x) => 2 * x), T], go = (i, s) => (i === W.length ? s.every((x) => x === T) : s.some((_, j) => go(i + 1, s.map((x, l) => (l === j ? x + W[i] : x))))); return [T % 2 === 0 && subsetSum(A, T / 2), go(0, [0, 0, 0])]; },
  'PATH → רכיב קשירות חזקה גדול': () => { const n = 4, g = dig(n), N = 3 * n, h = { n: N, a: range(N).map((i) => range(N).map((j) => (i < n && j < n ? g.a[i][j] : i < n ? i === n - 1 : j === 0))) }, d = range(N).map((v) => range(N).map((u) => dist(h, v, u) < Infinity)); return [dist(g, 0, n - 1) < Infinity, range(N).some((v) => range(N).filter((u) => d[v][u] && d[u][v]).length >= N / 2)]; },
  // סופר את כל הקליקות בגודל k' בגרף העננים, כולל קליקות שלוקחות רק חלק מענן. אם יש קליקה, מחפש ניחוש שנותן בדיוק אחת.
  'CLIQUE → UNIQUE-CLIQUE (עננים)': () => {
    const n = 4, g = graph(n), k = int(2, 4), cl = range(1 << n).filter((m) => m && clique(g, m)), sum = (m, a) => range(n).reduce((x, i) => x + (has(m, i) ? a[i] : 0), 0);
    let w, top; const max = Math.max(...cl.map(bits));
    do { w = range(n).map(() => int(1, 2 * n)); const s = cl.filter((m) => bits(m) === max).map((m) => sum(m, w)).sort((a, b) => b - a); top = s[0] !== s[1]; } while (!top);
    let one = false, any = false;
    for (let q = k; q <= n; q++) for (let r = 1; r <= 2 * n * q; r++) {
      const cloud = w.map((x) => 2 * n * q + x), K = 2 * n * q * q + r;
      let c = 0n; for (const m of cl) for (let t = m; t; t = (t - 1) & m) c += (bits(m ^ t) % 2 ? -1n : 1n) * binom(sum(t, cloud), K);
      if (c > 0n) any = true; if (c === 1n) one = true;
    }
    if (any !== one) throw Error('יש קליקות אבל אף ניחוש לא נותן קליקה יחידה');
    return [CLIQUE(g, k), one];
  },
};

let fail = 0;
for (const [name, t] of Object.entries(tests)) {
  let yes = 0; const N = 300;
  let ok = true;
  for (let i = 0; i < N && ok; i++) { const [a, b] = t(); if (a !== b) ok = false; if (a === true) yes++; }
  if (!ok) fail++;
  console.log(`${ok ? 'עבר ' : 'נכשל'} ${name}${typeof t()[0] === 'boolean' ? ` (${yes}/${N} מופעי כן)` : ''}`);
}
console.log(fail ? `${fail} רדוקציות נכשלו` : `כל ${Object.keys(tests).length} הרדוקציות עברו`);
process.exit(fail ? 1 : 0);
