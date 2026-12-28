// שכבת הבסיס: שמירה בדפדפן, רינדור טקסט ומתמטיקה, ואינדקס של כל פריטי התרגול.
(function () {
  const C = window.CSG;

  /* ---------- שמירה ---------- */
  const blank = () => ({
    v: 1, status: {}, notes: {}, cards: {}, q: {}, wrong: {}, probs: {}, pnotes: {},
    days: {}, examDate: '', theme: 'light', exam: null, best: 0, chat: [], grades: {}, ownq: '',
  });
  let state = blank();
  let persistent = true;

  function load() {
    try {
      const raw = localStorage.getItem(C.config.storageKey);
      if (raw) state = merge(JSON.parse(raw));
    } catch (e) { persistent = false; }
  }
  // קלט חיצוני (גיבוי או אחסון ישן) נכנס רק אם הסוג של כל שדה תואם.
  function merge(raw) {
    const out = blank();
    if (!raw || typeof raw !== 'object') return out;
    for (const k of Object.keys(out)) {
      if (!(k in raw) || raw[k] == null) continue;
      if (out[k] === null || typeof raw[k] === typeof out[k]) out[k] = raw[k];
    }
    return out;
  }
  function save() {
    try { localStorage.setItem(C.config.storageKey, JSON.stringify(state)); }
    catch (e) { persistent = false; }
  }

  const dayKey = (d = new Date()) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

  function touchDay(n = 1) {
    const k = dayKey();
    state.days[k] = (state.days[k] || 0) + n;
  }
  function streak() {
    let n = 0;
    const d = new Date();
    d.setHours(12, 0, 0, 0);
    if (!state.days[dayKey(d)]) d.setDate(d.getDate() - 1);
    while (state.days[dayKey(d)]) { n++; d.setDate(d.getDate() - 1); }
    return n;
  }
  function daysToExam() {
    const [y, m, d] = (state.examDate || C.config.examDate).split('-').map(Number);
    const now = new Date();
    return Math.round((Date.UTC(y, m - 1, d) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
  }

  C.store = {
    get s() { return state; }, get persistent() { return persistent; },
    save, touchDay, streak, daysToExam, dayKey,
    export: () => JSON.stringify(state),
    import(text) { state = merge(JSON.parse(text)); save(); },
    reset() { state = blank(); save(); },
  };

  /* ---------- טקסט ומתמטיקה ---------- */
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // קבוצה בסוגריים מסולסלים החל מ-i (s[i] === '{'). מחזיר [תוכן, אינדקס אחרי הסוגר].
  function group(s, i) {
    let depth = 0;
    for (let j = i; j < s.length; j++) {
      if (s[j] === '{') depth++;
      else if (s[j] === '}' && --depth === 0) return [s.slice(i + 1, j), j + 1];
    }
    return [s.slice(i + 1), s.length];
  }
  function mathInner(s) {
    let out = '';
    for (let i = 0; i < s.length;) {
      if (s.startsWith('overline{', i)) {
        const [g, j] = group(s, i + 8);
        out += `<span class="ov">${mathInner(g)}</span>`; i = j;
      } else if ((s[i] === '^' || s[i] === '_') && i + 1 < s.length) {
        const tag = s[i] === '^' ? 'sup' : 'sub';
        let g, j;
        if (s[i + 1] === '{') [g, j] = group(s, i + 1);
        else { g = [...s.slice(i + 1)][0]; j = i + 1 + g.length; }
        out += `<${tag}>${mathInner(g)}</${tag}>`; i = j;
      } else { out += esc(s[i]); i++; }
    }
    return out;
  }
  // מקף בין שמות (SUBSET-SUM) לא נשבר בין שורות; כל מקף אחר הוא סימן חיסור.
  const dashes = (s) => s.replace(/([A-Z]{2,})-(?=[0-9]*[A-Z]{2,})/g, '$1\u2011').replace(/-/g, '\u2212');
  // שמות מחלקות ובעיות (NP, SUBSET-SUM) נראים כמו מונחים בטקסט; שאר הביטויים בגופן מתמטי.
  // ביטוי עם יחס או פעולה מקבל גם רקע עדין, שמסמן איפה הנוסחה מתחילה ונגמרת.
  const kind = (s) => {
    if (/^(co)?[A-Z0-9-]{2,}$/.test(s) && /[A-Z]{2}/.test(s)) return 'l';
    return `m${/[=≠≤≥<>∈∉⊆⊊⇒⇔→↦∪∩∧∨⊕≡]/.test(s.replace(/[_^]\{[^}]*\}/g, '')) && s.length > 2 && !/^≤_/.test(s) ? ' f' : ''}${s.length > 26 ? ' long' : ''}`;
  };
  const math = (s) => `<bdi dir="ltr" class="${kind(s)}">${mathInner(dashes(s).replace(/·/g, '\u2009·\u2009'))}</bdi>`;

  // ביטוי שמתחיל בסימן יחס ("בגודל ≤k") נקרא הפוך בתוך משפט עברי, ולכן הסימן הופך למילים.
  const REL = /^\s*([≤≥<>])(?!_)\s*/;
  const WORDS = { '≤': 'לכל היותר ', '≥': 'לפחות ', '<': 'פחות מ-', '>': 'יותר מ-' };

  // כל מונח לועזי (כולל "3SAT ≤ CLIQUE") מבודד משמאל לימין. פסיק או נקודה מסיימים את היחידה,
  // כדי שרשימות ומשפטים ימשיכו לזרום מימין לשמאל.
  const TERM = /[A-Za-zÀ-ÿ0-9¬][A-Za-zÀ-ÿ0-9¬+/'–→-]*(?:\.\d+)?(?:(?: [≤≥=≠∈∉∩∪⊆⊊+→] | )[A-Za-zÀ-ÿ0-9¬][A-Za-zÀ-ÿ0-9¬+/'–→-]*)*/g;
  function terms(s, wrap) {
    let out = '', at = 0;
    for (const m of s.matchAll(TERM)) {
      const term = m[0].replace(/['–→-]+$/, '');
      out += esc(s.slice(at, m.index)) + wrap(term);
      at = m.index + term.length;
    }
    return out + esc(s.slice(at));
  }
  const latin = (s) => terms(s, (w) => `<bdi dir="ltr" class="l">${esc(w)}</bdi>`);
  // לטקסט שאי אפשר לשים בו תגיות (option, title): תווי בידוד של Unicode.
  const flat = (s) => terms(s.replace(/[$\\*]/g, ''), (w) => `\u2066${esc(w)}\u2069`);

  // מילה לועזית שצמודה לביטוי (gap-3SAT[α,1], EXP-hard, SUBSET-SUM ∈ P) נכנסת איתו לאותה יחידה,
  // אחרת הדפדפן מסדר את שני החלקים מימין לשמאל.
  function glue(t) {
    for (let i = 1; i < t.length; i += 2) {
      while (t[i + 1] === '-' && i + 2 < t.length) t.splice(i, 3, `${t[i]}\u2011${t[i + 2]}`);
      const after = (t[i + 1] || '').match(/^-[A-Za-z][A-Za-z-]*/);
      if (after) { t[i] += after[0].replace(/-/g, '\u2011'); t[i + 1] = t[i + 1].slice(after[0].length); }
      const before = t[i - 1].match(/[A-Za-z0-9][A-Za-z0-9-]*\s?$/);
      // סימן יחס לבדו (3SAT ≤_P CLIQUE) לוקח איתו גם את המילה שאחריו
      const next = /[≤≥=∈∉⊆⊊](_\{?[A-Za-z]+\}?)?\s*$/.test(t[i]) && (t[i + 1] || '').match(/^\s?[A-Za-z0-9][A-Za-z0-9-]*/);
      if (next) { t[i] += next[0].replace(/-/g, '\u2011'); t[i + 1] = t[i + 1].slice(next[0].length); }
      if (before) { t[i] = before[0].replace(/-/g, '\u2011') + t[i]; t[i - 1] = t[i - 1].slice(0, before.index); }
    }
    return t;
  }
  // שורה אחת: מפצלים לפי $, ומבודדים כל ביטוי וכל מונח לועזי.
  function inline(line) {
    const t = glue(line.replace(/\\/g, '').split('$'));
    const text = (x) => latin(x).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*\*/g, '\u0001');
    let out = '';
    for (let i = 0; i < t.length; i++) {
      if (i % 2 === 0) { out += text(t[i]); continue; }
      const rel = t[i].match(REL);
      if (rel) {
        out = out.replace(/([א-ת])-$/, '$1') + WORDS[rel[1]];
        out += math(t[i].slice(rel[0].length));
      } else out += math(t[i]);
    }
    // הדגשה שנפתחה לפני ביטוי ונסגרה אחריו
    let open = false;
    return out.replace(/\u0001/g, () => ((open = !open) ? '<b>' : '</b>'));
  }
  function rich(src) {
    const out = [];
    let list = null;
    const close = () => { if (list) { out.push(`</${list}>`); list = null; } };
    for (const raw of String(src).split('\n')) {
      const line = raw.trim();
      const ul = line.match(/^- (.*)/), ol = line.match(/^\d+\. (.*)/);
      if (ul || ol) {
        const tag = ul ? 'ul' : 'ol';
        if (list !== tag) { close(); out.push(`<${tag}>`); list = tag; }
        out.push(`<li>${inline((ul || ol)[1])}</li>`);
      } else {
        close();
        if (line) out.push(`<p${/^\$[^$]+\$\.?$/.test(line) ? ' class="eq"' : ''}>${inline(line)}</p>`);
      }
    }
    close();
    return out.join('');
  }
  // טקסט רגיל, בלי סימוני התחביר: להעתקה ולתיאור איורים.
  const plain = (s) => s.replace(/\*\*|[$\\]/g, '');
  // טקסט שנכתב ביד, בלי סימני $: כל רצף לא עברי שיש בו סימן מתמטי הופך לביטוי.
  const MATHY = /[=≠≤≥<>∈∉⊆⊊⊂⇒⇔→↦∪∩∖∅∧∨⊕≡¬∀∃⟨⟩{}|^_+*·×/()α-ωΓ-Ω]|^[A-Za-z]$|^(?:[A-Za-z0-9]{1,2}|…)(?:\s?,\s?(?:[A-Za-z0-9]{1,2}|…))+$/;
  const PAIRS = { ')': '(', '}': '{', '⟩': '⟨', ']': '[' };
  function autoRun(run) {
    let [, head, body, tail] = run.match(/^([\s\-–.,:;?!"'׳״]*)([^]*?)([\s\-–.,:;?!"'׳״]*)$/);
    // סוגר שהזוג שלו נמצא מעבר לטקסט עברי נשאר מחוץ לביטוי.
    for (let go = true; go && body;) {
      const open = []; let stray = -1;
      [...body].forEach((c, i) => { if ('({⟨['.includes(c)) open.push([c, i]); else if (PAIRS[c]) { if (open.length && open[open.length - 1][0] === PAIRS[c]) open.pop(); else stray = i; } });
      const cut = (n) => { const m = body.slice(n).match(/^\s*/)[0].length; head += body.slice(0, n + m); body = body.slice(n + m); };
      go = false;
      if (open.length && open[0][1] === 0) { cut(1); go = true; }
      else if (open.length && open[open.length - 1][1] === body.length - 1) { const b = body.slice(0, -1).trimEnd(); tail = body.slice(b.length) + tail; body = b; go = true; }
      else if (stray === body.length - 1 && stray >= 0) { const b = body.slice(0, -1).trimEnd(); tail = body.slice(b.length) + tail; body = b; go = true; }
    }
    const words = body.replace(/^\(|\)$/g, '');
    if (!body || /^[A-Za-z][A-Za-z'-]+( [A-Za-z][A-Za-z'-]*)*$/.test(words) || !MATHY.test(body)) return run;
    return `${head}$${body}$${tail}`;
  }
  const auto = (s) => s.split('\n').map((l) => {
    if (l.includes('$')) return l;
    const [, mark, rest] = l.match(/^(\s*(?:\d+\.|-)\s+)?(.*)$/);
    return (mark || '') + rest.replace(/(^|[^A-Za-z0-9)}])<([^\s<>=א-ת][^<>=א-ת]*)>/g, '$1⟨$2⟩').split('**').map((x) => x.replace(/[^א-ת]+/g, autoRun)).join('**');
  }).join('\n');
  C.text = { esc, inline, rich, flat, plain, auto };

  /* ---------- אינדקס פריטים ---------- */
  C.unit = Object.fromEntries(C.units.map((u) => [u.id, u]));
  // האם פריט הושלם ממבחנים ולא מהרצאה: כל היחידה (inf) או פריט שרשום ב-inferred שלה.
  const inferred = (u, kind, i) => !!u.inf || ((u.inferred || {})[kind] || []).includes(i);
  C.items = {};
  C.units.forEach((u) => {
    (C.mcq[u.id] || []).forEach((q, i) => {
      const id = `m-${u.id}-${i}`;
      C.items[id] = { id, u: u.id, kind: 'mcq', q: q[0], opts: [[q[1], q[2], true], ...q[3].map((d) => [d[0], d[1], false])], d: q[4], src: q[5] || '', inf: inferred(u, 'mcq', i) };
    });
    (C.tf[u.id] || []).forEach((q, i) => {
      const id = `t-${u.id}-${i}`;
      C.items[id] = { id, u: u.id, kind: 'tf', q: q[0], truth: q[1], why: q[2], d: q[3], src: q[4] || '', inf: inferred(u, 'tf', i) };
    });
  });
  C.flash = C.units.flatMap((u) => (C.cards[u.id] || []).map((c, i) => ({ id: `f-${u.id}-${i}`, u: u.id, front: c[0], back: c[1], inf: inferred(u, 'cards', i) })));
  C.problems.forEach((p) => { p.inf = inferred(C.unit[p.u], 'problems', p.id); });
  C.prob = Object.fromEntries(C.problems.map((p) => [p.id, p]));
  C.levels = { 1: 'בסיס', 2: 'בינוני', 3: 'מאתגר' };
  C.statuses = { 0: 'לא התחלתי', 1: 'בחזרה', 2: 'שולט/ת' };

  // רישום תשובה: סטטיסטיקה, יומן טעויות ותור חזרה. פריט יוצא מהתור אחרי שתי תשובות נכונות ברצף.
  C.record = function (id, ok, chosen) {
    const r = state.q[id] || (state.q[id] = { n: 0, ok: 0 });
    r.n++; if (ok) r.ok++; r.last = ok ? 1 : 0;
    const w = state.wrong[id];
    if (!ok) state.wrong[id] = { times: (w ? w.times : 0) + 1, at: Date.now(), chosen: String(chosen || ''), fixed: 0 };
    else if (w && w.fixed < 2) w.fixed++;
    touchDay(); save();
  };
  C.queue = () => Object.keys(state.wrong).filter((id) => C.items[id] && state.wrong[id].fixed < 2);
  C.unitStats = function (u) {
    let n = 0, ok = 0, seen = 0, total = 0;
    for (const it of Object.values(C.items)) {
      if (it.u !== u) continue;
      total++;
      const r = state.q[it.id];
      if (r) { seen++; n += r.n; ok += r.ok; }
    }
    return { total, seen, acc: n ? Math.round(100 * ok / n) : null };
  };
  C.shuffle = function (a) {
    a = a.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  };
  load();
})();
