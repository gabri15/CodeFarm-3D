/* Interfaz de la tienda, las banderas, el reto diario y el bocadillo de NEO.
   Se carga antes que app.js y usa sus funciones cuando ya existen. */
const today = () => Market.dayKey(new Date());

// --- Bocadillo: NEO comenta la jugada ---
const bubble = { until: 0, quiet: 0 };
function say(key, { seconds = 3.2, mood = '', chance = 1, force = false } = {}) {
  const now = performance.now();
  if (Math.random() > chance || (!force && now < bubble.quiet)) return;
  const lines = t('neo.' + key);
  $('bubble').textContent = lines[Math.floor(Math.random() * lines.length)];
  bubble.until = now + seconds * 1000;
  // Tras hablar deja un rato de silencio para no cansar.
  bubble.quiet = bubble.until + 2500;
  view?.setMood(mood, mood ? seconds : 0);
}
function hush() { bubble.until = 0; bubble.quiet = 0; view?.setMood(''); }
function placeBubble() {
  const node = $('bubble'), point = performance.now() < bubble.until && view?.headPoint();
  node.hidden = !point;
  if (!point) return;
  const box = node.parentElement, x = Math.min(box.clientWidth - node.offsetWidth - 8, Math.max(8, point[0] - node.offsetWidth - 6)), y = Math.min(box.clientHeight - node.offsetHeight - 8, Math.max(8, point[1] - node.offsetHeight));
  node.style.transform = 'translate(' + Math.round(x) + 'px,' + Math.round(y) + 'px)';
}
// Lo que dice según lo que pasa en la granja.
const reactions = { fail: ['fail', { mood: 'confused' }], bump: ['bump', { mood: 'confused' }], rot: ['rot', {}], harvest: ['harvest', { chance: .1, seconds: 2 }], giant: ['giant', { mood: 'wave', force: true }], treasure: ['treasure', { mood: 'wave', force: true }] };
const react = event => { if (reactions[event?.type]) say(...reactions[event.type]); };
// Si nadie toca nada, NEO se aburre y después se duerme.
const idle = { since: performance.now(), stage: 0 };
function awake() {
  if (idle.stage === 2) { hush(); say('wake', { seconds: 1.8, force: true }); }
  idle.since = performance.now();
  idle.stage = 0;
}
function watchIdle() {
  const seconds = (performance.now() - idle.since) / 1000;
  if (running || document.querySelector('dialog[open]')) { idle.since = performance.now(); return; }
  if (idle.stage === 0 && seconds > 40) { idle.stage = 1; say('bored', { mood: 'wave' }); }
  else if (idle.stage === 1 && seconds > 75) { idle.stage = 2; say('sleep', { seconds: 1e6, mood: 'sleep', force: true }); }
}

// --- Aspecto ---
function drawLook() {
  view?.setLook(look);
  view?.setFlag(yard.shownFlag);
  view?.setDecor([...yard.placed]);
}
function flagToast(type) {
  showToast(Market.cropIcons[type], ui('newFlag'), t('flag.' + type), ui('studio') + ' → ' + t('studio.flags'));
  log(ui('newFlag') + ': ' + t('flag.' + type), 'logok');
  say('flag', { mood: 'wave', force: true });
}

