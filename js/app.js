// מסכים, ניתוב לפי hash ואירועים.
(function () {
  const C = window.CSG, S = C.store, { esc, inline, rich, flat } = C.text;
  const $ = (id) => document.getElementById(id);
  const main = $('main');
  const nav = [
    ['', [['home', 'בית'], ['chat', 'לשאול את אורי המלך']]],
    ['ללמוד', [['learn', 'סיכומים לפי נושא'], ['cards', 'כרטיסיות'], ['sheet', 'דף נוסחאות'], ['definitions', 'הגדרות לפי שבועות'], ['templates', 'תבניות הוכחה'], ['think', 'איך לגשת לשאלה'], ['lab', 'מעבדה']]],
    ['לתרגל', [['quiz', 'אמריקאיות'], ['truefalse', 'נכון / לא נכון'], ['problems', 'שאלות עם רמזים'], ['write', 'הוכחה בכתב עם ציון'], ['exams', 'מבחני תרגול'], ['past', 'מבחני עבר לפי שאלה']]],
    ['לעקוב', [['mistakes', 'יומן טעויות']]],
  ];
  const fmt = (ts) => new Date(ts).toLocaleDateString('he-IL', { day: 'numeric', month: 'numeric' });
  const inf = '<span class="inf" dir="ltr">[INFERRED]</span>';
  const statusBtn = (u) => { const v = S.s.status[u] || 0; return `<button type="button" class="status s${v}" data-status="${u}" title="לחיצה משנה סטטוס">${C.statuses[v]}</button>`; };

  /* ---------- בית ---------- */
  function classMap() {
    const cls = (u) => `s${S.s.status[u] || 0}`;
    const el = (cx, cy, rx, ry, u, label, lx, ly, extra = '') =>
      `<a href="#unit-${u}" aria-label="${label}"><ellipse cx="${cx}" cy="${cy}" rx="${rx}" ry="${ry}" class="${cls(u)} ${extra}"/><text x="${lx}" y="${ly}" text-anchor="middle">${label}</text></a>`;
    return `<svg viewBox="0 0 600 470" class="map" role="img" aria-label="מפת מחלקות הסיבוכיות" direction="ltr">
      ${el(300, 235, 292, 228, 'u5', 'EXP', 300, 38)}
      ${el(300, 260, 252, 192, 'u7', 'PSPACE = NPSPACE', 300, 100)}
      ${el(222, 285, 156, 136, 'u2', 'NP', 120, 250, 'half')}
      ${el(378, 285, 156, 136, 'u2', 'coNP', 478, 250, 'half')}
      <ellipse cx="222" cy="285" rx="156" ry="136" class="line"/>
      ${el(300, 290, 62, 92, 'u1', 'P', 300, 226)}
      ${el(300, 312, 49, 63, 'u9', 'NL', 300, 276)}
      ${el(300, 336, 33, 32, 'u8', 'L', 300, 343)}
      <a href="#unit-u4" aria-label="NP-complete"><text x="126" y="318" text-anchor="middle" class="small">SAT, CLIQUE</text><text x="126" y="338" text-anchor="middle" class="small">3COLOR</text></a>
      <a href="#unit-u2"><text x="474" y="318" text-anchor="middle" class="small">TAUT</text></a>
      <a href="#unit-u7"><text x="300" y="126" text-anchor="middle" class="small">TQBF</text></a>
    </svg>`;
  }
  function nextUnit() {
    return C.units.slice().sort((a, b) => ((S.s.status[a.id] || 0) - (S.s.status[b.id] || 0)) || (b.weight - a.weight))[0];
  }
  function dueCards() { const now = Date.now(); return C.flash.filter((f) => { const c = S.s.cards[f.id]; return !c || c.due <= now; }); }
  function home() {
    const d = S.daysToExam(), q = C.queue().length, n = nextUnit();
    const done = C.units.filter((u) => S.s.status[u.id] === 2).length;
    const seen = Object.keys(S.s.q).filter((k) => C.items[k]).length, total = Object.keys(C.items).length;
    const known = C.flash.filter((f) => (S.s.cards[f.id] || {}).c >= 3).length;
    const solved = C.problems.filter((p) => S.s.probs[p.id] === 'solo' || S.s.probs[p.id] === 'hint').length;
    return `<section class="hero"><div>
        <h1>${d > 0 ? `${d} ימים למבחן בסיבוכיות` : d === 0 ? 'המבחן היום. בהצלחה!' : 'המבחן מאחוריך'}</h1>
        <p class="lead">${done ? `סימנת שליטה ב-${done} מתוך ${C.units.length} יחידות.` : 'המפה היא כל הקורס. לחיצה על מחלקה פותחת את היחידה שלה.'}</p>
        <label class="date" for="exam-date">תאריך המבחן <input type="date" id="exam-date" value="${esc(S.s.examDate || C.config.examDate)}"></label>
        <h2>מה עכשיו</h2>
        <ul class="todo">
          <li><a href="#unit-${n.id}"><b>${inline(n.title)}</b><span>היחידה הבאה לפי משקל במבחן ומה שעוד לא סומן</span></a></li>
          <li><a href="#cards"><b>${dueCards().length} כרטיסיות לחזרה</b><span>רווח להפוך, 1 עד 4 לדרג</span></a></li>
          <li><a href="#${q ? 'review' : 'quiz'}"><b>${q ? `${q} שאלות בתור החזרה` : 'סבב של 10 אמריקאיות'}</b><span>${q ? 'טעויות שעוד לא תוקנו פעמיים' : 'עם הסבר לכל מסיח'}</span></a></li>
        </ul></div>
      <figure>${classMap()}<figcaption>מה שידוע: ${inline('$NL ≠ PSPACE$, $P ≠ EXP$')}. אם שאר ההכלות הסמוכות ממש, זו שאלה פתוחה. ${Object.values(S.s.status).some(Boolean) ? 'צהוב: בחזרה. כחול: שליטה.' : ''}</figcaption></figure></section>
    <section class="stats"><div><b>${S.streak()}</b><span>ימים ברצף</span></div><div><b dir="ltr">${seen}<small>/${total}</small></b><span>שאלות סגורות שנענו</span></div><div><b dir="ltr">${known}<small>/${C.flash.length}</small></b><span>כרטיסיות שיושבות</span></div><div><b dir="ltr">${solved}<small>/${C.problems.length}</small></b><span>שאלות פתוחות שנפתרו</span></div></section>
    ${unitList('מפת הנושאים')}
    <section class="panel"><h2>גיבוי והעברה בין מכשירים</h2><p>ההתקדמות נשמרת בדפדפן הזה בלבד.${S.persistent ? '' : ' <b>כרגע הדפדפן חוסם שמירה, ולכן ההתקדמות תיעלם בסגירה.</b>'} אפשר להעתיק את הטקסט ולהדביק אותו במכשיר אחר.</p>
      <textarea id="backup" rows="3" dir="ltr" aria-label="טקסט גיבוי"></textarea>
      <div class="go"><button id="bk-out">הצגת גיבוי</button><button id="bk-in">טעינה מהתיבה</button><button id="bk-reset" class="danger">איפוס התקדמות</button><small id="bk-msg" role="status"></small></div></section>`;
  }
  function unitList(title) {
    return `<section><h2>${title}</h2><ol class="units">${C.units.map((u) => {
      const st = C.unitStats(u.id);
      return `<li><a href="#unit-${u.id}"><b>${inline(u.title)}</b> ${u.inf ? inf : ''}<span dir="ltr" class="en">${esc(u.en)}</span></a>
        <div class="w" title="משקל במבחנים" aria-label="משקל ${u.weight} מתוך 3">${[1, 2, 3].map((i) => `<i class="${i <= u.weight ? 'on' : ''}"></i>`).join('')}</div>
        <div class="acc">${st.seen ? `${st.acc}% הצלחה, ${st.seen}/${st.total}` : `${st.total} שאלות`}</div>${statusBtn(u.id)}</li>`;
    }).join('')}</ol><p class="hint">שלוש הנקודות: משקל במבחנים של 2023–2025. לחיצה על הסטטוס מחליפה אותו.</p></section>`;
  }

  /* ---------- יחידה ---------- */
  function unit(id) {
    const u = C.unit[id], i = C.units.indexOf(u), st = C.unitStats(id), pr = C.problems.filter((p) => p.u === id);
    const prev = C.units[i - 1], next = C.units[i + 1];
    return `<header class="top"><p class="meta"><a href="#learn">כל הנושאים</a> · יחידה ${i + 1} · ${inline(u.src)}</p><h1>${inline(u.title)}</h1><p dir="ltr" class="en">${esc(u.en)}</p>
      <div class="go">${statusBtn(id)}<small>${inline(u.weightNote)}</small></div></header>
      ${u.inf ? `<p class="notice">${inf} היחידה הושלמה ממבחני עבר ופתרונותיהם, כי הנושא עוד לא הופיע בהרצאות. ההגדרות בהרצאה עשויות להשתמש בקבועים אחרים.</p>` : u.inferred ? `<p class="notice">${inf} היחידה מבוססת על ההרצאה. רק סעיפים ושאלות עם הסימון הזה הושלמו ממבחני עבר, כי עוד לא נלמדו.</p>` : ''}
      <div class="cols"><article class="prose">${u.sections.map((s, k) => `<h2>${inline(s.h)}${s.inf ? ` ${inf}` : ''}</h2>${rich(s.b)}${C.figsAt(id, k)}`).join('')}</article>
      <aside><section class="box key"><h2>לזכור</h2><ul>${u.key.map((k) => `<li>${inline(k)}</li>`).join('')}</ul></section>
      <section class="box trap"><h2>מלכודות במבחן</h2><ul>${u.traps.map((k) => `<li>${inline(k)}</li>`).join('')}</ul></section>
      <section class="box"><h2>לתרגל את היחידה</h2><ul class="plain"><li><a href="#quiz" data-preset="mcq" data-u="${id}">${C.mcq[id].length} שאלות אמריקאיות</a></li><li><a href="#truefalse" data-preset="tf" data-u="${id}">${C.tf[id].length} סעיפי נכון / לא נכון</a></li><li><a href="#cards" data-cards="${id}">${C.cards[id].length} כרטיסיות</a></li>${pr.map((p) => `<li><a href="#prob-${p.id}">${inline(p.title)}</a> <small>${C.levels[p.d]}</small></li>`).join('')}</ul>${st.seen ? `<p class="hint">עד עכשיו: ${st.acc}% הצלחה.</p>` : ''}<p class="asklink">${C.chat.link('unit', id, 'לשאול את אורי המלך על היחידה')}</p></section>
      ${C.guide.forUnit(id)}
      <section class="box"><h2><label for="note-${id}">ההערות שלי</label></h2><textarea id="note-${id}" data-note="${id}" rows="6" placeholder="נשמר אוטומטית">${esc(S.s.notes[id] || '')}</textarea></section></aside></div>
      <nav class="pn">${prev ? `<a href="#unit-${prev.id}">הקודמת: ${inline(prev.title)}</a>` : '<span></span>'}${next ? `<a href="#unit-${next.id}">הבאה: ${inline(next.title)}</a>` : ''}</nav>`;
  }

  /* ---------- כרטיסיות ---------- */
  const fc = { u: '', all: false, list: null, i: 0, flip: false, done: 0 };
  const GRADES = [['לא ידעתי', 0], ['בקושי', 1], ['ידעתי', 3], ['קל', 7]];
  function buildDeck() {
    const base = fc.all ? C.flash : dueCards();
    fc.list = C.shuffle(base.filter((f) => !fc.u || f.u === fc.u)); fc.i = 0; fc.flip = false; fc.done = 0;
  }
  function cards() {
    if (!fc.list) buildDeck();
    const f = fc.list[fc.i];
    const head = `<header class="top"><h1>כרטיסיות</h1><div class="filters"><select id="fc-unit" aria-label="נושא"><option value="">כל הנושאים</option>${C.units.map((u) => `<option value="${u.id}"${fc.u === u.id ? ' selected' : ''}>${flat(u.title)}</option>`).join('')}</select>
      <div class="seg" role="group"><button type="button" data-fcall="0" aria-pressed="${!fc.all}">לחזרה היום</button><button type="button" data-fcall="1" aria-pressed="${fc.all}">כל הכרטיסיות</button></div></div></header>`;
    if (!f) return `${head}<section class="panel empty"><h2>${fc.done ? `סיימת ${fc.done} כרטיסיות` : 'אין כרטיסיות לחזרה כרגע'}</h2><p>הכרטיסיות חוזרות לפי הדירוג: מיד, אחרי יום, 3 ימים או שבוע.</p><button data-fcall="1">לעבור על כל הכרטיסיות</button></section>`;
    return `${head}<p class="meta">${fc.i + 1} מתוך ${fc.list.length} · ${inline(C.unit[f.u].title)} ${f.inf ? inf : ''}</p>
      <button type="button" id="card" class="card ${fc.flip ? 'flip' : ''}" aria-live="polite"><div class="front">${inline(f.front)}</div>${fc.flip ? `<div class="back">${inline(f.back)}</div>` : '<small>רווח או לחיצה להפוך</small>'}</button>
      <div class="grades">${GRADES.map(([l], i) => `<button type="button" data-grade="${i}" ${fc.flip ? '' : 'disabled'}><kbd>${i + 1}</kbd> ${l}</button>`).join('')}</div>`;
  }
  function grade(g) {
    const f = fc.list[fc.i]; if (!f || !fc.flip) return;
    const due = new Date(); due.setHours(0, 0, 0, 0); due.setDate(due.getDate() + GRADES[g][1]);
    S.s.cards[f.id] = { c: g + 1, due: g ? due.getTime() : 0 };
    if (!g) fc.list.splice(Math.min(fc.i + 4, fc.list.length), 0, f); else fc.done++;
    fc.i++; fc.flip = false; S.touchDay(); S.save(); render();
  }

  /* ---------- דף נוסחאות ---------- */
  const sh = { q: '', t: '', u: '' };
  const sheetAll = () => C.sheet.map(([u, t, h, b, i]) => ({ u, t, h, b, inf: i || C.unit[u].inf }))
    .concat(C.units.flatMap((u) => u.key.map((b) => ({ u: u.id, t: 'עובדה', h: '', b })).concat(u.traps.map((b) => ({ u: u.id, t: 'מלכודת', h: '', b })))));
  const plain = (s) => s.replace(/[$*\\{}_^]/g, '').toLowerCase();
  function sheetCards() {
    const q = plain(sh.q.trim());
    const list = sheetAll().filter((x) => (!sh.t || x.t === sh.t) && (!sh.u || x.u === sh.u) && (!q || plain(`${x.h} ${x.b} ${C.unit[x.u].title} ${C.unit[x.u].en}`).includes(q)));
    return list.length ? list.map((x) => `<article class="sc ${x.t === 'מלכודת' ? 'trap' : ''}"><p class="meta">${x.t} · <a href="#unit-${x.u}">${inline(C.unit[x.u].title)}</a> ${x.inf ? inf : ''}</p>${x.h ? `<h2>${inline(x.h)}</h2>` : ''}${rich(x.b)}</article>`).join('') : '<p class="empty">לא נמצא. נסו מילה אחרת או הסירו סינון.</p>';
  }
  function sheet() {
    const types = [...new Set(sheetAll().map((x) => x.t))];
    return `<header class="top"><h1>דף נוסחאות</h1><div class="filters"><input type="search" id="sh-q" value="${esc(sh.q)}" placeholder="${flat('חיפוש: Savitch, padding, קליקה')}" aria-label="חיפוש">
      <select id="sh-t" aria-label="סוג"><option value="">כל הסוגים</option>${types.map((t) => `<option${sh.t === t ? ' selected' : ''}>${t}</option>`).join('')}</select>
      <select id="sh-u" aria-label="נושא"><option value="">כל הנושאים</option>${C.units.map((u) => `<option value="${u.id}"${sh.u === u.id ? ' selected' : ''}>${flat(u.title)}</option>`).join('')}</select></div></header><div class="sheet" id="sheet">${sheetCards()}</div>`;
  }

  /* ---------- שאלות פתוחות ---------- */
  const pf = { u: '', d: '', s: '' }, open = {};
  const PS = { solo: 'פתרתי לבד', hint: 'פתרתי עם רמז', fail: 'לא הצלחתי' };
  function problems() {
    const list = C.problems.filter((p) => (!pf.u || p.u === pf.u) && (!pf.d || p.d === +pf.d) && (!pf.s || (pf.s === 'none' ? !S.s.probs[p.id] : S.s.probs[p.id] === pf.s)));
    const sel = (id, l, v, o) => `<select id="${id}" aria-label="${l}"><option value="">${l}</option>${o.map(([a, b]) => `<option value="${a}"${String(v) === String(a) ? ' selected' : ''}>${flat(b)}</option>`).join('')}</select>`;
    const row = (p) => `<li><a href="#prob-${p.id}"><b>${inline(p.title)}</b><span>${inline(C.unit[p.u].title)}</span></a><span class="lv l${p.d}">${C.levels[p.d]}</span><span class="ps ${S.s.probs[p.id] || ''}">${[PS[S.s.probs[p.id]], C.write.score(p.id) !== null && `ציון ${C.write.score(p.id)}`].filter(Boolean).join(' · ')}</span></li>`;
    return `<header class="top"><h1>שאלות עם רמזים</h1><p>${C.problems.length} שאלות הוכחה בסגנון המבחן. קודם מנסים, אחר כך רמז אחד בכל פעם, ורק בסוף הפתרון.</p><div class="filters">${sel('pf-u', 'כל הנושאים', pf.u, C.units.map((u) => [u.id, u.title]))}${sel('pf-d', 'כל הרמות', pf.d, Object.entries(C.levels))}${sel('pf-s', 'כל המצבים', pf.s, [['none', 'עוד לא ניסיתי'], ...Object.entries(PS)])}</div></header>
      ${list.length ? `<ul class="plist">${list.map(row).join('')}</ul>` : '<p class="empty">אין שאלות שמתאימות לסינון.</p>'}`;
  }
  function problemBody(p, inExam) {
    const o = open[p.id] || (open[p.id] = { h: 0, sol: false });
    return `<div class="stem">${rich(p.q)}</div>
      ${inExam ? '' : p.hints.slice(0, o.h).map((h, i) => `<div class="hintbox"><b>רמז ${i + 1}</b> ${inline(h)}</div>`).join('')}
      <div class="go">${!inExam && o.h < p.hints.length ? `<button type="button" data-hint="${p.id}">רמז ${o.h + 1} מתוך ${p.hints.length}</button>` : ''}<button type="button" data-sol="${p.id}">${o.sol ? 'הסתרת הפתרון' : 'הצגת הפתרון'}</button>${inExam ? '' : C.chat.link('prob', p.id, 'לשאול את אורי המלך')}</div>
      ${o.sol ? `<div class="solution prose">${C.figsFor(p.id)}${rich(p.sol)}</div>` : ''}`;
  }
  function problem(id) {
    const p = C.prob[id], i = C.problems.indexOf(p), nx = C.problems[i + 1], u = C.unit[p.u];
    return `<article class="question wide"><p class="meta"><a href="#problems">כל השאלות</a> · <a href="#unit-${p.u}">${inline(u.title)}</a> · ${C.levels[p.d]} · בהשראת ${inline(p.src)} ${p.inf ? inf : ''}</p><h1>${inline(p.title)}</h1>${problemBody(p)}
      ${C.guide.forProblem(id)}
      ${C.write.editor(id)}
      <div class="row"><span>איך הלך?</span><div class="seg" role="group">${Object.entries(PS).map(([k, l]) => `<button type="button" data-ps="${k}" data-p="${id}" aria-pressed="${S.s.probs[id] === k}">${l}</button>`).join('')}</div></div></article>
      <nav class="pn"><span></span>${nx ? `<a href="#prob-${nx.id}">הבאה: ${inline(nx.title)}</a>` : ''}</nav>`;
  }

  /* ---------- מבחנים ---------- */
  let examTick = null;
  function exams() {
    const r = S.s.exam, ex = r && C.exams.find((e) => e.id === r.id);
    if (!ex) return `<header class="top"><h1>מבחני תרגול</h1><p>שלוש שעות, חמש שאלות, 100 נקודות, במבנה של המבחנים מ-2023 ואילך: נכון/לא נכון עם הנמקה, רדוקציה, מקום לוגריתמי, הסתברות וקירוב. פותרים על דף ומנקדים לבד מול הפתרון.</p></header>
      <ul class="plist">${C.exams.map((e) => `<li><a href="#exams" data-exam="${e.id}"><b>${e.title}</b><span>${e.note}</span></a><button type="button" class="primary" data-exam="${e.id}">התחלה</button></li>`).join('')}</ul><p class="hint">השעון ממשיך לרוץ גם אם סוגרים את הדף.</p>`;
    const total = ex.parts.reduce((a, p, i) => a + (+r.pts[i] || 0), 0);
    return `<div class="quizbar"><b id="exam-clock"></b><span>${r.show ? `ציון עצמי: ${total}` : ex.title}</span>
        ${r.show ? '' : '<button type="button" class="primary" id="exam-show">סיום ובדיקה</button>'}<button type="button" class="link" id="exam-quit">סגירת המבחן</button></div>
      ${ex.parts.map((p, i) => `<article class="question"><h2>שאלה ${i + 1} <small>${p.pts} נקודות</small></h2>
        ${p.tf ? `<p>לכל טענה: נכון או לא נכון, עם הנמקה קצרה. ${p.pts / p.tf.length} נקודות לסעיף.</p><ol class="tfx">${p.tf.map(([u, j]) => { const t = C.items[`t-${u}-${j}`]; return `<li>${inline(t.q)}${r.show ? `<div class="solution"><b>${t.truth ? 'נכון.' : 'לא נכון.'}</b> ${inline(t.why)}</div>` : ''}</li>`; }).join('')}</ol>`
          : `<div class="stem">${rich(C.prob[p.prob].q)}</div>${r.show ? `<div class="solution prose">${rich(C.prob[p.prob].sol)}</div>` : ''}`}
        ${r.show ? `<label class="date" for="pt-${i}">כמה נקודות מגיע לך? <input type="number" id="pt-${i}" data-pt="${i}" min="0" max="${p.pts}" value="${esc(r.pts[i] ?? '')}" inputmode="numeric"> מתוך ${p.pts}</label>` : ''}</article>`).join('')}`;
  }
  function examClock() {
    const el = $('exam-clock'), r = S.s.exam;
    if (!el || !r) { clearInterval(examTick); examTick = null; return; }
    if (r.show) { el.textContent = 'בדיקה'; return; }
    const m = Math.floor((r.end - Date.now()) / 1000);
    el.textContent = m <= 0 ? 'נגמר הזמן' : [Math.floor(m / 3600), Math.floor(m / 60) % 60, m % 60].map((x) => String(x).padStart(2, '0')).join(':');
  }

  /* ---------- יומן טעויות ---------- */
  const mf = { u: '', all: false };
  function mistakes() {
    const all = Object.entries(S.s.wrong).filter(([id]) => C.items[id]).map(([id, w]) => ({ ...w, it: C.items[id] })).sort((a, b) => b.at - a.at);
    const list = all.filter((w) => (!mf.u || w.it.u === mf.u) && (mf.all || w.fixed < 2));
    const failed = C.problems.filter((p) => S.s.probs[p.id] === 'fail' && (!mf.u || p.u === mf.u));
    const by = {}; all.forEach((w) => { by[w.it.u] = (by[w.it.u] || 0) + w.times; });
    const max = Math.max(1, ...Object.values(by));
    return `<header class="top"><h1>יומן טעויות</h1><p>כל תשובה שגויה נרשמת כאן לבד. אחרי שתי תשובות נכונות ברצף היא מסומנת כמתוקנת ויוצאת מתור החזרה.</p></header>
      ${all.length || failed.length ? `<section class="panel"><h2>איפה הכי הרבה טעויות</h2><div class="bars">${Object.entries(by).sort((a, b) => b[1] - a[1]).map(([u, n]) => `<div><span>${inline(C.unit[u].title)}</span><div class="track bad"><i style="width:${100 * n / max}%"></i></div><b>${n}</b></div>`).join('')}</div></section>
      <div class="filters"><select id="mf-u" aria-label="נושא"><option value="">כל הנושאים</option>${C.units.map((u) => `<option value="${u.id}"${mf.u === u.id ? ' selected' : ''}>${flat(u.title)}</option>`).join('')}</select>
        <div class="seg" role="group"><button type="button" data-mfall="0" aria-pressed="${!mf.all}">פתוחות</button><button type="button" data-mfall="1" aria-pressed="${mf.all}">הכול</button></div>${C.queue().length ? '<a class="btn primary" href="#review">לתרגל את התור</a>' : ''}</div>
      ${list.map((w) => `<article class="mist ${w.fixed >= 2 ? 'fixed' : ''}"><p class="meta">${fmt(w.at)} · <a href="#unit-${w.it.u}">${inline(C.unit[w.it.u].title)}</a> · ${w.times === 1 ? 'טעות אחת' : `${w.times} טעויות`}${w.fixed >= 2 ? ' · תוקן' : w.fixed ? ' · נשארה תשובה נכונה אחת' : ''}</p>
        <div class="stem">${rich(w.it.q)}</div><p><b>ענית:</b> ${inline(w.chosen)}</p><p><b>נכון:</b> ${w.it.kind === 'tf' ? (w.it.truth ? 'הטענה נכונה. ' : 'הטענה לא נכונה. ') + inline(w.it.why) : `${inline(w.it.opts[0][0])}. ${inline(w.it.opts[0][1])}`}</p><p>${C.chat.link('item', w.it.id, 'לא ברור? לשאול את אורי המלך')}</p></article>`).join('') || '<p class="empty">אין טעויות פתוחות בסינון הזה.</p>'}
      ${failed.length ? `<h2>שאלות פתוחות שלא הצליחו</h2><ul class="plain">${failed.map((p) => `<li><a href="#prob-${p.id}">${inline(p.title)}</a></li>`).join('')}</ul>` : ''}`
      : '<section class="panel empty"><h2>עוד אין טעויות</h2><p>אחרי הסבב הראשון של שאלות הן יופיעו כאן, עם התשובה שלך והתשובה הנכונה.</p><a class="btn primary" href="#quiz">לסבב הראשון</a></section>'}`;
  }

  /* ---------- ניתוב ---------- */
  function route() {
    const h = decodeURIComponent(location.hash.slice(1)) || 'home';
    if (h.startsWith('unit-') && C.unit[h.slice(5)]) return ['learn', () => unit(h.slice(5))];
    if (h.startsWith('prob-') && C.prob[h.slice(5)]) return ['problems', () => problem(h.slice(5))];
    if (h.startsWith('tpl-') && C.tpl[h.slice(4)]) return ['templates', () => C.guide.template(h.slice(4))];
    const v = { home, learn: () => unitList('סיכומים לפי נושא').replace('<h2>', '<h1>').replace('</h2>', '</h1>'), cards, sheet, templates: C.guide.templates, think: C.guide.think, definitions: C.defs.view, lab: C.lab.view, quiz: C.quiz.view, truefalse: C.quiz.view, review: C.quiz.view, problems, write: C.write.view, exams, past: C.pastView, mistakes };
    return v[h] ? [h, v[h]] : ['home', home];
  }
  function render(focusId) {
    const [name, view] = route();
    main.innerHTML = view();
    main.className = `v-${name}`;
    const cur = name === 'review' ? 'mistakes' : name;
    document.querySelectorAll('#nav a').forEach((a) => a.toggleAttribute('aria-current', a.hash === `#${cur}`));
    if (focusId && $(focusId)) $(focusId).focus({ preventScroll: true });
    if (name === 'exams') { examClock(); if (!examTick) examTick = setInterval(examClock, 1000); }
    const h1 = main.querySelector('h1');
    C.chat.sync();
    document.title = name === 'home' || !h1 ? 'סיבוכיות: מדריך למבחן' : `${h1.textContent} · סיבוכיות`;
  }
  C.render = render;

  function closeMenu() { document.body.classList.remove('menu'); $('menu').setAttribute('aria-expanded', 'false'); }
  let preset = null;
  function onHash() {
    const h = location.hash.slice(1);
    if (!preset) {
      if (h === 'quiz') C.quiz.preset({ kind: 'mcq', units: [] });
      if (h === 'truefalse') C.quiz.preset({ kind: 'tf', units: [] });
      if (h === 'review') C.quiz.preset({ mode: 'review', units: [], d: 0 });
      if (!['quiz', 'truefalse', 'review'].includes(h)) C.quiz.leave();
    }
    preset = null;
    closeMenu();
    C.chat.sync(true); render(); window.scrollTo(0, 0);
    if (h === 'chat') C.chat.open();
  }

  document.addEventListener('click', (e) => {
    const t = e.target;
    if (C.chat.click(t)) { if (t.closest('a')) e.preventDefault(); closeMenu(); return; }
    const a = t.closest('a[data-preset]');
    if (a) { preset = true; C.quiz.preset({ kind: a.dataset.preset, units: [a.dataset.u], d: 0 }); return; }
    const cd = t.closest('a[data-cards]');
    if (cd) { fc.u = cd.dataset.cards; fc.all = true; fc.list = null; return; }
    if (main.contains(t) && (C.quiz.click(t) || C.lab.click(t) || C.guide.click(t) || C.write.click(t))) return;
    const b = t.closest('button, a[data-exam]'); if (!b) return;
    const D = b.dataset;
    if (b.id === 'menu') { const on = document.body.classList.toggle('menu'); b.setAttribute('aria-expanded', on); return; }
    if (b.id === 'theme') { S.s.theme = S.s.theme === 'dark' ? 'light' : 'dark'; S.save(); theme(); return; }
    if (D.status) { S.s.status[D.status] = ((S.s.status[D.status] || 0) + 1) % 3; S.save(); render(); }
    else if (b.id === 'card') { fc.flip = !fc.flip; render('card'); }
    else if (D.grade) grade(+D.grade);
    else if (D.fcall) { fc.all = D.fcall === '1'; fc.list = null; render(); }
    else if (D.mfall) { mf.all = D.mfall === '1'; render(); }
    else if (D.hint) { open[D.hint].h++; render(); }
    else if (D.sol) { open[D.sol].sol = !open[D.sol].sol; render(); }
    else if (D.ps) { S.s.probs[D.p] = S.s.probs[D.p] === D.ps ? '' : D.ps; S.touchDay(); S.save(); render(); }
    else if (D.exam) { e.preventDefault(); S.s.exam = { id: D.exam, end: Date.now() + C.config.finalMinutes * 6e4, pts: {}, show: false }; S.save(); render(); window.scrollTo(0, 0); }
    else if (b.id === 'exam-show') { S.s.exam.show = true; S.touchDay(5); S.save(); render(); window.scrollTo(0, 0); }
    else if (b.id === 'exam-quit') { S.s.exam = null; S.save(); render(); }
    else if (b.id === 'bk-out') { $('backup').value = S.export(); $('backup').select(); $('bk-msg').textContent = 'העתיקו את הטקסט'; }
    else if (b.id === 'bk-in') { try { S.import($('backup').value); theme(); render(); $('bk-msg').textContent = 'נטען'; } catch (err) { $('bk-msg').textContent = 'הטקסט אינו גיבוי תקין'; } }
    else if (b.id === 'bk-reset') { if (b.dataset.sure) { S.reset(); C.chat.forget(); theme(); render(); } else { b.dataset.sure = 1; b.textContent = 'למחוק הכול? לחיצה נוספת מאשרת'; } }
  });
  document.addEventListener('input', (e) => {
    const t = e.target;
    if (C.lab.input(t) || C.chat.input(t) || C.write.input(t, e)) return;
    if (t.dataset.note) { S.s.notes[t.dataset.note] = t.value; S.save(); }
    else if (t.id === 'df-q') C.defs.input(t);
    else if (t.id === 'sh-q') { sh.q = t.value; $('sheet').innerHTML = sheetCards(); }
  });
  document.addEventListener('change', (e) => {
    const t = e.target;
    if (C.write.change(t)) return;
    if (t.id === 'exam-date') { if (/^\d{4}-\d\d-\d\d$/.test(t.value)) { S.s.examDate = t.value; S.save(); render(); } }
    else if (t.id === 'fc-unit') { fc.u = t.value; fc.list = null; render('fc-unit'); }
    else if (t.id === 'df-s' || t.id === 'df-k') C.defs.input(t);
    else if (t.id === 'sh-t' || t.id === 'sh-u') { sh[t.id.slice(3)] = t.value; $('sheet').innerHTML = sheetCards(); }
    else if (/^pf-/.test(t.id)) { pf[t.id.slice(3)] = t.value; render(t.id); }
    else if (t.id === 'mf-u') { mf.u = t.value; render('mf-u'); }
    else if (t.dataset.pt) {
      const mx = +t.max; S.s.exam.pts[t.dataset.pt] = Math.max(0, Math.min(mx, +t.value || 0)); S.save(); render();
    }
  });
  document.addEventListener('submit', (e) => { if (C.chat.submit(e.target)) e.preventDefault(); });
  document.addEventListener('keydown', (e) => {
    if (C.chat.key(e)) return;
    if (e.ctrlKey || e.metaKey || e.altKey || /^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName)) return;
    if (C.quiz.key(e)) { e.preventDefault(); return; }
    if (location.hash === '#cards' && fc.list && fc.list[fc.i]) {
      if (e.key === ' ') { e.preventDefault(); fc.flip = !fc.flip; render('card'); }
      else if (/^[1-4]$/.test(e.key) && fc.flip) { e.preventDefault(); grade(+e.key - 1); }
    }
  });

  function theme() {
    document.documentElement.dataset.theme = S.s.theme;
    $('theme').textContent = S.s.theme === 'dark' ? 'תצוגה בהירה' : 'תצוגה כהה';
  }
  $('nav').innerHTML = nav.map(([h, l]) => `${h ? `<h2>${h}</h2>` : ''}${l.map(([id, t]) => `<a href="#${id}">${t}</a>`).join('')}`).join('');
  window.addEventListener('hashchange', onHash);
  theme(); onHash();
})();
