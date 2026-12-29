/* Campaña: cada misión describe su parcela, su objetivo y sus condiciones.
   field(x, z) devuelve el cultivo inicial de la casilla o null.
   progress(farm), extra(farm) y fail(farm) son opcionales. */
(function (root) {
  const types = ['maiz', 'zanahoria', 'lechuga'];
  const mixed = (x, z) => (x * 3 + z * 5) % 4 !== 0 ? { type: types[(x + z) % 3], age: (x + z) % 4 === 0 ? 0 : 4 } : null;
  const gpsPoints = [[1, 0], [6, 1], [3, 2], [0, 3], [7, 4], [4, 4], [2, 5], [5, 6], [0, 7], [7, 7]];
  const capped = (farm, names, each) => names.reduce((sum, name) => sum + Math.min(each, farm.byType[name]), 0);

  const missions = [
    {
      title: 'La primera cosecha', topic: 'Secuencias', target: 4, label: 'Cultivos recogidos',
      desc: 'Aprende a controlar a NEO. Recoge los cuatro cultivos maduros de la fila inicial, moviéndote hacia el este.',
      code: '# Recoge el maíz de la primera fila\nrecolectar()\nmover(Este)\n# Continúa desde aquí...\n',
      hint: 'En (0, 0) hay maíz maduro. Alterna recolectar() y mover(Este) hasta recoger cuatro cultivos.',
      learned: 'Un programa es una secuencia: NEO cumple las instrucciones de arriba abajo, una por una. Cambiar el orden cambia el resultado.',
      commands: ['mover(Este)', 'recolectar()'],
      field: (x, z) => z === 0 && x < 4 ? { type: 'maiz', age: 4 } : z > 1 && (x + z * 2) % 7 === 0 ? { type: 'lechuga', age: 0 } : null
    },
    {
      title: 'Siembra inteligente', topic: 'Bucles for', target: 8, label: 'Zanahorias recogidas',
      desc: 'Siembra ocho zanahorias en la primera fila. Espera a que crezcan y vuelve a recogerlas. Utiliza un bucle para evitar repetir código.',
      code: '# Siembra una fila de zanahorias\nfor i in range(8):\n    sembrar("zanahoria")\n    mover(Este)\n# Espera y vuelve a recolectar\n',
      hint: 'El terreno se conecta por los bordes: al salir por el este vuelves a la primera casilla. Un cultivo tarda cuatro ciclos en madurar; usa esperar(4) antes de un segundo bucle.',
      learned: 'Un bucle for repite un bloque un número conocido de veces. Has cambiado 16 líneas por 3.',
      commands: ['for i in range(8):', 'sembrar("zanahoria")', 'mover(Este)', 'esperar(4)', 'recolectar()'],
      progress: farm => farm.byType.zanahoria
    },
    {
      title: 'Granja autónoma', topic: 'Condicionales y bucles', target: 16, label: 'Cultivos recogidos',
      desc: 'Recorre toda la parcela y recoge al menos 16 cultivos maduros sin intentar recoger los que no estén listos.',
      code: '# Examina cada casilla de la granja\nfor fila in range(8):\n    for columna in range(8):\n        if puede_recolectar():\n            recolectar()\n        mover(Este)\n    # Desplázate a la siguiente fila\n',
      hint: 'Añade mover(Sur) con cuatro espacios de indentación tras el bucle interior. Así recorrerás las 64 casillas sin repetir fila.',
      learned: 'Con if, NEO decide según lo que detecta. Un bucle dentro de otro permite recorrer filas y columnas.',
      commands: ['if puede_recolectar():', 'puede_recolectar()', 'recolectar()', 'mover(Este)', 'mover(Sur)'],
      field: mixed,
      fail: farm => farm.fails > 0 ? 'Has intentado recoger donde no había un cultivo maduro' : ''
    },
    {
      title: 'Invernadero eficiente', topic: 'Riego de precisión', target: 8, label: 'Lechugas recogidas',
      desc: 'Planta y recoge ocho lechugas; usa regar() al menos cuatro veces sobre cultivos en crecimiento.',
      code: '# Planta y riega cada lechuga\nfor i in range(8):\n    sembrar("lechuga")\n    # Riega el cultivo\n    mover(Este)\n# Recoge la fila madura\n',
      hint: 'Después de sembrar añade regar(). Después de recorrer la fila, repite recolectar() y mover(Este) ocho veces.',
      learned: 'Regar adelanta dos etapas de crecimiento. Aprovechar el tiempo en que los cultivos crecen también es optimizar.',
      commands: ['sembrar("lechuga")', 'regar()', 'mover(Este)', 'recolectar()'],
      progress: farm => farm.byType.lechuga,
      extra: { label: 'Riegos válidos', text: farm => Math.min(farm.watered, 4) + ' / 4', ready: farm => farm.watered >= 4 }
    },
    {
      title: 'Patrulla autónoma', topic: 'Variables y while', target: 12, label: 'Cultivos recogidos',
      desc: 'Recoge doce cultivos en una patrulla usando un contador y un bucle while. Practica la lógica de parada.',
      code: '# Cuenta los cultivos recogidos\nrecogidos = 0\nwhile recogidos < 12:\n    if puede_recolectar():\n        recolectar()\n        recogidos += 1\n    mover(Este)\n    # Cambia de fila cada vuelta\n',
      hint: 'Usa if pos_x() == 0: después de mover(Este), y dentro ejecuta mover(Sur). Así no te quedarás en la primera fila.',
      learned: 'Una variable recuerda un dato y while repite hasta que se cumple tu objetivo, aunque no sepas cuántas vueltas harán falta.',
      commands: ['while recogidos < 12:', 'recogidos += 1', 'pos_x()', 'mover(Sur)'],
      field: mixed,
      extra: { label: 'while + variable', ready: farm => farm.used.has('while') && farm.used.has('assign') }
    },
    {
      title: 'Rutinas de producción', topic: 'Funciones propias', target: 24, label: 'Cultivos recogidos',
      desc: 'Crea una función para trabajar una fila completa y reutilízala. Recolecta 24 cultivos ejecutando al menos una rutina propia.',
      code: '# Crea una rutina reutilizable\ndef trabajar_fila():\n    for i in range(8):\n        if puede_recolectar():\n            recolectar()\n        mover(Este)\n# Llama a la rutina y cambia de fila\n',
      hint: 'Usa for fila in range(8): y dentro llama a trabajar_fila() y mover(Sur).',
      learned: 'Una función da nombre a un trabajo. La escribes una vez y la usas siempre que la necesites.',
      commands: ['def trabajar_fila():', 'trabajar_fila()', 'for fila in range(8):', 'mover(Sur)'],
      field: mixed,
      extra: { label: 'Rutina propia', ready: farm => farm.used.has('function-call') }
    },
    {
      title: 'Cosecha selectiva', topic: 'Decisiones con elif', target: 20, label: 'Maíz y zanahorias',
      desc: 'Llega un pedido de maíz y zanahorias. Recoge 20 en total, usa elif y no toques ninguna lechuga: están reservadas.',
      code: '# Separa los cultivos por tipo\nfor fila in range(8):\n    for columna in range(8):\n        if cultivo() == "maiz":\n            recolectar()\n        # Añade aquí un elif para la zanahoria\n        mover(Este)\n    mover(Sur)\n',
      hint: 'Añade elif cultivo() == "zanahoria": al mismo nivel que el if y, dentro, recolectar().',
      learned: 'if, elif y else eligen un solo camino entre varios. Solo se ejecuta el primero cuya condición se cumple.',
      commands: ['cultivo()', 'elif cultivo() == "zanahoria":', 'recolectar()'],
      field: (x, z) => (x + z * 3) % 5 === 0 ? null : { type: types[(x * 2 + z) % 3], age: 4 },
      progress: farm => farm.byType.maiz + farm.byType.zanahoria,
      extra: { label: 'Uso de elif', ready: farm => farm.used.has('elif') },
      fail: farm => farm.byType.lechuga > 0 ? 'Has recogido una lechuga reservada' : ''
    },
    {
      title: 'Cuaderno de siembra', topic: 'Listas', target: 6, label: 'Variedades completas',
      desc: 'Guarda en una lista el orden de siembra y recórrela con for. Recoge al menos dos cultivos de maíz, dos de zanahoria y dos de lechuga.',
      code: '# El plan de siembra es una lista\nplan = ["maiz", "zanahoria", "lechuga"]\nfor semilla in plan:\n    sembrar(semilla)\n    mover(Este)\n# Amplía el plan, vuelve al inicio y recoge\n',
      hint: 'Repite los tres nombres en la lista para tener seis semillas. Tras el bucle, mover(Este) dos veces te lleva de nuevo a la casilla 0; después recoge seis casillas.',
      learned: 'Una lista guarda muchos datos en orden y for los recorre uno a uno. Cambiando la lista cambias todo el plan.',
      commands: ['for semilla in plan:', 'sembrar(semilla)', 'len(plan)', 'plan.append("maiz")'],
      progress: farm => capped(farm, types, 2),
      extra: { label: 'Recorrer una lista', ready: farm => farm.used.has('list-loop') }
    },
    {
      title: 'Taller de rutinas', topic: 'Funciones con parámetros', target: 16, label: 'Maíz y zanahorias',
      desc: 'Escribe una función que reciba el tipo de semilla y plante una fila entera. Úsala para producir 8 de maíz y 8 zanahorias.',
      code: '# La función recibe qué debe plantar\ndef plantar_fila(semilla):\n    for i in range(8):\n        sembrar(semilla)\n        mover(Este)\n\nplantar_fila("maiz")\nmover(Sur)\n# Planta zanahorias aquí y recoge las dos filas\n',
      hint: 'Llama a plantar_fila("zanahoria"). Crea otra función cosechar_fila() y úsala en esta fila y, tras mover(Norte), en la primera.',
      learned: 'Los parámetros hacen flexible una función: el mismo código sirve para maíz, zanahorias o lo que necesites.',
      commands: ['def plantar_fila(semilla):', 'plantar_fila("zanahoria")', 'mover(Norte)', 'return'],
      progress: farm => capped(farm, ['maiz', 'zanahoria'], 8),
      extra: { label: 'Función con parámetro', ready: farm => farm.used.has('function-args') }
    },
    {
      title: 'Calabazas gigantes', topic: 'Abono y planificación', target: 16, label: 'Calabazas recogidas',
      desc: 'Las calabazas tardan ocho ciclos, pero una planta abonada da el doble. Consigue 16 calabazas en 60 ciclos como máximo.',
      code: '# Planta y abona ocho calabazas\nfor i in range(8):\n    sembrar("calabaza")\n    # Abona aquí la planta\n    mover(Este)\n',
      hint: 'Usa abonar() justo después de sembrar. Al terminar la fila, la primera calabaza ya estará madura: recorre otra vez las ocho casillas.',
      learned: 'Has encadenado tareas para que el tiempo de una sea útil para la siguiente. Eso es planificar un proceso.',
      commands: ['sembrar("calabaza")', 'abonar()', 'recolectar()', 'ciclo()'],
      progress: farm => farm.byType.calabaza,
      limit: 60
    },
    {
      title: 'Ruta por satélite', topic: 'Coordenadas y listas', target: 10, label: 'Calabazas localizadas',
      desc: 'Hay diez calabazas repartidas por la parcela. Usa ir_a(x, y) y la lista de coordenadas para recogerlas en 45 ciclos como máximo.',
      code: '# Coordenadas [x, y] detectadas por el satélite\npuntos = ' + JSON.stringify(gpsPoints).replace(/,/g, ', ') + '\nfor punto in puntos:\n    # punto[0] es la x y punto[1] es la y\n    pass\n',
      hint: 'Sustituye pass por ir_a(punto[0], punto[1]) y, debajo, recolectar().',
      learned: 'Una lista puede contener otras listas. Con datos bien organizados, dos líneas de código resuelven toda la ruta.',
      commands: ['ir_a(punto[0], punto[1])', 'recolectar()', 'ciclo()'],
      field: (x, z) => gpsPoints.some(p => p[0] === x && p[1] === z) ? { type: 'calabaza', age: 8 } : null,
      limit: 45
    },
    {
      title: 'La granja maestra', topic: 'Proyecto final', target: 32, label: 'Pedido completado',
      desc: 'El gran pedido: 8 de maíz, 8 zanahorias, 8 lechugas y 8 calabazas en 220 ciclos como máximo. Combina listas y funciones con parámetros.',
      code: '# Proyecto final: tú diseñas la granja\nplan = ["maiz", "zanahoria", "lechuga", "calabaza"]\n\ndef plantar_fila(semilla):\n    for i in range(8):\n        sembrar(semilla)\n        mover(Este)\n    mover(Sur)\n\n# 1. Planta una fila de cada tipo\n# 2. Vuelve a la fila 0\n# 3. Recoge las cuatro filas\n',
      hint: 'Recorre plan con for y llama a plantar_fila(semilla). Vuelve con ir_a(0, 0) y usa dos bucles for para recoger 4 filas de 8 casillas.',
      learned: 'Has unido datos, decisiones, bucles y funciones en un proyecto completo. Así se construyen los programas de verdad.',
      commands: ['for semilla in plan:', 'plantar_fila(semilla)', 'ir_a(0, 0)', 'inventario("maiz")'],
      progress: farm => capped(farm, [...types, 'calabaza'], 8),
      extra: { label: 'Lista + función con parámetro', ready: farm => farm.used.has('list-loop') && farm.used.has('function-args') },
      limit: 220
    }
  ];
  root.Campaign = { missions };
  if (typeof module !== 'undefined') module.exports = root.Campaign;
})(typeof window !== 'undefined' ? window : globalThis);
