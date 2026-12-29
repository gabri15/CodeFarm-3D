/* Interfaz: une la simulación, el editor, los gráficos, el sonido y la partida guardada. */
const { Farm, missions, parse, execute } = CodeFarm;
const { Research, techs, branches, byId, missionNeeds, sanitizeSave } = Progression;
const $ = id => document.getElementById(id);
const SAVE_KEY = 'codefarm-v1';
const SOUND_KEY = 'codefarm-sound';
const paints = [['Crema', '#f1e7ce'], ['Rojo', '#d8604f'], ['Azul', '#5a9bd0'], ['Amarillo', '#efc549'], ['Violeta', '#9a7fc4'], ['Verde', '#74b56a']];
const speeds = [950, 600, 370, 180, 65];
const speedLabels = ['0,4×', '0,6×', '1×', '2×', '5×'];
const DEFAULT_SPEED = 3;

function read(key) { try { return localStorage.getItem(key); } catch { return null; } }
let saved = null;
try { saved = JSON.parse(read(SAVE_KEY)); } catch { /* partida ilegible */ }
saved = sanitizeSave(saved, missions.length);
let level = saved.level, unlocked = saved.unlocked, completed = new Set(saved.completed), codes = saved.codes, paint = saved.paint;
let research = new Research(saved.research || {});
// Partidas anteriores al árbol tecnológico.
if (!saved.research) {
  for (let i = 0; i <= unlocked; i++) for (const id of missionNeeds[i]) research.grant(id);
  research.add(completed.size * 4);
}
let farm = new Farm(level, research.owned), iterator = null, timer = null, running = false, finished = false;
let view = null, wasComplete = false, credited = 0, ripeCount = 0;
const lessons = [];
const sound = new GameSound(read(SOUND_KEY) !== 'off');

const needFor = i => missionNeeds[i].filter(id => !research.has(id));
// Si faltan tecnologías para la misión guardada, vuelve a la última accesible.
while (level > 0 && needFor(level).length) level--;

const editor = new CodeEditor({
  onChange: text => { stop(); iterator = null; finished = false; codes[level] = text; save(); update(); },
  getContext: () => ({ owned: research.owned, recommended: missions[level].commands.flatMap(c => c.match(/[\p{L}_]\w*/gu)) })
});

