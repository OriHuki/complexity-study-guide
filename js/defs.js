// העמוד "הגדרות לפי שבועות".
(function () {
  const C = window.CSG, { inline, rich, esc, flat } = C.text;
  const src = { h: 'הרצאה', r: 'שיעור חזרה', t: 'תרגול', m: 'מטלה' }, kinds = { c: 'מושגים', l: 'שפות ובעיות' };
  const f = { q: '', s: '', k: '' };
  const key = (s) => s.replace(/[$*\\{}_^]/g, '').toLowerCase();
  const names = (s) => s.split(' ').map((x) => `${src[x[0]]} ${x.slice(1)}`).join(' · ');
  const from = (x) => (x[0] === 'r' ? 'h' : x[0]);
  const hit = (d) => (!f.k || d[1] === f.k) && (!f.s || d[0].split(' ').some((x) => from(x) === f.s)) && (!f.q.trim() || key(`${d[3]} ${d[4]} ${d[5] || ''}`).includes(key(f.q.trim())));

  const item = ([s, , u, t, b, note]) => `<div class="def"><dt>${inline(t)}<small>${names(s)} · <a href="#unit-${u}">יחידה ${u.slice(1)}</a></small></dt><dd>${rich(b)}${note ? `<p class="dnote">${inline(note)}</p>` : ''}</dd></div>`;
  function list() {
    let total = 0;
    const html = C.weeks.map((w) => {
      const found = w.items.filter(hit);
      total += found.length;
      if (!found.length) return '';
      return `<section class="week" id="week-${w.n}"><h2 tabindex="-1">שבוע ${w.n}: ${inline(w.title)}</h2><p class="meta">ההרצאה: ${w.date} · ${found.length === 1 ? 'הגדרה אחת' : `${found.length} הגדרות`}</p>
        ${Object.keys(kinds).map((k) => { const l = found.filter((d) => d[1] === k); return l.length ? `<h3>${kinds[k]}</h3><dl>${l.map(item).join('')}</dl>` : ''; }).join('')}</section>`;
    }).join('');
    const jump = C.weeks.filter((w) => w.items.some(hit)).map((w) => `<button type="button" data-jump="week-${w.n}">שבוע ${w.n}</button>`).join('');
    return total ? `<div class="jump">${jump}</div>${html}` : '<p>אין הגדרה שמתאימה לסינון. אפשר לנסות מילה אחרת או לבטל את הסינון.</p>';
  }
  const options = (all, map, now) => `<option value="">${all}</option>${Object.entries(map).map(([k, v]) => `<option value="${k}"${now === k ? ' selected' : ''}>${v}</option>`).join('')}`;
  const count = C.weeks.reduce((a, w) => a + w.items.length, 0);

  C.defs = {
    names,
    view: () => `<header class="top"><h1>הגדרות לפי שבועות</h1><p>${count} הגדרות מההרצאות, מהתרגולים ומהמטלות, עד שבוע ${C.weeks.length}. כל הגדרה מופיעה פעם אחת, בשבוע שבו היא הופיעה לראשונה. תרגול ומטלה משויכים לשבוע של ההרצאה שהם עוסקים בה. בשבוע 9 היה שיעור חזרה, ולכן הרצאה 9 היא בשבוע 10.</p>
      <div class="filters"><input type="search" id="df-q" value="${esc(f.q)}" placeholder="${flat('חיפוש: מוודא, NP-hard, קליקה')}" aria-label="חיפוש הגדרה">
      <select id="df-s" aria-label="מקור">${options('כל המקורות', { h: 'הרצאות', t: 'תרגולים', m: 'מטלות' }, f.s)}</select>
      <select id="df-k" aria-label="סוג">${options('מושגים ושפות', kinds, f.k)}</select></div></header><div id="defs">${list()}</div>`,
    input(t) {
      f[t.id.slice(3)] = t.value;
      document.getElementById('defs').innerHTML = list();
    },
  };
})();
