/* Pruebas de El Laboratorio: los retos, sus textos y las reglas nuevas de la simulación. */
const assert = require('node:assert/strict');
const I18n = require('./src/i18n.js');
const textos = require('./src/laboratorio_textos.js');
const { Farm, parse, execute } = require('./src/parcela.js');
const { Research, techs, sanitizeSave } = require('./src/progression.js');
const { challenges, task: build, check, best, towerMoves } = require('./src/laboratorio.js');
const built = new Map(), task = (id, seed) => { const key = id + seed; if (!built.has(key)) built.set(key, build(id, seed)); return built.get(key); };
const Autocomplete = require('./src/autocomplete.js');

const all = new Research({ owned: techs.map(t => t.id) });
all.owned.add('lab');
const play = (code, mission) => { const f = new Farm(mission, all.owned); for (const _ of execute(all.validate(parse(code)), f)); f.ended = true; return f; };
const end = generator => { let r; do r = generator.next(); while (!r.done); return r.value; };

// --- La solución de cada reto sirve en cualquier parcela y en los cuatro idiomas ---
const CASES = 150;
for (const { id } of challenges) {
  let steps = 0;
  for (let seed = 0; seed < CASES; seed++) {
    I18n.set(['es', 'en', 'fr', 'pt'][seed % 4]);
    const mission = task(id, seed), f = play(I18n.code(mission.solution), mission);
    assert.ok(f.complete, `${id} ${seed}: ${f.progress}/${mission.target}, ${f.ticks} de ${mission.limit}`);
    assert.ok(!new Farm(mission).complete);
    assert.equal(JSON.stringify(build(id, seed)), JSON.stringify(mission), 'cada caso es siempre igual');
    steps = Math.max(steps, f.steps);
  }
  assert.ok(steps < 60000, id + ': ' + steps + ' pasos');
  console.log(id + ':', CASES, 'parcelas; como mucho', steps, 'pasos');
}
I18n.set('es');

// --- Lo obvio no basta ---
const tries = (id, code) => Array.from({ length: CASES }, (_, seed) => play(code, task(id, seed)));
const wins = farms => farms.filter(f => f.complete).length;
// Juntar primero los cactus pequeños, en vez de colocar el grande, gasta movimientos de más.
const juntar = `donde = {}
for i in range(3):
    for disco in torre(i):
        donde[disco] = i
def llevar(n, a, b):
    if n > 0:
        llevar(n - 1, a, 3 - a - b)
        pasar(a, b)
        llevar(n - 1, 3 - a - b, b)
for n in range(2, 6):
    if donde[1] != donde[n]:
        llevar(n - 1, donde[1], donde[n])
        donde[1] = donde[n]
if donde[1] != 2:
    llevar(5, donde[1], 2)`;
const vecino = 'while pos_x() < 7 or pos_y() < 7:\n    if pos_y() == 7 or (pos_x() < 7 and coste(pos_x() + 1, pos_y()) <= coste(pos_x(), pos_y() + 1)):\n        mover(Este)\n    else:\n        mover(Norte)\nrecolectar()';
const memoria = 'q = [0, 2, 5, 7, 1, 3, 8, 6, 4]\nfor y in range(9):\n    ir_a(q[y], y)\n    if cultivo() != "arbusto":\n        sembrar("arbusto")';
const torres = tries('towers', juntar), barros = tries('mud', vecino), reinas = tries('queens', memoria);
console.log('Sin la idea buena:', wins(torres), wins(barros), wins(reinas), 'de', CASES);
// Llegan al objetivo, pero gastando de más.
assert.ok(torres.every(f => f.goal && !f.fails) && barros.every(f => f.goal));
assert.ok(wins(torres) < CASES * .3);
assert.equal(wins(barros), 0);
assert.ok(wins(reinas) < CASES * .1);

// --- Comprobación en otras parcelas ---
for (const { id, solution } of challenges) {
  const { record } = end(check(id, solution, all.owned, [7, 8, 9]));
  assert.ok(record.ticks > 0 && record.steps > 0 && record.lines > 0, id);
}
const una = 'for a, b in ' + JSON.stringify((() => { const f = new Farm(task('towers', 1), all.owned), moves = [], pass = f.pasar.bind(f); f.pasar = (a, b) => { moves.push([a, b]); return pass(a, b); }; for (const _ of execute(parse(challenges[0].solution), f)); return moves; })()) + ':\n    pasar(a, b)';
assert.ok(play(una, task('towers', 1)).complete);
assert.deepEqual(end(check('towers', una, all.owned, [7])), { failed: 7 }, 'copiar los movimientos de una parcela no sirve');
assert.deepEqual(end(check('mud', 'while True:\n    pass', all.owned, [])), { failed: 1 });
assert.deepEqual(best({ ticks: 5, steps: 90, lines: 9 }, { ticks: 6, steps: 80, lines: 9 }), { ticks: 5, steps: 80, lines: 9 });

