/* Interfaz: une la simulación, el editor, los gráficos, el sonido y la partida guardada. */
const { Farm, missions, parse, execute } = CodeFarm;
const { Research, techs, branches, byId, missionNeeds, sanitizeSave, rewards, starsFor, starCount, countLines, achievements } = Progression;
const $ = id => document.getElementById(id);
const t = I18n.t;
const ui = (key, ...values) => t('ui.' + key, ...values);
// Cada cuenta tiene su propia copia en el navegador (cloud.js).
const SAVE_KEY = Cloud.saveKey;
const OLD_SAVE_KEY = 'codefarm-v1';
const SOUND_KEY = 'codefarm-sound';
const LANGUAGE_KEY = 'codefarm-lang';
const paints = ['#f1e7ce', '#d8604f', '#5a9bd0', '#efc549', '#9a7fc4', '#74b56a'];
const speeds = [950, 600, 330, 170, 60];
const speedLabels = ['0,4×', '0,6×', '1×', '2×', '5×'];
const DEFAULT_SPEED = 3;

function read(key) { try { return localStorage.getItem(key); } catch { return null; } }
function write(key, value) { try { localStorage.setItem(key, value); } catch { /* sin almacenamiento */ } }
function readSave(key) { try { return JSON.parse(read(key)); } catch { return null; } }

I18n.set(I18n.detect([new URLSearchParams(location.search).get('lang'), read(LANGUAGE_KEY), ...(navigator.languages || [])].filter(Boolean)));

// Las partidas de la campaña anterior conservan la investigación y la pintura.
const old = !Cloud.user && read(SAVE_KEY) === null ? readSave(OLD_SAVE_KEY) : null;
const migrated = !!old?.research;
const saved = sanitizeSave(migrated ? { research: old.research, paint: old.paint } : readSave(SAVE_KEY));
let { level, unlocked, stars, codes, briefed, seen, stats, paint, hat, toured, lab, marks, mark } = saved;
let earned = new Set(saved.achievements);
let { coded } = saved;
let research = new Research(saved.research);
let yard = new Market.Yard(saved.yard, stats.byType);
// Reto diario o de El Laboratorio (laboratorio_ui.js) en curso, o null en la campaña.
let daily = null;
// Programa en marcha: el editor puede cambiar durante una pausa.
let ran = '';
// En el reto diario todos juegan con todas las tecnologías.
const everything = new Research({ owned: techs.map(tech => tech.id) });
const labTools = new Research({ owned: techs.map(tech => tech.id) });
labTools.owned.add('lab');
const tools = () => daily?.lab ? labTools : daily ? everything : research;

let farm = null, iterator = null, timer = null, running = false, finished = false;
let view = null, wasComplete = false, credited = 0, counted = {}, ripeCount = 0, hintsShown = 0, pending = null;
const lessons = [];
const sound = new GameSound(read(SOUND_KEY));

const text = (i, field) => t('missions.' + missions[i].id + '.' + field);
const current = () => daily || missions[level];
// Texto de lo que se está jugando.
const here = field => daily ? dailyText(daily, field) : text(level, field);
const techName = id => t('tech.' + id + '.0');
const completed = () => new Set(stars.flatMap((bits, i) => bits ? [i] : []));
const needFor = i => research.pathTo(missionNeeds[i]);
const starterCode = i => I18n.code(missions[i].code, text(i, 'c'));
// Si faltan tecnologías para la misión guardada, vuelve a la última accesible.
while (level > 0 && needFor(level).length) level--;

const editor = new CodeEditor({
  onChange: value => { stop(); iterator = null; finished = false; codes[current().id] = value; save(); update(); },
  getContext: () => ({ owned: tools().owned, recommended: current().show })
});

function save() {
  const text = JSON.stringify({ level, unlocked, stars, codes, briefed, seen, stats, achievements: [...earned], coded, paint, hat, toured, lab, marks, mark, yard: yard.json(), research: research.json() });
  write(SAVE_KEY, text);
  Cloud.saved(text);
}
// Si se indica una tecnología, su nombre dentro del mensaje abre el árbol en ese punto.
function log(message, cls = '', tech = null) {
  const row = el('div', cls, '› ' + message);
  const name = tech && techName(tech), at = name ? message.indexOf(name) : -1;
  if (at >= 0) {
    const link = el('button', 'textlink', name);
    link.title = ui('openTree');
    link.onclick = () => openTree('', tech);
    row.replaceChildren('› ' + message.slice(0, at), link, message.slice(at + name.length));
  }
  $('log').append(row);
  while ($('log').children.length > 90) $('log').firstChild.remove();
  $('log').scrollTop = $('log').scrollHeight;
}
function el(tag, className, content) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
}

