// העמוד "מבחני עבר לפי שאלה": כל שאלה ממבחן, והיכן מתרגלים אותה באתר.
(function () {
  const C = window.CSG, { inline, rich } = C.text;
  const ids = (q) => q[2].split(' ').filter(Boolean);
  const closed = (it) => {
    const [a, why] = it.kind === 'tf' ? [it.truth ? 'הטענה נכונה.' : 'הטענה לא נכונה.', it.why] : [`${inline(it.opts[0][0])}.`, it.opts[0][1]];
    return `<details class="aloud"><summary>${inline(it.q)}</summary><p><b>${a}</b> ${inline(why)}</p></details>`;
  };
  const open = (p) => {
    const s = C.store.s.probs[p.id];
    return `<li><a href="#prob-${p.id}">${inline(p.title)}</a>${s === 'solo' || s === 'hint' ? ' <small>נפתר</small>' : ''}</li>`;
  };
  function question(q) {
    const l = ids(q), probs = l.filter((x) => C.prob[x]).map((x) => C.prob[x]), items = l.filter((x) => C.items[x]).map((x) => C.items[x]);
    return `<article class="pastq"><h3>שאלה ${q[0]}</h3><div>${rich(q[1])}
      ${probs.length ? `<ul class="plain">${probs.map(open).join('')}</ul>` : ''}${items.map(closed).join('')}
      ${l.length ? '' : '<p class="hint">חישוביות. לא בחומר של הקורס הזה.</p>'}</div></article>`;
  }
  C.pastView = () => `<header class="top"><h1>מבחני עבר לפי שאלה</h1><p>${C.past.length} מבחנים, סופיים ואמצע, מ-2018 עד 2025. ליד כל שאלה מופיע מה לתרגל באתר. השאלות באתר מנוסחות מחדש, וחלקן וריאציות. לחיצה על טענה פותחת את התשובה.</p>
      <div class="jump">${C.past.map((e, i) => `<button type="button" data-jump="past-${i}">${e.t}</button>`).join('')}</div></header>
      ${C.past.map((e, i) => `<section class="week" id="past-${i}"><h2 tabindex="-1">${e.t}</h2>${e.q.map(question).join('')}</section>`).join('')}`;
})();