function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify({ level, unlocked, completed: [...completed], codes, paint, research: research.json() })); } catch { /* sin almacenamiento */ } }
function log(text, cls = '') {
  const row = document.createElement('div');
  row.textContent = '› ' + text;
  if (cls) row.className = cls;
  $('log').append(row);
  while ($('log').children.length > 90) $('log').firstChild.remove();
  $('log').scrollTop = $('log').scrollHeight;
}
function el(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

// --- Explicaciones ---
function explain(lesson) { lessons.push(lesson); showLesson(); }
function techLesson(id) {
  const { tech, branch, opensBranch, completesBranch } = research.lesson(id);
  return {
    icon: tech.icon, kind: 'Tecnología desbloqueada', title: tech.name, text: tech.lesson, example: tech.example,
    branch: opensBranch ? 'Abres la rama «' + branch.name + '». ' + branch.lesson : completesBranch ? '¡Rama «' + branch.name + '» completada! Ya dominas todas sus tecnologías.' : ''
  };
}
function missionLesson(i, firstTime) {
  return {
    icon: '✓', kind: i === missions.length - 1 ? 'Campaña completada' : 'Misión ' + (i + 1) + ' completada', title: missions[i].title,
    text: missions[i].learned, branch: firstTime ? 'Has ganado 4 PI extra para investigar en el árbol.' : '', mission: i
  };
}
// Espera a que el programa termine para no tapar la granja.
function showLesson() {
  if (running || !lessons.length || $('lessonDialog').open) return;
  const l = lessons[0];
  $('lessonIcon').textContent = l.icon;
  $('lessonKind').textContent = l.kind;
  $('lessonTitle').textContent = l.title;
  $('lessonBranch').hidden = !l.branch;
  $('lessonBranch').textContent = l.branch;
  $('lessonText').textContent = l.text;
  $('lessonExample').hidden = !l.example;
  $('lessonExample').textContent = l.example || '';
  $('lessonInsert').hidden = !l.example;
  const next = l.mission === level && l.mission < missions.length - 1;
  $('lessonClose').textContent = !next ? 'Entendido' : needFor(level + 1).length ? 'Investigar siguiente misión' : 'Siguiente misión';
  $('lessonClose').onclick = () => { $('lessonDialog').close(); if (next) loadLevel(level + 1); };
  $('lessonDialog').showModal();
}
$('lessonDialog').addEventListener('close', () => { lessons.shift(); showLesson(); });
$('lessonInsert').onclick = () => {
  const { example } = lessons[0];
  const text = editor.value.replace(/\s+$/, '');
  $('lessonDialog').close();
  $('treeDialog').close();
  editor.insert((text ? '\n\n' : '') + '# Ejemplo\n' + example + '\n', text.length, editor.value.length);
};

// --- Árbol tecnológico ---
function openTree(message = '') {
  if (running) { stop(); update(); }
  $('treeNotice').textContent = message;
  $('treeNotice').hidden = !message;
  drawTree();
  if (!$('treeDialog').open) $('treeDialog').showModal();
}
function drawResearch() {
  const value = research.points + ' PI';
  for (const id of ['headerRP', 'sideRP', 'treeRP']) $(id).textContent = value;
  $('techCount').textContent = research.owned.size + '/' + techs.length;
}
function techCard(t) {
  const missing = research.missing(t.id), has = research.has(t.id), can = research.canBuy(t.id);
  const card = el('article', 'techCard ' + (has ? 'owned' : can ? 'affordable' : 'locked'));
  const top = el('div', 'techTop');
  top.append(el('span', 'techIcon', t.icon), el('b', '', t.name), el('span', 'techState', has ? '✓' : can ? 'Disponible' : '🔒'));
  card.append(top, el('code', '', t.syntax), el('p', '', t.desc));
  if (t.requires.length && !has) card.append(el('p', 'dependency', 'Requiere: ' + t.requires.map(id => byId[id].name).join(' + ')));
  const button = el('button', can ? 'primary' : '');
  if (has) {
    button.className = 'ghost';
    button.textContent = 'Ver explicación';
    button.onclick = () => explain({ ...techLesson(t.id), kind: 'Tecnología', branch: '' });
  } else {
    button.disabled = !can;
    button.textContent = missing.length ? 'Bloqueado · ' + t.cost + ' PI' : can ? 'Investigar · ' + t.cost + ' PI' : 'Faltan ' + (t.cost - research.points) + ' PI';
    button.onclick = () => {
      if (!research.buy(t.id)) return;
      sound.play('unlock');
      log('Investigación completada: ' + t.name, 'logok');
      $('treeNotice').hidden = true;
      save(); drawTree(); drawMissions(); drawGuide(); drawPerks(); update();
      explain(techLesson(t.id));
    };
  }
  card.append(button);
  return card;
}
function drawTree() {
  drawResearch();
  $('treeRoot').replaceChildren(techCard(byId.core));
  $('treeBranches').replaceChildren(...branches.map(branch => {
    const list = techs.filter(t => t.branch === branch.id);
    const column = el('div', 'techBranch');
    column.append(el('h3', '', branch.icon + '  ' + branch.name), el('p', '', branch.description + ' · ' + list.filter(t => research.has(t.id)).length + '/' + list.length), ...list.map(techCard));
    return column;
  }));
}
$('treeBtn').onclick = $('treeSide').onclick = () => openTree();
$('closeTree').onclick = $('closeTreeBottom').onclick = () => $('treeDialog').close();
$('newGameBtn').onclick = () => $('confirmNew').showModal();
$('cancelNew').onclick = () => $('confirmNew').close();
$('acceptNew').onclick = () => {
  stop();
  research = new Research();
  completed = new Set();
  codes = {};
  unlocked = 0;
  paint = 0;
  $('confirmNew').close();
  $('treeDialog').close();
  $('speed').value = DEFAULT_SPEED;
  drawPerks();
  loadLevel(0);
  drawGuide();
  log('Nueva partida iniciada.', 'logok');
};

// --- Mejoras que cambian la interfaz: velocidad y pintura ---
const speedIndex = () => research.has('speed') ? Math.min(+$('speed').value, research.has('turbo') ? 5 : 4) : DEFAULT_SPEED;
function drawPerks() {
  $('speedRow').hidden = !research.has('speed');
  $('speed').max = research.has('turbo') ? 5 : 4;
  $('speedText').textContent = speedLabels[speedIndex() - 1];
  $('paintRow').hidden = !research.has('paint');
  $('paints').replaceChildren(...paints.map(([name, hex], i) => {
    const b = el('button');
    b.style.background = hex;
    b.title = name;
    b.setAttribute('aria-label', name);
    b.setAttribute('aria-pressed', i === paint);
    b.onclick = () => { paint = i; save(); drawPerks(); };
    return b;
  }));
  view?.setPaint(paints[research.has('paint') ? paint : 0][1]);
}
$('speed').oninput = () => { $('speedText').textContent = speedLabels[speedIndex() - 1]; };

// --- Misiones ---
function drawMissions() {
  $('campaignCount').textContent = completed.size + ' / ' + missions.length;
  $('missionList').replaceChildren(...missions.map((m, i) => {
    const locked = i > unlocked || needFor(i).length > 0;
    const b = el('button', 'mission' + (i === level ? ' active' : '') + (i <= unlocked && locked ? ' techlocked' : ''));
    b.disabled = i > unlocked;
    if (i === level) b.setAttribute('aria-current', 'true');
    const text = el('span');
    text.append(el('b', '', m.title), el('small', '', m.topic));
    b.append(el('span', 'num', i + 1), text, el('span', 'marker', completed.has(i) ? '✓' : locked ? '🔒' : i === level ? '●' : ''));
    b.onclick = () => loadLevel(i);
    return b;
  }));
  // En pantallas estrechas la lista se desplaza en horizontal.
  const list = $('missionList'), current = list.children[level];
  if (list.scrollWidth > list.clientWidth) list.scrollLeft = current.offsetLeft - list.offsetLeft - 40;
}
function resetFarm() {
  stop();
  farm = new Farm(level, research.owned);
  credited = 0;
  iterator = null;
  finished = false;
  wasComplete = false;
  ripeCount = Infinity;
  $('nextBtn').hidden = true;
  editor.setLine(null);
}
function loadLevel(i) {
  if (i > unlocked || i >= missions.length) return;
  const missing = needFor(i);
  if (missing.length) { openTree('Para comenzar «' + missions[i].title + '», investiga: ' + missing.map(id => byId[id].name).join(', ') + '.'); return; }
  level = i;
  resetFarm();
  const m = missions[level];
  $('missionTitle').textContent = (level + 1) + '. ' + m.title;
  $('missionDesc').textContent = m.desc;
  $('objectiveLabel').textContent = m.label;
  $('hintText').textContent = m.hint;
  showHint(false);
  editor.value = codes[level] ?? m.code;
  $('log').replaceChildren();
  log('NEO conectado. Edita el programa y ejecuta.');
  $('quickCommands').replaceChildren(...m.commands.map(c => {
    const b = el('button', '', c);
    b.onclick = () => { if (!running) editor.insertCommand(c); };
    return b;
  }));
  drawMissions();
  update();
  save();
}
function showHint(on) { $('hintText').hidden = !on; $('hintBtn').setAttribute('aria-expanded', on); }

function update(event = null) {
  const m = missions[level];
  if (farm.harvested > credited) { research.add(farm.harvested - credited); credited = farm.harvested; save(); }
  $('position').textContent = '(' + farm.x + ', ' + farm.z + ')';
  $('harvested').textContent = farm.harvested;
  $('ticks').textContent = farm.ticks;
  $('planted').textContent = farm.planted;
  $('objectiveCount').textContent = Math.min(farm.progress, m.target) + ' / ' + m.target;
  $('objectiveBar').style.width = Math.min(100, farm.progress / m.target * 100) + '%';
  $('missionExtra').hidden = !m.extra;
  if (m.extra) $('missionExtra').textContent = (farm.extraReady ? '✓ ' : '○ ') + m.extra.label + (m.extra.text ? ': ' + m.extra.text(farm) : '');
  $('missionLimit').hidden = !m.limit;
  if (m.limit) $('missionLimit').textContent = 'Ciclos: ' + farm.ticks + ' de ' + m.limit + ' como máximo';
  const failure = farm.failure;
  $('missionFail').hidden = !failure || wasComplete;
  $('missionFail').textContent = failure + '. Reinicia la granja (↻) para volver a intentarlo.';
  $('objectiveBar').classList.toggle('failed', !!failure && !wasComplete);

  if (farm.complete && !wasComplete) {
    wasComplete = true;
    const firstTime = !completed.has(level);
    if (firstTime) { completed.add(level); research.add(4); log('Bonificación de misión: +4 PI', 'logok'); }
    unlocked = Math.max(unlocked, Math.min(missions.length - 1, level + 1));
    log(level === missions.length - 1 ? '¡Campaña completada!' : '¡Misión completada!', 'logok');
    sound.play('complete');
    drawMissions();
    save();
    lessons.push(missionLesson(level, firstTime));
  }
  $('nextBtn').hidden = !wasComplete || level === missions.length - 1;
  if (!$('nextBtn').hidden) $('nextBtn').textContent = needFor(level + 1).length ? 'Investigar siguiente misión' : 'Siguiente misión';
  drawResearch();
  view?.update(farm, event);
  const ripe = farm.cells.filter(c => c && c.age >= c.max).length;
  if (event && ripe > ripeCount) sound.play('ripe');
  ripeCount = ripe;
  $('worldStatus').textContent = running ? 'EJECUTANDO PROGRAMA' : wasComplete ? 'MISIÓN COMPLETADA' : finished ? 'PROGRAMA FINALIZADO' : iterator ? 'EN PAUSA' : 'LISTO PARA EJECUTAR';
  $('coding').classList.toggle('running', running);
  $('runBtn').disabled = running;
  $('pauseBtn').disabled = !running;
  $('stepBtn').disabled = running;
  editor.readOnly = running;
}

// --- Ejecución ---
function stop() { running = false; if (timer !== null) { clearTimeout(timer); timer = null; } }
function fail(e) {
  stop();
  iterator = null;
  finished = true;
  log(e.message, 'logerr');
  sound.play('error');
  const line = e.message.match(/^Línea (\d+)/);
  update();
  if (line) editor.setLine(+line[1], true);
  showLesson();
}
function start() {
  if (iterator && !finished) return true;
  try { iterator = execute(research.validate(parse(editor.value)), farm); finished = false; return true; } catch (e) { fail(e); return false; }
}
// Avanza hasta la siguiente acción visible del robot.
function step() {
  if (!start()) return false;
  try {
    for (let i = 0; i < 80; i++) {
      const r = iterator.next();
      if (r.done) {
        stop();
        iterator = null;
        finished = true;
        editor.setLine(null);
        log('Programa finalizado.');
        update();
        setTimeout(showLesson, 700);
        return false;
      }
      editor.setLine(r.value.line);
      $('lineStatus').textContent = 'Ejecutando línea ' + r.value.line;
      if (r.value.action) {
        const { event } = farm;
        log(event.type === 'print' ? farm.last : 'Ciclo ' + farm.ticks + ': ' + farm.last, event.type === 'print' ? 'logprint' : '');
        sound.play(event.type);
        update(event);
        return true;
      }
    }
    update();
    return true;
  } catch (e) { fail(e); return false; }
}
function loop() { if (running && step() && running) timer = setTimeout(loop, speeds[speedIndex() - 1]); }
$('runBtn').onclick = () => { if (!start()) return; running = true; update(); loop(); };
$('pauseBtn').onclick = () => { stop(); update(); log('Programa en pausa.'); showLesson(); };
$('stepBtn').onclick = () => { step(); };
$('resetBtn').onclick = () => { resetFarm(); log('Granja reiniciada.'); update(); };
$('nextBtn').onclick = () => loadLevel(level + 1);
$('hintBtn').onclick = () => showHint($('hintText').hidden);
$('clearBtn').onclick = () => $('log').replaceChildren();
$('restoreBtn').onclick = () => { if (running) return; editor.value = missions[level].code; editor.changed(); log('Código inicial restaurado.'); };

// --- Guía ---
$('helpBtn').onclick = () => $('guide').showModal();
$('closeGuide').onclick = () => $('guide').close();
function drawGuide() {
  $('apiList').replaceChildren(...Autocomplete.reference.map(r => {
    const has = research.has(r.tech);
    const row = el('div', has ? '' : 'apiLocked');
    row.append(el('code', '', r.label), el('span', '', r.help + (has ? '' : ' Requiere: ' + byId[r.tech].name + '.')));
    return row;
  }));
}

// --- Sonido ---
function drawSound() {
  $('soundBtn').textContent = sound.enabled ? '🔊' : '🔇';
  $('soundBtn').title = sound.enabled ? 'Silenciar' : 'Activar sonido';
  $('soundBtn').setAttribute('aria-label', 'Sonido');
  $('soundBtn').setAttribute('aria-pressed', sound.enabled);
}
$('soundBtn').onclick = () => { sound.setEnabled(!sound.enabled); try { localStorage.setItem(SOUND_KEY, sound.enabled ? 'on' : 'off'); } catch { /* sin almacenamiento */ } drawSound(); };
for (const type of ['pointerdown', 'keydown']) addEventListener(type, () => sound.wake(), true);
document.addEventListener('click', e => { if (e.target.closest('button') && !e.target.closest('#runBtn,#stepBtn')) sound.play('click'); });

// --- Escena ---
try { view = new FarmView($('farm')); } catch (e) {
  try { view = new FallbackView($('farm')); } catch (err) { $('sceneError').hidden = false; $('sceneError').textContent = 'No se ha podido iniciar el motor gráfico.'; }
}
const turn = angle => () => { if (view) view.camera.alpha += angle; };
const zoom = amount => () => { if (view) view.camera.radius = Math.min(23, Math.max(7, view.camera.radius + amount)); };
$('rotateL').onclick = turn(-Math.PI / 4);
$('rotateR').onclick = turn(Math.PI / 4);
$('zoomIn').onclick = zoom(-1.6);
$('zoomOut').onclick = zoom(1.6);
$('cameraReset').onclick = () => view?.resetCamera();
// La brújula sigue el giro de la cámara.
let heading = null;
function updateCompass() {
  if (view && view.heading !== heading) { heading = view.heading; $('compass').style.setProperty('--heading', heading + 'rad'); }
  requestAnimationFrame(updateCompass);
}
updateCompass();
drawSound();
drawGuide();
drawPerks();
loadLevel(level);
if (view instanceof FallbackView) log('Modo gráfico compatible activado (sin WebGL).');
