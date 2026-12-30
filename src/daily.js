/* Reto diario. Cada fecha genera el mismo reto para todo el mundo, y ese día todos
   tienen todas las tecnologías: así se pueden comparar los resultados.
   Son problemas de algoritmo, no recorridos: el enunciado dice qué se pide y nunca cómo hacerlo.
   Cada reto tiene varias parcelas con las mismas reglas y otro reparto; el programa debe valer para todas,
   así que no sirve escribir a mano las posiciones que se ven. Coordenadas: z es pos_y() y crece hacia el norte.
   variants: enunciados distintos de la familia · values: datos para los textos de src/i18n/ */
(function (root) {
  const { buildMaze, generator } = typeof module !== 'undefined' ? require('./logic.js') : root.CodeFarm;
  const PLOTS = 5, KINDS = ['maiz', 'zanahoria', 'lechuga'];
  const seedOf = text => { let n = 2166136261; for (const c of text) n = Math.imul(n ^ c.charCodeAt(0), 16777619); return n; };
  const dice = text => {
    const random = generator(seedOf(text)), pick = (a, b) => a + Math.floor(random() * (b - a + 1));
    const shuffle = list => { for (let i = list.length - 1; i > 0; i--) { const j = pick(0, i); [list[i], list[j]] = [list[j], list[i]]; } return list; };
    return { random, pick, shuffle };
  };
  // Repite el reparto hasta que el reto tenga gracia: una sola respuesta, trampas suficientes…
  function until(make, good) {
    for (let k = 0; k < 20000; k++) { const made = make(); if (good(made)) return made; }
    throw Error('Reto diario sin reparto válido');
  }
  const cells = n => Array.from({ length: n }, (_, i) => i);
  const flower = size => size && { type: 'girasol', ripe: true, size };
  const plant = type => type && { type, ripe: true, fresh: 9999 };
  // Hay que recoger las casillas wanted y ninguna otra.
  const only = wanted => {
    const taken = farm => wanted.filter(i => !farm.cells[i]).length;
    return { target: wanted.length, progress: taken, fail: farm => farm.harvested > taken(farm) };
  };
  // Girasoles sueltos: una lista de tamaños con 0 donde no hay nada.
  const scatter = ({ pick, shuffle }, total, many) => shuffle(cells(total).map(i => i < many ? pick(7, 15) : 0));
  const sweep = (n, body) => `for y in range(${n}):\n    for x in range(${n}):\n${body.replace(/^/gm, '        ')}\n        mover(Este)\n    mover(Norte)\n`;
  const flowers = 'flores = []\n' + sweep(6, 'if cultivo() == "girasol":\n    flores.append((medir(), x, y))');

  // Pasos de los recorridos pegados a la pared (con cada mano y cada salida) y del camino más corto.
  function mazeWalks(walls, n) {
    const step = [-n, 1, n, -1], goal = n * n - 1, walks = [];
    for (const hand of [1, 3]) for (let start = 0; start < 4; start++) {
      let at = 0, d = start, steps = 0;
      while (at !== goal) { d = (d + hand) % 4; while (walls[at] & 1 << d) d = (d + 4 - hand) % 4; at += step[d]; steps++; }
      walks.push(steps);
    }
    const far = Array(n * n).fill(-1), queue = [0]; far[0] = 0;
    for (const at of queue) step.forEach((s, d) => { if (!(walls[at] & 1 << d) && far[at + s] < 0) { far[at + s] = far[at] + 1; queue.push(at + s); } });
    return { least: Math.min(...walks), most: Math.max(...walks), short: far[goal] };
  }

  const templates = [
    // Recoger por orden de tamaño, con ciclos para una sola pasada de reconocimiento.
    { id: 'order', variants: 2, show: ['medir', 'append', 'ir_a'], build: (v, rules, plot) => {
      const sizes = until(() => scatter(plot, 36, 8), s => new Set(s).size > 6);
      return { size: 6, target: 8, limit: 80, field: (x, z, i) => flower(sizes[i]), fail: farm => farm.measured.some((n, i, all) => i && (v ? n < all[i - 1] : n > all[i - 1])),
        solution: flowers + `for petalos, x, y in sorted(flores${v ? '' : ', reverse=True'}):\n    ir_a(x, y)\n    recolectar()` };
    } },
    // La única pareja que suma, o se diferencia en, lo que se pide.
    { id: 'pair', variants: 2, show: ['medir', 'append', 'ir_a'], build: (v, rules, plot) => {
      const n = v ? rules.pick(3, 5) : rules.pick(19, 25), match = (a, b) => (v ? Math.abs(a - b) : a + b) === n;
      const pairs = s => cells(36).flatMap(i => cells(i).filter(j => s[i] && s[j] && match(s[i], s[j])).map(j => [j, i]));
      const sizes = until(() => scatter(plot, 36, 7), s => pairs(s).length === 1);
      return { size: 6, values: [n], field: (x, z, i) => flower(sizes[i]), ...only(pairs(sizes)[0]),
        solution: flowers + `for i in range(len(flores)):\n    for j in range(i):\n        if ${v ? 'abs(flores[i][0] - flores[j][0])' : 'flores[i][0] + flores[j][0]'} == ${n}:\n            for k in [i, j]:\n                ir_a(flores[k][1], flores[k][2])\n                recolectar()` };
    } },
    // Los mayores, o menores, de su fila y de su columna a la vez.
    { id: 'champions', variants: 2, show: ['medir', 'append', 'ir_a'], build: (v, rules, plot) => {
      const beats = (a, b) => v ? a < b : a > b;
      const best = s => cells(25).filter(i => cells(25).every(j => j === i || (j % 5 !== i % 5 && Math.floor(j / 5) !== Math.floor(i / 5)) || beats(s[i], s[j])));
      const sizes = until(() => cells(25).map(() => plot.pick(7, 15)), s => best(s).length > 1);
      return { size: 5, field: (x, z, i) => flower(sizes[i]), ...only(best(sizes)),
        solution: `mapa = []\nfor y in range(5):\n    linea = []\n    for x in range(5):\n        linea.append(medir())\n        mover(Este)\n    mapa.append(linea)\n    mover(Norte)\nfor y in range(5):\n    for x in range(5):\n        gana = True\n        for k in range(5):\n            if k != x and mapa[y][k] ${v ? '<=' : '>='} mapa[y][x]:\n                gana = False\n            if k != y and mapa[k][x] ${v ? '<=' : '>='} mapa[y][x]:\n                gana = False\n        if gana:\n            ir_a(x, y)\n            recolectar()` };
    } },
    // Contar vecinas antes de tocar nada: cada cosecha cambia la cuenta de las demás.
    { id: 'neighbours', variants: 3, show: ['explorar', 'append', 'ir_a'], build: (v, rules, plot) => {
      const many = v + 1, around = (s, i) => { const x = i % 6, z = i - x; return [z + (x + 1) % 6, z + (x + 5) % 6, (i + 6) % 36, (i + 30) % 36].filter(j => s[j]).length; };
      const chosen = s => cells(36).filter(i => s[i] && around(s, i) === many);
      const corn = until(() => cells(36).map(() => plot.random() < .55), s => { const w = chosen(s); return w.length > 4 && w.length < 14 && w.some(i => around(s.map((c, j) => c && !(j < i && w.includes(j))), i) !== many); });
      return { size: 6, values: [many], field: (x, z, i) => plant(corn[i] && 'maiz'), ...only(chosen(corn)),
        solution: 'elegidas = []\n' + sweep(6, `vecinas = 0\nfor d in [Norte, Este, Sur, Oeste]:\n    if explorar(d):\n        vecinas += 1\nif puede_recolectar() and vecinas == ${many}:\n    elegidas.append((x, y))`) + 'for x, y in elegidas:\n    ir_a(x, y)\n    recolectar()' };
    } },
    // La racha más larga de plantas iguales, por filas o por columnas.
    { id: 'streak', variants: 2, show: ['cultivo', '=', 'ir_a'], build: (v, rules, plot) => {
      const at = (a, b) => v ? b * 7 + a : a * 7 + b;
      const runs = s => cells(7).flatMap(a => { const out = []; for (const b of cells(7)) { if (b && s[at(a, b)] === s[at(a, b - 1)]) out.at(-1).push(at(a, b)); else out.push([at(a, b)]); } return out; }).sort((p, q) => q.length - p.length);
      const plan = until(() => cells(49).map(() => KINDS[plot.pick(0, 2)]), s => { const r = runs(s); return r[0].length > 3 && r[0].length === r[1].length + 1; });
      return { size: 7, field: (x, z, i) => plant(plan[i]), ...only(runs(plan)[0]),
        solution: `mejor = 0\nfin = (0, 0)\nfor a in range(7):\n    racha = 0\n    antes = ""\n    for b in range(7):\n        if cultivo() == antes:\n            racha += 1\n        else:\n            racha = 1\n        antes = cultivo()\n        if racha > mejor:\n            mejor = racha\n            fin = (a, b)\n        mover(${v ? 'Norte' : 'Este'})\n    mover(${v ? 'Este' : 'Norte'})\nfor k in range(mejor):\n    ${v ? 'ir_a(fin[0], fin[1] - k)' : 'ir_a(fin[1] - k, fin[0])'}\n    recolectar()` };
    } },
    // Completar un dibujo a partir de su esquina: caleidoscopio, molinete y molinete que cambia de cultivo.
    { id: 'mosaic', variants: 3, show: ['cultivo', 'sembrar', 'ir_a'], build: (v, rules, plot) => {
      const kinds = ['maiz', 'zanahoria', 'arbusto'];
      const corner = until(() => cells(9).map(() => plot.random() < .75 ? plot.pick(0, 2) : -1), c => new Set(c).size === 4 && c.filter(k => k >= 0).length > 5 && c.some((k, i) => k !== c[i % 3 * 3 + Math.floor(i / 3)]));
      const plan = Array(36).fill(null);
      corner.forEach((k, i) => {
        if (k < 0) return;
        let x = i % 3, z = Math.floor(i / 3);
        for (let turn = 0; turn < 4; turn++) {
          plan[z * 6 + x] = kinds[(k + (v === 2 ? turn : 0)) % 3];
          if (v) [x, z] = [5 - z, x]; else if (turn % 2) z = 5 - z; else x = 5 - x;
        }
      });
      const given = i => i % 6 < 3 && i < 18, missing = cells(36).filter(i => plan[i] && !given(i));
      return { size: 6, target: missing.length, progress: farm => missing.filter(i => farm.cells[i]?.type === plan[i]).length, field: (x, z, i) => given(i) ? plant(plan[i]) : null,
        fail: farm => farm.cells.some((c, i) => c ? c.type !== plan[i] : plan[i] && given(i)),
        solution: `clases = ["maiz", "zanahoria", "arbusto"]\nfor i in range(9):\n    x = i % 3\n    y = i // 3\n    ir_a(x, y)\n    if cultivo() in clases:\n        k = clases.index(cultivo())\n        for giro in range(3):\n            ${v ? 'x, y = 5 - y, x' : 'if giro % 2 == 0:\n                x = 5 - x\n            else:\n                y = 5 - y'}\n${v === 2 ? '            k = (k + 1) % 3\n' : ''}            ir_a(x, y)\n            sembrar(clases[k])` };
    } },
    // Lo que menos, o más, abunda en cada fila o columna.
    { id: 'census', variants: 4, show: ['cultivo', '=', 'ir_a'], build: (v, rules, plot) => {
      const columns = v > 1, most = v % 2, plan = Array(36), wanted = [];
      for (const a of cells(6)) {
        const [few, some, many] = plot.shuffle([...KINDS]);
        plot.shuffle([few, some, some, many, many, many]).forEach((k, b) => { const i = columns ? b * 6 + a : a * 6 + b; plan[i] = k; if (k === (most ? many : few)) wanted.push(i); });
      }
      const next = columns ? 'Norte' : 'Este';
      return { size: 6, field: (x, z, i) => plant(plan[i]), ...only(wanted),
        solution: `for a in range(6):\n    vistas = []\n    for b in range(6):\n        vistas.append(cultivo())\n        mover(${next})\n    elegida = vistas[0]\n    for planta in vistas:\n        if vistas.count(planta) ${most ? '>' : '<'} vistas.count(elegida):\n            elegida = planta\n    for b in range(6):\n        if cultivo() == elegida:\n            recolectar()\n        mover(${next})\n    mover(${columns ? 'Este' : 'Norte'})` };
    } },
    // Cada girasol dice a cuántas casillas está el siguiente.
    { id: 'trail', variants: 2, show: ['medir', 'while', 'ir_a'], build: (v, rules, plot) => {
      const cell = n => v ? n % 6 * 6 + Math.floor(n / 6) : n;
      const follow = s => { const seen = []; for (let n = 0; !seen.includes(cell(n)); n = (n + s[cell(n)]) % 36) seen.push(cell(n)); return seen; };
      const sizes = until(() => cells(36).map(() => plot.pick(7, 15)), s => follow(s).length > 6);
      return { size: 6, field: (x, z, i) => flower(sizes[i]), ...only(follow(sizes)),
        solution: `n = 0\nwhile cultivo() == "girasol":\n    salto = medir()\n    recolectar()\n    n = (n + salto) % 36\n    ir_a(${v ? 'n // 6, n % 6' : 'n % 6, n // 6'})` };
    } },
    // Solo los tamaños que no se repiten, o solo los repetidos.
    { id: 'repeats', variants: 2, show: ['medir', 'append', 'ir_a'], build: (v, rules, plot) => {
      const chosen = s => cells(36).filter(i => s[i] && (s.filter(n => n === s[i]).length > 1) === !!v);
      const sizes = until(() => scatter(plot, 36, 11), s => chosen(s).length > 2 && chosen(s).length < 9);
      return { size: 6, field: (x, z, i) => flower(sizes[i]), ...only(chosen(sizes)),
        solution: flowers + `todos = [f[0] for f in flores]\nfor petalos, x, y in flores:\n    if todos.count(petalos) ${v ? '> 1' : '== 1'}:\n        ir_a(x, y)\n        recolectar()` };
    } },
    // Ir por el tesoro y volver sin repetir los callejones: hay que recordar el camino y podarlo.
    { id: 'maze', variants: 1, show: ['puede_mover', 'append', 'while'], build: (v, rules, plot) => {
      const size = rules.pick(6, 8), limitOf = w => w.most + w.short + 4;
      const made = until(() => { const seed = Math.floor(plot.random() * 1e9); return { seed, ...mazeWalks(buildMaze('random', size, generator(seed)), size) }; }, w => 2 * w.least + 1 > limitOf(w) && 2 * size * size - 1 > limitOf(w));
      return { size, ground: 'grass', maze: 'random', seed: made.seed, limit: limitOf(made), target: 2, progress: farm => farm.byType.tesoro && 1 + (farm.x === 0 && farm.z === 0),
        solution: 'direcciones = [Norte, Este, Sur, Oeste]\ncamino = []\nd = 1\nwhile cultivo() != "tesoro":\n    d = (d + 1) % 4\n    while not puede_mover(direcciones[d]):\n        d = (d - 1) % 4\n    mover(direcciones[d])\n    if len(camino) > 0 and camino[-1] == (d + 2) % 4:\n        camino.pop()\n    else:\n        camino.append(d)\nrecolectar()\nwhile len(camino) > 0:\n    mover(direcciones[(camino.pop() + 2) % 4])' };
    } },
    // La mancha de maíz conectada con NEO, o todo lo que no es ella.
    { id: 'patch', variants: 2, show: ['explorar', 'def', 'append'], build: (v, rules, plot) => {
      const flood = s => { const seen = s[0] ? [0] : []; for (const i of seen) { const x = i % 7, z = i - x; for (const j of [z + (x + 1) % 7, z + (x + 6) % 7, (i + 7) % 49, (i + 42) % 49]) if (s[j] && !seen.includes(j)) seen.push(j); } return seen; };
      const corn = until(() => cells(49).map(() => plot.random() < .45), s => { const own = flood(s).length; return own > 7 && s.filter(Boolean).length - own > 6; });
      const own = flood(corn);
      return { size: 7, field: (x, z, i) => plant(corn[i] && 'maiz'), ...only(v ? cells(49).filter(i => corn[i] && !own.includes(i)) : own),
        solution: 'direcciones = [Norte, Este, Sur, Oeste]\n' + (v
          ? 'mancha = []\ndef visitar():\n    mancha.append((pos_x(), pos_y()))\n    for d in range(4):\n        if explorar(direcciones[d]):\n            mover(direcciones[d])\n            if (pos_x(), pos_y()) not in mancha:\n                visitar()\n            mover(direcciones[(d + 2) % 4])\nvisitar()\n' + sweep(7, 'if puede_recolectar() and (x, y) not in mancha:\n    recolectar()')
          : 'def visitar():\n    recolectar()\n    for d in range(4):\n        if explorar(direcciones[d]):\n            mover(direcciones[d])\n            visitar()\n            mover(direcciones[(d + 2) % 4])\nvisitar()') };
    } }
  ];

  // Cada ronda pasa por todas las familias en un orden nuevo, y cada familia vuelve con su siguiente variante.
  const roundOf = n => {
    const order = dice('ronda ' + n).shuffle(cells(templates.length)), last = dice('ronda ' + (n - 1)).shuffle(cells(templates.length)).at(-1);
    if (order[0] === last) [order[0], order[1]] = [order[1], order[0]];
    return order;
  };
  // plot: parcela del reto, de 0 a PLOTS - 1. Cambia el reparto, no el enunciado.
  function challenge(day, plot = 0) {
    const n = Math.round(Date.parse(day) / 864e5), round = Math.floor(n / templates.length);
    const template = templates[roundOf(round)[n % templates.length]], variant = round % template.variants;
    return { id: 'daily', daily: true, day, plot, template: template.id, variant, show: template.show, seed: 1, ground: 'soil', atEnd: true, values: [], code: '#{0}\n',
      ...template.build(variant, dice(day), dice(day + ' ' + plot)) };
  }
  root.Daily = { challenge, templates, PLOTS };
  if (typeof module !== 'undefined') module.exports = root.Daily;
})(typeof window !== 'undefined' ? window : globalThis);
