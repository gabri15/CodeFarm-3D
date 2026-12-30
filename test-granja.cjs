/* Pruebas de lo que se añade a la simulación: economía, parcelas a medida y textos de la interfaz. */
const I18n = require('./src/i18n.js');
const assert = require('node:assert/strict');
const Economia = require('./src/economia.js');
const { Research, techs, missionNeeds, rewards } = require('./src/progression.js');

// Juega la campaña comprando mejoras al azar en cuanto se puede. estrellas: 1 a 3 por misión.
function partida(estrellas, azar) {
  const r = new Research(); let mision = 0, ganado = 0, ocioso = 0;
  Economia.mision = () => mision;
  const caprichos = () => { for (const t of [...techs].sort(() => azar() - .5)) if (azar() < .7) r.buy(t.id); };
  for (; mision < missionNeeds.length;) {
    caprichos();
    for (const id of r.pathTo(missionNeeds[mision])) assert.ok(r.buy(id), `misión ${mision + 1}: no alcanza para ${id} (${r.points} PI)`);
    const n = rewards.mission + rewards.star * estrellas();
    mision++; ganado += n; r.add(n); ocioso = Math.max(ocioso, r.points);
  }
  for (let i = 0; i < techs.length; i++) for (const t of techs) r.buy(t.id);
  return { r, ganado, ocioso };
}
for (let i = 0; i < 3000; i++) { partida(() => 1, Math.random); partida(() => 1 + Math.floor(Math.random() * 3), Math.random); }
const pleno = partida(() => 3, () => 0);
assert.equal(pleno.ganado, techs.reduce((s, t) => s + t.cost, 0), 'con todas las estrellas se paga el árbol justo');
assert.equal(pleno.r.points, 0);
assert.equal(pleno.r.owned.size, techs.length);
const justo = partida(() => 1, () => 0);
assert.ok(justo.r.owned.size < techs.length, 'sin estrellas extra no da para todo');
const vieja = new Research({ owned: ['loops'], points: 900 }); vieja.ajustar();
assert.ok(vieja.points < 175);
console.log('Economía: OK. Sin estrellas extra:', justo.r.owned.size + '/' + techs.length, 'tecnologías; saldo máximo con todas:', pleno.ocioso, 'PI');

// --- Las 25 misiones con las parcelas a medida, en los cuatro idiomas ---
const { starsFor } = require('./src/progression.js');
const { Farm, missions, parse, execute } = require('./src/parcela.js');
const jugar = (codigo, nivel, r) => { const f = new Farm(nivel, r.owned); for (const _ of execute(r.validate(parse(codigo)), f)); f.ended = true; return f; };
for (const lang of Object.keys(I18n.languages)) {
  I18n.set(lang);
  const r = new Research();
  missions.forEach((m, i) => {
    m.needs.forEach(id => r.grant(id));
    const codigo = I18n.code(m.solution), f = jugar(codigo, i, r);
    assert.equal(f.cells.length, f.size * f.alto);
    assert.equal(starsFor(f, codigo), 7, `${lang} ${m.id}: ${f.progress}/${m.target}, ${f.ticks} ciclos de ${m.par[0]}`);
    // El ejemplo funciona con lo desbloqueado hasta aquí y, salvo en la primera, no resuelve la misión.
    const muestra = jugar(I18n.code(m.example), i, r);
    assert.equal(muestra.complete, m.id === 'hello', `${lang} ${m.id}: ejemplo`);
    const inicial = new Farm(i, r.owned);
    try { for (const _ of execute(parse(I18n.code(m.code, I18n.t('missions.' + m.id + '.c'))), inicial)); } catch (e) { assert.equal(e.key, 'steps'); }
    inicial.ended = true;
    assert.ok(!inicial.complete, m.id + ': el código inicial ya la resuelve');
  });
}