// En los textos, lo que va entre acentos graves se ve como código.
function prose(tag, className, content) {
  const node = el(tag, className);
  content.split('`').forEach((part, i) => node.append(i % 2 ? el('code', '', part) : part));
  return node;
}
function codeBlock(source) {
  const pre = el('pre', 'ejemplo');
  pre.append(CodeEditor.color(I18n.code(source)));
  return pre;
}

// --- Explicaciones ---
const starLine = bits => [1, 2, 4].map(b => bits & b ? '★' : '☆').join('');
function commandTable(ids) {
  const table = el('dl', 'lessonCommands');
  for (const r of Autocomplete.reference().filter(r => ids.includes(r.id))) table.append(el('dt', '', r.label), el('dd', '', r.help));
  return table;
}
function techLesson(id, fresh = true) {
  const { tech, opensBranch, completesBranch } = research.lesson(id);
  const branch = t('branch.' + tech.branch);
  const body = [];
  if (fresh && opensBranch) body.push(el('p', 'lessonBranch', ui('opens', branch[0], branch[2])));
  if (fresh && completesBranch) body.push(el('p', 'lessonBranch', ui('completes', branch[0])));
  body.push(el('p', '', t('tech.' + id + '.2')));
  if (tech.unlocks.length) body.push(el('h3', '', ui('newCommands')), commandTable(tech.unlocks));
  const example = I18n.code(tech.example);
  if (example) body.push(el('h3', '', ui('example')), el('pre', '', example));
  return { icon: tech.icon, kind: ui(fresh ? 'techUnlocked' : 'tech'), title: techName(id), body, example, tech: fresh };
}
// Lo que la misión da ya hecho, si da algo.
const given = i => Locales.es.missions[missions[i].id].have ? text(i, 'have') : '';
// La idea y un ejemplo: lo que se queda a la vista en el panel.
const idea = i => [prose('p', 'story', text(i, 'story')), el('h3', '', ui('concept')), prose('p', '', text(i, 'concept')), el('h3', '', ui('example')), codeBlock(missions[i].example)];
function briefing(i) {
  const steps = el('ol');
  steps.append(...text(i, 'steps').map(s => prose('li', '', s)));
  const body = idea(i);
  if (given(i)) body.push(el('h3', '', ui('have')), prose('p', '', given(i)));
  body.push(el('h3', '', ui('steps')), steps);
  return { icon: i + 1, kind: text(i, 'topic'), title: text(i, 'title'), body, brief: true };
}
function completion(i, points, bits) {
  const body = [el('p', 'bigStars', starLine(bits)), el('h3', '', ui('learned')), el('p', '', text(i, 'learned'))];
  if (points) body.push(el('p', 'lessonBranch', ui('earned', points)));
  const [ticks, lines] = missions[i].par;
  const missing = [[2, ui('starFast', ticks)], [4, ui('starShort', lines)]].filter(([b]) => !(stars[i] & b));
  if (seen.includes(missions[i].id)) { if (missing.length) body.push(el('p', 'muted', ui('seenStars'))); }
  else if (missing.length) body.push(el('p', 'muted', ui('improve') + ' ☆ ' + missing.map(m => m[1]).join(' · ☆ ')));
  if (Cloud.user && marks[i]) body.push(comparison(i, true));
  if (Cloud.user && i === missions.length - 1) body.push(signWall());
  return { icon: '✓', kind: i === missions.length - 1 ? ui('campaignDone') : ui('missionDone', i + 1), title: text(i, 'title'), body, mission: i };
}
function explain(lesson) { lessons.push(lesson); showLesson(); }
// Espera a que el programa termine para no tapar la granja.
function showLesson() {
  if (running || !toured || Tour.open || !lessons.length || $('lessonDialog').open) return;
  const l = lessons[0];
  $('lessonIcon').textContent = l.icon;
  $('lessonKind').textContent = l.kind;
  $('lessonTitle').textContent = l.title;
  $('lessonBody').replaceChildren(...l.body);
  $('lessonInsert').hidden = !l.example;
  // Al terminar una misión, o al comprar lo último que faltaba, se pasa a la siguiente.
  const ready = l.tech && pending !== null && !needFor(pending).length ? pending : null;
  const next = l.mission === level && level < missions.length - 1 ? level + 1 : ready;
  $('lessonClose').textContent = l.brief ? ui('start') : next === null ? ui('ok') : needFor(next).length ? ui('nextResearch') : ui('next');
  $('lessonClose').onclick = () => {
    $('lessonDialog').close();
    if (next !== null) { if (ready !== null) $('treeDialog').close(); loadLevel(next); } else if (l.brief) $('code').focus();
  };
  openDialog('lessonDialog');
  $('lessonDialog').scrollTop = 0;
}
$('lessonDialog').addEventListener('close', () => { lessons.shift(); showLesson(); });
$('lessonInsert').onclick = () => {
  const { example } = lessons[0];
  const value = editor.value.replace(/\s+$/, '');
  $('lessonDialog').close();
  $('treeDialog').close();
  editor.insert((value ? '\n\n' : '') + '# ' + ui('example') + '\n' + example + '\n', value.length, editor.value.length);
};
function openDialog(id) { if (!$(id).open) $(id).showModal(); raiseToasts(); }

