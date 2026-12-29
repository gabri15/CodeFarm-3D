/* Reto diario. Cada fecha genera los mismos valores para todo el mundo.
   needs: tecnologías que usa la solución · values: datos para los textos de src/i18n/ */
(function (root) {
  function generator(text) {
    let seed = 2166136261;
    for (const c of text) seed = Math.imul(seed ^ c.charCodeAt(0), 16777619);
    return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  const count = type => farm => farm.byType[type];
  const corn = { type: 'maiz', ripe: true };
  const everyCell = (size, body) => `for fila in range(${size}):\n    for columna in range(${size}):\n${body}        mover(Este)\n    mover(Sur)`;

  const templates = [
    { id: 'path', needs: [], show: ['mover', 'recolectar'], build: pick => {
      const a = pick(2, 4), b = pick(2, 4), target = a + b + 1;
      return { size: 5, ground: 'soil', target, limit: target * 2 + 3, values: [target], field: (x, z) => (z === 0 && x <= a) || (x === a && z <= b) ? corn : null,
        solution: ['recolectar()', ...Array(a).fill('mover(Este)\nrecolectar()'), ...Array(b).fill('mover(Sur)\nrecolectar()')].join('\n') };
    } },
    { id: 'columns', needs: ['loops'], show: ['for', 'recolectar', 'mover'], build: pick => {
      const step = pick(2, 3), first = pick(0, step - 1), target = 36 / step;
      return { size: 6, ground: 'soil', target, values: [step, first], field: x => x % step === first ? corn : null, fail: farm => farm.fails > 0,
        solution: 'mover(Este)\n'.repeat(first) + `for fila in range(6):\n    for i in range(${6 / step}):\n        recolectar()\n${'        mover(Este)\n'.repeat(step)}    mover(Sur)` };
    } },
    { id: 'orchard', needs: ['loops', 'planting'], show: ['sembrar', 'for'], build: pick => {
      const size = pick(5, 7), rows = pick(2, 3), target = size * rows, pass = rows * (size * 2 + 1);
      const work = action => `for fila in range(${rows}):\n    for columna in range(${size}):\n        ${action}\n        mover(Este)\n    mover(Sur)\n`;
      return { size, ground: 'grass', target, progress: count('arbusto'), limit: pass * 2 + rows + 12, values: [target],
        solution: work('sembrar("arbusto")') + `for i in range(${rows}):\n    mover(Norte)\n` + work('recolectar()').trimEnd() };
    } },
    { id: 'thirst', needs: ['conditional', 'irrigation'], show: ['if', 'puede_recolectar', 'regar'], build: (pick, random) => {
      const dry = Array.from({ length: 25 }, () => random() < .45);
      return { size: 5, ground: 'soil', target: 25, limit: 100, values: [], field: (x, z, i) => dry[i] ? { type: 'zanahoria', age: 3, dry: true } : corn,
        solution: everyCell(5, '        if not puede_recolectar():\n            regar()\n        recolectar()\n') };
    } },
    { id: 'pattern', needs: ['conditional', 'planting', 'sensors', 'math'], show: ['pos_x', 'pos_y', 'or'], build: pick => {
      const size = pick(5, 6), a = pick(0, size - 1), b = pick(0, size - 1), wanted = i => i % size === a || Math.floor(i / size) === b;
      const right = farm => farm.cells.filter((c, i) => c?.type === 'arbusto' && wanted(i)).length;
      return { size, ground: 'grass', target: size * 2 - 1, atEnd: true, values: [a, b], progress: right, fail: farm => farm.cells.some((c, i) => c?.type === 'arbusto' && !wanted(i)),
        solution: everyCell(size, `        if pos_x() == ${a} or pos_y() == ${b}:\n            sembrar("arbusto")\n`) };
    } },
    { id: 'pick', needs: ['conditional', 'soil'], show: ['cultivo', 'if'], build: (pick, random) => {
      const kinds = ['maiz', 'zanahoria', 'lechuga'], crop = kinds[pick(0, 2)], plan = Array.from({ length: 36 }, (_, i) => i < 4 ? crop : kinds[Math.floor(random() * 3)]);
      for (let i = 35; i > 0; i--) { const j = pick(0, i); [plan[i], plan[j]] = [plan[j], plan[i]]; }
      return { size: 6, ground: 'soil', target: plan.filter(k => k === crop).length, crop, values: [], progress: count(crop), field: (x, z, i) => ({ type: plan[i], ripe: true, fresh: 9999 }), fail: farm => farm.harvested > farm.byType[crop],
        solution: everyCell(6, `        if cultivo() == "${crop}":\n            recolectar()\n`) };
    } },
    { id: 'petals', needs: ['conditional', 'measure'], show: ['medir', 'if'], build: pick => {
      const size = pick(4, 5), least = pick(10, 12), sizes = Array.from({ length: size * size }, (_, i) => i ? pick(7, 15) : 15);
      return { size, ground: 'soil', target: sizes.filter(n => n >= least).length, values: [least], field: (x, z, i) => ({ type: 'girasol', ripe: true, size: sizes[i] }), fail: farm => farm.measured.some(n => n < least),
        solution: everyCell(size, `        if medir() >= ${least}:\n            recolectar()\n`) };
    } },
    { id: 'cacti', needs: ['cactus', 'measure', 'gps', 'conditional'], show: ['medir', 'intercambiar', 'ir_a'], build: pick => {
      const sizes = [1, 2, 3, 4, 5, 6];
      for (let i = 5; i > 0; i--) { const j = pick(0, i); [sizes[i], sizes[j]] = [sizes[j], sizes[i]]; }
      return { size: 6, ground: 'soil', target: 36, values: [], field: (x, z) => z === 0 ? { type: 'cactus', ripe: true, size: sizes[x] } : null,
        solution: 'for vuelta in range(5):\n    ir_a(0, 0)\n    for i in range(5):\n        if medir() > medir(Este):\n            intercambiar(Este)\n        mover(Este)\nrecolectar()' };
    } },
    { id: 'labyrinth', needs: ['maze', 'while', 'lists', 'math', 'soil'], show: ['puede_mover', 'while'], build: pick => ({
      size: pick(6, 8), ground: 'grass', maze: 'random', target: 1, values: [], progress: count('tesoro'),
      solution: 'direcciones = [Norte, Este, Sur, Oeste]\nd = 1\nwhile cultivo() != "tesoro":\n    d = (d + 1) % 4\n    while not puede_mover(direcciones[d]):\n        d = (d - 1) % 4\n    mover(direcciones[d])\nrecolectar()' }) }
  ];

  // owned: tecnologías del jugador. fixed: reto ya asignado a ese día.
  function challenge(day, owned, fixed = '') {
    const open = templates.filter(t => t.needs.every(id => owned.has(id)));
    // Con más conocimientos se dejan atrás los retos más sencillos.
    const pool = open.length > 4 ? open.slice(open.length > 6 ? 2 : 1) : open;
    const random = generator(day);
    // Rotan de un día a otro para no repetir tipo.
    const choice = pool[Math.round(Date.parse(day) / 864e5) % pool.length];
    const template = open.find(t => t.id === fixed) || choice;
    const pick = (a, b) => a + Math.floor(random() * (b - a + 1));
    return { id: 'daily', daily: true, day, template: template.id, needs: template.needs, show: template.show, seed: Math.floor(random() * 1e9), code: '#{0}\n', ...template.build(pick, random) };
  }
  root.Daily = { challenge, templates };
  if (typeof module !== 'undefined') module.exports = root.Daily;
})(typeof window !== 'undefined' ? window : globalThis);
