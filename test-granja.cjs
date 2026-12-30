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

// --- Las 25 misiones y 400 retos con las parcelas a medida, en los cuatro idiomas ---
const { starsFor } = require('./src/progression.js');
const { Farm, missions, parse, execute } = require('./src/parcela.js');
const Daily = require('./src/daily.js');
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
const todo = new Research({ owned: techs.map(t => t.id) });
for (let d = 0; d < 400; d++) {
  const dia = new Date(Date.UTC(2026, 0, 1 + d)).toISOString().slice(0, 10), reto = Daily.challenge(dia);
  assert.ok(jugar(I18n.code(reto.solution), reto, todo).complete, dia + ' ' + reto.template);
}
I18n.set('es');
const f = new Farm(3); f.mover('Norte');
assert.deepEqual([f.x, f.z], [0, 1]);
assert.throws(() => new Farm(1).ir_a(0, 1), /0 a 0/);
console.log('Parcelas: OK');

// --- Textos nuevos: las mismas claves en todos los idiomas y un objetivo por misión ---
const textos = require('./src/textos.js'), huecos = v => typeof v === 'string' ? (v.match(/\{\d\}/g) || []).sort().join() : Object.fromEntries(Object.entries(v).sort().map(([k, x]) => [k, huecos(x)]));
for (const l of ['en', 'fr', 'pt']) assert.deepEqual(huecos(textos[l]), huecos(textos.es), l);
assert.deepEqual(Object.keys(textos.es.goals).sort(), missions.map(m => m.id).sort());
// Los acentos graves marcan código: van por parejas y solo en los textos que los convierten.
for (const l of Object.keys(I18n.languages)) for (const [id, m] of Object.entries(globalThis.Locales[l].missions)) for (const [campo, v] of Object.entries(m)) {
  const n = [v].flat().map(s => s.split('`').length - 1);
  assert.ok(n.every(k => ['story', 'concept', 'steps'].includes(campo) ? k % 2 === 0 : k === 0), `${l} ${id}.${campo}`);
}
console.log('Textos de la interfaz: OK');
// El manual del jardinero tiene un consejo para cada planta que se cultiva.
const { crops } = require('./src/parcela.js');
assert.deepEqual(Object.keys(textos.es.manual.tips).sort(), Object.keys(crops).filter(c => c !== 'tesoro').sort());