// --- Reglas ---
assert.deepEqual([towerMoves([0, 0, 0]), towerMoves([2, 2, 2]), towerMoves([2, 0])], [7, 0, 3]);
const t = new Farm(task('towers', 1), all.owned), before = JSON.stringify(t.towers);
const [low, high] = [0, 1, 2].filter(i => t.towers[i].length).sort((a, b) => t.towers[a].at(-1) - t.towers[b].at(-1));
assert.equal(t.call('pasar', [high, low]).result, false);
assert.equal(t.call('pasar', [low, low]).result, false);
assert.equal(JSON.stringify(t.towers), before);
t.torre(0).push(9);
assert.equal(JSON.stringify(t.towers), before, 'torre() devuelve una copia');
assert.equal(t.call('pasar', [low, high]).result, true);
assert.equal(t.cells.filter(Boolean).length, 5);
for (const name of ['intercambiar', 'recolectar', 'mover']) assert.throws(() => t.call(name, name === 'recolectar' ? [] : ['Este']), /no se usa/);
assert.throws(() => t.call('pasar', [0, 3]), /torres/);
const q = task('queens', 1), quitar = play(`ir_a(${q.given[0]})\nrecolectar()`, q);
assert.equal(quitar.failure, 'rule');
const m = task('mud', 1), barro = new Farm(m, all.owned);
barro.mover('Este');
assert.equal(barro.ticks, m.mud[1]);
barro.mover('Sur');
assert.deepEqual([barro.x, barro.z, barro.bumps, barro.ticks], [1, 0, 1, m.mud[1] + 1]);
assert.equal(barro.coste(3, 2), m.mud[2 * 8 + 3]);
assert.throws(() => barro.coste(8, 0), /0 a 7/);
// marcar() no gasta ciclos ni cambia nada, y también vale en la campaña con «Depuración».
const marcas = play('marcar(1, 2)\nmarcar(2, 0, 3)\nmarcar(1, 2, 0)', 3);
assert.deepEqual([marcas.ticks, marcas.marks[2], marcas.marks[9], marcas.harvested], [0, 3, 0, 0]);
assert.throws(() => play('marcar(0, 0, 7)', 3), /0 a 4/);
const campaign = new Research({ owned: techs.map(x => x.id) });
assert.throws(() => campaign.validate(parse('coste(0, 0)')), e => /Laboratorio/.test(e.message) && e.line === 1 && !e.locked);
campaign.validate(parse('def coste(a):\n    return a\ncoste(1)'));

// --- Guardado y textos ---
assert.deepEqual(sanitizeSave({ lab: { mud: { ticks: 30, steps: 900, lines: 12, x: 1 }, queens: { ticks: -1 }, 'A b': 3 } }).lab, { mud: { ticks: 30, steps: 900, lines: 12 } });
assert.deepEqual(sanitizeSave({ lab: 'x' }).lab, {});
const shape = v => typeof v === 'string' ? (v.match(/\{\d\}/g) || []).sort().join() : Array.isArray(v) ? v.map(shape) : Object.fromEntries(Object.entries(v).sort().map(([k, x]) => [k, shape(x)]));
for (const lang of ['en', 'fr', 'pt']) assert.deepEqual(shape(textos[lang]), shape(textos.es), lang);
for (const lang of Object.keys(textos)) for (const { id, show } of challenges) {
  I18n.set(lang);
  const words = textos[lang].lab[id];
  assert.equal(words.hints.length, 3);
  assert.equal(!!words.rule, !!task(id).fail, id);
  for (const s of [...words.steps, ...words.hints]) {
    assert.equal(s.split('`').length % 2, 1, s);
    // Los comandos citados existen con ese nombre en ese idioma.
    for (const [, name] of s.matchAll(/`(\w+)\(/g)) assert.ok(Autocomplete.reference().some(r => r.name === name), lang + ': ' + name);
  }
  for (const s of [words.title, words.idea, words.goal, words.topic, words.learned]) assert.ok(s && !s.includes('`'), id);
  for (const c of show) assert.ok(Autocomplete.reference().some(r => r.id === c && !r.help.startsWith('help.')), c);
}
console.log('El Laboratorio: OK');
