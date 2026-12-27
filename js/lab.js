// מעבדה: שלוש הדגמות אינטראקטיביות שמחושבות בזמן אמת.
(function () {
  const C = window.CSG, { esc, inline } = C.text;
  const LITS = ['x', '¬x', 'y', '¬y', 'z', '¬z'];
  const neg = (l) => (l[0] === '¬' ? l.slice(1) : '¬' + l);
  const st = {
    cl: [['x', 'y', '¬z'], ['¬x', 'y', 'z'], ['¬y', '¬z', 'x']],
    step: 0, pyes: 60, pno: 40, k: 25, rule: 'maj',
  };

  /* 3SAT → CLIQUE */
  C.findClique = function (cl) {
    const pick = [];
    const go = (i) => {
      if (i === cl.length) return true;
      for (let j = 0; j < cl[i].length; j++) {
        if (pick.some((p, k) => cl[k][p] === neg(cl[i][j]))) continue;
        pick.push(j); if (go(i + 1)) return true; pick.pop();
      }
      return false;
    };
    return go(0) ? pick : null;
  };
  function reduction() {
    const pos = [[[250, 40], [180, 40], [320, 40]], [[70, 150], [50, 215], [95, 280]], [[430, 150], [450, 215], [405, 280]]];
    const sol = C.findClique(st.cl), edges = [];
    for (let a = 0; a < 3; a++) for (let b = a + 1; b < 3; b++)
      for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++)
        if (st.cl[a][i] !== neg(st.cl[b][j])) edges.push([a, i, b, j, sol && sol[a] === i && sol[b] === j]);
    edges.sort((p, q) => p[4] - q[4]);
    const val = {};
    if (sol) sol.forEach((j, i) => { const l = st.cl[i][j]; val[l.replace('¬', '')] = l[0] !== '¬'; });
    return `<section class="panel"><h2>${inline('הרדוקציה 3SAT ≤ CLIQUE בפעולה')}</h2>
      <p>כל מופע של ליטרל הוא קודקוד. קשת מחברת מופעים מפסוקיות שונות שאינם סותרים. קליקה בגודל 3 היא בחירה עקבית של ליטרל אמת מכל פסוקית. שנו את הנוסחה:</p>
      <div class="formula" dir="ltr">${st.cl.map((c, i) => `<span>(${c.map((l, j) => `<select id="lit-${i}-${j}" aria-label="פסוקית ${i + 1}, ליטרל ${j + 1}">${LITS.map((x) => `<option${x === l ? ' selected' : ''}>${x}</option>`).join('')}</select>`).join(' ∨ ')})</span>`).join(' ∧ ')}</div>
      <svg viewBox="0 0 500 320" class="graph" role="img" aria-label="הגרף שנוצר מהנוסחה">
        ${edges.map(([a, i, b, j, on]) => `<line x1="${pos[a][i][0]}" y1="${pos[a][i][1]}" x2="${pos[b][j][0]}" y2="${pos[b][j][1]}" class="${on ? 'on' : ''}"/>`).join('')}
        ${st.cl.map((c, a) => c.map((l, i) => `<g class="${sol && sol[a] === i ? 'on' : ''}"><circle cx="${pos[a][i][0]}" cy="${pos[a][i][1]}" r="22"/><text x="${pos[a][i][0]}" y="${pos[a][i][1] + 6}" text-anchor="middle" direction="ltr">${esc(l)}</text></g>`).join('')).join('')}
      </svg>
      <p class="answer">${sol ? `יש קליקה בגודל 3, ולכן הנוסחה ספיקה. השמה: <bdi dir="ltr" class="m">${['x', 'y', 'z'].map((v) => `${v}=${v in val ? (val[v] ? 'T' : 'F') : 'T/F'}`).join(', ')}</bdi>`
        : 'אין קליקה בגודל 3, ולכן הנוסחה אינה ספיקה.'}</p></section>`;
  }

  /* Savitch */
  const E = new Set(['0>1', '1>2', '2>3', '1>4', '4>5', '5>6', '6>7']);
  C.canYieldTrace = function (from, to, t) {
    const log = [], stack = [];
    let maxDepth = 0;
    const rec = (a, b, len) => {
      stack.push([a, b, len, null]); maxDepth = Math.max(maxDepth, stack.length);
      const f = stack[stack.length - 1];
      let ok = false;
      if (len === 1) { ok = a === b || E.has(`${a}>${b}`); }
      else {
        for (let m = 0; m < 8 && !ok; m++) {
          f[3] = m;
          ok = rec(a, m, len / 2) && rec(m, b, len / 2);
        }
      }
      if (len > 1 || ok) log.push({ stack: stack.map((x) => x.slice()), ok });
      stack.pop();
      return ok;
    };
    const res = rec(from, to, t);
    return { log, res, maxDepth };
  };
  let trace = null;
  function savitch() {
    trace = trace || C.canYieldTrace(0, 7, 8);
    const s = trace.log[Math.min(st.step, trace.log.length - 1)], v = (i) => `c${'₀₁₂₃₄₅₆₇'[i]}`;
    return `<section class="panel"><h2>${inline('משפט Savitch: מה באמת נשמר בזיכרון')}</h2>
      <p>הגרף: <bdi dir="ltr" class="m">c₀→c₁→c₂→c₃, c₁→c₄→c₅→c₆→c₇</bdi>. שואלים אם אפשר להגיע מ-<bdi dir="ltr">c₀</bdi> ל-<bdi dir="ltr">c₇</bdi> ב-8 צעדים. כל שורה היא קריאה פתוחה. שימו לב שהמחסנית לא עוברת 4 רמות, למרות מאות הקריאות.</p>
      <div class="stack" dir="ltr">${s.stack.map((f, i) => `<div style="margin-left:${i * 6}%">CANYIELD(${v(f[0])}, ${v(f[1])}, ${f[2]})${f[3] !== null ? ` &nbsp; mid = ${v(f[3])}` : ''}${i === s.stack.length - 1 ? ` <b class="${s.ok ? 'y' : 'n'}">${s.ok ? 'yes' : 'no'}</b>` : ''}</div>`).join('')}</div>
      <input type="range" id="lab-step" min="0" max="${trace.log.length - 1}" value="${st.step}" aria-label="צעד בחישוב">
      <p class="answer">אירוע ${st.step + 1} מתוך ${trace.log.length}. עומק נוכחי ${s.stack.length}, עומק מקסימלי ${trace.maxDepth} (כלומר <bdi dir="ltr" class="m">log 8 + 1</bdi>). ${st.step === trace.log.length - 1 ? 'התשובה: כן.' : ''}</p></section>`;
  }

  /* הגברה */
  C.tail = function (n, p, min) { // Pr[Bin(n,p) ≥ min], חישוב מדויק דרך לוגריתמים
    if (min <= 0) return 1;
    if (p <= 0) return 0;
    if (p >= 1) return 1;
    let lg = 0, s = 0;
    for (let i = 0; i <= n; i++) {
      if (i > 0) lg += Math.log((n - i + 1) / i);
      if (i >= min) s += Math.exp(lg + i * Math.log(p) + (n - i) * Math.log(1 - p));
    }
    return Math.min(1, s);
  };
  const pct = (x) => (x > 0 && x < 0.0001 ? '<0.01%' : x < 1 && x > 0.9999 ? '>99.99%' : `${(100 * x).toFixed(2)}%`);
  function amplify() {
    const a = st.pyes / 100, b = st.pno / 100, thr = (a + b) / 2;
    const min = st.rule === 'or' ? 1 : Math.floor(thr * st.k) + 1;
    const y = C.tail(st.k, a, min), n = C.tail(st.k, b, min);
    const good = y >= 2 / 3 && n <= 1 / 3;
    const slider = (id, l, v, mn, mx, suf) => `<label for="${id}">${l} <output>${v}${suf}</output></label><input type="range" id="${id}" min="${mn}" max="${mx}" value="${v}">`;
    return `<section class="panel"><h2>הגברה: כמה חזרות צריך?</h2>
      <p>קבעו את הסתברות הקבלה בשני המקרים ואת מספר החזרות. נסו פער קטן, ונסו כלל ${inline('**OR**')} כשהצד השני אינו 0.</p>
      <div class="sliders"><div>${slider('lab-pyes', inline('סיכוי קבלה כש-$x$ בשפה'), st.pyes, 1, 100, '%')}</div><div>${slider('lab-pno', inline('סיכוי קבלה כש-$x$ לא בשפה'), st.pno, 0, 99, '%')}</div><div>${slider('lab-k', 'מספר חזרות', st.k, 1, 401, '')}</div></div>
      <div class="seg" role="group"><button type="button" data-rule="maj" aria-pressed="${st.rule === 'maj'}">סף באמצע הפער</button><button type="button" data-rule="or" aria-pressed="${st.rule === 'or'}">${inline('OR (מספיקה קבלה אחת)')}</button></div>
      <div class="bars"><div><span>${inline('מקבלים כש-$x$ בשפה')}</span><div class="track"><i style="width:${100 * y}%"></i></div><b dir="ltr">${pct(y)}</b></div>
      <div><span>${inline('מקבלים כש-$x$ לא בשפה')}</span><div class="track bad"><i style="width:${100 * n}%"></i></div><b dir="ltr">${pct(n)}</b></div></div>
      <p class="answer">${a <= b ? 'אין פער חיובי, ולכן אין מה להגביר.' : n === 0 && y >= 0.5 ? inline('עומד בתנאי RP: טעות חד-צדדית, והצלחה לפחות חצי.') : good ? inline('עומד בתנאי BPP: לפחות 2/3 מול לכל היותר 1/3.') : inline('עדיין לא עומד בתנאי BPP. הוסיפו חזרות או שנו כלל.')}</p></section>`;
  }

  C.lab = {
    view: () => `<header class="top"><h1>מעבדה</h1><p>שלושה רעיונות מהקורס שקל יותר להבין כשמזיזים אותם.</p></header>${reduction()}${savitch()}${amplify()}`,
    input(t) {
      const m = t.id.match(/^lit-(\d)-(\d)$/);
      if (m) st.cl[m[1]][m[2]] = t.value;
      else if (t.id === 'lab-step') st.step = +t.value;
      else if (t.id === 'lab-pyes') st.pyes = +t.value;
      else if (t.id === 'lab-pno') st.pno = +t.value;
      else if (t.id === 'lab-k') st.k = +t.value;
      else return false;
      C.render(t.id); return true;
    },
    click(t) { const b = t.closest('[data-rule]'); if (!b) return false; st.rule = b.dataset.rule; C.render(); return true; },
  };
})();
