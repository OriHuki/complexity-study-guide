// בדיקת שלמות התוכן: מבנה, כפילויות, הפניות וסוגריים מאוזנים בביטויים.
import { load } from './load.mjs';
const C = load(), errs = [];
const bad = (m) => errs.push(m);
const text = (where, s) => {
  if (typeof s !== 'string' || !s.trim()) return bad(`${where}: טקסט ריק`);
  for (const line of s.split('\n')) if ((line.match(/\$/g) || []).length % 2) bad(`${where}: מספר אי-זוגי של $ : ${line.slice(0, 60)}`);
  if (((s.match(/\*\*/g) || []).length) % 2) bad(`${where}: הדגשה לא סגורה`);
  if (/undefined|\.\.\.$/.test(s)) bad(`${where}: טקסט חשוד`);
  for (const line of s.replace(/\\/g, '').split('\n')) {
    const t = line.split('$');
    t.forEach((x, i) => {
      if (i % 2) {
        if (/[א-ת]/.test(x)) bad(`${where}: עברית בתוך ביטוי: ${x}`);
        if (/[א-ת]/.test(line) && /[⇒⇔→=≤≥<>∈]\s*$|^\s*[⇒⇔→]/.test(x)) bad(`${where}: ביטוי קטוע ליד עברית: ${x}`);
        let d = 0; for (const c of x) d += '{⟨[('.includes(c) ? 1 : '}⟩])'.includes(c) ? -1 : 0;
        if (d) bad(`${where}: סוגריים לא מאוזנים: ${x}`);
      } else if (/[א-ת]/.test(line) && x.replace(/[A-Za-z0-9] ?[→⇒⇔↔] ?[A-Za-z0-9]/g, '').match(/[→⇒⇔↔]/)) bad(`${where}: חץ בתוך משפט עברי: ${line.slice(0, 60)}`);
    });
  }
  const html = C.text.rich(s);
  // מונח לועזי או סימן יחס שנשאר מחוץ ל-bdi, או שני ביטויים צמודים, יוצגו בסדר הפוך.
  const outside = html.replace(/<bdi[^>]*>.*?<\/bdi>/g, '\u0002').replace(/<\/(p|li)>/g, '\n').replace(/<[^>]+>/g, '').replace(/&\w+;/g, '');
  if (/[A-Za-z≤≥∈⊆⊊]/.test(outside)) bad(`${where}: טקסט לועזי בלי כיוון: ${outside.match(/.{0,20}[A-Za-z≤≥∈⊆⊊].{0,20}/)[0]}`);
  if (/\u0002 ?\u0002/.test(outside)) bad(`${where}: שני ביטויים צמודים: ${s.slice(0, 70)}`);
  // פונקציה או אינדקס מחוץ ל-$…$ מתהפכים בתוך שורה עברית.
  if (/[A-Za-z][_(]/.test(s.replace(/\$[^$]*\$/g, ''))) bad(`${where}: סימון מחוץ לביטוי: ${s.replace(/\$[^$]*\$/g, '').match(/.{0,20}[A-Za-z][_(].{0,10}/)[0]}`);
  if (/\$|\\/.test(html)) bad(`${where}: סימון שלא רונדר`);
};
const seen = new Set();
const uniq = (w, s) => { const k = w.split(' ')[0] + s; if (seen.has(k)) bad(`${w}: כפול`); seen.add(k); };
for (const u of C.units) {
  u.sections.forEach((s, i) => { text(`${u.id} sec${i}`, s.h); text(`${u.id} sec${i}`, s.b); });
  for (const [kind, list] of Object.entries(u.inferred || {}))
    for (const i of list) if (kind === 'problems' ? !C.prob[i] || C.prob[i].u !== u.id : !C[kind][u.id][i]) bad(`${u.id}: inferred.${kind} מפנה לפריט שלא קיים: ${i}`);
  [...u.key, ...u.traps].forEach((k) => text(`${u.id} box`, k));
  C.mcq[u.id].forEach((q, i) => {
    const w = `mcq ${u.id}/${i}`;
    if (q.length < 5 || q[3].length !== 3) bad(`${w}: צריך תשובה אחת ושלושה מסיחים`);
    if (![1, 2, 3].includes(q[4])) bad(`${w}: רמה`);
    [q[0], q[1], q[2], ...q[3].flat()].forEach((s) => text(w, s));
    if (new Set([q[1], ...q[3].map((d) => d[0])]).size !== 4) bad(`${w}: שתי תשובות זהות`);
    uniq(w, q[0]);
  });
  C.tf[u.id].forEach((q, i) => { const w = `tf ${u.id}/${i}`; text(w, q[0]); text(w, q[2]); if (typeof q[1] !== 'boolean') bad(w); uniq(w, q[0]); });
  C.cards[u.id].forEach((c, i) => { const w = `card ${u.id}/${i}`; text(w, c[0]); text(w, c[1]); uniq(w, c[0]); });
}
for (const p of C.problems) { if (!C.unit[p.u] || ![1, 2, 3].includes(p.d)) bad(p.id); [p.title, p.q, p.sol, ...p.hints].forEach((s) => text(`prob ${p.id}`, s)); }
C.sheet.forEach(([u, , h, b]) => { if (!C.unit[u]) bad(`sheet ${h}`); text(`sheet ${h}`, h); text(`sheet ${h}`, b); });
for (const e of C.exams) {
  if (e.parts.reduce((a, p) => a + p.pts, 0) !== 100) bad(`${e.id}: הניקוד אינו 100`);
  for (const p of e.parts) { if (p.tf) p.tf.forEach(([u, i]) => C.tf[u][i] || bad(`${e.id}: tf ${u}/${i}`)); else if (!C.prob[p.prob]) bad(`${e.id}: ${p.prob}`); }
}
for (const e of C.past) for (const q of e.q) { text(`${e.t} שאלה ${q[0]}`, q[1]); q[2].split(' ').filter(Boolean).forEach((x) => C.prob[x] || C.items[x] || bad(`${e.t} שאלה ${q[0]}: ${x} לא קיים`)); }
const tpl = Object.fromEntries(C.templates.map((t) => [t.id, t]));
for (const t of C.templates) {
  const w = `tpl ${t.id}`;
  [t.title, t.when, t.ex.title, t.ex.b, ...t.check].forEach((s) => text(w, s));
  text(w, t.fill.replace(/\[\[|\]\]/g, ' , '));
  if (t.fill.split('[[').length !== t.fill.split(']]').length || !t.fill.includes('[[')) bad(`${w}: מקומות למילוי`);
  t.u.forEach((u) => C.unit[u] || bad(`${w}: יחידה ${u}`)); t.probs.forEach((p) => C.prob[p] || bad(`${w}: שאלה ${p}`));
  if (t.fig && !C.figs[t.fig]) bad(`${w}: איור ${t.fig}`);
}
const K = C.think;
K.signals.forEach(([a, b, id]) => { text('think signals', a); text('think signals', b); if (!tpl[id]) bad(`think: תבנית ${id}`); });
K.methods.forEach(([h, b, f]) => { text(`think ${h}`, h); text(`think ${h}`, b); if (f && !C.figs[f]) bad(`think: איור ${f}`); });
K.aloud.forEach((a) => { text(`think ${a.title}`, a.title); a.steps.forEach((s) => text(`think ${a.title}`, s)); if (a.prob && !C.prob[a.prob]) bad(`think: שאלה ${a.prob}`); });
['first', 'collapses', 'counter', 'twins', 'phrases'].forEach((k) => K[k].flat().filter((s) => s !== true).forEach((s) => text(`think ${k}`, s)));
// השבוע של כל מקור: בשבוע 9 היה שיעור חזרה (r), ומטלה 8 עוסקת בהרצאה 9.
const weekOf = (x) => { const n = +x.slice(1); return x[0] === 'r' ? 9 : x[0] === 'm' ? (n < 8 ? n : n + 2) : n < 9 ? n : n + 1; };
const defs = C.weeks.flatMap((w) => w.items);
C.weeks.forEach((w, i) => {
  if (w.n !== i + 1 || !/^\d+\.\d+$/.test(w.date)) bad(`שבוע ${w.n}: מספר או תאריך`);
  text(`שבוע ${w.n}`, w.title);
  for (const [s, k, u, t, b, note] of w.items) {
    const at = `הגדרה ${w.n}/${t}`;
    text(at, t); text(at, b); if (note !== undefined) text(at, note);
    if (!'cl'.includes(k) || !C.unit[u]) bad(`${at}: סוג או יחידה`);
    // ההגדרה שייכת לשבוע הראשון שבו היא הופיעה.
    if (!/^([htm]\d+|r[\d.]+)( ([htm]\d+|r[\d.]+))*$/.test(s) || Math.min(...s.split(' ').map(weekOf)) !== w.n) bad(`${at}: מקור ${s}`);
    if (defs.filter((d) => d[3] === t).length > 1) bad(`${at}: כפול`);
  }
});
for (const f of Object.values(C.figs)) {
  text(`fig ${f.id}`, f.title); text(`fig ${f.id}`, f.cap);
  if (/NaN|undefined/.test(f.svg)) bad(`fig ${f.id}: ערך חסר ב-SVG`);
  if (f.at && !(C.unit[f.at[0]] || { sections: [] }).sections[f.at[1]]) bad(`fig ${f.id}: סעיף לא קיים`);
  (f.probs || []).forEach((p) => C.prob[p] || bad(`fig ${f.id}: שאלה ${p}`));
}
// זיהוי נוסחאות בטקסט שנכתב ביד בלי $.
for (const [a, b] of [
  ['נבנה מכונת טיורינג M הפועלת על קלט <w>:', 'נבנה מכונת טיורינג $M$ הפועלת על קלט $⟨w⟩$:'],
  ['אם w ∈ L, אז V מקבל.', 'אם $w ∈ L$, אז $V$ מקבל.'],
  ['1. נבדוק ש-x ≠ y', '1. נבדוק ש-$x ≠ y$'],
  ['השפה ב-NP, לפי מוודא (verifier)', 'השפה ב-NP, לפי מוודא (verifier)'],
  ['L = {⟨G,k⟩ | יש ב-G קליקה}', '$L = {⟨G,k⟩ |$ יש ב-$G$ קליקה}'],
  ['קודקודים 0,1,…,n.', 'קודקודים $0,1,…,n$.'],
  ['זמן O(n^2) (פולינומי)', 'זמן $O(n^2)$ (פולינומי)'],
  ['כבר מסומן $x ∈ A$ ולכן M', 'כבר מסומן $x ∈ A$ ולכן M'],
]) if (C.text.auto(a) !== b) bad(`זיהוי נוסחה: ${a} נהפך ל: ${C.text.auto(a)}`);
const n = (o) => Object.values(o).flat().length;
console.log(`יחידות ${C.units.length} | אמריקאיות ${n(C.mcq)} | נכון/לא נכון ${n(C.tf)} | כרטיסיות ${n(C.cards)} | שאלות פתוחות ${C.problems.length} | מבחנים ${C.exams.length} | תבניות ${C.templates.length} | הגדרות ${defs.length} | איורים ${Object.keys(C.figs).length}`);
if (errs.length) { console.error(errs.join('\n')); process.exit(1); }
console.log('התוכן תקין');
