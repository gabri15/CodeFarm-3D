/* Taller de NEO: probarse, comprar y ponerse cada aspecto (skins.js). Usa funciones de yard.js y app.js. */
const STUDIO = { color: ['paint', 'trim', 'finish'], body: ['head', 'base'], eyesTab: ['eyes', 'glow'], hat: ['hat'], face: ['face'], neck: ['neck'], back: ['back'], flags: [], pet: ['pet'] };
const studio = { tab: 'color', trial: null, turn: 0, spin: 0, drag: null, last: 0 };
// Se puede llevar lo de serie, lo comprado y lo que ya ha dado el árbol o un logro.
const canWear = o => o.tech ? research.has(o.tech) : o.needs ? earned.has(o.needs) || (o.needs === 'streak7' && yard.champion) : !o.cost || yard.has(o.id);
const shownLook = () => studio.trial ? { ...look, [Skins.slotOf[studio.trial]]: studio.trial } : look;
// Lo que ven los demás en la clasificación: el aspecto y la bandera.
const publicLook = () => ({ ...look, flag: yard.shownFlag });
const skinName = id => t('goods.' + id + '.0');

function costRow(cost, missing = {}) {
  const row = el('div', 'coste');
  row.append(...Object.entries(cost).map(([type, n]) => {
    const chip = el('span', missing[type] ? 'lack' : ''), icon = el('i');
    icon.innerHTML = Iconos.cosechas[type];
    chip.append(icon, String(n));
    chip.title = t('crops.' + type);
    chip.setAttribute('aria-label', n + ' ' + t('crops.' + type));
    return chip;
  }));
  return row;
}
const howToGet = o => o.tech ? ui('needTech', techName(o.tech)) : ui('needGoal', t('achievement.' + o.needs + '.0'));

function wear(id) {
  look = { ...look, [Skins.slotOf[id]]: id };
  studio.trial = null;
  save(); drawLook();
}
function chooseSkin(id) {
  if (canWear(Skins.byId[id])) wear(id);
  else studio.trial = studio.trial === id ? null : id;
  drawStudio();
}
function buySkin(id) {
  if (!yard.buy(id)) return;
  sound.play('buy');
  log(ui('bought', skinName(id)), 'logok');
  wear(id);
  checkAchievements();
  drawStudio();
  $('studioDeal').querySelector('h3')?.focus();
}

