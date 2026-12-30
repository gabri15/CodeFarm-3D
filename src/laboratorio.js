/* El Laboratorio: retos de algoritmos sueltos, en cualquier orden y con todos los comandos.
   Cada reto genera una parcela distinta para cada número (caso) y siempre tiene solución. No depende del navegador.
   show: comandos que se presentan · solution: se enseña solo al superarlo · textos en laboratorio_textos.js */
(function (root) {
  const isNode = typeof module !== 'undefined';
  if (isNode) require('./laboratorio_textos.js');
  const C = isNode ? require('./parcela.js') : root.CodeFarm;
  const { countLines } = isNode ? require('./progression.js') : root.Progression;
  const CASES = 4;

  function generator(seed) {
    seed = Math.imul(seed + 1, 2654435761) | 0;
    return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }

  // --- Torres: movimientos mínimos para llevar todo a la torre 2 desde cualquier reparto ---
  function towerMoves(where, disc = where.length, target = 2) {
    if (!disc) return 0;
    const at = where[disc - 1];
    return at === target ? towerMoves(where, disc - 1, target) : towerMoves(where, disc - 1, 3 - at - target) + 2 ** (disc - 1);
  }
  function towers(random) {
    const discs = 5;
    let where;
    // Ni ya resuelto ni la salida clásica, cuya receta está en todas partes.
    do where = Array.from({ length: discs }, () => Math.floor(random() * 3)); while (towerMoves(where) < 18 || new Set(where).size < 3);
    const start = [0, 1, 2].map(t => where.map((at, i) => at === t ? i + 1 : 0).filter(Boolean).reverse());
    return {
      size: discs, ground: 'soil', towers: start, only: ['pasar'], target: discs, limit: towerMoves(where),
      field: (x, z) => x % 2 === 0 && start[x / 2][z] ? { type: 'cactus', ripe: true, size: start[x / 2][z] } : null,
      progress: farm => farm.towers[2].filter((size, i) => size === discs - i).length
    };
  }

  // --- Barro: coste mínimo hasta la esquina. forward: solo hacia el norte y el este ---
  function cheapest(mud, size, forward = false) {
    const cost = Array(size * size).fill(Infinity), done = Array(size * size).fill(false);
    cost[0] = 0;
    for (;;) {
      let i = -1;
      for (let k = 0; k < cost.length; k++) if (!done[k] && cost[k] < (i < 0 ? Infinity : cost[i])) i = k;
      if (i < 0) return cost.at(-1);
      done[i] = true;
      const x = i % size, z = Math.floor(i / size);
      for (const [dx, dz] of forward ? [[1, 0], [0, 1]] : [[1, 0], [0, 1], [-1, 0], [0, -1]]) {
        const a = x + dx, b = z + dz;
        if (a >= 0 && b >= 0 && a < size && b < size) cost[b * size + a] = Math.min(cost[b * size + a], cost[i] + mud[b * size + a]);
      }
    }
  }
  function mud(random) {
    const size = 8, costs = [1, 1, 1, 2, 5, 9, 9];
    let field;
    // El camino barato obliga a retroceder: avanzar siempre hacia el tesoro nunca basta.
    do { field = Array.from({ length: size * size }, () => costs[Math.floor(random() * costs.length)]); field[0] = field[size * size - 1] = 1; } while (cheapest(field, size) + 3 > cheapest(field, size, true));
    return { size, ground: 'grass', maze: 'open', mud: field, target: 1, limit: cheapest(field, size) + 1, progress: farm => farm.byType.tesoro };
  }

  // --- Reinas ---
  const N = 9;
  const attack = ([a, b], [c, d]) => a === c || b === d || Math.abs(a - c) === Math.abs(b - d);
  function queens(random) {
    const order = () => { const list = [...Array(N).keys()]; for (let i = N - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1)); [list[i], list[j]] = [list[j], list[i]]; } return list; };
    const placed = [];
    const place = z => z === N || order().some(x => { if (placed.some(p => attack(p, [x, z]))) return false; placed.push([x, z]); if (place(z + 1)) return true; placed.pop(); return false; });
    place(0);
    const rows = order().slice(0, 2), given = placed.filter(p => rows.includes(p[1])), index = ([x, z]) => z * N + x;
    const bushes = farm => farm.cells.flatMap((c, i) => c?.type === 'arbusto' ? [[i % N, Math.floor(i / N)]] : []);
    return {
      size: N, ground: 'grass', target: N, given,
      field: (x, z) => given.some(p => p[0] === x && p[1] === z) ? { type: 'arbusto', ripe: true } : null,
      progress: farm => bushes(farm).length,
      fail: farm => { const all = bushes(farm); return given.some(p => farm.cells[index(p)]?.type !== 'arbusto') || all.some((p, i) => all.slice(i + 1).some(q => attack(p, q))); }
    };
  }

  const challenges = [
    { id: 'towers', show: ['pasar', 'torre', 'def', 'marcar'], build: towers, solution: `donde = {}
for i in range(3):
    for disco in torre(i):
        donde[disco] = i
def resolver(disco, destino):
    if disco == 0:
        return
    actual = donde[disco]
    if actual == destino:
        resolver(disco - 1, destino)
    else:
        otra = 3 - actual - destino
        resolver(disco - 1, otra)
        pasar(actual, destino)
        donde[disco] = destino
        resolver(disco - 1, destino)
resolver(5, 2)` },
    { id: 'queens', show: ['sembrar', 'cultivo', 'ir_a', 'marcar'], build: queens, solution: `n = tamano()
fijas = {}
for i in range(n * n):
    if cultivo() == "arbusto":
        fijas[pos_y()] = pos_x()
    mover(Este)
    if pos_x() == 0:
        mover(Norte)
filas = {}
for y in fijas:
    filas[y] = fijas[y]
def cabe(x, y):
    for otra in filas:
        if otra != y and (filas[otra] == x or abs(filas[otra] - x) == abs(otra - y)):
            return False
    return True
def probar(y):
    if y == n:
        return True
    if y in fijas:
        return probar(y + 1)
    for x in range(n):
        if cabe(x, y):
            filas[y] = x
            if probar(y + 1):
                return True
            filas.pop(y)
    return False
probar(0)
for y in range(n):
    if y not in fijas:
        ir_a(filas[y], y)
        sembrar("arbusto")` },
    { id: 'mud', show: ['coste', 'mover', 'medir', 'marcar'], build: mud, solution: `n = tamano()
destino = (n - 1, n - 1)
direcciones = [(Norte, 0, 1), (Este, 1, 0), (Sur, 0, -1), (Oeste, -1, 0)]
precio = {(0, 0): 0}
camino = {(0, 0): []}
cerradas = {}
while destino not in cerradas:
    actual = None
    for casilla in precio:
        if casilla not in cerradas and (actual == None or precio[casilla] < precio[actual]):
            actual = casilla
    cerradas[actual] = True
    for d, dx, dy in direcciones:
        vecina = (actual[0] + dx, actual[1] + dy)
        if 0 <= vecina[0] < n and 0 <= vecina[1] < n:
            nuevo = precio[actual] + coste(vecina[0], vecina[1])
            if vecina not in precio or nuevo < precio[vecina]:
                precio[vecina] = nuevo
                camino[vecina] = camino[actual] + [d]
for d in camino[destino]:
    mover(d)
recolectar()` }
  ];

  const byId = Object.fromEntries(challenges.map(c => [c.id, c]));
  function task(id, seed = 1) {
    const { build, show, solution } = byId[id];
    return { id: 'lab_' + id, lab: id, seed, show, solution, code: '#{0}\n', ...build(generator(seed)) };
  }
  // Prueba un programa en el caso de siempre y en otros. Se detiene a ratos para no parar la pantalla.
  // Al final devuelve { failed: caso que no resuelve } o { record: marcas en el caso de siempre }.
  function* check(id, code, perks, seeds) {
    let record = null;
    for (const seed of [1, ...seeds]) {
      const farm = new C.Farm(task(id, seed), perks);
      try {
        for (const _ of C.execute(C.parse(code), farm)) { if (farm.complete || farm.failure) break; yield; }
      } catch { /* un error cuenta como no resuelto */ }
      farm.ended = true;
      if (!farm.complete) return { failed: seed };
      record ||= { ticks: farm.ticks, steps: farm.steps, lines: countLines(code) };
    }
    return { record };
  }
  const best = (a, b) => a ? { ticks: Math.min(a.ticks, b.ticks), steps: Math.min(a.steps, b.steps), lines: Math.min(a.lines, b.lines) } : b;

  root.Laboratorio = { challenges, task, check, best, cheapest, towerMoves, CASES };
  if (isNode) module.exports = root.Laboratorio;
})(typeof window !== 'undefined' ? window : globalThis);