// --- Reto diario: el mismo para todos, con solución en todas sus parcelas y sin atajos ---
const { challenge, templates, PLOTS } = require('./src/daily.js');
const { dayKey } = require('./src/market.js');
const seenDaily = new Set();
const complete = new Research({ owned: techs.map(t => t.id) });
const solve = (code, task) => {
  const f = new Farm(task, complete.owned);
  try { for (const _ of execute(complete.validate(parse(code)), f)); } catch (e) { if (e.key !== 'steps') throw e; return false; }
  f.ended = true;
  return f.complete;
};
// Atajos que no deben bastar: recogerlo todo, cortar por tamaños a base de pasadas y volver del laberinto pegado a la pared.
const everything = 'for y in range(tamaño()):\n    for x in range(tamaño()):\n        recolectar()\n        mover(Este)\n    mover(Norte)';
const passes = 'for n in range(15, 6, -1):\n    for y in range(6):\n        for x in range(6):\n            if medir() == n:\n                recolectar()\n            mover(Este)\n        mover(Norte)';
const wall = 'direcciones = [Norte, Este, Sur, Oeste]\nd = 1\nhecho = False\nwhile not hecho or pos_x() + pos_y() > 0:\n    d = (d + 1) % 4\n    while not puede_mover(direcciones[d]):\n        d = (d - 1) % 4\n    mover(direcciones[d])\n    if cultivo() == "tesoro":\n        recolectar()\n        hecho = True';
for (let d = 0; d < 132; d++) {
  const day = dayKey(new Date(2026, 0, 1 + d)), task = challenge(day), plots = Array.from({ length: PLOTS }, (_, p) => challenge(day, p));
  seenDaily.add(task.template + task.variant);
  I18n.set(['es', 'en', 'fr', 'pt'][d % 4]);
  for (const other of plots) {
    // Mismo enunciado en todas las parcelas, y la solución vale para todas.
    assert.deepEqual([other.template, other.variant, other.size, other.values], [task.template, task.variant, task.size, task.values]);
    assert.ok(solve(I18n.code(other.solution), other) && other.target > 0, day + ' ' + other.template + other.variant + ' parcela ' + other.plot);
    assert.equal(other.solution, task.solution);
    assert.ok(!new Farm(other, complete.owned).complete);
  }
  I18n.set('es');
  for (const cheat of task.maze ? [wall] : [everything, passes]) assert.ok(!plots.every(p => solve(cheat, p)), day + ' ' + task.template + ': basta un atajo');
  // Solo depende de la fecha, y cambia de tipo de un día a otro.
  assert.equal(JSON.stringify(challenge(day)), JSON.stringify(task));
  assert.notEqual(challenge(dayKey(new Date(2026, 0, 2 + d))).template, task.template);
}
I18n.set('es');
assert.equal(seenDaily.size, templates.reduce((n, t) => n + t.variants, 0));
I18n.set('es');
const f = new Farm(3); f.mover('Norte');
assert.deepEqual([f.x, f.z], [0, 1]);
assert.throws(() => new Farm(1).ir_a(0, 1), /0 a 0/);
console.log('Parcelas: OK');

// --- Textos nuevos: las mismas claves en todos los idiomas y un objetivo por misión ---
const textos = require('./src/textos.js'), huecos = v => typeof v === 'string' ? (v.match(/\{\d\}/g) || []).sort().join() : Object.fromEntries(Object.entries(v).sort().map(([k, x]) => [k, huecos(x)]));
for (const l of ['en', 'fr', 'pt']) assert.deepEqual(huecos(textos[l]), huecos(textos.es), l);
assert.deepEqual(Object.keys(textos.es.goals).sort(), missions.map(m => m.id).sort());
// El manual del jardinero tiene un consejo para cada planta que se cultiva.
const { crops } = require('./src/parcela.js');
assert.deepEqual(Object.keys(textos.es.manual.tips).sort(), Object.keys(crops).filter(c => c !== 'tesoro').sort());
// Los acentos graves marcan código: van por parejas y solo en los textos que los convierten.
for (const l of Object.keys(I18n.languages)) for (const [id, m] of Object.entries(globalThis.Locales[l].missions)) for (const [campo, v] of Object.entries(m)) {
  const n = [v].flat().map(s => s.split('`').length - 1);
  assert.ok(n.every(k => ['story', 'concept', 'steps'].includes(campo) ? k % 2 === 0 : k === 0), `${l} ${id}.${campo}`);
}
console.log('Textos de la interfaz: OK');