// --- Logros ---
function raiseToasts() {
  const box = $('toasts');
  if (!box.showPopover) return;
  if (box.matches(':popover-open')) box.hidePopover();
  if (box.children.length) box.showPopover();
}
function toast({ id, icon }) { showToast(icon, ui('achievement'), ...t('achievement.' + id)); }
function showToast(icon, kind, name, description) {
  const row = el('div', 'toast');
  const body = el('div');
  body.append(el('small', '', kind), el('b', '', name), el('p', '', description));
  row.append(el('span', '', icon), body);
  $('toasts').append(row);
  while ($('toasts').children.length > 3) $('toasts').firstChild.remove();
  raiseToasts();
  const close = () => { row.remove(); if (!$('toasts').children.length) raiseToasts(); };
  row.onclick = close;
  setTimeout(close, 8000);
}
function checkAchievements(error = null) {
  checkVip();
  const state = { farm, stats, stars, completed: completed(), research, error, yard, visited: secret.visited };
  const fresh = achievements.filter(a => !earned.has(a.id) && a.check(state));
  if (!fresh.length) return;
  for (const a of fresh) { earned.add(a.id); toast(a); log(ui('achievement') + ': ' + t('achievement.' + a.id + '.0'), 'logok'); }
  sound.play('achievement');
  drawTrophies();
  save();
  for (const a of fresh) reveal(a.id);
}
function drawTrophies() {
  $('trophyCount').textContent = earned.size + '/' + achievements.length;
  $('trophyList').replaceChildren(...achievements.map(a => {
    const has = earned.has(a.id);
    const row = el('div', 'trophy' + (has ? '' : ' missing'));
    const [title, description, how] = t('achievement.' + a.id), name = a.secret && !has ? '???' : title;
    const body = el('div');
    body.append(el('b', '', name), el('p', has ? '' : 'how', has ? description : how));
    row.append(el('span', '', a.secret && !has ? '❓' : a.icon), body);
    if (!has) {
      // La pista aparece al pasar el ratón, con el teclado o al tocar el candado.
      const lock = el('button', 'lock', '🔒');
      lock.setAttribute('aria-label', ui('howTo') + ': ' + how);
      row.onclick = () => row.classList.toggle('open');
      row.append(lock);
    }
    return row;
  }));
}

