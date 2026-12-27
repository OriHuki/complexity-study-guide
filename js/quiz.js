// מנוע התרגול: אמריקאיות, נכון/לא נכון, מעורב, חזרה על טעויות ורצף.
(function () {
  const C = window.CSG, { esc, inline, rich } = C.text;
  const setup = { kind: 'mcq', units: [], d: 0, count: 10, secs: 0, mode: 'normal', order: 'new' };
  let run = null, tick = null;

  const pool = () => Object.values(C.items).filter((it) =>
    (setup.mode === 'review' ? C.store.s.wrong[it.id] && C.store.s.wrong[it.id].fixed < 2 : setup.kind === 'mix' || it.kind === setup.kind) &&
    (!setup.units.length || setup.units.includes(it.u)) && (!setup.d || it.d === setup.d));

  const seg = (name, val, opts) => `<div class="seg" role="group">${opts.map(([v, l]) =>
    `<button type="button" data-set="${name}" data-v="${v}" aria-pressed="${String(v) === String(val)}">${l}</button>`).join('')}</div>`;

  function setupView() {
    const p = pool(), n = setup.mode === 'streak' ? p.length : Math.min(p.length, setup.count || p.length);
    const title = setup.mode === 'review' ? 'תור החזרה' : setup.kind === 'tf' ? 'נכון / לא נכון' : setup.kind === 'mix' ? 'תרגול מעורב' : 'שאלות אמריקאיות';
    return `<header class="top"><h1>${title}</h1><p>${setup.mode === 'review'
      ? 'שאלות שטעית בהן. שאלה יוצאת מהתור אחרי שתי תשובות נכונות ברצף.'
      : setup.kind === 'tf' ? 'הפורמט של שאלה 1 במבחן. כדאי לנסח את ההנמקה לפני שעונים.' : 'אחרי כל תשובה מופיע הסבר, גם למה כל מסיח שגוי.'}</p></header>
    <section class="panel form">
      <div class="row"><span>סוג</span>${seg('kind', setup.mode === 'review' ? '' : setup.kind, [['mcq', 'אמריקאיות'], ['tf', 'נכון / לא נכון'], ['mix', 'מעורב']])}</div>
      <div class="row"><span>מצב</span>${seg('mode', setup.mode, [['normal', 'רגיל'], ['review', `תור חזרה (${C.queue().length})`], ['streak', 'רצף עד טעות']])}</div>
      <div class="row"><span>רמה</span>${seg('d', setup.d, [[0, 'הכול'], [1, 'בסיס'], [2, 'בינוני'], [3, 'מאתגר']])}</div>
      <div class="row"><span>כמות</span>${seg('count', setup.count, [[10, '10'], [20, '20'], [40, '40'], [0, 'הכול']])}</div>
      <div class="row"><span>זמן לשאלה</span>${seg('secs', setup.secs, [[0, 'ללא'], [45, '45 שנ׳'], [90, '90 שנ׳'], [180, '3 דק׳']])}</div>
      <div class="row"><span>סדר</span>${seg('order', setup.order, [['new', 'קודם מה שלא נענה'], ['rand', 'אקראי']])}</div>
      <div class="row wide"><span>נושאים</span><div class="topics">
        <button type="button" data-allunits aria-pressed="${!setup.units.length}">כל הנושאים</button>
        ${C.units.map((u) => `<button type="button" data-unit="${u.id}" aria-pressed="${setup.units.includes(u.id)}">${inline(u.title)}</button>`).join('')}</div></div>
      <div class="go"><button class="primary" id="quiz-start" ${p.length ? '' : 'disabled'}>${p.length ? (setup.mode === 'streak' ? 'התחלת רצף' : `התחלה, ${n} שאלות`) : 'אין שאלות שמתאימות לבחירה'}</button>
      <small>${p.length} שאלות זמינות${setup.mode === 'streak' ? `. שיא: ${C.store.s.best}` : ''}</small></div>
    </section>`;
  }

  function start(ids) {
    let list = ids ? ids.map((i) => C.items[i]) : C.shuffle(pool());
    if (!ids && setup.order === 'new' && setup.mode !== 'streak') {
      const seen = (it) => (C.store.s.q[it.id] ? 1 : 0);
      list.sort((a, b) => seen(a) - seen(b));
    }
    if (!ids && setup.mode !== 'streak' && setup.count) list = list.slice(0, setup.count);
    run = { list, i: 0, res: [], picked: null, streak: setup.mode === 'streak' && !ids, secs: ids ? 0 : setup.secs, note: '' };
    ask();
  }
  function ask() {
    const it = run.list[run.i];
    run.picked = null; run.note = '';
    run.opts = it.kind === 'mcq' ? C.shuffle(it.opts) : [['נכון', '', it.truth], ['לא נכון', '', !it.truth]];
    run.end = run.secs ? Date.now() + run.secs * 1000 : 0;
    clearInterval(tick);
    if (run.end) tick = setInterval(clock, 250);
    C.render(); window.scrollTo(0, 0);
  }
  function clock() {
    if (!run || run.picked !== null || !run.end) return clearInterval(tick);
    const left = Math.max(0, Math.ceil((run.end - Date.now()) / 1000)), el = document.getElementById('clock');
    if (!el) return;
    el.textContent = `${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
    el.classList.toggle('low', left <= 10);
    if (!left) answer(-1);
  }
  function answer(i) {
    if (!run || run.picked !== null) return;
    clearInterval(tick);
    const it = run.list[run.i], ok = i >= 0 && run.opts[i][2];
    run.note = (document.getElementById('tf-note') || {}).value || '';
    run.picked = i;
    run.res.push({ id: it.id, ok });
    C.record(it.id, ok, i < 0 ? 'נגמר הזמן' : run.opts[i][0]);
    if (run.streak) {
      const len = run.res.filter((r) => r.ok).length;
      if (len > C.store.s.best) { C.store.s.best = len; C.store.save(); }
    }
    C.render();
    const nx = document.getElementById('quiz-next');
    if (nx) nx.focus({ preventScroll: true });
  }
  function next() {
    const last = run.res[run.res.length - 1];
    if (run.i + 1 >= run.list.length || (run.streak && !last.ok)) { run.done = true; C.render(); window.scrollTo(0, 0); }
    else { run.i++; ask(); }
  }

  function questionView() {
    const it = run.list[run.i], done = run.picked !== null, u = C.unit[it.u];
    const opts = run.opts.map((o, i) => {
      const cls = done ? (o[2] ? 'right' : i === run.picked ? 'wrong' : 'off') : '';
      return `<li><button type="button" class="opt ${cls}" data-pick="${i}" ${done ? 'disabled' : ''}><kbd>${i + 1}</kbd><span>${inline(o[0])}${done && o[1] ? `<small>${o[2] ? 'נכון: ' : 'שגוי: '}${inline(o[1])}</small>` : ''}</span></button></li>`;
    }).join('');
    const ok = done && run.picked >= 0 && run.opts[run.picked][2];
    return `<div class="quizbar"><button type="button" class="link" id="quiz-quit">יציאה</button>
      <div class="track"><i style="width:${100 * (run.i + (done ? 1 : 0)) / run.list.length}%"></i></div>
      <span>${run.streak ? `רצף ${run.res.filter((r) => r.ok).length}` : `${run.i + 1} מתוך ${run.list.length}`}</span>${run.end && !done ? '<b id="clock"></b>' : ''}</div>
    <article class="question">
      <p class="meta">${inline(u.title)} · ${C.levels[it.d]}${it.src ? ` · בהשראת ${inline(it.src)}` : ''}${it.inf ? ' · <span class="inf" dir="ltr">[INFERRED]</span>' : ''}</p>
      <div class="stem">${rich(it.q)}</div>
      ${it.kind === 'tf' && !done ? '<textarea id="tf-note" rows="2" placeholder="ההנמקה שלי במשפט (לא חובה)"></textarea>' : ''}
      <ol class="opts ${it.kind}">${opts}</ol>
      ${done ? `<div class="verdict ${ok ? 'ok' : 'bad'}" role="status"><b>${ok ? 'נכון' : run.picked < 0 ? 'נגמר הזמן' : 'לא נכון, נוסף ליומן הטעויות'}</b>
        ${it.kind === 'tf' ? `<div>${rich(it.why)}</div>${run.note ? `<p class="mine">כתבת: ${esc(run.note)}</p>` : ''}` : ''}</div>
        <div class="go"><button class="primary" id="quiz-next">${run.i + 1 >= run.list.length || (run.streak && !ok) ? 'לסיכום' : 'לשאלה הבאה'}</button><small>Enter</small><a href="#unit-${it.u}">לסיכום היחידה</a></div>` : ''}
    </article>`;
  }
  function resultView() {
    const ok = run.res.filter((r) => r.ok).length, n = run.res.length, miss = run.res.filter((r) => !r.ok);
    const by = {};
    run.res.forEach((r) => { const u = C.items[r.id].u; (by[u] = by[u] || [0, 0])[1]++; if (r.ok) by[u][0]++; });
    return `<header class="top"><h1>${run.streak ? `רצף של ${ok}` : `${ok} מתוך ${n}`}</h1><p>${run.streak ? `השיא שלך: ${C.store.s.best}` : `${Math.round(100 * ok / n)}% הצלחה`}</p></header>
    <section class="panel"><h2>לפי נושא</h2><div class="bars">${Object.entries(by).map(([u, [a, b]]) =>
      `<div><span>${inline(C.unit[u].title)}</span><div class="track"><i style="width:${100 * a / b}%"></i></div><b>${a}/${b}</b></div>`).join('')}</div></section>
    ${miss.length ? `<section class="panel"><h2>מה כדאי לחזור עליו</h2><ul class="plain">${miss.map((m) => `<li>${inline(C.items[m.id].q)} <a href="#unit-${C.items[m.id].u}">ליחידה</a></li>`).join('')}</ul></section>` : ''}
    <div class="go"><button class="primary" id="quiz-again">תרגול חדש</button>${miss.length ? '<button id="quiz-miss">לתרגל שוב את הטעויות</button>' : ''}</div>`;
  }

  C.quiz = {
    view: () => (!run ? setupView() : run.done ? resultView() : questionView()),
    preset(o) { Object.assign(setup, { mode: 'normal' }, o); run = null; clearInterval(tick); },
    start, active: () => run && !run.done,
    current: () => (run && !run.done ? { id: run.list[run.i].id, open: run.picked === null } : null),
    leave() { run = null; clearInterval(tick); },
    click(t) {
      const b = t.closest('button'); if (!b) return false;
      if (b.dataset.set) {
        const k = b.dataset.set, v = b.dataset.v;
        setup[k] = ['d', 'count', 'secs'].includes(k) ? +v : v;
        if (k === 'kind' && setup.mode === 'review') setup.mode = 'normal';
      } else if (b.dataset.unit) {
        const u = b.dataset.unit;
        setup.units = setup.units.includes(u) ? setup.units.filter((x) => x !== u) : [...setup.units, u];
      } else if ('allunits' in b.dataset) setup.units = [];
      else if (b.id === 'quiz-start') { start(); return true; }
      else if (b.dataset.pick) { answer(+b.dataset.pick); return true; }
      else if (b.id === 'quiz-next') { next(); return true; }
      else if (b.id === 'quiz-quit') { if (run.res.length) { run.done = true; clearInterval(tick); } else C.quiz.leave(); }
      else if (b.id === 'quiz-again') C.quiz.leave();
      else if (b.id === 'quiz-miss') { start(run.res.filter((r) => !r.ok).map((r) => r.id)); return true; }
      else return false;
      C.render(); return true;
    },
    key(e) {
      if (!run || run.done) return false;
      if (run.picked === null && /^[1-4]$/.test(e.key) && run.opts[+e.key - 1]) { answer(+e.key - 1); return true; }
      if (run.picked !== null && e.key === 'Enter') { next(); return true; }
      return false;
    },
  };
})();
