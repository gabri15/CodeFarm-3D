/* Pruebas de la simulación, el intérprete, la campaña, los idiomas y la partida guardada. */
const assert = require('node:assert/strict');
const I18n = require('./src/i18n.js');
const { Farm, missions, parse, execute, crops } = require('./src/logic.js');
const { Research, techs, branches, byId, requirement, rewards, starsFor, countLines, sanitizeSave, achievements } = require('./src/progression.js');
const Autocomplete = require('./src/autocomplete.js');
const locales = globalThis.Locales;
const index = id => missions.findIndex(m => m.id === id);

function run(code, level = 0, perks = null) {
  const farm = new Farm(level, perks), env = Object.create(null);
  const nodes = parse(code);
  if (perks) new Research({ owned: [...perks] }).validate(nodes);
  for (const _ of execute(nodes, farm, env)); // agota el programa
  farm.ended = true;
  return { farm, env };
}
const value = (expr, level) => run('x = ' + expr, level).env.x;
// Granja vacía de tierra arada para probar cultivos.
const field = code => run(code, index('params')).farm;

I18n.set('es');

// --- Campaña ---
assert.equal(missions.length, 25);
for (const lang of Object.keys(I18n.languages)) {
  I18n.set(lang);
  const research = new Research();
  missions.forEach((m, i) => {
    // Con los puntos de las misiones anteriores basta para lo que pide cada una.
    for (const id of research.pathTo(m.needs)) assert.ok(research.buy(id), lang + ': faltan puntos para ' + id + ' en ' + m.id);
    const code = I18n.code(m.solution);
    const { farm } = run(code, i, research.owned);
    assert.ok(farm.complete, lang + ': la solución de ' + m.id + ' no completa la misión');
    assert.equal(starsFor(farm, code), 7, m.id + ': la solución debe lograr las tres estrellas');
    // El código inicial es válido, pero no resuelve la misión.
    const start = I18n.code(m.code, I18n.t('missions.' + m.id + '.c'));
    assert.ok(!/#\{/.test(start), m.id);
    const nodes = research.validate(parse(start));
    const initial = new Farm(i, research.owned);
    try { for (const _ of execute(nodes, initial)); } catch (e) { assert.equal(e.key, 'steps', m.id + ': ' + e.message); }
    initial.ended = true;
    assert.ok(!initial.complete, m.id + ': el código inicial ya completa la misión');
    for (const id of m.show) assert.ok(research.has(requirement[id]), m.id + ' muestra ' + id + ' sin tenerlo');
    research.add(rewards.mission);
  });
}
I18n.set('es');
console.log('25 misiones en todos los idiomas: OK');

// --- Idiomas ---
const shape = node => Array.isArray(node) ? node.map(shape) : node && typeof node === 'object' ? Object.fromEntries(Object.keys(node).sort().map(k => [k, shape(node[k])])) : (String(node).match(/\{\d\}/g) || []).sort().filter((v, i, all) => all.indexOf(v) === i).join();
for (const lang of ['en', 'fr']) assert.deepEqual(shape(locales[lang]), shape(locales.es), 'textos de ' + lang);
for (const m of missions) {
  const words = locales.es.missions[m.id];
  assert.equal(new Set(m.code.match(/#\{\d\}/g)).size, words.c.length, m.id + ': comentarios');
  assert.equal(!!m.extra, !!words.extra, m.id);
  assert.equal(!!m.fail, !!words.rule, m.id);
}
for (const t of techs) assert.equal(locales.es.tech[t.id].length, 3, t.id);
for (const b of branches) assert.equal(locales.es.branch[b.id].length, 3);
for (const a of achievements) assert.equal(locales.es.achievement[a.id].length, 3, a.id);
assert.equal(I18n.detect(['de-DE', 'fr-CA', 'es']), 'fr');
assert.equal(I18n.detect(['de']), 'en');
// Los comandos valen en ambos idiomas y cultivo()/crop() responden en el suyo.
assert.equal(value('cultivo() == "hierba"'), true);
assert.equal(value('crop() == "grass"'), true);
assert.equal(run('harvest()\nmove(East)').farm.x, 1);
console.log('Idiomas: OK');

// --- Cultivos y mecánicas ---
assert.throws(() => run('sembrar("tesoro")'), /No se puede sembrar/);
assert.throws(() => run('sembrar("patata")'), /Cultivo desconocido/);
assert.equal(run('sembrar("zanahoria")').farm.fails, 1);
assert.equal(run('arar()\nsembrar("zanahoria")').farm.cell.type, 'zanahoria');
assert.equal(run('recolectar()').farm.cell.type, 'hierba');
assert.equal(field('sembrar("maiz")\nabonar()\nesperar(4)\nrecolectar()').byType.maiz, 2);
assert.equal(field('sembrar("lechuga")\nesperar(4)\nesperar(23)').cell.rotten, false);
assert.equal(field('sembrar("lechuga")\nesperar(4)\nesperar(25)').cell.rotten, true);
assert.equal(field('sembrar("lechuga")\nesperar(25)\nesperar(9)\nsembrar("maiz")').cell.type, 'maiz');
// Los árboles juntos tardan más.
const alone = field('sembrar("arbol")\nesperar(7)');
const crowded = field('sembrar("arbol")\nmover(Este)\nsembrar("arbol")\nesperar(5)\nmover(Oeste)');
assert.equal(alone.ready(), true);
assert.equal(crowded.ready(), false);
assert.equal(field('sembrar("arbol")\nesperar(7)\nrecolectar()').byType.arbol, 3);
// Calabaza gigante y fila de cactus.
const patch = new Farm(index('params'));
for (const i of [0, 1, 6, 7]) patch.cells[i] = patch.create('calabaza', { ripe: true });
assert.deepEqual(patch.giants(), [{ x: 0, z: 0, n: 2 }]);
patch.recolectar();
assert.equal(patch.byType.calabaza, 8);
assert.equal(patch.cells[7], null);
const unsorted = run('recolectar()', index('sort')).farm;
assert.equal(unsorted.byType.cactus, 1);
assert.equal(run('mover(Oeste)\nx = intercambiar(Este)', index('sort')).env.x, false);
// Laberintos: siempre hay camino hasta el tesoro.
for (const id of ['corridor', 'maze']) {
  const f = new Farm(index(id));
  const seen = new Set([0]), queue = [0];
  while (queue.length) {
    const i = queue.pop();
    f.x = i % f.size; f.z = Math.floor(i / f.size);
    for (const d of ['Norte', 'Este', 'Sur', 'Oeste']) { const next = f.beside(d); if (next && !seen.has(f.index(...next))) { seen.add(f.index(...next)); queue.push(f.index(...next)); } }
  }
  assert.equal(seen.size, f.size ** 2, id);
}
assert.equal(run('mover(Norte)', index('maze')).farm.bumps, 1);
assert.throws(() => run('ir_a(1, 1)', index('maze')), /GPS/);
assert.throws(() => run('sembrar("cactus")', index('params'), new Set(['core', 'planting'])), /bloqueada/);
assert.throws(() => run('ir_a(8, 0)', index('gps')), /0 a 7/);
console.log('Cultivos, laberintos y fusiones: OK');

// --- Lenguaje ---
for (const [expr, expected] of [['not 3 > 5', true], ['not False and False', false], ['1 < 2 < 3', true], ['3 > 2 > 1', true], ['2 ** 3 ** 2', 512], ['-7 // 2', -4], ['-7 % 4', 1], ['[1, 2, 3][-1]', 3], ['2 in [1, 2]', true], ['len("abc")', 3], ['max(1, 5, 3)', 5]]) assert.equal(value(expr), expected, expr);
assert.equal(run('x = False and recolectar()').farm.harvested, 0);
assert.equal(run('x = True or recolectar()').farm.harvested, 0);
assert.equal(run('print("casilla #1") # comentario').farm.last, 'casilla #1');
assert.equal(run('def f(a, b):\n    return a + b\nx = f(2, 3)').env.x, 5);
assert.equal(run('x = 1\ndef f():\n    x = 2\nf()').env.x, 1);
assert.equal(run('x = 1\ndef f():\n    global x\n    x = 2\nf()').env.x, 2);
for (const [code, message, line] of [
  ['mover(Abajo)', /Nombre desconocido/, 1],
  ['while True:\n    pass', /Límite/, null],
  ['x = 1\nx = x / 0', /entre cero/, 2],
  ['if True\n    pass', /Falta :/, 1],
  ['recolectar', /paréntesis/, 1],
  ['recolectar(9)', /necesita 0/, 1],
  ['mover()', /necesita 1/, 1],
  ['for i in range(2):\nrecolectar()', /bloque indentado/, 1],
  ['x = (1', /Falta \)/, 1]
]) assert.throws(() => run(code), e => message.test(e.message) && /^Línea \d+: /.test(e.message) && (line === null || e.line === line), code);
I18n.set('en');
assert.throws(() => run('move(Down)'), /^Error: Line 1: Unknown name: Down/);
I18n.set('es');
console.log('Intérprete y errores: OK');

// --- Árbol tecnológico ---
const ids = new Set(techs.map(t => t.id));
assert.equal(techs.length, 30);
for (const t of techs) {
  assert.ok(t.requires.every(r => ids.has(r)), t.id);
  if (t.example) {
    // Cada ejemplo funciona con lo que exige su tecnología y las de su camino.
    const research = new Research();
    research.grant(t.id);
    const outside = { hierba: 'planting' };
    const code = t.example;
    if (/sembrar/.test(code)) research.grant(/zanahoria|maiz|calabaza/.test(code) ? 'tilling' : outside.hierba);
    if (/calabaza/.test(code)) research.grant('pumpkin');
    if (/puede_recolectar|if /.test(code)) research.grant('conditional');
    if (/esperar/.test(code)) research.grant('planting');
    for (const lang of ['es', 'en']) { I18n.set(lang); run(I18n.code(code), t.id === 'maze' ? index('maze') : 0, research.owned); }
    I18n.set('es');
  }
}
for (const needs of missions.map(m => m.needs)) assert.ok(needs.every(id => ids.has(id)));
const fresh = new Research();
assert.throws(() => fresh.validate(parse('for i in range(4):\n    recolectar()')), e => e.locked === 'loops');
assert.throws(() => fresh.validate(parse('harvest()\nplant("bush")')), e => e.locked === 'planting' && e.line === 2);
assert.equal(fresh.buy('loops'), false);
fresh.add(10);
assert.equal(fresh.buy('conditional'), false);
assert.equal(fresh.buy('loops'), true);
assert.equal(fresh.lesson('loops').opensBranch, true);
assert.deepEqual(new Research().pathTo(['while']), ['loops', 'conditional', 'sensors', 'variables', 'while']);
console.log('Árbol tecnológico: OK');

// --- Estrellas y logros ---
assert.equal(countLines('# nota\n\nrecolectar()\n'), 1);
const slow = run('esperar(1)\nrecolectar()').farm;
assert.equal(starsFor(slow, 'esperar(1)\nrecolectar()'), 1);
const state = { farm: null, stats: { runs: 0, harvested: 0, byType: {} }, stars: missions.map(() => 0), completed: new Set(), research: new Research(), error: null };
assert.deepEqual(achievements.filter(a => a.check(state)).map(a => a.id), []);
const done = { ...state, stars: missions.map(() => 7), completed: new Set(missions.keys()) };
for (const id of ['maze', 'campaign', 'stars75', 'perfect']) assert.ok(achievements.find(a => a.id === id).check(done), id);
console.log('Estrellas y logros: OK');

// --- Autocompletado ---
const all = new Set(ids);
const suggest = (code, owned = all, options) => Autocomplete.suggest(code, code.length, owned, options).items.map(i => i.name);
assert.deepEqual(suggest('rec', new Set(['core'])), ['recolectar']);
assert.deepEqual(suggest('sem', new Set(['core'])), []);
assert.deepEqual(suggest('mover('), ['Norte', 'Sur', 'Este', 'Oeste']);
assert.deepEqual(suggest('sembrar("', new Set(['core', 'planting'])), ['arbusto']);
assert.equal(suggest('p', all, { recommended: ['pos_y'] })[0], 'pos_y');
assert.ok(suggest('semilla = 1\nsem').includes('semilla'));
assert.deepEqual(suggest('# rec'), []);
I18n.set('en');
assert.deepEqual(suggest('har', new Set(['core'])), ['harvest']);
assert.deepEqual(suggest('rec', new Set(['core'])), ['recolectar']);
I18n.set('es');
for (const id of Object.keys(requirement)) assert.ok(Autocomplete.reference().some(r => r.id === id), 'falta la ficha de ' + id);
console.log('Autocompletado: OK');

// --- Partida guardada ---
const blank = sanitizeSave(null);
assert.equal(blank.stars.length, 25);
for (const raw of [undefined, 5, 'x', [], { stars: 5 }, { stars: {}, codes: null, stats: 3 }, { level: 'a', unlocked: {}, research: [], achievements: 'x', briefed: 4 }]) assert.deepEqual(sanitizeSave(raw), blank);
const good = { ...blank, level: 2, unlocked: 3, stars: missions.map((_, i) => i < 2 ? 7 : 0), codes: { hello: 'recolectar()' }, briefed: [0, 1], achievements: ['hello'], stats: { runs: 4, harvested: 9, byType: { hierba: 9 } }, research: { owned: ['core', 'loops'], points: 7 }, paint: 2, hat: 1 };
assert.deepEqual(sanitizeSave(JSON.parse(JSON.stringify(good))), good);
assert.equal(sanitizeSave({ level: 99 }).level, 24);
assert.equal(sanitizeSave({ stars: [2, 9, -1, 1] }).stars.slice(0, 4).join(), '0,0,0,1');
assert.deepEqual(new Research({ owned: ['constructor', 'loops'], points: 'x' }).json(), { owned: ['core', 'loops'], points: 0 });
console.log('Partidas guardadas: OK');

// --- Tienda, banderas y racha ---
const { Yard, items: goods, flags: banners, freeFlags, cropIcons, dayKey } = require('./src/market.js');
const store = { hierba: 30, maiz: 12 };
const yard = new Yard({}, store);
assert.equal(yard.buy('windmill'), false);
assert.equal(yard.buy('hens'), true);
assert.equal(yard.buy('hens'), false);
assert.deepEqual([yard.stock('hierba'), yard.stock('maiz'), yard.placed.join()], [20, 0, 'hens']);
yard.toggle('hens');
assert.deepEqual([yard.placed.length, yard.has('hens')], [0, true]);
// Gastar no quita banderas: cuentan lo recogido en total.
assert.equal(yard.buy('flowers') && yard.hasFlag('hierba'), true);
assert.equal(yard.hasFlag('maiz'), false);
yard.flag = 'auto';
yard.harvested('maiz');
assert.equal(yard.shownFlag, 'classic');
for (const id of freeFlags) { assert.equal(new Yard({ flag: id }, {}).flag, id); for (const lang of ['es', 'en', 'fr']) assert.ok(locales[lang].flag[id], lang + id); }
assert.equal(new Yard({ flag: 'spain' }, {}).flag, 'classic');
assert.equal(new Yard({ flag: 'esalab' }, store).flag, 'classic');
assert.equal(new Yard({ flag: 'vip' }, store).flag, 'classic');
yard.harvested('hierba');
assert.equal(yard.shownFlag, 'hierba');
assert.deepEqual(new Yard(JSON.parse(JSON.stringify(yard.json())), store).json(), yard.json());
for (const raw of [null, 3, [], { spent: 4, items: 'x', placed: ['hens'], flag: 'cactus', won: 'ayer', streak: 9, skin: true }]) assert.deepEqual(new Yard(raw, store).json(), new Yard({}, store).json());
for (const g of goods) assert.ok(Object.keys(g.cost).every(c => cropIcons[c] && banners[c]), g.id);
const days = Array.from({ length: 12 }, (_, i) => dayKey(new Date(2026, 1, 24 + i, 23, 30)));
const player = new Yard({}, {});
days.slice(0, 6).forEach(d => assert.deepEqual(player.win(d), { counted: true, unlocked: false }));
assert.equal(player.win(days[5]).counted, false);
assert.equal(player.win(days[2]).counted, false);
assert.equal(player.streakOn(days[6]), 6);
assert.deepEqual(player.win(days[6]), { counted: true, unlocked: true });
assert.deepEqual([player.streak, player.skin, player.streakOn(days[8])], [7, true, 0]);
player.win(days[9]);
assert.deepEqual([player.streak, player.best, player.champion], [1, 7, true]);
// VIP: hacen falta las dos cosas, y se conserva.
assert.equal(player.earnVip(74, 75), false);
assert.equal(new Yard({}, {}).earnVip(75, 75), false);
assert.equal(player.earnVip(75, 75), true);
assert.equal(player.earnVip(75, 75), false);
assert.deepEqual([new Yard(player.json(), {}).flag, new Yard(player.json(), {}).vip], ['vip', true]);
const broken = new Yard({}, {});
days.slice(0, 5).forEach(d => broken.win(d));
broken.win(days[6]);
assert.deepEqual([broken.streak, broken.champion], [1, false]);
console.log('Tienda y racha: OK');

// --- Reto diario: la solución funciona todos los días con lo que sabe el jugador ---
const { challenge, templates } = require('./src/daily.js');
const seenDaily = new Set();
const level = (...list) => { const r = new Research(); list.forEach(id => r.grant(id)); return r; };
const profiles = [level(), level('loops'), level('planting', 'irrigation'), level('soil', 'conditional'), ...templates.map(t => level(...t.needs, 'loops')), level(...ids)];
for (let d = 0; d < 120; d++) for (const research of profiles) {
  const day = dayKey(new Date(2026, 0, 1 + d));
  const task = challenge(day, research.owned);
  seenDaily.add(task.template);
  const lang = d % 2 ? 'en' : 'es';
  I18n.set(lang);
  const f = new Farm(task, research.owned);
  for (const _ of execute(research.validate(parse(I18n.code(task.solution))), f));
  f.ended = true;
  assert.ok(f.complete && task.target > 0, day + ' ' + task.template + ' ' + f.progress + '/' + task.target);
  assert.ok(!new Farm(task, research.owned).complete);
  assert.equal(challenge(day, level(...ids).owned, task.template).template, task.template);
  assert.equal(JSON.stringify(challenge(day, research.owned)), JSON.stringify(task));
}
I18n.set('es');
assert.equal(seenDaily.size, templates.length);
for (const lang of ['es', 'en', 'fr']) {
  I18n.set(lang);
  for (const t of templates) for (const field of ['title', 'goal', 'idea']) assert.ok(I18n.t('daily.' + t.id + '.' + field).length > 5 && !I18n.t('daily.' + t.id + '.' + field).startsWith('daily.'), lang + t.id + field);
  for (const t of templates) assert.ok(I18n.t('daily.' + t.id + '.steps').length === 3 && I18n.t('daily.' + t.id + '.hints').length === 2);
  for (const g of goods) assert.equal(I18n.t('goods.' + g.id).length, 2);
  for (const c of Object.keys(banners)) assert.equal(typeof I18n.t('flag.' + c), 'string');
}
I18n.set('es');
console.log('Reto diario: OK');
assert.ok(Object.keys(crops).every(c => I18n.names.crops[c]));