// --- Árbol tecnológico ---
// focus: tecnología que se señala y se lleva a la vista.
function openTree(message = '', focus = null) {
  if (running) { stop(); update(); }
  $('treeNotice').textContent = message;
  $('treeNotice').hidden = !message;
  drawTree();
  openDialog('treeDialog');
  if (focus) showTech(focus);
}
// Lleva a la vista una tecnología del árbol y la resalta.
function showTech(id, behavior = 'auto') {
  const card = $('treeDialog').querySelector('[data-tech="' + id + '"]');
  for (const other of $('treeDialog').querySelectorAll('.found')) other.classList.remove('found');
  void card.offsetWidth; // reinicia el parpadeo si ya estaba resaltada
  card.classList.add('found');
  card.tabIndex = -1;
  card.focus({ preventScroll: true });
  card.scrollIntoView({ block: 'center', behavior });
}
// «Requiere: A + B», con un enlace a cada tecnología que falta.
function dependency(missing) {
  const row = el('p', 'dependency'), [before, after] = ui('needs', '\n').split('\n');
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
  row.append(before, ...missing.flatMap((id, i) => {
    const link = el('button', 'textlink', techName(id));
    link.onclick = () => showTech(id, calm ? 'auto' : 'smooth');
    return i ? [' + ', link] : [link];
  }), after);
  return row;
}
function drawResearch() {
  for (const id of ['headerRP', 'sideRP', 'treeRP']) $(id).textContent = ui('rp', research.points);
  $('techCount').textContent = research.owned.size + '/' + techs.length;
}
function techCard(tech, path) {
  const { id, cost } = tech;
  const missing = research.missing(id), has = research.has(id), can = research.canBuy(id), wanted = path.includes(id);
  const card = el('article', 'techCard ' + (has ? 'owned' : can ? 'affordable' : 'locked') + (wanted ? ' wanted' : ''));
  card.dataset.tech = id;
  const top = el('div', 'techTop');
  top.append(el('span', 'techIcon', tech.icon), el('b', '', techName(id)), el('span', 'techState', has ? '✓' : can ? '' : '🔒'));
  if (wanted) card.append(el('span', 'wantedTag', ui('recommended')));
  card.append(top, el('p', '', t('tech.' + id + '.1')));
  const names = tech.unlocks.map(u => I18n.command(u)).filter(u => u !== 'def()');
  if (names.length) card.append(el('code', '', names.join(' · ')));
  if (missing.length) card.append(dependency(missing));
  const button = el('button', can ? 'primary' : '');
  if (has) {
    button.className = 'ghost';
    button.textContent = ui('explain');
    button.onclick = () => explain(techLesson(id, false));
  } else {
    button.disabled = !can;
    button.textContent = missing.length ? ui('lockedCost', cost) : can ? ui('buy', cost) : ui('lack', cost - research.points);
    button.onclick = () => {
      if (!research.buy(id)) return;
      sound.play('unlock');
      log(ui('logTech', techName(id)), 'logok');
      $('treeNotice').hidden = true;
      save(); drawTree(); drawMissions(); drawGuide(); drawPerks(); update();
      explain(techLesson(id));
      checkAchievements();
    };
  }
  card.append(button);
  return card;
}
function drawTree() {
  drawResearch();
  const path = needFor(pending ?? Math.min(unlocked, missions.length - 1));
  $('treeRoot').replaceChildren(techCard(byId.core, path));
  $('treeBranches').replaceChildren(...branches.map(({ id, icon }) => {
    const list = techs.filter(tech => tech.branch === id);
    const [name, description] = t('branch.' + id);
    const column = el('div', 'techBranch');
    column.append(el('h3', '', icon + '  ' + name), el('p', '', description + ' · ' + list.filter(tech => research.has(tech.id)).length + '/' + list.length), ...list.map(tech => techCard(tech, path)));
    return column;
  }));
}
$('treeBtn').onclick = $('treeSide').onclick = () => openTree();
$('shopBtn').onclick = openShop;
$('trophyBtn').onclick = () => openDialog('trophies');
$('helpBtn').onclick = () => openDialog('guide');
for (const button of document.querySelectorAll('[data-close]')) button.onclick = () => button.closest('dialog').close();
$('newGameBtn').onclick = () => openDialog('confirmNew');
$('acceptNew').onclick = () => {
  stop();
  research = new Research();
  ({ unlocked, stars, codes, briefed, seen, stats, paint, hat, lab, marks, mark } = sanitizeSave(null));
  yard = new Market.Yard({}, stats.byType);
  coded = secret.visited = false;
  drawLook();
  earned = new Set();
  pending = null;
  $('confirmNew').close();
  $('treeDialog').close();
  $('speed').value = DEFAULT_SPEED;
  drawPerks();
  drawGuide();
  drawTrophies();
  loadLevel(0);
  log(ui('logNew'), 'logok');
};

// --- Mejoras que cambian la interfaz: velocidad, pintura y sombrero ---
// En El Laboratorio la velocidad se puede ajustar siempre.
const faster = id => research.has(id) || !!daily?.lab;
const speedIndex = () => faster('speed') ? Math.min(+$('speed').value, faster('turbo') ? 5 : 4) : DEFAULT_SPEED;
const speedText = () => { const label = speedLabels[speedIndex() - 1]; return I18n.lang === 'en' ? label.replace(',', '.') : label; };
function drawPerks() {
  $('speedRow').hidden = !faster('speed');
  $('speed').max = faster('turbo') ? 5 : 4;
  $('speedText').textContent = speedText();
  $('paintRow').hidden = !research.has('paint');
  $('paints').replaceChildren(...paints.map((hex, i) => {
    const b = el('button');
    b.style.background = hex;
    b.title = t('paints.' + i);
    b.setAttribute('aria-label', b.title);
    b.setAttribute('aria-pressed', i === paint);
    // Elegir un color vuelve al aspecto clásico.
    b.onclick = () => { paint = i; yard.skin = coded = false; save(); drawPerks(); drawLook(); };
    return b;
  }));
  $('hatRow').hidden = !research.has('hats');
  $('hats').replaceChildren(...t('hats').map((name, i) => new Option(name, i, false, i === hat)));
  view?.setPaint(paints[research.has('paint') ? paint : 0]);
  view?.setHat(research.has('hats') ? hat : 0);
}
$('speed').oninput = () => { $('speedText').textContent = speedText(); };
$('hats').onchange = () => { hat = +$('hats').value; save(); drawPerks(); };