// --- Tienda ---
const price = (type, n) => Market.cropIcons[type] + ' ' + n;
function shopCard(icon, name, text, className = '') {
  const card = el('div', 'shopCard ' + className), top = el('div');
  top.append(el('span', '', icon), el('b', '', name));
  card.append(top, el('p', '', text));
  return card;
}
function itemCard({ id, icon, cost }) {
  const has = yard.has(id), can = yard.canBuy(id), missing = Object.fromEntries(yard.missing(id));
  const card = shopCard(icon, ...t('goods.' + id), has ? 'has' : can ? 'can' : '');
  const button = el('button', can ? 'primary' : '');
  if (has) {
    const on = yard.placed.includes(id);
    button.textContent = ui(on ? 'remove' : 'putOut');
    button.onclick = () => { yard.toggle(id); save(); drawShop(); drawLook(); };
  } else {
    const row = el('div', 'price');
    row.append(...Object.entries(cost).map(([type, n]) => { const chip = el('span', missing[type] ? 'lack' : '', price(type, n)); chip.title = t('crops.' + type); return chip; }));
    card.append(row);
    button.disabled = !can;
    button.textContent = can ? ui('buyItem') : ui('lackItems', Object.entries(missing).map(([type, n]) => price(type, n)).join(' '));
    button.onclick = () => {
      if (!yard.buy(id)) return;
      sound.play('buy');
      log(ui('bought', t('goods.' + id + '.0')), 'logok');
      save(); drawShop(); drawLook();
      say('buy', { mood: 'wave', force: true });
      checkAchievements();
    };
  }
  button.setAttribute('aria-label', button.textContent + ' · ' + t('goods.' + id + '.0'));
  card.append(button);
  return card;
}
function flagButton(id) {
  const crop = Object.hasOwn(Market.flags, id), vip = id === 'vip', locked = vip ? !yard.vip : crop && !yard.hasFlag(id), on = yard.flag === id && look.back === 'flag';
  const button = el('button', 'prenda bandera'), picture = el('canvas');
  Object.assign(picture, { width: 384, height: 174 });
  picture.getContext('2d').drawImage(flagCanvas(id === 'auto' ? yard.last || 'classic' : id), 0, 0, 384, 174);
  button.append(picture, el('b', '', t('flag.' + id)));
  const note = el('small', on ? 'puesto' : locked ? 'cerrado' : '');
  if (on) note.textContent = ui('wearing');
  else if (id === 'auto') note.textContent = t('flag.autoHint');
  else if (vip) note.textContent = locked ? starTotal() + '/' + missions.length * 3 + ' ★, ' + Math.min(yard.best, Market.STREAK_GOAL) + '/' + Market.STREAK_GOAL + ' ' + t('flag.days') : t('flag.vipHint');
  else if (locked) note.textContent = (stats.byType[id] || 0) + ' / ' + Market.flags[id] + ' ' + t('crops.' + id);
  button.append(note);
  if (vip) button.title = t('flag.vipHow');
  button.disabled = locked;
  button.dataset.id = id;
  button.setAttribute('aria-pressed', on);
  // Elegir una bandera la pone en la espalda. La que ya se lleva, se quita.
  button.onclick = () => { look = { ...look, back: on ? 'noBack' : 'flag' }; yard.flag = id; save(); drawStudio(); drawLook(); };
  return button;
}
const starTotal = () => stars.reduce((sum, bits) => sum + starCount(bits), 0);
// La VIP llega sola en cuanto se cumplen las dos condiciones, y NEO la estrena.
function checkVip() {
  if (!yard.earnVip(starTotal(), missions.length * 3)) return;
  showToast('👑', ui('newFlag'), t('flag.vip'), t('flag.vipHint'));
  log(ui('newFlag') + ': ' + t('flag.vip'), 'logok');
  drawLook();
  say('flag', { mood: 'wave', force: true });
}
function drawShop() {
  const stock = Object.keys(Market.cropIcons).filter(type => yard.stock(type) > 0);
  $('pantry').replaceChildren(...stock.map(type => el('span', '', price(type, yard.stock(type)) + ' ' + t('crops.' + type))));
  if (!stock.length) $('pantry').append(el('p', 'muted', ui('pantryEmpty')));
  $('shopFarm').replaceChildren(...Market.items.filter(i => i.group === 'farm').map(itemCard));
}
function openShop() {
  if (running) { stop(); update(); }
  drawShop();
  openDialog('shop');
}

