/* Interfaz de El Laboratorio. Se carga antes que app.js y usa sus funciones cuando ya existen.
   El reto en curso ocupa la misma variable que el diario: daily, con lab = nombre del reto. */
function labText(task, field) {
  if (field === 'c') return [ui('labCode')];
  return t('lab.' + task.lab + '.' + field);
}
function labBriefing(task) {
  const steps = el('ol');
  steps.append(...labText(task, 'steps').map(s => prose('li', '', s)));
  const body = [el('p', '', labText(task, 'idea')), el('h3', '', ui('labRules')), steps, el('p', 'muted', ui('labKnow', labText(task, 'topic')))];
  // Los comandos propios del reto no están explicados en ningún otro sitio.
  body.push(commandTable(task.show.filter(id => id === 'marcar' || Progression.requirement[id] === 'lab')));
  return { icon: '🧪', kind: ui('lab'), title: labText(task, 'title'), body, brief: true };
}
function drawLab() {
  $('labList').replaceChildren(...Laboratorio.challenges.map(({ id }) => {
    const button = el('button', (lab[id] ? 'won ' : '') + (daily?.lab === id ? 'active' : ''), t('lab.' + id + '.title'));
    button.title = ui('labKnow', t('lab.' + id + '.topic'));
    if (daily?.lab === id) button.setAttribute('aria-current', 'true');
    button.onclick = () => enterTask(Laboratorio.task(id));
    return button;
  }));
}
const labMarks = ({ ticks, steps, lines }) => [ui('labTicks', ticks), ui('labSteps', steps.toLocaleString(I18n.lang)), ui('labLines', lines)];
function drawLabRecord() {
  const record = lab[daily.lab];
  if (!record) return;
  $('missionStars').title = '';
  $('missionStars').replaceChildren(el('li', 'won', ui('labRecord') + ':'), ...labMarks(record).map(text => el('li', 'won', text)));
}
// Resolver la parcela que se ve no basta: el mismo programa tiene que servir en otras.
function completeLab() {
  const task = daily, tried = farm, code = editor.value;
  const seeds = Array.from({ length: Laboratorio.CASES }, () => 2 + Math.floor(Math.random() * 1e6));
  const checking = Laboratorio.check(task.lab, code, tools().owned, seeds);
  log(ui('labCheck', Laboratorio.CASES));
  const work = () => {
    // Si mientras tanto cambia de reto, de programa o reinicia, el resultado ya no interesa.
    if (daily !== task || farm !== tried || editor.value !== code) return;
    const until = performance.now() + 12;
    let r;
    do r = checking.next(); while (!r.done && performance.now() < until);
    if (!r.done) { setTimeout(work); return; }
    labResult(task, r.value);
  };
  setTimeout(work);
}
function labResult(task, { failed, record }) {
  if (failed) {
    const button = el('button', 'bloque', ui('labSee'));
    button.onclick = () => { lessons.length = 0; $('lessonDialog').close(); enterTask(Laboratorio.task(task.lab, failed), false); };
    log(ui('labFailed'), 'logerr');
    sound.play('error');
    lessons.push({ icon: '🧪', kind: labText(task, 'title'), title: ui('labFailed'), body: [el('p', '', ui('labFailedText')), button] });
  } else {
    lab[task.lab] = Laboratorio.best(lab[task.lab], record);
    log(ui('labDone'), 'logok');
    sound.play('complete');
    view?.celebrate();
    say('win', { force: true });
    const other = el('details');
    other.append(el('summary', '', ui('labOther')), codeBlock(task.solution));
    lessons.push({ icon: '🧪', kind: ui('labDone'), title: labText(task, 'title'), body: [el('p', '', labText(task, 'learned')), el('h3', '', ui('labRecord')), el('p', '', labMarks(lab[task.lab]).join(' · ')), other] });
    drawLab();
    save();
    update();
  }
  if (!running) showLesson();
}