function skinTile(slot, o) {
  const tile = el('button', 'prenda'), on = look[slot] === o.id, mine = canWear(o), name = skinName(o.id);
  tile.type = 'button';
  tile.dataset.id = o.id;
  tile.setAttribute('aria-pressed', studio.trial ? studio.trial === o.id : on);
  // Lo que da un logro secreto no se enseña hasta descubrirlo.
  if (o.needs && !mine && achievements.find(a => a.id === o.needs).secret) {
    const mystery = el('span', 'misterio');
    mystery.innerHTML = Iconos.interfaz.candado;
    tile.append(mystery, el('b', '', '???'), el('small', '', t('achievement.' + o.needs + '.2')));
    tile.disabled = true;
    return tile;
  }
  if (o.hex) { const swatch = el('i', 'muestra'); swatch.style.background = o.hex; tile.append(swatch); }
  else {
    const picture = el('canvas');
    picture.width = picture.height = 176;
    // Cada miniatura es el NEO del jugador con esa pieza puesta.
    const wearing = { ...look, back: slot === 'back' ? o.id : 'noBack', [slot]: o.id };
    if (slot === 'eyes' || slot === 'glow') Object.assign(wearing, { face: 'noFace', hat: 'noHat' });
    if (o.id === 'noPet') picture.className = 'nada';
    else Neo.retratar(picture, wearing, { plano: slot, bandera: yard.shownFlag });
    tile.append(picture);
  }
  tile.append(el('b', '', name));
  if (on) tile.append(el('small', 'puesto', ui('wearing')));
  else if (mine) tile.append(el('small', '', o.cost ? ui('owned') : ''));
  else if (o.cost) { tile.append(costRow(o.cost, Object.fromEntries(yard.missing(o.id)))); }
  else { const lock = el('small', 'cerrado'), icon = el('i'); icon.innerHTML = Iconos.interfaz.candado; lock.append(icon, o.tech ? techName(o.tech) : t('achievement.' + o.needs + '.0')); tile.append(lock); }
  tile.onclick = () => chooseSkin(o.id);
  return tile;
}
function drawDeal() {
  const box = $('studioDeal'), id = studio.trial;
  box.hidden = !id;
  if (!id) return;
  const o = Skins.byId[id], title = el('h3', '', skinName(id)), actions = el('div', 'acciones'), undo = el('button', 'llano', ui('undoTry'));
  title.tabIndex = -1;
  undo.onclick = () => { studio.trial = null; drawStudio(); };
  if (o.cost) {
    const missing = Object.fromEntries(yard.missing(id)), lacks = Object.keys(missing).length > 0, buy = el('button', 'bloque principal', ui('buyWear'));
    buy.disabled = lacks;
    buy.onclick = () => buySkin(id);
    actions.append(buy, undo);
    box.replaceChildren(title, costRow(o.cost, missing), ...lacks ? [el('p', 'muted', ui('lackItems', Object.entries(missing).map(([type, n]) => n + ' ' + t('crops.' + type)).join(', ')))] : [], actions);
  } else { actions.append(undo); box.replaceChildren(title, el('p', 'muted', howToGet(o)), actions); }
}
// Redibuja conservando el sitio: ni salta la lista ni se pierde el foco.
function drawStudio(reset = false) {
  const body = $('studioBody'), top = reset ? 0 : body.scrollTop, focused = document.activeElement?.dataset?.id;
  $('studioTabs').replaceChildren(...Object.keys(STUDIO).map(id => {
    const b = el('button', '', t('studio.' + id));
    b.id = 'studioTab-' + id;
    b.setAttribute('role', 'tab');
    b.setAttribute('aria-selected', id === studio.tab);
    b.setAttribute('aria-controls', 'studioBody');
    b.tabIndex = id === studio.tab ? 0 : -1;
    b.onclick = () => openTab(id);
    return b;
  }));
  body.setAttribute('aria-labelledby', 'studioTab-' + studio.tab);
  const slots = STUDIO[studio.tab], parts = [];
  for (const slot of slots) {
    if (slots.length > 1) parts.push(el('h3', '', t('studio.' + slot)));
    const grid = el('div', 'prendas' + (Skins.slots[slot][0].hex ? ' colores' : ''));
    grid.append(...Skins.slots[slot].map(o => skinTile(slot, o)));
    parts.push(grid);
  }
  if (studio.tab === 'flags') {
    const shelf = ids => { const grid = el('div', 'prendas banderas'); grid.append(...ids.map(flagButton)); return grid; };
    parts.push(shelf([...Market.freeFlags, 'auto']), el('h3', '', t('studio.cropFlags')), el('p', 'muted', ui('flagsIntro')), shelf([...Object.keys(Market.flags), 'vip']));
  }
  body.replaceChildren(...parts);
  body.scrollTop = top;
  if (focused) body.querySelector('[data-id="' + focused + '"]')?.focus({ preventScroll: true });
  const stock = Object.keys(Market.cropIcons).filter(type => yard.stock(type) > 0);
  $('studioPantry').replaceChildren(stock.length ? costRow(Object.fromEntries(stock.map(type => [type, yard.stock(type)]))) : el('p', 'muted', ui('pantryEmpty')));
  drawDeal();
}
function openTab(id) {
  studio.tab = id;
  studio.trial = null;
  drawStudio(true);
  $('studioTab-' + id).focus();
  // Lo que se lleva a la espalda se elige viéndolo.
  studio.spin = id === 'back' ? 2.55 : .42;
}
// NEO gira en grande mientras el taller está abierto.
function spinStudio(now) {
  if (!$('studio').open) return;
  requestAnimationFrame(spinStudio);
  const dt = Math.min(.1, (now - studio.last) / 1000);
  studio.last = now;
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (studio.drag === null) studio.turn += (studio.spin + (still ? 0 : Math.sin(now / 1900) * .3) - studio.turn) * Math.min(1, dt * 5);
  try { Neo.pintar($('studioNeo'), shownLook(), { plano: 'taller', giro: studio.turn, bandera: yard.shownFlag }); } catch (error) { console.error(error); }
}
function openStudio(tab = studio.tab) {
  if (running) { stop(); update(); }
  Object.assign(studio, { tab, trial: null, turn: -.6, spin: .42, drag: null, last: performance.now() });
  openDialog('studio');
  drawStudio(true);
  Neo.preparado().then(() => requestAnimationFrame(spinStudio));
}
// app.js lo llama al empezar.
function startStudio() {
  const stage = $('studioNeo');
  stage.onpointerdown = e => { studio.drag = e.clientX; stage.setPointerCapture(e.pointerId); };
  stage.onpointermove = e => { if (studio.drag === null) return; studio.turn -= (e.clientX - studio.drag) * .012; studio.spin = studio.turn; studio.drag = e.clientX; };
  stage.onpointerup = stage.onpointercancel = () => { studio.drag = null; };
  stage.onkeydown = e => { const step = { ArrowLeft: .5, ArrowRight: -.5 }[e.key]; if (step) { e.preventDefault(); studio.spin += step; } };
  $('studioTabs').onkeydown = e => {
    const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key], tabs = Object.keys(STUDIO);
    if (step) { e.preventDefault(); openTab(tabs[(tabs.indexOf(studio.tab) + step + tabs.length) % tabs.length]); }
  };
}