// --- Misiones ---
function drawMissions() {
  $('campaignCount').textContent = completed().size + '/' + missions.length + ' · ★ ' + stars.reduce((sum, bits) => sum + starCount(bits), 0);
  const rows = [];
  missions.forEach((m, i) => {
    if (!i || missions[i - 1].chapter !== m.chapter) rows.push(el('h3', 'chapter', (m.chapter + 1) + '. ' + t('chapters.' + m.chapter)));
    const locked = i > unlocked || needFor(i).length > 0;
    const b = el('button', 'mission' + (i === level && !daily ? ' active' : '') + (i <= unlocked && locked ? ' techlocked' : ''));
    b.disabled = i > unlocked;
    if (i === level && !daily) b.setAttribute('aria-current', 'true');
    const label = el('span');
    label.append(el('b', '', text(i, 'title')), el('small', '', text(i, 'topic')));
    b.append(el('span', 'num', i + 1), label, el('span', 'marker', stars[i] ? starLine(stars[i]) : locked ? '🔒' : i === level && !daily ? '●' : ''));
    b.onclick = () => loadLevel(i);
    rows.push(b);
  });
  const list = $('missionList');
  const { scrollTop } = list;
  list.replaceChildren(...rows);
  list.scrollTop = scrollTop;
}
function showCurrentMission() {
  const list = $('missionList'), current = list.querySelector('.active');
  if (!current) return;
  if (list.scrollWidth > list.clientWidth) list.scrollLeft = current.offsetLeft - list.offsetLeft - 40;
  else list.scrollTop = current.offsetTop - list.offsetTop - list.clientHeight / 2;
}
function resetFarm() {
  stop();
  farm = new Farm(daily || level, tools().owned);
  credited = 0;
  counted = {};
  iterator = null;
  finished = false;
  wasComplete = false;
  ripeCount = Infinity;
  editor.setLine(null);
}
// Entra en el reto de hoy, o vuelve a la campaña si ya se está jugando.
function toggleDaily() {
  if (daily?.daily) { loadLevel(level); return; }
  enterTask(makeChallenge());
}
function enterTask(task, brief = true) {
  daily = task;
  pending = null;
  resetFarm();
  hintsShown = 0;
  $('log').replaceChildren();
  drawMission();
  drawMissions();
  drawDaily();
  drawLab();
  drawPerks();
  drawGuide();
  update();
  if (brief) explain(dailyBriefing(daily));
  save();
}
$('dailyBtn').onclick = toggleDaily;
function loadLevel(i) {
  if (i > unlocked || i >= missions.length) return;
  const missing = needFor(i);
  if (missing.length) { pending = i; openTree(ui('needTech', text(i, 'title'), missing.map(techName).join(', '))); return; }
  pending = null;
  daily = null;
  level = i;
  resetFarm();
  hintsShown = 0;
  $('log').replaceChildren();
  log(ui('connected'));
  drawMission();
  drawMissions();
  showCurrentMission();
  drawDaily();
  drawLab();
  drawPerks();
  drawGuide();
  update();
  if (!briefed.includes(i)) { briefed.push(i); explain(briefing(i)); }
  save();
}
// Textos de la misión actual; también al cambiar de idioma.
const startCode = () => daily ? I18n.code(daily.code, here('c')) : starterCode(level);
function drawMission() {
  const m = current();
  editor.value = codes[m.id] ?? startCode();
  editor.showPosition();
  $('missionTitle').textContent = (daily?.lab ? '🧪 ' : daily ? '📅 ' : (level + 1) + '. ') + here('title');
  $('missionHave').textContent = daily ? '' : given(level);
  $('missionHave').hidden = !$('missionHave').textContent;
  $('missionSteps').replaceChildren(...here('steps').map(s => prose('li', '', s)));
  $('stepsTitle').dataset.t = daily?.lab ? 'labRules' : daily ? 'dailyRules' : 'steps';
  $('stepsTitle').textContent = ui($('stepsTitle').dataset.t);
  $('objectiveLabel').textContent = here('goal');
  const reference = Autocomplete.reference();
  $('quickCommands').replaceChildren(...m.show.map(id => {
    const item = reference.find(r => r.id === id);
    const b = el(item.insert ? 'button' : 'code', '', item.label);
    b.title = item.help;
    if (item.insert) b.onclick = () => { if (!running) editor.insertItem(item); };
    return b;
  }));
  drawHints();
}
function drawHints() {
  const hints = here('hints');
  const box = $('hintText');
  box.hidden = !hintsShown;
  box.replaceChildren(...hints.slice(0, hintsShown).map(h => el('p', '', h)));
  if (hintsShown > hints.length) box.append(el('p', '', ui('solution')), el('pre', '', I18n.code(current().solution)));
  // El reto diario tiene pistas, pero no solución.
  $('hintBtn').hidden = hintsShown > hints.length || (!!daily && hintsShown === hints.length);
  $('hintBtn').textContent = '✦  ' + ui(!hintsShown ? 'hint' : hintsShown < hints.length ? 'hintMore' : 'hintSolution');
}

