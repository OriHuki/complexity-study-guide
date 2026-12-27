// "אורי המלך": צ'אט על חומר הקורס.
// בתוך claude.ai התשובות מגיעות מ-Claude (window.claude, בלי מפתח בקוד). בכל מקום אחר הדף מחפש בתוכן האתר.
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

  let ctx = null;            // שאלה או יחידה שממנה הגיעו לצ'אט: { label, text, href }
  const log = () => (Array.isArray(S.s.chat) ? S.s.chat : (S.s.chat = [])).filter((m) => m && typeof m.text === 'string');

  function context(question) {
    const prev = log().filter((m) => m.role === 'user').slice(-2).map((m) => m.text).join(' ');
    const found = [...new Set([...search(question, 9), ...search(`${question} ${prev}`, 6)])];
    let left = BUDGET, out = '';
    if (ctx) { out += `### הקשר: הסטודנט הגיע מהעמוד "${ctx.label}"\n${ctx.text.slice(0, 5000)}\n\n`; left -= out.length; }
    for (const d of found) {
      const s = `### ${C.unit[d.u].title} / ${d.title}${d.inf ? ' [INFERRED]' : ''}\n${d.body}\n\n`;
      if (s.length > left) continue;
      out += s; left -= s.length;
    }
    return `${out}### נושאי האתר\n${C.units.map((u) => u.title + (u.inf ? ' [INFERRED]' : '')).join('; ')}`;
  }
  function prompt(question) {
    const msgs = log().filter((m) => !m.err && !m.local).slice(-HISTORY - 1, -1);
    while (msgs.length && msgs[0].role !== 'user') msgs.shift();
    const turns = msgs.map((m) => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text.slice(0, 3000) }));
    // שתי הודעות רצופות מאותו צד (אחרי תשובה שנכשלה) מאוחדות לאחת.
    const out = [];
    for (const t of [...turns, { role: 'user', content: `${RULES}\n\n<חומר מהאתר>\n${context(question)}\n</חומר מהאתר>\n\nהשאלה:\n${question}` }]) {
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

  let sample = null, ask = null, mode = 'wait', ctl = null, live = null;
  function connect() {
    if (ask) return ask;
    if (!window.claude || typeof window.claude.use !== 'function') { mode = 'off'; return Promise.resolve(null); }
    ask = window.claude.use('sample').catch(() => null).then((s) => { sample = s; mode = s ? 'on' : 'off'; refresh(); return s; });
    return ask;
  }
  const wait = (ms) => new Promise((r) => { setTimeout(() => r(null), ms); });

  /* ---------- שיחה ---------- */
  function push(m) { S.s.chat = [...log(), m].slice(-KEEP); S.save(); }
  const ERR = {
    not_granted: 'כדי לענות אני צריך אישור להשתמש ב-Claude בדף הזה. אפשר לשאול שוב ולאשר. בינתיים, זה מה שמצאתי באתר:',
    rate_limited: 'הגעת למגבלת השימוש ב-Claude כרגע. אפשר לנסות שוב מאוחר יותר. בינתיים, זה מה שמצאתי באתר:',
    other: 'לא הצלחתי לקבל תשובה מ-Claude. אפשר לנסות שוב. בינתיים, זה מה שמצאתי באתר:',
  };
  const localRefs = (q) => search(q, 4).map((d) => ({ href: d.href, title: d.title, body: d.body.split('\nפתרון:')[0].slice(0, 700), inf: !!d.inf }));
  function local(q, err) {
    const refs = localRefs(q);
    push({ role: 'bot', local: true, err: !!err, text: err || (refs.length ? 'זה מה שמצאתי באתר על השאלה:' : 'לא מצאתי באתר משהו שמתאים. אפשר לנסות עם מונח מרכזי, למשל Savitch או רדוקציה.'), refs });
  }
  async function send(q) {
    q = q.trim().slice(0, 2000);
    if (!q || ctl) return;
    push({ role: 'user', text: q }); S.touchDay(); S.save();
    ctl = new AbortController(); live = ''; refresh(true);
    const mine = ctl;
    const s = sample || await Promise.race([connect(), wait(20000)]);
    if (!s) { local(q); }
    else if (!mine.signal.aborted) {
      try {
        const r = await s(prompt(q), { signal: mine.signal, cache: false, modelTier: 'default', onText: ({ text }) => { live = text; paint(); } });
        push({ role: 'bot', text: r.text + (r.truncated ? '\n\nהתשובה נקטעה. אפשר לבקש "תמשיך".' : '') });
      } catch (e) {
        if (mine.signal.aborted) { if (live) push({ role: 'bot', text: `${live}\n\n(נעצר)` }); }
        else local(q, ERR[e && e.code] || ERR.other);
      }
    }
    ctl = null; live = null; refresh(true);
  }

  /* ---------- תצוגה ---------- */
  const STARTERS = [
    ['תבחן אותי', 'תבחן אותי: שאל אותי שאלת הבנה אחת על נושא חשוב למבחן.'],
    ['NP מול coNP', 'למה אי אפשר להפוך את התשובה של NTM כדי לקבל את השפה המשלימה?'],
    ['NL במילים פשוטות', 'הסבר לי למה העדות ב-NL חייבת להיות read-once.'],
    ['Schwartz–Zippel', 'מה אומרת הלמה של Schwartz–Zippel ואיך היא עוזרת למצוא זיווג מושלם?'],
  ];
  const bubble = (m) => (m.role === 'user'
    ? `<li class="me"><b class="who">אני</b><p>${inline(m.text.replace(/\$/g, '')).replace(/\n/g, '<br>')}</p></li>`
    : `<li class="bot"><b class="who">${NAME}</b>${rich(tidy(m.text))}${(m.refs || []).map((r) => `<div class="ref"><a href="${esc(r.href)}">${inline(r.title)}</a>${r.inf ? ' <span class="inf" dir="ltr">[INFERRED]</span>' : ''}${rich(r.body)}</div>`).join('')}</li>`);
  const note = () => (mode === 'off'
    ? '<p class="notice">כאן אני רק מחפש בתוכן האתר ומביא את הקטעים המתאימים. תשובות חופשיות עובדות כשפותחים את האתר בתוך claude.ai.</p>'
    : '<p class="hint">התשובות נכתבות על ידי Claude ונשענות על תוכן האתר. הן יכולות לטעות, אז כדאי לבדוק מול ההרצאה. השימוש נספר בחשבון Claude שלך.</p>');
  function view() {
    connect();
    const l = log();
    return `<div class="chat"><header class="top"><h1>${NAME}</h1><p>שואלים על החומר, מבקשים רמז לתרגיל, או נותנים לו לבחון אתכם.</p>${note()}</header>
      <ol class="talk" id="talk" aria-live="polite">${l.map(bubble).join('')}${live !== null ? '<li class="bot" id="live"></li>' : ''}</ol>
      ${l.length || live !== null ? '' : `<div class="starters">${STARTERS.map(([t], i) => `<button type="button" data-starter="${i}">${inline(t)}</button>`).join('')}</div>`}
      <form id="chat-form" class="composer">${ctx ? `<p class="ctx">על: <a href="${ctx.href}">${inline(ctx.label)}</a> <button type="button" class="link" data-ctxoff="1">להסיר</button></p>` : ''}
        <label for="chat-q" class="sr">השאלה שלך</label><textarea id="chat-q" rows="2" maxlength="2000" placeholder="מה לא ברור?">${esc(draft)}</textarea>
        <div class="go">${ctl ? '<button type="button" id="chat-stop">עצירה</button>' : '<button type="submit" class="primary">לשאול</button>'}${l.length && !ctl ? '<button type="button" class="link" id="chat-clear">שיחה חדשה</button>' : ''}<small>Enter שולח, Shift+Enter יורד שורה</small></div></form></div>`;
  }
  let draft = '';
  const here = () => location.hash === '#chat';
  function paint() {
    const el = document.getElementById('live'); if (!el) return;
    const near = window.innerHeight + window.scrollY > document.documentElement.scrollHeight - 160;
    el.innerHTML = `<b class="who">${NAME}</b>${live ? rich(tidy(live)) : '<p class="hint">חושב…</p>'}`;
    if (near) window.scrollTo(0, document.documentElement.scrollHeight);
  }
  function refresh(down) {
    if (!here()) return;
    const had = document.activeElement && document.activeElement.id === 'chat-q';
    C.render(had || down ? 'chat-q' : undefined); paint();
    // השאלה האחרונה עולה לראש המסך, כדי לקרוא את התשובה מההתחלה.
    const mine = down && [...document.querySelectorAll('.talk > .me')].pop();
    if (mine) mine.scrollIntoView({ block: 'start' });
  }
  const about = {
    unit: (id) => { const u = C.unit[id]; return { label: u.title, href: `#unit-${id}`, text: [...u.sections.map((s) => `${s.h}: ${s.b}`), ...u.key].join('\n') }; },
    prob: (id) => { const p = C.prob[id]; return { label: p.title, href: `#prob-${id}`, text: `${p.q}\nפתרון (לא לחשוף בלי בקשה מפורשת): ${p.sol}` }; },
    item: (id) => { const it = C.items[id]; return { label: `טעות ב: ${C.unit[it.u].title}`, href: '#mistakes', text: it.kind === 'tf' ? `טענה: ${it.q}\n${it.truth ? 'נכון' : 'לא נכון'}. ${it.why}` : `שאלה: ${it.q}\n${it.opts.map((o) => `${o[2] ? 'תשובה נכונה' : 'מסיח שגוי'}: ${o[0]} (${o[1]})`).join('\n')}` }; },
  };

  C.chat = {
    view, paint,
    link: (kind, id, text) => `<a href="#chat" data-about="${kind}:${id}">${text}</a>`,
    click(t) {
      const a = t.closest('a[data-about]');
      if (a) { const [k, id] = a.dataset.about.split(':'); ctx = about[k](id); return true; }
      const b = t.closest('button'); if (!b) return false;
      if (b.dataset.starter) { send(STARTERS[b.dataset.starter][1]); return true; }
      if (b.dataset.ctxoff) { ctx = null; refresh(); return true; }
      if (b.id === 'chat-stop') { ctl.abort(); return true; }
      if (b.id === 'chat-clear') { S.s.chat = []; ctx = null; S.save(); refresh(); return true; }
      return false;
    },
    input(t) { if (t.id !== 'chat-q') return false; draft = t.value; return true; },
    submit() { if (ctl) return; const q = draft; draft = ''; send(q); },
    search, tidy, prompt,
  };
})();