// --- Reto diario ---
function makeChallenge() {
  const day = today();
  if (yard.day !== day) { yard.day = day; delete codes.daily; }
  return Daily.challenge(day);
}
function dailyText(task, field) {
  if (task.lab) return labText(task, field);
  const { values } = task, key = 'daily.' + task.template + '.' + field;
  if (field === 'c') return [ui('dailyCode')];
  if (field === 'rule' || field === 'extra') return dailyText(task, 'idea');
  // Lo que se pide y su explicación dependen de la variante.
  if (field === 'goal' || field === 'idea') return t(key + '.' + task.variant, ...values);
  const list = t(key);
  return Array.isArray(list) ? list.map((_, i) => t(key + '.' + i, ...values)) : t(key, ...values);
}
function streakDots(node, streak) {
  node.replaceChildren(...Array.from({ length: Market.STREAK_GOAL }, (_, i) => el('i', i < streak ? 'on' : '')));
  return node;
}
function dailyBriefing(task) {
  if (task.lab) return labBriefing(task);
  const steps = el('ol');
  steps.append(...dailyText(task, 'steps').map(s => el('li', '', s)));
  const body = [el('p', '', dailyText(task, 'idea')), el('h3', '', ui('dailyRules')), steps, el('p', 'lessonBranch', ui('dailyPlots', Daily.PLOTS)), el('p', 'muted', ui('dailySame'))];
  // Se explica lo que el jugador todavía no ha desbloqueado.
  const fresh = task.show.filter(id => !research.has(Progression.requirement[id]));
  if (fresh.length) body.push(commandTable(fresh));
  body.push(streakDots(el('div', 'dailyDots streakDots'), yard.streakOn(today())));
  if (!yard.champion) body.push(el('p', 'muted', ui('dailyRule', Market.STREAK_GOAL)));
  return { icon: '📅', kind: ui('daily'), title: dailyText(task, 'title'), body, brief: true };
}
// El programa vale si resuelve todas las parcelas del reto. Lo prueba en las demás y devuelve
// la primera en la que falla (failed) o los ciclos que gasta entre todas (ticks).
function checkPlots(task, source) {
  let ticks = 0;
  for (let plot = 0; plot < Daily.PLOTS; plot++) {
    if (plot === task.plot) continue;
    const other = Daily.challenge(task.day, plot), test = new Farm(other, everything.owned);
    try { for (const _ of execute(everything.validate(parse(source)), test)); test.ended = true; } catch { return { failed: other }; }
    if (!test.complete) return { failed: other };
    ticks += test.ticks;
  }
  return { ticks };
}
function drawDaily() {
  const day = today(), won = yard.won === day, streak = yard.streakOn(day), label = yard.champion ? ui('dailyBest', streak, yard.best) : ui('dailyStreak', streak, Market.STREAK_GOAL);
  streakDots($('dailyDots'), Math.min(streak, Market.STREAK_GOAL));
  $('dailyDots').title = label;
  $('dailyDots').setAttribute('aria-label', label);
  $('dailyBtn').textContent = ui(daily?.daily ? 'dailyBack' : won ? 'dailyAgain' : 'dailyPlay');
  $('dailyBtn').title = won ? ui('dailyWon') : label;
  document.querySelector('.dailyCard').classList.toggle('won', won);
}
function completeDaily() {
  const { counted, unlocked: champion } = yard.win(daily.day);
  if (champion) look = { ...look, finish: 'champion' };
  const points = counted ? 6 : 0, streak = yard.streakOn(daily.day);
  research.add(points);
  const body = [streakDots(el('div', 'dailyDots streakDots'), Math.min(streak, Market.STREAK_GOAL)), el('p', '', yard.champion ? ui('dailyBest', streak, yard.best) : ui('dailyStreak', streak, Market.STREAK_GOAL))];
  if (champion) body.push(el('p', 'lessonBranch', ui('dailyChampion')));
  else if (!yard.champion) body.push(el('p', '', ui('dailyLeft', Market.STREAK_GOAL - streak)));
  body.push(el('p', 'muted', counted ? ui('earned', points) + ' ' + ui('dailyWon') : ui('dailyRepeat')));
  if (Cloud.user) body.push(dailyPlace());
  lessons.push({ icon: champion ? '🏆' : '📅', kind: ui('dailyDone'), title: dailyText(daily, 'title'), body });
  drawDaily();
  drawLook();
  if (champion) say('champion', { seconds: 5, force: true });
}