// Suma lo recogido a la partida: 1 PI por cada 5 unidades, con tope por programa.
function creditHarvest() {
  for (const [type, n] of Object.entries(farm.byType)) {
    const fresh = n - (counted[type] || 0);
    if (!fresh) continue;
    counted[type] = n;
    stats.byType[type] = (stats.byType[type] || 0) + fresh;
    stats.harvested += fresh;
    const isNew = Object.hasOwn(Market.flags, type) && yard.hasFlag(type) && stats.byType[type] - fresh < Market.flags[type];
    yard.harvested(type);
    if (yard.flag === 'auto') view?.setFlag(yard.shownFlag);
    if (isNew) flagToast(type);
  }
  const points = Math.min(rewards.harvestCap, Math.floor(farm.harvested / rewards.harvestPerPoint));
  if (points > credited) { research.add(points - credited); credited = points; }
}
function completeMission() {
  wasComplete = true;
  if (daily?.lab) { completeLab(); return; }
  if (daily) {
    log(ui('dailyDone'), 'logok');
    sound.play('complete');
    view?.celebrate();
    say('win', { force: true });
    completeDaily();
    save();
    return;
  }
  const bits = starsFor(farm, editor.value, seen.includes(missions[level].id));
  const before = stars[level];
  const newStars = starCount(before | bits) - starCount(before);
  const points = (before ? 0 : rewards.mission) + newStars * rewards.star;
  stars[level] = before | bits;
  // Con la solución a la vista, la marca no es del jugador.
  if (!seen.includes(missions[level].id)) marks[level] = bestMarks(marks[level], farm.ticks, countLines(editor.value));
  research.add(points);
  unlocked = Math.max(unlocked, Math.min(missions.length - 1, level + 1));
  log(ui('logMission'), 'logok');
  sound.play('complete');
  view?.celebrate();
  say('win', { force: true });
  drawMissions();
  lessons.push(completion(level, points, bits));
  save();
}
function update(event = null) {
  const m = current();
  creditHarvest();
  if (farm.complete && !wasComplete) completeMission();
  $('position').textContent = '(' + farm.x + ', ' + farm.z + ')';
  $('harvested').textContent = farm.harvested;
  $('ticks').textContent = farm.ticks;
  $('lines').textContent = countLines(editor.value);
  $('objectiveCount').textContent = Math.min(farm.progress, m.target) + ' / ' + m.target;
  $('objectiveBar').style.width = Math.min(100, farm.progress / m.target * 100) + '%';
  $('missionExtra').hidden = !m.extra;
  if (m.extra) $('missionExtra').textContent = (farm.extraReady ? '✓ ' : '○ ') + here('extra');
  $('missionLimit').hidden = !m.limit;
  if (m.limit) $('missionLimit').textContent = ui('limit', farm.ticks, m.limit);
  const failure = !wasComplete && farm.failure;
  $('missionFail').hidden = !failure;
  if (failure) $('missionFail').textContent = (failure === 'time' ? ui('timeOver', m.limit) : here('rule')) + ' ' + ui('retry');
  $('objectiveBar').classList.toggle('failed', !!failure);
  $('missionStars').hidden = !!daily && !lab[daily.lab];
  if (daily?.lab) drawLabRecord();
  if (!daily) {
    const goals = [[1, ui('starDone')], [2, ui('starFast', m.par[0])], [4, ui('starShort', m.par[1])]];
    const lost = bit => bit > 1 && seen.includes(m.id) && !(stars[level] & bit);
    $('missionStars').replaceChildren(...goals.map(([bit, label]) => el('li', stars[level] & bit ? 'won' : lost(bit) ? 'lost' : '', (stars[level] & bit ? '★ ' : '☆ ') + label)));
    $('missionStars').title = goals.some(([bit]) => lost(bit)) ? ui('seenStars') : '';
  }
  $('compareBtn').hidden = !canCompare();
  $('nextBtn').hidden = !!daily || !stars[level] || level === missions.length - 1;
  if (!$('nextBtn').hidden) $('nextBtn').textContent = ui(needFor(level + 1).length ? 'nextResearch' : 'next');
  drawResearch();
  view?.update(farm, event);
  const ripe = farm.cells.filter(c => c && c.age >= c.max).length;
  if (event && ripe > ripeCount) sound.play('ripe');
  ripeCount = ripe;
  $('worldStatus').textContent = ui(running ? 'running' : wasComplete ? 'done' : finished ? 'finished' : iterator ? 'paused' : 'ready');
  $('coding').classList.toggle('running', running);
  $('runBtn').disabled = running;
  $('runLabel').textContent = ui(iterator && !running ? 'resume' : 'run');
  $('pauseBtn').disabled = !running;
  $('stepBtn').disabled = running;
  editor.readOnly = running;
  if (event) checkAchievements();
  if (!wasComplete) react(event);
}

