// תבניות הוכחה ועמוד "איך לגשת לשאלה".
(function () {
  const C = window.CSG, S = C.store, { inline, rich, plain } = C.text;
  C.tpl = Object.fromEntries(C.templates.map((t) => [t.id, t]));
  const inf = '<span class="inf" dir="ltr">[INFERRED]</span>';
  const link = (t) => `<a href="#tpl-${t.id}">${inline(t.title)}</a>${t.inf ? ` ${inf}` : ''}`;
  // [[…]] הוא מקום למילוי: על המסך תיבה מסומנת, ובהעתקה סוגריים.
  const slots = (html) => html.replace(/\[\[/g, '<span class="slot">').replace(/\]\]/g, '</span>');
  const skeleton = (t) => plain(t.fill).replace(/\[\[/g, '[').replace(/\]\]/g, ']');

  function templates() {
    const groups = [...new Set(C.templates.map((t) => t.g))];
    return `<header class="top"><h1>תבניות הוכחה</h1><p>${C.templates.length} שלדים לתשובה מלאה, לפי סוג השאלה. בכל תבנית: מתי להשתמש, שלד למילוי, דוגמה פתורה באותו מבנה, ורשימת בדיקה לפני שמגישים. לא בטוחים איזו תבנית מתאימה? ${'<a href="#think">איך לגשת לשאלה</a>'}.</p></header>
      ${groups.map((g) => `<h2 class="gh">${g}</h2><ul class="plist">${C.templates.filter((t) => t.g === g).map((t) => `<li><a href="#tpl-${t.id}"><b>${inline(t.title)}</b> ${t.inf ? inf : ''}<span>${inline(t.when)}</span></a></li>`).join('')}</ul>`).join('')}`;
  }
  function template(id) {
    const t = C.tpl[id], next = C.templates[C.templates.indexOf(t) + 1];
    return `<header class="top"><p class="meta"><a href="#templates">כל התבניות</a> · ${t.g} · ${t.u.map((u) => `<a href="#unit-${u}">${inline(C.unit[u].title)}</a>`).join(' · ')}</p><h1>${inline(t.title)} ${t.inf ? inf : ''}</h1><p>${inline(t.when)}</p></header>
      ${t.inf ? `<p class="notice">${inf} הנושא עוד לא נלמד בהרצאות. התבנית נבנתה לפי מבחני עבר.</p>` : ''}
      <div class="cols"><div>
        <section class="panel prose tplfill"><h2>השלד</h2>${slots(rich(t.fill))}<div class="go"><button type="button" data-copy="${id}">העתקת השלד</button><small role="status" id="copied"></small></div></section>
        <section class="prose"><h2>דוגמה פתורה: ${inline(t.ex.title)}</h2>${rich(t.ex.b)}</section></div>
      <aside>${t.fig ? C.fig(t.fig) : ''}<section class="box key"><h2>לפני שמגישים</h2><ul class="checks">${t.check.map((c) => `<li>${inline(c)}</li>`).join('')}</ul></section>
        ${t.probs.length ? `<section class="box"><h2>לתרגל עם התבנית</h2><ul class="plain">${t.probs.map((p) => `<li><a href="#prob-${p}">${inline(C.prob[p].title)}</a> <small>${C.levels[C.prob[p].d]}</small></li>`).join('')}</ul></section>` : ''}
        <p class="asklink">${C.chat.link('tpl', id, 'לשאול את אורי המלך על התבנית')}</p></aside></div>
      <nav class="pn"><span></span>${next ? `<a href="#tpl-${next.id}">הבאה: ${inline(next.title)}</a>` : ''}</nav>`;
  }

  // טבלה שהופכת לכרטיסים במסך צר. כל תא מקבל את שם העמודה שלו.
  const table = (heads, rows) => `<table class="tbl"><thead><tr>${heads.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>${rows.map((r) => `<tr>${r.map((c, i) => `<td data-h="${heads[i]}">${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`;
  function think() {
    const K = C.think, two = (list) => list.map((r) => r.map(inline));
    const parts = [
      ['שש הדקות הראשונות', `<ol class="steps">${K.first.map(([h, b]) => `<li><b>${inline(h)}.</b> ${inline(b)}</li>`).join('')}</ol>`],
      ['מה כתוב בשאלה, ומה זה רומז', `<p>הניסוח מגלה את הכלי. מתחילים מהשורה שהכי דומה לשאלה.</p>${table(['מה כתוב', 'על מה לחשוב', 'תבנית'], K.signals.map(([a, b, t]) => [inline(a), inline(b), link(C.tpl[t])]))}`],
      ['שיטות חשיבה', K.methods.map(([h, b, f]) => `<div class="method"><div class="prose"><h3>${inline(h)}</h3>${rich(b)}</div>${f ? C.fig(f) : ''}</div>`).join('')],
      ['לחשוב בקול: ארבע שאלות', `<p>כך נראית הדרך מהשאלה עד לרעיון, לפני שכותבים תשובה.</p>${K.aloud.map((a) => `<details class="aloud"><summary>${inline(a.title)}</summary><ol>${a.steps.map((s) => `<li>${inline(s)}</li>`).join('')}</ol>${a.prob ? `<p><a href="#prob-${a.prob}">לשאלה המלאה ולפתרון</a></p>` : ''}</details>`).join('')}`],
      ['אם זה נכון, מה יוצא מזה', table(['ההנחה', 'המסקנה'], two(K.collapses))],
      ['דוגמאות נגדיות לשלוף', table(['נגד מה', 'הדוגמה'], two(K.counter))],
      ['כמעט אותה בעיה, מחלקה אחרת', table(['הקלה', 'הקשה', 'למה'], K.twins.map((r) => [inline(r[0]), inline(r[1]), `${inline(r[2])}${r[3] ? ` ${inf}` : ''}`]))],
      ['במקום לכתוב כך, לכתוב כך', table(['לא מספיק', 'תשובה מלאה'], two(K.phrases))],
    ];
    return `<header class="top"><h1>איך לגשת לשאלה</h1><p>איך מזהים מה מבקשים, איך מגיעים לרעיון, ואילו עובדות ודוגמאות כדאי להכיר בעל פה.</p>
      <div class="jump">${parts.map(([h], i) => `<button type="button" data-jump="th-${i}">${h}</button>`).join('')}</div></header>
      ${parts.map(([h, b], i) => `<section class="think" id="th-${i}"><h2 tabindex="-1">${h}</h2>${b}</section>`).join('')}`;
  }

  async function copy(text) {
    try { await navigator.clipboard.writeText(text); return true; } catch (e) { /* קובץ מקומי או הרשאה חסומה */ }
    const a = document.createElement('textarea');
    a.value = text; a.className = 'sr'; document.body.append(a); a.select();
    const ok = document.execCommand('copy'); a.remove();
    return ok;
  }
  C.guide = {
    templates, template, think, inf,
    // תבניות שמתאימות לשאלה, עם כפתור שמכניס את השלד לטיוטה שלה.
    forProblem(id) {
      const list = C.templates.filter((t) => t.probs.includes(id));
      return list.length ? `<div class="tplrow"><span>תבנית לתשובה:</span> ${list.map((t) => `<span>${link(t)} <button type="button" class="link" data-draft="${t.id}" data-p="${id}">להכניס לתשובה</button></span>`).join('')}</div>` : '';
    },
    forUnit: (u) => `<section class="box"><h2>תבניות הוכחה ליחידה</h2><ul class="plain">${C.templates.filter((t) => t.u.includes(u)).map((t) => `<li>${link(t)}</li>`).join('')}</ul></section>`,
    click(t) {
      const b = t.closest('[data-copy],[data-draft],[data-jump]');
      if (!b) return false;
      if (b.dataset.jump) { const s = document.getElementById(b.dataset.jump); s.scrollIntoView(); s.firstElementChild.focus({ preventScroll: true }); }
      else if (b.dataset.copy) copy(skeleton(C.tpl[b.dataset.copy])).then((ok) => { const m = document.getElementById('copied'); if (m) m.textContent = ok ? 'הועתק' : 'הדפדפן חסם את ההעתקה. אפשר לסמן את הטקסט ידנית.'; });
      else {
        const id = b.dataset.p, old = S.s.pnotes[id] || '', area = document.getElementById(`pn-${id}`);
        area.value = `${old}${old.trim() ? '\n\n' : ''}${skeleton(C.tpl[b.dataset.draft])}`;
        area.dispatchEvent(new Event('input', { bubbles: true })); area.focus(); area.scrollIntoView({ block: 'center' });
      }
      return true;
    },
  };
})();
