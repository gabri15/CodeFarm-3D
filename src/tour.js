/* Visita guiada: señala las partes de la pantalla la primera vez que se entra.
   Los textos están en src/i18n/, en tour.steps. Se carga antes que app.js. */
const Tour = (() => {
  // Paso y elemento que señala. Sin elemento, la tarjeta sale en el centro.
  const places = { welcome: null, farm: '.viewport', missions: '#missionList', goal: '.missionCard', editor: '#coding', console: '.console', daily: '.dailyCard', tree: '#treeBtn', shop: '#shopBtn', trophies: '#trophyBtn', guide: '#helpBtn', account: '#accountBtn', finish: null };
  let steps = [], at = 0, dialog = null, spot, card, after = null;
  const target = () => places[steps[at]] && document.querySelector(places[steps[at]]);

  function place() {
    if (!dialog) return;
    const node = target(), pad = 6, gap = 14, W = innerWidth, H = innerHeight;
    const w = card.offsetWidth, h = card.offsetHeight, clamp = (v, max) => Math.max(10, Math.min(v, max - 10));
    dialog.classList.toggle('plain', !node);
    if (!node) { card.style.left = (W - w) / 2 + 'px'; card.style.top = Math.max(10, (H - h) / 2) + 'px'; return; }
    const r = node.getBoundingClientRect();
    const left = clamp(r.left - pad, W), top = clamp(r.top - pad, H), right = clamp(r.right + pad, W), bottom = clamp(r.bottom + pad, H);
    Object.assign(spot.style, { left: left + 'px', top: top + 'px', width: Math.max(0, right - left) + 'px', height: Math.max(0, bottom - top) + 'px' });
    // El primer lado con sitio: abajo, derecha, izquierda, arriba. Si no hay, encima del borde inferior.
    const alongX = clamp((left + right - w) / 2, W - w), alongY = clamp((top + bottom - h) / 2, H - h);
    const [x, y] = bottom + gap + h < H ? [alongX, bottom + gap] : right + gap + w < W ? [right + gap, alongY] : left - gap - w > 0 ? [left - gap - w, alongY] : top - gap - h > 0 ? [alongX, top - gap - h] : [(W - w) / 2, H - h - 10];
    card.style.left = x + 'px';
    card.style.top = y + 'px';
  }
  function draw() {
    const [title, body] = t('tour.steps.' + steps[at]), last = at === steps.length - 1;
    const button = (label, className, action) => { const b = el('button', className, label); b.onclick = action; return b; };
    const actions = el('div', 'tourActions'), next = button(t(last ? 'tour.finish' : at ? 'tour.next' : 'tour.start'), 'primary', () => go(1));
    if (!last) actions.append(button(t('tour.skip'), 'textlink', close));
    if (at) actions.append(button(t('tour.back'), 'ghost', () => go(-1)));
    actions.append(next);
    const heading = el('h2', '', title);
    heading.id = 'tourTitle';
    card.replaceChildren(el('small', 'muted', t('tour.count', at + 1, steps.length)), heading, el('p', '', body), actions);
    // En pantallas pequeñas el elemento sube para dejar sitio a la tarjeta.
    target()?.scrollIntoView({ block: innerWidth > 1000 ? 'nearest' : 'start' });
    place();
    next.focus();
  }
  function go(move) {
    if (at + move >= steps.length) return close();
    at = Math.max(0, at + move);
    draw();
  }
  function close() { dialog?.close(); }

  return {
    get open() { return !!dialog; },
    place,
    start(done) {
      if (dialog) return;
      after = done;
      at = 0;
      steps = Object.keys(places).filter(id => !places[id] || document.querySelector(places[id])?.getClientRects().length);
      dialog = el('dialog', 'tour');
      dialog.setAttribute('aria-labelledby', 'tourTitle');
      spot = el('div', 'tourSpot');
      card = el('div', 'tourCard');
      dialog.append(spot, card);
      dialog.onkeydown = e => { if (e.key === 'ArrowRight') go(1); else if (e.key === 'ArrowLeft') go(-1); };
      dialog.onclose = () => { dialog.remove(); dialog = null; scrollTo(0, 0); after?.(); };
      document.body.append(dialog);
      dialog.showModal();
      draw();
    }
  };
})();
addEventListener('resize', () => { if (Tour.open) Tour.place(); });