// --- Ejecución ---
function stop() { running = false; if (timer !== null) { clearTimeout(timer); timer = null; } }
function fail(e) {
  stop();
  iterator = null;
  finished = true;
  log(e.message, 'logerr', e.locked);
  sound.play('error');
  update();
  say('error', { mood: 'confused', seconds: 4, force: true });
  if (e.line) { editor.setLine(e.line, true); $('lineStatus').textContent = e.message; }
  save();
  checkAchievements(e.key || 'error');
  showLesson();
}
// Cada programa nuevo empieza con la granja recién preparada.
function start() {
  if (iterator) return true;
  // Un programa vacío, o solo con comentarios, no cuenta como ejecutado.
  if (!countLines(editor.value)) {
    log(ui('emptyProgram'), 'logerr');
    $('lineStatus').textContent = ui('emptyProgram');
    sound.play('error');
    say('empty', { mood: 'confused', force: true });
    $('code').focus();
    return false;
  }
  resetFarm();
  // La vista parte de la granja nueva antes de la primera acción: así solo se mueve lo que toca NEO.
  view?.update(farm);
  hush();
  ran = editor.value;
  try { iterator = execute(tools().validate(parse(ran)), farm); stats.runs++; return true; } catch (e) { fail(e); return false; }
}
function changePlot(other) {
  daily = other;
  resetFarm();
  log(ui('logDone'));
  log(ui('dailyOther'));
  editor.showPosition();
  update();
  say('finish', { force: true });
  save();
  explain({ icon: '📅', kind: ui('daily'), title: ui('dailyOther'), body: [el('p', '', ui('dailyOtherText', Daily.PLOTS))] });
}
function finish() {
  stop();
  iterator = null;
  finished = true;
  farm.ended = true;
  if (daily?.daily && farm.complete && !wasComplete) {
    const { failed, ticks } = checkPlots(daily, ran);
    if (failed) { changePlot(failed); return; }
    mark = bestDaily(mark, { day: daily.day, ticks: ticks + farm.ticks, lines: countLines(ran) });
  }
  editor.setLine(null);
  editor.showPosition();
  log(ui('logDone'));
  update();
  if (!wasComplete) say('finish', { force: true });
  checkAchievements();
  save();
  setTimeout(showLesson, 700);
}
// Avanza hasta la siguiente acción visible del robot. Si el programa solo calcula, para
// al acabar el tiempo y devuelve 'thinking': calcular no gasta el ritmo de la animación.
function step(time = 200) {
  if (!start()) return false;
  try {
    const until = performance.now() + time;
    let line = 0;
    do {
      const r = iterator.next();
      if (r.done) { finish(); return false; }
      line = r.value.line;
      if (r.value.action) {
        showRunning(line);
        const { event } = farm;
        const print = event.type === 'print';
        if (event.type !== 'mark') log(print ? farm.last : ui('logCycle', farm.ticks, farm.last), print ? 'logprint' : '');
        sound.play(event.type);
        update(event);
        return true;
      }
    } while (performance.now() < until);
    showRunning(line);
    update();
    return 'thinking';
  } catch (e) { fail(e); return false; }
}
function showRunning(line) {
  editor.setLine(line);
  $('lineStatus').textContent = ui('runningLine', line);
}
function loop() {
  const result = running && step(12);
  if (result && running) timer = setTimeout(loop, result === 'thinking' ? 0 : speeds[speedIndex() - 1] / (farm.event?.type === 'mark' ? 8 : 1));
}
$('runBtn').onclick = () => { const fresh = !iterator; if (running || !start()) return; if (fresh) say('go', { seconds: 1.6 }); running = true; update(); loop(); };
$('pauseBtn').onclick = () => { stop(); update(); log(ui('logPaused')); showLesson(); };
$('stepBtn').onclick = () => { step(); };
$('resetBtn').onclick = () => { resetFarm(); log(ui('logReset')); update(); showLesson(); };
$('nextBtn').onclick = () => { if (running) stop(); loadLevel(level + 1); };
$('explainBtn').onclick = () => { if (running) { stop(); update(); } explain(daily ? dailyBriefing(daily) : briefing(level)); };
$('hintBtn').onclick = () => {
  // Ver la solución deja la misión en una estrella: se avisa antes, salvo si ya no hay nada que perder.
  const { id } = current();
  if (!daily && hintsShown === here('hints').length && !seen.includes(id) && stars[level] !== 7) { openDialog('confirmSolution'); return; }
  hintsShown++;
  drawHints();
};
$('acceptSolution').onclick = () => {
  $('confirmSolution').close();
  seen.push(current().id);
  save();
  hintsShown++;
  drawHints();
  update();
};
$('clearBtn').onclick = () => $('log').replaceChildren();
$('restoreBtn').onclick = () => { if (running) return; delete codes[current().id]; resetFarm(); editor.value = startCode(); save(); update(); log(ui('logRestored')); };
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && e.key === 'Enter' && !document.querySelector('dialog[open]')) { e.preventDefault(); $('runBtn').click(); } });

