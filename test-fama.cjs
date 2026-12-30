/* Pruebas de la clasificación: marcas guardadas, comparación entre jugadores, textos y permisos de la base de datos. */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const textos = require('./src/fama_textos.js');
const { sanitizeSave } = require('./src/progression.js');
const { missions } = require('./src/logic.js');

// --- Marcas en la partida guardada ---
const stars = missions.map((_, i) => i < 2 ? 1 : 0);
const clean = data => sanitizeSave({ stars, ...data });
assert.deepEqual(clean({ marks: [[12, 3], [9, 'x'], [5, 5]] }).marks.slice(0, 3), [[12, 3], null, null], 'solo valen marcas correctas de misiones superadas');
assert.deepEqual(clean({ marks: 'x', mark: 7 }).marks, missions.map(() => null));
assert.deepEqual(clean({ mark: { day: '2026-12-30', ticks: 200, lines: 9, extra: 1 } }).mark, { day: '2026-12-30', ticks: 200, lines: 9 });
for (const mark of [null, {}, { day: 'hoy', ticks: 1, lines: 1 }, { day: '2026-12-30', ticks: 0, lines: 1 }]) assert.equal(clean({ mark }).mark, null);

// --- Funciones de la interfaz que no tocan la página ---
const { histogramBins, bestMarks, bestDaily, dayBefore, podium } = vm.runInNewContext(fs.readFileSync('./src/fama.js', 'utf8') + '\n({ histogramBins, bestMarks, bestDaily, dayBefore, podium })', { Cloud: {} });
const plain = value => JSON.parse(JSON.stringify(value));
assert.deepEqual(plain(bestMarks(null, 10, 4)), [10, 4]);
assert.deepEqual(plain(bestMarks([10, 4], 8, 6)), [8, 4]);
const day = '2026-12-30', first = { day, ticks: 100, lines: 9 };
assert.equal(bestDaily(first, { day, ticks: 101, lines: 1 }), first);
assert.equal(bestDaily(first, { day, ticks: 100, lines: 9 }), first);
assert.equal(bestDaily(first, { day, ticks: 100, lines: 8 }).lines, 8);
assert.equal(bestDaily(first, { day: '2026-12-31', ticks: 900, lines: 30 }).ticks, 900);
assert.equal(bestDaily(null, first), first);
assert.equal(dayBefore('2027-01-01', 1), '2026-12-31');
const steps = (...places) => plain(podium(places.map(place => ({ place })))).map(r => r && r.place);
assert.deepEqual(steps(1, 2, 3, 4), [1, 2, 3]);
assert.deepEqual(steps(), [null, null, null]);
assert.deepEqual(steps(2, 5), [null, 2, null], 'el primero no tiene alias');
assert.deepEqual(steps(1, 1, 3), [1, 1, 3], 'empate');
assert.deepEqual(steps(1, 1, 1, 1), [1, 1, 1]);

for (const [data, mine] of [[[[6, 5]], 6], [[[6, 3], [7, 1], [40, 1]], 7], [[[10, 50], [20, 48], [5000, 2]], 10], [[[3, 1], [900, 4]], 900], [[[8, 4], [9, 1]], 5]]) {
  const h = histogramBins(data, mine), total = data.reduce((n, [, players]) => n + players, 0);
  assert.equal(h.bins.reduce((n, b) => n + b.players, 0), total, 'no se pierde ningún jugador');
  assert.ok(h.bins.length <= 14 && h.mine >= 0 && h.mine < h.bins.length);
  assert.ok(h.bins[h.mine].from <= mine && mine <= h.bins[h.mine].to, 'la barra propia contiene la marca');
  assert.ok(h.beats >= 0 && h.beats <= 100);
}
assert.equal(histogramBins([[6, 1], [7, 4]], 6).beats, 100);
assert.equal(histogramBins([[6, 4], [7, 1]], 7).beats, 0);
assert.ok(histogramBins([[10, 50], [20, 48], [5000, 2]], 10).bins.at(-1).more, 'los valores extremos van a la última barra');

// --- Textos ---
const shape = v => typeof v === 'string' ? (v.match(/\{\d\}/g) || []).sort().join() : Object.fromEntries(Object.entries(v).sort().map(([k, x]) => [k, shape(x)]));
for (const lang of ['en', 'fr', 'pt']) assert.deepEqual(shape(textos[lang]), shape(textos.es), lang);
assert.equal(textos.es.fama.tiers.length, 5);

// --- Permisos: ninguna función queda abierta a quien no ha entrado ---
const sql = fs.readFileSync('./supabase/schema.sql', 'utf8');
const created = [...new Set([...sql.matchAll(/create or replace function public\.(\w+)/g)].map(m => m[1]))];
const listed = word => [...sql.matchAll(new RegExp('^' + word + ' execute on function ([^;]+);', 'gm'))].map(m => m[1]).join();
const names = text => new Set([...text.matchAll(/public\.(\w+)\(/g)].map(m => m[1]));
const closed = names(listed('revoke')), open = names(listed('grant'));
for (const name of created) assert.ok(closed.has(name), name + ' no tiene revoke');
for (const name of open) assert.match(sql.split('function public.' + name + '(')[1].split('$$;')[0], /security definer[\s\S]*(auth\.uid\(\)|is_admin\(\))/, name + ' debe comprobar quién llama');
for (const [, table] of sql.matchAll(/create table if not exists public\.(\w+)/g)) assert.match(sql, new RegExp('alter table public\\.' + table + ' enable row level security'), table);
console.log('Clasificación: OK');
