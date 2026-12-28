// "אורי המלך": צ'אט על חומר הקורס.
// חלון צף שנשאר פתוח מעל כל המסכים. שלושה מקורות לתשובות, לפי הסדר:
// 1. בתוך claude.ai: ‏window.claude, בחשבון של מי שצופה.
// 2. בכל מקום אחר: מפתח API שהמשתמש מכניס. הוא נשמר רק בדפדפן שלו ונשלח רק ל-api.anthropic.com.
// 3. בלי מפתח: חיפוש בתוכן האתר.
(function () {
  const C = window.CSG, S = C.store, { esc, inline, rich } = C.text;
  const NAME = 'אורי המלך';
  const KEEP = 30;          // הודעות שנשמרות בדפדפן
  const HISTORY = 8;        // הודעות קודמות שנשלחות עם כל שאלה
  const BUDGET = 13000;     // תווים של חומר מהאתר בכל שאלה

  /* ---------- חיפוש בתוכן האתר ---------- */
  const STOP = new Set('של על את זה זו זאת הוא היא הם הן אני אתה מה מי איך למה מתי איפה האם כל לא כן אם או גם רק יש אין בין עם כי אבל מאוד יותר אפשר צריך לי לך הסבר תסביר להסביר תן שאלה בשפה שפה the is of a to in and what how why'.split(' '));
  const words = (s) => (s.toLowerCase().replace(/[$*\\{}_^]/g, ' ').match(/[a-z0-9]+|[א-ת]+/g) || []);
  // שם בלי תחילית ("המחלקות", "ברדוקציה") מותאם גם לצורה שמופיעה בטקסט.
  const forms = (w) => (/^[והבלמכש][א-ת]{3,}$/.test(w) ? [w, w.slice(1)] : [w]);
  const terms = (s) => [...new Set(words(s).filter((w) => !STOP.has(w) && w.length > 1 || /^[pl]$/.test(w)).flatMap(forms))];
  let docs = null, df = null;
  const tplText = (t) => `${t.when}\nשלד:\n${t.fill.replace(/\[\[/g, '[').replace(/\]\]/g, ']')}\nדוגמה, ${t.ex.title}:\n${t.ex.b}\nבדיקה: ${t.check.join(' ')}`;
  function index() {
    docs = [];
    const add = (u, href, title, body, boost, inf) => docs.push({ u, href, title, body, boost, inf });
    for (const u of C.units) {
      u.sections.forEach((s) => add(u.id, `#unit-${u.id}`, s.h, s.b, 1.6, u.inf || s.inf));
      add(u.id, `#unit-${u.id}`, `לזכור: ${u.title}`, u.key.join('\n'), 1.2, u.inf);
      add(u.id, `#unit-${u.id}`, `מלכודות: ${u.title}`, u.traps.join('\n'), 1.2, u.inf);
      C.tf[u.id].forEach((t, i) => add(u.id, `#unit-${u.id}`, t[0], `${t[1] ? 'נכון' : 'לא נכון'}. ${t[2]}`, 0.8, C.items[`t-${u.id}-${i}`].inf));
    }
    C.flash.forEach((f) => add(f.u, `#unit-${f.u}`, f.front, f.back, 1, f.inf));
    C.sheet.forEach(([u, , h, b, inf]) => add(u, '#sheet', h, b, 1.1, inf || C.unit[u].inf));
    C.problems.forEach((p) => add(p.u, `#prob-${p.id}`, p.title, `${p.q}\nפתרון: ${p.sol}`, 1, p.inf));
    C.templates.forEach((t) => add(t.u[0], `#tpl-${t.id}`, `תבנית הוכחה: ${t.title}`, tplText(t), 1.8, t.inf));
    C.weeks.forEach((w) => w.items.forEach(([s, , u, t, b, note]) => add(u, '#definitions', `הגדרה: ${t}`, `${b}${note ? `\n${note}` : ''}\nהופיע ב: ${C.defs.names(s)}`, 1.3)));
    const K = C.think, rows = (list) => list.map((r) => r.filter((x) => typeof x === 'string').join(' | ')).join('\n');
    K.methods.forEach(([h, b]) => add('', '#think', h, b, 1.1));
    [['איך מתחילים שאלה', K.first], ['מה מסיקים מהנחה, קריסה של מחלקות', K.collapses], ['דוגמאות נגדיות', K.counter], ['בעיות דומות במחלקות שונות', K.twins], ['ניסוח מלא של תשובה', K.phrases]].forEach(([h, l]) => add('', '#think', h, rows(l), 1.1));
    df = new Map();
    docs.forEach((d) => {
      d.t = new Set(words(d.title).flatMap(forms));
      d.b = new Set(words(d.body).flatMap(forms));
      new Set([...d.t, ...d.b]).forEach((w) => df.set(w, (df.get(w) || 0) + 1));
    });
  }
  function search(query, n = 12) {
    if (!docs) index();
    const q = terms(query);
    const score = (d) => d.boost * q.reduce((a, w) => {
      const idf = Math.log(1 + docs.length / (df.get(w) || Infinity));
      return a + (d.t.has(w) ? 2.2 * idf : d.b.has(w) ? idf : 0);
    }, 0) / Math.log(8 + d.b.size);
    return docs.map((d) => ({ d, s: score(d) })).filter((x) => x.s > 0.5).sort((a, b) => b.s - a.s).slice(0, n).map((x) => x.d);
  }

  /* ---------- הפנייה ל-Claude ---------- */
  const RULES = `אתה "${NAME}", עוזר לימוד אישי בקורס תורת הסיבוכיות באוניברסיטה. אתה תוכנת AI ולא אדם.
ענה בעברית ברורה, עם מונחים מקצועיים באנגלית. דבר ישיר, חם וקצר. לרוב 3 עד 10 משפטים.

תוכן:
- התבסס קודם כול על "חומר מהאתר" שמצורף. אם התשובה לא שם, מותר להשתמש בידע כללי בסיבוכיות, ואז אמור במפורש שזה לא מופיע בחומר האתר.
- חומר שמסומן [INFERRED] הושלם ממבחני עבר ולא נלמד עדיין בהרצאה. ציין זאת אם אתה נשען עליו.
- דייק. בדוק כיווני רדוקציה, הנחות, ומה ידוע מול מה פתוח. אם אינך בטוח, אמור זאת. אל תמציא הפניות להרצאות או למבחנים.
- כשמבקשים עזרה בפתרון תרגיל, תן רמז אחד ושאלה מכוונת. תן פתרון מלא רק אם ביקשו אותו במפורש.
- כשמבקשים שתבחן, שאל שאלת הבנה **אחת**, חכה לתשובה, ואז אמור מה נכון, מה חסר, ומה התשובה המדויקת. אחר כך הצע שאלה נוספת.
- אם השאלה לא קשורה ללימודים, אמור זאת במשפט והצע לחזור לחומר.

עיצוב:
- כל ביטוי מתמטי או שם של מחלקה בתוך סימני דולר בודדים, עם תווי Unicode ולא פקודות LaTeX: $A ≤_P B$, $x ∈ L$, $2^{n^k}$, $NL = coNL$, $\\overline{SAT}$. בלי עברית בתוך הדולרים.
- התחל כל משפט במילה בעברית. נוסחה ארוכה בשורה נפרדת. בלי חיצים בתוך משפט בעברית.
- מותר **הדגשה**, רשימות עם "- " ומספור "1. ". בלי כותרות, טבלאות או בלוקי קוד.`;

  const log = () => (Array.isArray(S.s.chat) ? S.s.chat : (S.s.chat = [])).filter((m) => m && typeof m.text === 'string');

  function context(question) {
    const prev = log().filter((m) => m.role === 'user').slice(-2).map((m) => m.text).join(' ');
    const found = [...new Set([...search(question, 9), ...search(`${question} ${prev}`, 6)])];
    const ctx = topic();
    let left = BUDGET, out = '';
    if (ctx) { out += `### הקשר: על המסך של הסטודנט פתוח עכשיו "${ctx.label}"\n${ctx.text.slice(0, 7000)}\n\n`; left -= out.length; }
    for (const d of found) {
      const s = `### ${d.u ? C.unit[d.u].title : 'איך לגשת לשאלה'} / ${d.title}${d.inf ? ' [INFERRED]' : ''}\n${d.body}\n\n`;
      if (s.length > left) continue;
      out += s; left -= s.length;
    }
    return `${out}### נושאי האתר\n${C.units.map((u) => u.title + (u.inf ? ' [INFERRED]' : '')).join('; ')}`;
  }
  function turns(question) {
    const msgs = log().filter((m) => !m.err && !m.local).slice(-HISTORY - 1, -1);
    while (msgs.length && msgs[0].role !== 'user') msgs.shift();
    // שתי הודעות רצופות מאותו צד (אחרי תשובה שנכשלה) מאוחדות לאחת.
    const out = [];
    for (const t of [...msgs.map((m) => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text.slice(0, 3000) })),
      { role: 'user', content: `<חומר מהאתר>\n${context(question)}\n</חומר מהאתר>\n\nהשאלה:\n${question}` }]) {
      const last = out[out.length - 1];
      if (last && last.role === t.role) last.content += `\n\n${t.content}`; else out.push(t);
    }
    return out;
  }

  // התשובה יכולה להכיל LaTeX או Markdown שהאתר לא מכיר. מתרגמים לתחביר של האתר לפני הרינדור.
  const TEX = { leq: '≤', le: '≤', geq: '≥', ge: '≥', neq: '≠', ne: '≠', in: '∈', notin: '∉', subseteq: '⊆', subsetneq: '⊊', subset: '⊂', cup: '∪', cap: '∩', setminus: '∖', emptyset: '∅', varnothing: '∅', iff: '⇔', Leftrightarrow: '⇔', Rightarrow: '⇒', implies: '⇒', to: '→', rightarrow: '→', mapsto: '↦', land: '∧', wedge: '∧', lor: '∨', vee: '∨', neg: '¬', lnot: '¬', forall: '∀', exists: '∃', cdot: '·', times: '×', langle: '⟨', rangle: '⟩', ldots: '…', dots: '…', cdots: '…', infty: '∞', Sigma: 'Σ', delta: 'δ', Delta: 'Δ', varphi: 'φ', phi: 'φ', Phi: 'Φ', psi: 'ψ', epsilon: 'ε', varepsilon: 'ε', alpha: 'α', beta: 'β', Omega: 'Ω', Theta: 'Θ', Pr: 'Pr', log: 'log', det: 'det', max: 'max', min: 'min', oplus: '⊕', equiv: '≡', approx: '≈', mid: '|', quad: ' ', bar: '\\overline' };
  function tidy(s) {
    let t = s.replace(/\r/g, '').replace(/```\w*\n?/g, '').replace(/`([^`\n]*)`/g, '$1')
      .replace(/^#{1,6}\s+(.*)$/gm, (_, h) => `**${h.replace(/\*\*/g, '')}**`).replace(/^(\s*)[*•] /gm, '$1- ')
      .replace(/\\\[|\\\]|\$\$/g, '$').replace(/\\\(|\\\)/g, '$').replace(/\$\s*\n([^$\n]+)\n\s*\$/g, '\n$$$1$$\n');
    t = t.replace(/\\(?:text|mathrm|mathsf|mathbf|mathit|operatorname|textbf)\{([^{}]*)\}/g, '$1')
      .replace(/\\d?frac\{([^{}]*)\}\{([^{}]*)\}/g, '($1)/($2)').replace(/\\(?:left|right|big|Big|,|;|!)/g, '')
      .replace(/\\([A-Za-z]+)/g, (m, w) => (w === 'overline' ? m : TEX[w] || w));
    return t.split('\n').map((l) => ((l.match(/\$/g) || []).length % 2 ? l.replace(/\$([^$]*)$/, '$1') : l)).join('\n');
  }

  /* ---------- מקור 1: claude.ai ---------- */
  let sample = null, ask = null;
  const hosted = () => !!(window.claude && typeof window.claude.use === 'function');
  function connect() {
    if (!hosted()) return Promise.resolve(null);
    ask = ask || window.claude.use('sample').catch(() => null).then((s) => { sample = s; refresh(); return s; });
    return ask;
  }
  const wait = (ms) => new Promise((r) => { setTimeout(() => r(null), ms); });
  // deep: בדיקת הוכחה, שדורשת יותר חשיבה מתשובה בשיחה.
  async function viaHost(s, system, msgs, signal, onText, deep) {
    msgs[msgs.length - 1].content = `${system}\n\n${msgs[msgs.length - 1].content}`;
    const r = await s(msgs, { signal, cache: false, modelTier: deep ? 'complex' : 'default', onText: ({ text }) => onText(text) });
    return { text: r.text, cut: r.truncated };
  }

  /* ---------- מקור 2: מפתח API של המשתמש ---------- */
  // נשמר בנפרד מההתקדמות, כדי שלא ייכנס לגיבוי שמעתיקים בין מכשירים.
  const KEY = `${C.config.storageKey}-api`;
  const MODELS = [['claude-opus-5-6', 'Claude Opus 5.6, המדויק ביותר'], ['claude-sonnet-5-6', 'Claude Sonnet 5.6, זול יותר'], ['claude-haiku-5-5', 'Claude Haiku 5.5, הזול ביותר']];
  const stores = () => ['sessionStorage', 'localStorage'].flatMap((n) => { try { return [window[n]]; } catch (e) { return []; } });
  let api = null;            // { key, model, keep }
  for (const st of stores()) {
    try {
      const a = JSON.parse(st.getItem(KEY));
      if (a && typeof a.key === 'string' && MODELS.some(([m]) => m === a.model)) { api = { key: a.key, model: a.model, keep: !!a.keep }; break; }
    } catch (e) { /* אחסון חסום או תוכן ישן */ }
  }
  function setKey(next) {
    api = next;
    stores().forEach((st) => { try { st.removeItem(KEY); } catch (e) { /* אחסון חסום */ } });
    if (next) try { window[next.keep ? 'localStorage' : 'sessionStorage'].setItem(KEY, JSON.stringify(next)); } catch (e) { /* המפתח יישאר עד סגירת הדף */ }
  }
  // ספריית ה-SDK הרשמית נטענת רק כשיש מפתח. בקובץ היחיד היא מוטמעת כטקסט.
  let sdk = null;
  function loadSdk() {
    sdk = sdk || new Promise((ok, no) => {
      const el = document.createElement('script'), inlined = document.getElementById('sdk');
      if (inlined) el.textContent = inlined.textContent;
      else { el.src = 'vendor/anthropic.js'; el.onload = () => ok(window.CSG_Anthropic); el.onerror = () => { sdk = null; no(new Error('sdk')); }; }
      document.head.append(el);
      if (inlined) ok(window.CSG_Anthropic);
    });
    return sdk;
  }
  const client = async (key) => { const A = await loadSdk(); return new A({ apiKey: key, dangerouslyAllowBrowser: true }); };
  async function viaKey(system, messages, signal, onText, deep) {
    const { key, model } = api, c = await client(key);
    // כשמסנן בטיחות עוצר שאלה בטעות, השרת מנסה שוב במודל אחר. ב-Haiku האפשרות לא קיימת.
    const fallback = model.includes('haiku') ? {} : { betas: ['server-side-fallback-2026-07-01'], fallbacks: 'default' };
    let text = '';
    const stream = c.beta.messages.stream({ model, max_tokens: deep ? 32000 : 16000, system, output_config: { effort: deep ? 'high' : 'medium' }, messages, ...fallback }, { signal });
    stream.on('text', (d) => { text += d; onText(text); });
    const m = await stream.finalMessage();
    if (m.stop_reason === 'refusal') throw { code: 'refusal' };
    return { text: m.content.filter((b) => b.type === 'text').map((b) => b.text).join(''), cut: m.stop_reason === 'max_tokens' };
  }
  function keyError(e) {
    if (e && e.code) return e.code;
    const st = e && e.status;
    return st === 401 || st === 403 ? 'bad_key' : st === 429 ? 'api_limit' : st >= 500 ? 'busy' : st ? 'api' : 'network';
  }

  /* ---------- שיחה ---------- */
  let ctl = null, live = null;
  function push(m) { S.s.chat = [...log(), m].slice(-KEEP); S.save(); }
  const MEAN = ' בינתיים, זה מה שמצאתי באתר:';
  const ERR = {
    not_granted: 'כדי לענות אני צריך אישור להשתמש ב-Claude בדף הזה. אפשר לשאול שוב ולאשר.',
    rate_limited: 'הגעת למגבלת השימוש ב-Claude כרגע. אפשר לנסות שוב מאוחר יותר.',
    bad_key: 'המפתח לא התקבל. אפשר להחליף אותו בהגדרות המפתח.',
    api_limit: 'הגעת למגבלת הקצב או ההוצאה של המפתח. אפשר לנסות שוב עוד מעט.',
    busy: 'השרת של Claude עמוס כרגע. אפשר לנסות שוב עוד מעט.',
    api: 'הבקשה ל-Claude נדחתה. כדאי לבדוק שיש יתרה בחשבון ה-API ושהמודל זמין למפתח.',
    network: 'לא הצלחתי להתחבר ל-Claude. כדאי לבדוק את החיבור לאינטרנט.',
    refusal: 'מסנן הבטיחות של Claude עצר את התשובה. אפשר לנסח את השאלה אחרת.',
    no_source: 'אין כרגע חיבור ל-Claude. אפשר לרענן את הדף, או להכניס מפתח API דרך אורי המלך.',
    other: 'לא הצלחתי לקבל תשובה מ-Claude. אפשר לנסות שוב.',
  };
  // שגיאה מ-claude.ai מגיעה עם code, ושגיאה מה-SDK עם status.
  const errorText = (e) => ERR[keyError(e)] || ERR.other;
  // בקשה אחת בלי היסטוריה, למסכים אחרים באתר.
  async function askOnce(system, content, signal) {
    const s = sample || await Promise.race([connect(), wait(20000)]), msgs = [{ role: 'user', content }], idle = () => {};
    if (signal.aborted) throw { code: 'other' };
    if (!s && !api) throw { code: 'no_source' };
    return s ? viaHost(s, system, msgs, signal, idle, true) : viaKey(system, msgs, signal, idle, true);
  }
  const localRefs = (q) => search(q, 4).map((d) => ({ href: d.href, title: d.title, body: d.body.split('\nפתרון:')[0].slice(0, 700), inf: !!d.inf }));
  function local(q, err) {
    const refs = localRefs(q);
    push({ role: 'bot', local: true, err: !!err, text: err ? err + (refs.length ? MEAN : '') : refs.length ? 'זה מה שמצאתי באתר על השאלה:' : 'לא מצאתי באתר משהו שמתאים. אפשר לנסות עם מונח מרכזי, למשל Savitch או רדוקציה.', refs });
  }
  async function send(q) {
    q = q.trim().slice(0, 2000);
    if (!q || ctl) return;
    push({ role: 'user', text: q }); S.touchDay(); S.save();
    ctl = new AbortController(); live = ''; follow = true; refresh();
    const mine = ctl, onText = (t) => { live = t; paint(); };
    const s = sample || await Promise.race([connect(), wait(20000)]);
    if (!s && !api) local(q);
    else if (!mine.signal.aborted) {
      try {
        const r = await (s ? viaHost(s, RULES, turns(q), mine.signal, onText) : viaKey(RULES, turns(q), mine.signal, onText));
        push({ role: 'bot', text: r.text + (r.cut ? '\n\nהתשובה נקטעה. אפשר לבקש "תמשיך".' : '') });
      } catch (e) {
        if (mine.signal.aborted) { if (live) push({ role: 'bot', text: `${live}\n\n(נעצר)` }); }
        else local(q, errorText(e));
      }
    }
    ctl = null; live = null;
    if (!shown) { fresh = true; fab(); }
    refresh();
  }

  /* ---------- הנושא שעל המסך ---------- */
  const about = {
    unit: (id) => { const u = C.unit[id]; return { id: `unit:${id}`, label: u.title, href: `#unit-${id}`, text: [...u.sections.map((s) => `${s.h}: ${s.b}`), ...u.key].join('\n') }; },
    prob: (id) => { const p = C.prob[id]; return { id: `prob:${id}`, label: p.title, href: `#prob-${id}`, text: `${p.q}\nפתרון (לא לחשוף בלי בקשה מפורשת): ${p.sol}${C.write.context(id)}` }; },
    tpl: (id) => { const t = C.tpl[id]; return { id: `tpl:${id}`, label: `תבנית: ${t.title}`, href: `#tpl-${id}`, text: tplText(t) }; },
    item: (id, asked) => {
      const it = C.items[id];
      const text = it.kind === 'tf' ? `טענה: ${it.q}\n${it.truth ? 'נכון' : 'לא נכון'}. ${it.why}` : `שאלה: ${it.q}\n${it.opts.map((o) => `${o[2] ? 'תשובה נכונה' : 'מסיח שגוי'}: ${o[0]} (${o[1]})`).join('\n')}`;
      return { id: `item:${id}`, label: `${asked ? 'השאלה שעל המסך' : 'טעות'}: ${C.unit[it.u].title}`, href: asked ? '' : '#mistakes', text: asked === 'open' ? `הסטודנט עוד לא ענה. אל תגלה את התשובה הנכונה בלי בקשה מפורשת, גם לא ברמז ישיר.\n${text}` : text };
    },
  };
  let pinned = null, off = '';   // נושא שנבחר בקישור, ונושא שהוסר ידנית
  function onScreen() {
    const [, kind, id] = decodeURIComponent(location.hash).match(/^#(unit|prob)-(.+)$/) || [];
    if (kind && C[kind][id]) return about[kind](id);
    const q = C.quiz.current();
    return q ? about.item(q.id, q.open ? 'open' : 'done') : null;
  }
  const topic = () => { const t = pinned || onScreen(); return t && t.id !== off ? t : null; };

  /* ---------- תצוגה ---------- */
  const STARTERS = [
    ['תבחן אותי', 'תבחן אותי: שאל אותי שאלת הבנה אחת על נושא חשוב למבחן.'],
    ['NP מול coNP', 'למה אי אפשר להפוך את התשובה של NTM כדי לקבל את השפה המשלימה?'],
    ['NL במילים פשוטות', 'הסבר לי למה העדות ב-NL חייבת להיות read-once.'],
    ['Schwartz–Zippel', 'מה אומרת הלמה של Schwartz–Zippel ואיך היא עוזרת למצוא זיווג מושלם?'],
  ];
  const CROWN = '<svg viewBox="0 0 32 32" aria-hidden="true"><path d="M5 24 3 10l7.500 5.500L16 6l5.500 9.500L29 10l-2 14z"/><path d="M6 28h20" class="base"/></svg>';
  const bubble = (m) => (m.role === 'user'
    ? `<li class="me"><b class="who">אני</b><p>${inline(m.text.replace(/\$/g, '')).replace(/\n/g, '<br>')}</p></li>`
    : `<li class="bot"><b class="who">${NAME}</b>${rich(tidy(m.text))}${(m.refs || []).map((r) => `<div class="ref"><a href="${esc(r.href)}">${inline(r.title)}</a>${r.inf ? ' <span class="inf" dir="ltr">[INFERRED]</span>' : ''}${rich(r.body)}</div>`).join('')}</li>`);
  const note = () => {
    if (hosted()) return '<p class="hint">התשובות נכתבות על ידי Claude ונשענות על תוכן האתר. הן יכולות לטעות, אז כדאי לבדוק מול ההרצאה. השימוש נספר בחשבון Claude שלך.</p>';
    if (api) return `<p class="hint">התשובות נכתבות על ידי ${inline(MODELS.find(([m]) => m === api.model)[1].split(',')[0])} ונשענות על תוכן האתר. הן יכולות לטעות, והשימוש מחויב לפי המפתח שלך. <button type="button" class="link" data-keybox="1">הגדרות המפתח</button></p>`;
    return '<div class="notice"><p>כרגע אני רק מחפש בתוכן האתר. עם מפתח API של Claude אוכל לענות על שאלות חופשיות.</p><button type="button" data-keybox="1">להכניס מפתח API</button></div>';
  };
  let shown = false, big = false, keybox = false, busy = false, msg = '', draft = '', follow = true, fresh = false;
  const keyView = () => `<form id="key-form" class="keyform"><h3>מפתח API של Claude</h3>
      <p>יוצרים מפתח ב-<a href="https://platform.claude.com/settings/keys" target="_blank" rel="noopener noreferrer">Claude Console</a>. זה חשבון נפרד מ-claude.ai, והתשלום בו לפי שימוש. כדאי ליצור מפתח מיוחד לאתר הזה ולהגדיר מגבלת הוצאה.</p>
      <label for="key-in">מפתח</label><input id="key-in" type="password" dir="ltr" autocomplete="off" spellcheck="false" placeholder="${api ? 'שמור. אפשר להדביק חדש' : 'sk-ant-…'}">
      <label for="key-model">מודל</label><select id="key-model">${MODELS.map(([m, l]) => `<option value="${m}"${api && api.model === m ? ' selected' : ''}>${l}</option>`).join('')}</select>
      <label class="check"><input id="key-keep" type="checkbox"${api && api.keep ? ' checked' : ''}> לזכור במכשיר הזה גם אחרי סגירת הדפדפן</label>
      <p class="hint">המפתח נשמר רק בדפדפן שלך, נשלח רק לשרת של Anthropic, ולא נכנס לגיבוי. במחשב משותף עדיף לא לסמן את האפשרות לזכור.</p>
      <p role="status" class="keymsg">${esc(msg)}</p>
      <div class="go"><button type="submit" class="primary"${busy ? ' disabled' : ''}>${busy ? 'בודק…' : 'שמירה'}</button><button type="button" data-keybox="0">חזרה לשיחה</button>${api ? '<button type="button" class="link danger" id="key-del">מחיקת המפתח</button>' : ''}</div></form>`;
  const ctxLine = () => { const t = topic(); return t ? `<span>על: ${t.href ? `<a href="${t.href}">${inline(t.label)}</a>` : inline(t.label)}</span> <button type="button" class="link" data-ctxoff="${esc(t.id)}">להסיר</button>` : ''; };
  function talkView() {
    const l = log();
    return `<div class="talkbox" id="talkbox">${note()}
        <ol class="talk" aria-live="polite">${l.map(bubble).join('')}${live !== null ? '<li class="bot" id="live"></li>' : ''}</ol>
        ${l.length || live !== null ? '' : `<p>שואלים על החומר, מבקשים רמז לתרגיל, או נותנים לי לבחון אתכם.</p><div class="starters">${STARTERS.map(([t], i) => `<button type="button" data-starter="${i}">${inline(t)}</button>`).join('')}</div>`}</div>
      <form id="chat-form" class="composer"><p class="ctx" id="ctx">${ctxLine()}</p>
        <label for="chat-q" class="sr">השאלה שלך</label><textarea id="chat-q" rows="2" maxlength="2000" placeholder="מה לא ברור?">${esc(draft)}</textarea>
        <div class="go">${ctl ? '<button type="button" id="chat-stop">עצירה</button>' : '<button type="submit" class="primary">לשאול</button>'}${l.length && !ctl ? '<button type="button" class="link" id="chat-clear">שיחה חדשה</button>' : ''}</div></form>`;
  }
  const root = document.getElementById('chat'), button = document.getElementById('fab');
  function fab() {
    button.innerHTML = CROWN + (fresh ? '<i></i>' : '');
    button.setAttribute('aria-label', fresh ? `${NAME}: יש תשובה חדשה` : `לשאול את ${NAME}`);
    button.setAttribute('aria-expanded', shown);
    button.hidden = shown;
  }
  function paint() {
    const el = document.getElementById('live'), box = document.getElementById('talkbox');
    if (el) el.innerHTML = `<b class="who">${NAME}</b>${live ? rich(tidy(live)) : '<p class="hint">חושב…</p>'}`;
    // השאלה האחרונה עולה לראש החלון ונשארת שם, כדי לקרוא את התשובה מההתחלה.
    const mine = box && follow && [...box.querySelectorAll('.me')].pop();
    if (mine) box.scrollTop = mine.offsetTop - 8;
  }
  function refresh(focus) {
    root.hidden = !shown;
    document.body.classList.toggle('chat-open', shown && !big);
    if (!shown) return;
    const a = document.activeElement, had = focus || (root.contains(a) && a.id), box = document.getElementById('talkbox'), top = box ? box.scrollTop : null;
    const typed = document.getElementById('key-in') ? document.getElementById('key-in').value : '';
    root.classList.toggle('big', big);
    root.innerHTML = `<header><span class="crown">${CROWN}</span><h2 id="chat-t">${NAME}</h2><button type="button" id="chat-big" aria-pressed="${big}">${big ? 'הקטנה' : 'הגדלה'}</button><button type="button" id="chat-close">סגירה</button></header>${keybox ? keyView() : talkView()}`;
    if (keybox) document.getElementById('key-in').value = typed;
    const now = document.getElementById('talkbox');
    if (now && top !== null) now.scrollTop = top;
    paint();
    const f = had && document.getElementById(had);
    if (f) f.focus({ preventScroll: true });
  }
  function open(focus = true) {
    shown = true; fresh = false; follow = true; connect(); fab();
    refresh(focus && !keybox ? 'chat-q' : undefined);
  }
  function close() { shown = false; refresh(); fab(); button.focus({ preventScroll: true }); }
  async function saveKey() {
    if (busy) return;
    const typed = document.getElementById('key-in').value.trim(), key = typed || (api && api.key) || '';
    const next = { key, model: document.getElementById('key-model').value, keep: document.getElementById('key-keep').checked };
    if (!/^sk-ant-[\w-]{20,}$/.test(key) || key.startsWith('sk-ant-admin')) { msg = 'מפתח API מתחיל ב-sk-ant ואינו מפתח ניהול. כדאי להעתיק אותו שוב.'; refresh('key-in'); return; }
    const before = api; api = next; busy = true; msg = ''; refresh();
    try {
      await (await client(key)).models.retrieve(next.model);   // בדיקה בלי עלות
      setKey(next); keybox = false; busy = false; refresh('chat-q'); C.write.refresh();
    } catch (e) { api = before; busy = false; msg = ERR[keyError(e)] || ERR.other; refresh('key-in'); }
  }
  const narrow = () => window.matchMedia('(max-width:860px)').matches;

  C.chat = {
    open, close, forget() { setKey(null); refresh(); },
    ask: askOnce, errorText, TEX, ready: () => hosted() || !!api,
    link: (kind, id, text) => `<button type="button" class="ask" data-about="${kind}:${id}">${text}</button>`,
    // נקרא אחרי כל ציור של המסך הראשי, כדי שהצ'אט יידע על מה מסתכלים עכשיו.
    sync(moved) { if (moved) pinned = null; const el = document.getElementById('ctx'), h = ctxLine(); if (el && el.innerHTML !== h) el.innerHTML = h; },
    click(t) {
      const a = t.closest('[data-about], a[href="#chat"]');
      if (a) { if (a.dataset.about) { const [k, id] = a.dataset.about.split(':'); pinned = about[k](id); off = ''; } keybox = false; open(); return true; }
      if (t.closest('[data-openkey]')) { keybox = true; msg = ''; open(); refresh('key-in'); return true; }
      if (t.closest('#fab')) { open(); return true; }
      if (!root.contains(t)) return false;
      if (t.closest('a')) { if (narrow() && !t.closest('a[target]')) close(); return false; }
      const b = t.closest('button'); if (!b) return true;
      if (b.dataset.starter) send(STARTERS[b.dataset.starter][1]);
      else if (b.dataset.ctxoff) { off = b.dataset.ctxoff; pinned = null; refresh('chat-q'); }
      else if (b.dataset.keybox) { keybox = b.dataset.keybox === '1'; msg = ''; refresh(keybox ? 'key-in' : 'chat-q'); }
      else if (b.id === 'key-del') { setKey(null); C.write.refresh(); msg = 'המפתח נמחק מהדפדפן.'; document.getElementById('key-in').value = ''; refresh('key-in'); }
      else if (b.id === 'chat-stop') ctl.abort();
      else if (b.id === 'chat-clear') { S.s.chat = []; S.save(); refresh('chat-q'); }
      else if (b.id === 'chat-big') { big = !big; refresh('chat-big'); }
      else if (b.id === 'chat-close') close();
      return b.type !== 'submit';
    },
    input(t) { if (!root.contains(t)) return false; if (t.id === 'chat-q') draft = t.value; return true; },
    submit(f) {
      if (f.id === 'key-form') { saveKey(); return true; }
      if (f.id !== 'chat-form') return false;
      if (!ctl) { const q = draft; draft = ''; send(q); }
      return true;
    },
    key(e) {
      if (!root.contains(e.target)) return false;
      if (e.key === 'Escape') { e.preventDefault(); close(); }
      else if (e.target.id === 'chat-q' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); C.chat.submit(e.target.form); }
      return true;
    },
    search, tidy, turns,
  };
  ['wheel', 'touchmove'].forEach((n) => root.addEventListener(n, () => { follow = false; }, { passive: true }));
  fab();
})();