$('fameBtn').onclick = () => openFame();
$('dailyBoardBtn').onclick = () => { $('campana').close(); openFame('daily'); };
$('compareBtn').onclick = openComparison;
$('fameTabs').onkeydown = moveTab;
$('fameBtn').hidden = !Cloud.enabled;
$('dailyBoardBtn').hidden = !Cloud.user;
$('accountBtn').onclick = () => { Cloud.drawAccount(); openDialog('account'); };

// --- Visita guiada ---
// La primera explicación espera a que termine.
function startTour() { Tour.start(() => { toured = true; save(); showLesson(); }); }
$('tourBtn').onclick = () => { $('guide').close(); if (running) { stop(); update(); } startTour(); };

// --- Guía ---
function drawGuide() {
  $('apiList').replaceChildren(...Autocomplete.reference().filter(r => r.tech !== 'lab' || daily?.lab).map(r => {
    const has = tools().has(r.tech);
    const row = el('div', has ? '' : 'apiLocked');
    row.append(el('code', '', r.label), el('span', '', r.help + (has ? '' : ' ' + ui('needs', techName(r.tech)) + '.')));
    return row;
  }));
}

// --- Sonido ---
function drawSound() {
  $('soundBtn').textContent = { on: '🔊', effects: '🔉', off: '🔇' }[sound.mode];
  $('soundBtn').title = ui('sound_' + sound.mode);
  $('soundBtn').setAttribute('aria-label', $('soundBtn').title);
}
// Cada pulsación pasa a lo siguiente: todo, solo efectos, silencio.
$('soundBtn').onclick = () => { sound.nextMode(); write(SOUND_KEY, sound.mode); drawSound(); };
document.addEventListener('visibilitychange', () => sound.pause(document.hidden));
for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => { sound.wake(); awake(); }, true);
document.addEventListener('click', e => { if (e.target.closest('button') && !e.target.closest('#runBtn,#stepBtn')) sound.play('click'); });

// --- Idioma ---
function drawLanguage() {
  document.documentElement.lang = I18n.lang;
  for (const node of document.querySelectorAll('[data-t]')) node.textContent = ui(node.dataset.t);
  for (const node of document.querySelectorAll('[data-label]')) {
    const label = ui(node.dataset.label);
    node.setAttribute('aria-label', label);
    if (node.tagName === 'BUTTON') node.title = label;
  }
  const [north, east, south, west] = ui('compass').split(',');
  [...$('compass').querySelectorAll('b,i')].forEach((node, i) => { node.textContent = [north, west, east, south][i]; });
  if (Cloud.user) $('saveNote').textContent = t('cloud.saveNote');
  Cloud.drawAccount();
  drawSound();
  drawGuide();
  drawPerks();
  drawTrophies();
}
$('language').append(...Object.entries(I18n.languages).map(([code, name]) => new Option(name, code, false, code === I18n.lang)));
$('language').onchange = () => {
  I18n.set($('language').value);
  write(LANGUAGE_KEY, I18n.lang);
  resetFarm();
  drawLanguage();
  drawMission();
  drawMissions();
  drawDaily();
  drawLab();
  hush();
  $('log').replaceChildren();
  log(ui('connected'));
  update();
};

// --- Escena ---
try { view = new FarmView($('farm')); } catch {
  try { view = new FallbackView($('farm')); } catch { $('sceneError').hidden = false; $('sceneError').textContent = ui('noGraphics'); }
}
$('rotateL').onclick = () => view?.turn(-Math.PI / 4);
$('rotateR').onclick = () => view?.turn(Math.PI / 4);
$('zoomIn').onclick = () => view?.zoom(-1.6);
$('zoomOut').onclick = () => view?.zoom(1.6);
$('cameraReset').onclick = () => view?.resetCamera();
// La brújula sigue el giro de la cámara.
let heading = null;
function updateCompass() {
  if (view && view.heading !== heading) { heading = view.heading; $('compass').style.setProperty('--heading', heading + 'rad'); }
  placeBubble();
  requestAnimationFrame(updateCompass);
}
updateCompass();
drawLanguage();
loadLevel(level);
drawLook();
startSecrets();
checkAchievements();
if (!toured) startTour();
say('hello', { mood: 'wave', seconds: 4 });
setInterval(watchIdle, 1000);
// El reto cambia a medianoche aunque la página siga abierta.
setInterval(() => { if (!daily) drawDaily(); }, 60000);
if (migrated) log(ui('migrated'), 'logok');
if (view instanceof FallbackView) log(ui('compat'));
