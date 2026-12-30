/* Campaña de 25 misiones. Los textos están en src/i18n/.
   size: lado de la parcela · ground: 'grass' (césped) o 'soil' (tierra arada)
   field(x, z, i): planta inicial · code y solution: programas en español
   example: muestra de lo nuevo, sin dar la solución; solo usa lo que ya está desbloqueado
   goals del nivel: target, progress(farm), extra(farm), fail(farm), limit
   atEnd: el objetivo se evalúa al terminar el programa
   par: [ciclos, líneas] para la segunda y la tercera estrella
   needs: tecnologías que estrena la misión */
(function (root) {
  const grass = () => ({ type: 'hierba', ripe: true });
  const count = type => farm => farm.byType[type];
  const capped = (farm, list) => list.reduce((sum, [type, n]) => sum + Math.min(n, farm.byType[type]), 0);
  const used = (...names) => farm => names.every(n => farm.used.has(n));
  const points = [[1, 0], [6, 1], [3, 2], [0, 3], [7, 4], [4, 4], [2, 5], [5, 6], [0, 7], [7, 7]];
  const text = JSON.stringify(points).replace(/,/g, ', ');

  const missions = [
    // Capítulo 1: primeros pasos
    { id: 'hello', chapter: 0, size: 3, ground: 'grass', field: grass, target: 1, needs: [], par: [1, 1], show: ['recolectar'],
      example: 'recolectar()',
      code: '#{0}\n', solution: 'recolectar()' },
    { id: 'walk', chapter: 0, size: 4, ground: 'grass', field: grass, target: 4, needs: [], par: [7, 7], show: ['mover', 'recolectar'],
      example: 'mover(Este)\nmover(Este)\nrecolectar()',
      code: '#{0}\nrecolectar()\nmover(Este)\n#{1}\n',
      solution: 'recolectar()\nmover(Este)\nrecolectar()\nmover(Este)\nrecolectar()\nmover(Este)\nrecolectar()' },
    { id: 'loop', chapter: 0, size: 6, ground: 'grass', field: grass, target: 6, needs: ['loops'], par: [12, 3], show: ['for', 'recolectar', 'mover'], extra: used('for'),
      example: 'for i in range(3):\n    mover(Este)',
      code: '#{0}\nfor i in range(6):\n    recolectar()\n    #{1}\n',
      solution: 'for i in range(6):\n    recolectar()\n    mover(Este)' },
    { id: 'meadow', chapter: 0, size: 4, ground: 'grass', field: grass, target: 16, needs: [], par: [36, 5], show: ['for', 'mover', 'recolectar'],
      example: 'for fila in range(2):\n    for columna in range(3):\n        mover(Este)\n    mover(Norte)',
      code: '#{0}\nfor columna in range(4):\n    recolectar()\n    mover(Este)\n#{1}\n',
      solution: 'for fila in range(4):\n    for columna in range(4):\n        recolectar()\n        mover(Este)\n    mover(Sur)' },
    { id: 'seeds', chapter: 0, size: 5, ground: 'grass', target: 5, needs: ['planting'], par: [20, 6], show: ['sembrar', 'esperar'], progress: count('arbusto'),
      example: 'sembrar("arbusto")\nesperar(4)\nrecolectar()',
      code: '#{0}\nfor i in range(5):\n    sembrar("arbusto")\n    mover(Este)\n#{1}\n',
      solution: 'for i in range(5):\n    sembrar("arbusto")\n    mover(Este)\nfor i in range(5):\n    recolectar()\n    mover(Este)' },
    { id: 'till', chapter: 0, size: 5, ground: 'grass', field: grass, target: 5, needs: ['tilling'], par: [26, 7], show: ['arar', 'sembrar'], progress: count('zanahoria'),
      example: 'arar()\nsembrar("maiz")\nesperar(4)\nrecolectar()',
      code: '#{0}\nfor i in range(5):\n    #{1}\n    sembrar("zanahoria")\n    mover(Este)\n#{2}\n',
      solution: 'for i in range(5):\n    arar()\n    sembrar("zanahoria")\n    mover(Este)\nfor i in range(5):\n    recolectar()\n    mover(Este)' },

    // Capítulo 2: decidir y contar
    { id: 'ripe', chapter: 1, size: 5, ground: 'soil', target: 13, needs: ['conditional'], par: [44, 6], show: ['if', 'puede_recolectar'],
      field: (x, z) => ({ type: 'maiz', ripe: (x + z) % 2 === 0, age: 1, dry: true }), fail: farm => farm.fails > 0,
      example: 'if puede_recolectar():\n    recolectar()',
      code: 'for fila in range(5):\n    for columna in range(5):\n        #{0}\n        recolectar()\n        mover(Este)\n    mover(Sur)\n',
      solution: 'for fila in range(5):\n    for columna in range(5):\n        if puede_recolectar():\n            recolectar()\n        mover(Este)\n    mover(Sur)' },
    { id: 'water', chapter: 1, size: 6, ground: 'soil', target: 6, needs: ['irrigation'], par: [18, 4], show: ['regar'],
      field: (x, z) => z === 0 ? { type: 'zanahoria', age: 3, dry: true } : null,
      example: 'sembrar("maiz")\nregar()\nrecolectar()',
      code: 'for i in range(6):\n    #{0}\n    recolectar()\n    mover(Este)\n',
      solution: 'for i in range(6):\n    regar()\n    recolectar()\n    mover(Este)' },
    { id: 'diagonal', chapter: 1, size: 5, ground: 'grass', target: 5, needs: ['sensors'], par: [36, 6], show: ['pos_x', 'pos_y'], atEnd: true,
      progress: farm => farm.cells.filter((c, i) => c?.type === 'arbusto' && i % 5 === Math.floor(i / 5)).length,
      fail: farm => farm.cells.some((c, i) => c?.type === 'arbusto' && i % 5 !== Math.floor(i / 5)),
      example: 'if pos_y() == 2:\n    sembrar("arbusto")',
      code: 'for fila in range(5):\n    for columna in range(5):\n        #{0}\n        if pos_x() == 0:\n            sembrar("arbusto")\n        mover(Este)\n    mover(Sur)\n',
      solution: 'for fila in range(5):\n    for columna in range(5):\n        if pos_x() == pos_y():\n            sembrar("arbusto")\n        mover(Este)\n    mover(Sur)' },
    { id: 'count', chapter: 1, size: 5, ground: 'soil', target: 10, needs: ['variables'], par: [41, 8], show: ['='], atEnd: true,
      field: () => ({ type: 'maiz', ripe: true }), fail: farm => farm.harvested > 10, extra: used('assign'),
      example: 'contador = 0\nfor i in range(5):\n    if contador < 3:\n        mover(Este)\n        contador += 1',
      code: 'recogidas = 0\nfor fila in range(5):\n    for columna in range(5):\n        #{0}\n        recolectar()\n        recogidas += 1\n        mover(Este)\n    mover(Sur)\n',
      solution: 'recogidas = 0\nfor fila in range(5):\n    for columna in range(5):\n        if recogidas < 10:\n            recolectar()\n            recogidas += 1\n        mover(Este)\n    mover(Sur)' },
    { id: 'until', chapter: 1, size: 5, ground: 'soil', target: 5, needs: ['while'], par: [21, 5], show: ['while', 'esperar'], extra: used('while'),
      field: (x, z) => z === 0 ? { type: 'lechuga', age: 0, max: [4, 7, 10, 14, 18][x], fresh: 14 } : null, fail: farm => farm.spoiled > 0,
      example: 'while pos_x() < 3:\n    mover(Este)',
      code: 'for i in range(5):\n    #{0}\n    recolectar()\n    mover(Este)\n',
      solution: 'for i in range(5):\n    while not puede_recolectar():\n        esperar(1)\n    recolectar()\n    mover(Este)' },
    { id: 'chess', chapter: 1, size: 4, ground: 'grass', target: 24, needs: ['math', 'trees'], par: [84, 9], show: ['%', 'sembrar'], limit: 100, progress: count('arbol'),
      example: 'n = 8 % 2  # 0\nn = 7 % 2  # 1',
      code: '#{0}\nfor fila in range(4):\n    for columna in range(4):\n        if (pos_x() + pos_y()) % 2 == 0:\n            sembrar("arbol")\n        mover(Este)\n    mover(Sur)\n#{1}\n',
      solution: 'for vuelta in range(2):\n    for fila in range(4):\n        for columna in range(4):\n            if (pos_x() + pos_y()) % 2 == 0:\n                recolectar()\n                sembrar("arbol")\n            mover(Este)\n        mover(Sur)\n    esperar(4)' },

    // Capítulo 3: organizar el trabajo
    { id: 'function', chapter: 2, size: 6, ground: 'soil', target: 36, needs: ['functions'], par: [78, 7], show: ['def'], field: () => ({ type: 'maiz', ripe: true }), extra: used('function-call'),
      example: 'def avanzar():\n    mover(Este)\n    mover(Este)\n\navanzar()\navanzar()',
      code: 'def cosechar_fila():\n    for i in range(6):\n        recolectar()\n        mover(Este)\n\n#{0}\ncosechar_fila()\n',
      solution: 'def cosechar_fila():\n    for i in range(6):\n        recolectar()\n        mover(Este)\nfor fila in range(6):\n    cosechar_fila()\n    mover(Sur)' },
    { id: 'params', chapter: 2, size: 6, ground: 'soil', target: 12, needs: ['params'], par: [50, 14], show: ['def', 'return'], progress: farm => capped(farm, [['maiz', 6], ['zanahoria', 6]]), extra: used('function-args'),
      example: 'def avanzar(veces):\n    for i in range(veces):\n        mover(Este)\n\navanzar(2)\navanzar(3)',
      code: 'def plantar_fila(semilla):\n    for i in range(6):\n        sembrar(semilla)\n        mover(Este)\n\nplantar_fila("maiz")\n#{0}\n',
      solution: 'def plantar_fila(semilla):\n    for i in range(6):\n        sembrar(semilla)\n        mover(Este)\ndef cosechar_fila():\n    for i in range(6):\n        recolectar()\n        mover(Este)\nplantar_fila("maiz")\nmover(Sur)\nplantar_fila("zanahoria")\ncosechar_fila()\nmover(Norte)\ncosechar_fila()' },
    { id: 'types', chapter: 2, size: 6, ground: 'soil', target: 24, needs: ['elif', 'soil'], par: [82, 9], show: ['cultivo', 'elif'],
      field: (x, z) => [{ type: 'maiz', ripe: true }, { type: 'zanahoria', age: 3, dry: true }, { type: 'lechuga', ripe: true, fresh: 9999 }][(x + z * 2) % 3],
      progress: farm => farm.byType.maiz + farm.byType.zanahoria, extra: used('elif'), fail: farm => farm.byType.lechuga > 0,
      example: 'if cultivo() == "maiz":\n    recolectar()\nelif cultivo() == "hierba":\n    arar()',
      code: 'for fila in range(6):\n    for columna in range(6):\n        if cultivo() == "maiz":\n            recolectar()\n        #{0}\n        mover(Este)\n    mover(Sur)\n',
      solution: 'for fila in range(6):\n    for columna in range(6):\n        if cultivo() == "maiz":\n            recolectar()\n        elif cultivo() == "zanahoria":\n            regar()\n            recolectar()\n        mover(Este)\n    mover(Sur)' },
    { id: 'list', chapter: 2, size: 6, ground: 'soil', target: 6, needs: ['lists'], par: [24, 7], show: ['[ ]', 'append', 'len'], extra: used('list-loop'), progress: farm => capped(farm, [['maiz', 2], ['zanahoria', 2], ['lechuga', 2]]),
      example: 'semillas = ["maiz", "lechuga"]\nfor semilla in semillas:\n    sembrar(semilla)\n    mover(Este)',
      code: 'plan = ["maiz", "zanahoria", "lechuga"]\n#{0}\nfor semilla in plan:\n    sembrar(semilla)\n    mover(Este)\n#{1}\n',
      solution: 'plan = ["maiz", "zanahoria", "lechuga", "maiz", "zanahoria", "lechuga"]\nfor semilla in plan:\n    sembrar(semilla)\n    mover(Este)\nfor i in range(6):\n    recolectar()\n    mover(Este)' },
    { id: 'giant', chapter: 2, size: 3, ground: 'soil', target: 3, needs: ['pumpkin'], par: [90, 12], show: ['sembrar', 'cultivo'], progress: farm => farm.giant,
      example: 'if puede_recolectar():\n    recolectar()\nelse:\n    esperar(1)',
      code: '#{0}\nfor fila in range(3):\n    for columna in range(3):\n        sembrar("calabaza")\n        mover(Este)\n    mover(Sur)\n#{1}\n',
      solution: 'sanas = 0\nwhile sanas < 9:\n    sanas = 0\n    for fila in range(3):\n        for columna in range(3):\n            if puede_recolectar():\n                sanas += 1\n            else:\n                sembrar("calabaza")\n            mover(Este)\n        mover(Sur)\nrecolectar()' },
    { id: 'compost', chapter: 2, size: 6, ground: 'soil', target: 12, needs: ['fertilizer'], par: [30, 7], show: ['abonar'], limit: 40, progress: count('maiz'),
      example: 'sembrar("zanahoria")\nabonar()\nesperar(4)\nrecolectar()',
      code: 'for i in range(6):\n    sembrar("maiz")\n    #{0}\n    mover(Este)\n#{1}\n',
      solution: 'for i in range(6):\n    sembrar("maiz")\n    abonar()\n    mover(Este)\nfor i in range(6):\n    recolectar()\n    mover(Este)' },

    // Capítulo 4: algoritmos
    { id: 'champion', chapter: 3, size: 6, ground: 'soil', target: 1, needs: ['measure'], par: [12, 10], show: ['medir'],
      field: (x, z) => z === 0 ? { type: 'girasol', ripe: true, size: [9, 12, 8, 15, 11, 7][x] } : null,
      progress: farm => farm.measured.includes(15) ? 1 : 0, fail: farm => farm.measured.some(n => n !== 15),
      example: 'mejor = 0\nfor n in [4, 9, 6]:\n    if n > mejor:\n        mejor = n  # 4, 9',
      code: 'mejor = 0\nmejor_x = 0\nfor i in range(6):\n    if medir() > mejor:\n        #{0}\n        mejor = medir()\n    mover(Este)\n#{1}\n',
      solution: 'mejor = 0\nmejor_x = 0\nfor i in range(6):\n    if medir() > mejor:\n        mejor = medir()\n        mejor_x = pos_x()\n    mover(Este)\nwhile pos_x() != mejor_x:\n    mover(Este)\nrecolectar()' },
    { id: 'gps', chapter: 3, size: 8, ground: 'soil', target: 10, needs: ['gps'], par: [30, 4], show: ['ir_a'], limit: 45,
      field: (x, z) => points.some(p => p[0] === x && p[1] === z) ? { type: 'maiz', ripe: true } : null,
      example: 'punto = [3, 2]\nx = punto[0]  # 3\ny = punto[1]  # 2\nir_a(x, y)',
      code: '#{0}\npuntos = ' + text + '\nfor punto in puntos:\n    #{1}\n    pass\n',
      solution: 'puntos = ' + text + '\nfor punto in puntos:\n    ir_a(punto[0], punto[1])\n    recolectar()' },
    { id: 'order', chapter: 3, size: 6, ground: 'soil', target: 6, needs: [], par: [60, 5], show: ['medir', 'range'],
      field: (x, z) => z === 0 ? { type: 'girasol', ripe: true, size: [10, 14, 7, 12, 15, 9][x] } : null, fail: farm => farm.measured.some((n, i, all) => i > 0 && n > all[i - 1]),
      example: 'for n in range(5, 2, -1):\n    esperar(n)  # 5, 4, 3',
      code: '#{0}\nfor petalos in range(15, 6, -1):\n    for i in range(6):\n        #{1}\n        mover(Este)\n',
      solution: 'for petalos in range(15, 6, -1):\n    for i in range(6):\n        if medir() == petalos:\n            recolectar()\n        mover(Este)' },
    { id: 'sort', chapter: 3, size: 6, ground: 'soil', target: 36, needs: ['cactus'], par: [55, 7], show: ['intercambiar', 'medir'],
      field: (x, z) => z === 0 ? { type: 'cactus', ripe: true, size: [5, 2, 6, 1, 4, 3][x] } : null,
      example: 'if medir() > medir(Este):\n    intercambiar(Este)',
      code: '#{0}\nfor i in range(5):\n    if medir() > medir(Este):\n        intercambiar(Este)\n    mover(Este)\n#{1}\n',
      solution: 'for vuelta in range(5):\n    ir_a(0, 0)\n    for i in range(5):\n        if medir() > medir(Este):\n            intercambiar(Este)\n        mover(Este)\nrecolectar()' },
    { id: 'corridor', chapter: 3, size: 5, ground: 'grass', maze: 'snake', target: 1, needs: ['maze'], par: [25, 10], show: ['puede_mover', 'mover'], progress: count('tesoro'),
      example: 'while puede_mover(Norte):\n    mover(Norte)',
      code: 'while puede_mover(Este):\n    mover(Este)\nmover(Sur)\n#{0}\n',
      solution: 'for vuelta in range(2):\n    while puede_mover(Este):\n        mover(Este)\n    mover(Sur)\n    while puede_mover(Oeste):\n        mover(Oeste)\n    mover(Sur)\nwhile puede_mover(Este):\n    mover(Este)\nrecolectar()' },
    { id: 'maze', chapter: 3, size: 8, ground: 'grass', maze: 'random', target: 1, needs: [], par: [90, 8], show: ['puede_mover', 'cultivo'], progress: count('tesoro'),
      example: 'd = 3\nd = (d + 1) % 4  # 0\nd = (d - 1) % 4  # 3',
      code: '#{0}\ndirecciones = [Norte, Este, Sur, Oeste]\nd = 1\nwhile cultivo() != "tesoro":\n    #{1}\n    #{2}\n    mover(direcciones[d])\nrecolectar()\n',
      solution: 'direcciones = [Norte, Este, Sur, Oeste]\nd = 1\nwhile cultivo() != "tesoro":\n    d = (d + 1) % 4\n    while not puede_mover(direcciones[d]):\n        d = (d - 1) % 4\n    mover(direcciones[d])\nrecolectar()' },
    { id: 'master', chapter: 3, size: 8, ground: 'grass', field: grass, target: 28, needs: [], par: [164, 12], show: ['def', 'for', 'arar'], limit: 220, extra: used('list-loop', 'function-args'),
      progress: farm => capped(farm, [['maiz', 8], ['zanahoria', 8], ['lechuga', 8], ['calabaza', 4]]),
      example: 'def plantar(semilla):\n    arar()\n    sembrar(semilla)\n\nfor semilla in ["maiz", "lechuga"]:\n    plantar(semilla)\n    mover(Este)',
      code: 'plan = ["maiz", "zanahoria", "lechuga", "calabaza"]\n\ndef trabajar_fila(semilla):\n    #{0}\n    pass\n\n#{1}\n',
      solution: 'plan = ["maiz", "zanahoria", "lechuga", "calabaza"]\ndef trabajar_fila(semilla):\n    for i in range(8):\n        arar()\n        sembrar(semilla)\n        mover(Este)\n    for i in range(8):\n        recolectar()\n        mover(Este)\n    mover(Sur)\nfor semilla in plan:\n    trabajar_fila(semilla)' }
  ];
  root.Campaign = { missions, chapters: 4 };
  if (typeof module !== 'undefined') module.exports = root.Campaign;
})(typeof window !== 'undefined' ? window : globalThis);
