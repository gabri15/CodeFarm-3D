/* Árbol tecnológico: tecnologías, explicaciones y requisitos. */
(function (root) {
  const isNode = typeof module !== 'undefined';
  const { walk } = isNode ? require('./interpreter.js') : root.Interpreter;

  // lesson y example se muestran al desbloquear la tecnología.
  const techs = [
    { id: 'core', name: 'Control básico', branch: 'root', cost: 0, requires: [], icon: '⌖', syntax: 'mover() · recolectar()', desc: 'Control manual del robot y recolección.', lesson: 'NEO cumple las instrucciones de arriba abajo. Cada acción consume un ciclo y, mientras tanto, los cultivos crecen.', example: 'recolectar()\nmover(Este)' },

    { id: 'loops', name: 'Repetición', branch: 'automation', cost: 3, requires: ['core'], icon: '↻', syntax: 'for · range()', desc: 'Repite una secuencia un número concreto de veces.', lesson: 'for repite el bloque indentado. range(8) produce los números del 0 al 7, y la variable i te dice en qué vuelta estás.', example: 'for i in range(8):\n    recolectar()\n    mover(Este)' },
    { id: 'conditional', name: 'Decisiones', branch: 'automation', cost: 4, requires: ['loops'], icon: '◇', syntax: 'if · else · puede_recolectar()', desc: 'Detecta madurez y actúa según el estado del cultivo.', lesson: 'if ejecuta su bloque solo cuando la condición es verdadera; else se ocupa del resto de casos. puede_recolectar() responde True o False.', example: 'if puede_recolectar():\n    recolectar()\nelse:\n    mover(Este)' },
    { id: 'elif', name: 'Decisiones múltiples', branch: 'automation', cost: 3, requires: ['conditional'], icon: '⋔', syntax: 'elif', desc: 'Elige entre tres o más caminos.', lesson: 'elif añade otra condición a un if. Se prueban en orden y solo se ejecuta el primer bloque que se cumple.', example: 'if pos_x() == 0:\n    mover(Sur)\nelif pos_x() == 7:\n    mover(Norte)\nelse:\n    mover(Este)' },
    { id: 'while', name: 'Automatización reactiva', branch: 'automation', cost: 6, requires: ['conditional', 'variables'], icon: '∞', syntax: 'while', desc: 'Ejecuta un bloque mientras se cumpla una condición.', lesson: 'while es útil cuando no sabes cuántas vueltas necesitas. Algo dentro del bloque debe acabar haciendo falsa la condición, o el bucle no terminará.', example: 'while not puede_recolectar():\n    esperar(1)\nrecolectar()' },
    { id: 'functions', name: 'Rutinas reutilizables', branch: 'automation', cost: 9, requires: ['while'], icon: 'ƒ', syntax: 'def nombre():', desc: 'Define y llama a tus propias rutinas.', lesson: 'def crea una instrucción nueva con el nombre que elijas. Primero se define y después se llama con paréntesis.', example: 'def avanzar():\n    recolectar()\n    mover(Este)\n\navanzar()' },
    { id: 'params', name: 'Rutinas con parámetros', branch: 'automation', cost: 8, requires: ['functions'], icon: 'ƒ+', syntax: 'def nombre(dato): · return', desc: 'Rutinas que reciben datos y devuelven resultados.', lesson: 'Los parámetros son variables que reciben su valor al llamar a la función. return devuelve un resultado para que lo uses donde quieras.', example: 'def plantar(semilla, veces):\n    for i in range(veces):\n        sembrar(semilla)\n        mover(Este)\n\nplantar("maiz", 4)' },

    { id: 'planting', name: 'Siembra', branch: 'cultivation', cost: 2, requires: ['core'], icon: '✿', syntax: 'sembrar() · esperar()', desc: 'Planta maíz, zanahoria o lechuga y deja crecer los cultivos.', lesson: 'sembrar() planta en la casilla de NEO si está libre. Los cultivos básicos maduran en cuatro ciclos; esperar(n) deja pasar el tiempo.', example: 'sembrar("maiz")\nesperar(4)\nrecolectar()' },
    { id: 'irrigation', name: 'Riego de precisión', branch: 'cultivation', cost: 4, requires: ['planting'], icon: '♧', syntax: 'regar()', desc: 'Avanza dos etapas de crecimiento en la casilla actual.', lesson: 'El riego adelanta dos etapas a la planta que tienes debajo. Solo funciona si todavía está creciendo.', example: 'sembrar("lechuga")\nregar()\nesperar(1)\nrecolectar()' },
    { id: 'soil', name: 'Análisis de parcela', branch: 'cultivation', cost: 5, requires: ['irrigation', 'conditional'], icon: '▦', syntax: 'cultivo() · madurez()', desc: 'Consulta qué planta hay y su etapa de crecimiento.', lesson: 'cultivo() devuelve el nombre de la planta, o "vacio" si no hay ninguna. madurez() devuelve sus etapas de crecimiento. Consultar no gasta ciclos.', example: 'if cultivo() == "vacio":\n    sembrar("maiz")' },
    { id: 'seeds', name: 'Semillas selectas', branch: 'cultivation', cost: 6, requires: ['soil'], icon: '❋', syntax: 'Mejora permanente', desc: 'Todo lo que siembres nace con una etapa ya crecida.', lesson: 'Es una mejora pasiva: no tienes que escribir nada. Desde ahora, cada semilla que plantes madura un ciclo antes.', example: '' },
    { id: 'pumpkin', name: 'Calabazas', branch: 'cultivation', cost: 6, requires: ['soil'], icon: '◉', syntax: 'sembrar("calabaza")', desc: 'Un cultivo nuevo que tarda ocho ciclos en madurar.', lesson: 'La calabaza necesita el doble de tiempo que los demás cultivos. Planta varias seguidas y aprovecha la espera para trabajar en otras casillas.', example: 'sembrar("calabaza")\nesperar(8)\nrecolectar()' },
    { id: 'fertilizer', name: 'Abono orgánico', branch: 'cultivation', cost: 7, requires: ['pumpkin'], icon: '✚', syntax: 'abonar()', desc: 'Una planta abonada produce el doble.', lesson: 'abonar() funciona una vez por planta y solo mientras crece. Al recogerla obtendrás dos unidades y dos puntos de investigación.', example: 'sembrar("calabaza")\nabonar()\nesperar(7)\nrecolectar()' },

    { id: 'sensors', name: 'Localización', branch: 'data', cost: 2, requires: ['core'], icon: '⊕', syntax: 'pos_x() · pos_y()', desc: 'Consulta las coordenadas del robot.', lesson: 'pos_x() es la columna, de 0 a 7 hacia el este. pos_y() es la fila, de 0 a 7 hacia el sur.', example: 'pos_x()\npos_y()' },
    { id: 'variables', name: 'Memoria de trabajo', branch: 'data', cost: 3, requires: ['sensors'], icon: 'x', syntax: 'x = 0 · x += 1', desc: 'Guarda datos y utiliza contadores.', lesson: 'Una variable es una caja con nombre. Con = guardas un valor y con += le sumas algo. Dentro de una función, escribe global x si quieres cambiar una variable de fuera.', example: 'recogidos = 0\nrecolectar()\nrecogidos += 1' },
    { id: 'math', name: 'Cálculo y lógica', branch: 'data', cost: 4, requires: ['variables', 'conditional'], icon: '±', syntax: '% · // · and · or · not', desc: 'Usa operaciones avanzadas y combina condiciones.', lesson: '% da el resto de una división: n % 2 == 0 detecta los pares. and exige que se cumplan las dos condiciones, or se conforma con una y not la invierte.', example: 'if pos_x() % 2 == 0 and puede_recolectar():\n    recolectar()' },
    { id: 'diagnostics', name: 'Depuración', branch: 'data', cost: 3, requires: ['variables'], icon: '>_', syntax: 'print() · break · continue', desc: 'Escribe en la terminal y modifica el flujo de los bucles.', lesson: 'print() muestra valores en la terminal para que entiendas qué ocurre. break sale del bucle y continue pasa a la siguiente vuelta.', example: 'for i in range(8):\n    print("Vuelta", i)\n    if i == 3:\n        break' },
    { id: 'lists', name: 'Listas', branch: 'data', cost: 7, requires: ['variables', 'loops'], icon: '[ ]', syntax: '[a, b] · len() · append()', desc: 'Agrupa muchos datos y recórrelos con for.', lesson: 'Una lista guarda valores en orden. La primera posición es la 0: plan[0]. Puedes añadir con append(), contar con len() y recorrerla con for.', example: 'plan = ["maiz", "lechuga"]\nplan.append("zanahoria")\nfor semilla in plan:\n    sembrar(semilla)\n    mover(Este)' },
    { id: 'inventory', name: 'Inventario y reloj', branch: 'data', cost: 4, requires: ['diagnostics'], icon: '≡', syntax: 'inventario() · ciclo()', desc: 'Consulta cuánto has recogido y cuántos ciclos llevas.', lesson: 'inventario() devuelve el total recogido e inventario("maiz") solo el de un cultivo. ciclo() dice cuántos ciclos han pasado, para medir qué programa es más rápido.', example: 'recolectar()\nprint(inventario("maiz"), ciclo())' },

    { id: 'speed', name: 'Motor ágil', branch: 'robot', cost: 5, requires: ['core'], icon: '»', syntax: 'Control de velocidad hasta 2×', desc: 'Muestra el control de velocidad del simulador.', lesson: 'Aparece un control de velocidad junto al botón Ejecutar. Puedes ralentizar el programa para observarlo o acelerarlo hasta 2×. No cambia los ciclos que gasta.', example: '' },
    { id: 'turbo', name: 'Motor turbo', branch: 'robot', cost: 9, requires: ['speed', 'loops'], icon: '⚡', syntax: 'Velocidad 5×', desc: 'Añade la velocidad máxima al control.', lesson: 'El control de velocidad llega ahora a 5×. Es ideal para programas largos que ya sabes que funcionan.', example: '' },
    { id: 'paint', name: 'Taller de pintura', branch: 'robot', cost: 3, requires: ['core'], icon: '◐', syntax: 'Colores de NEO', desc: 'Elige el color de tu robot.', lesson: 'Junto a la misión aparece una paleta para pintar a NEO. Es solo estética: tu robot, tu estilo.', example: '' },
    { id: 'radar', name: 'Radar de proximidad', branch: 'robot', cost: 5, requires: ['sensors', 'conditional'], icon: '◎', syntax: 'explorar(Este)', desc: 'Detecta cultivos maduros en la casilla vecina.', lesson: 'explorar(dirección) responde True si la casilla de al lado tiene un cultivo maduro. No mueve a NEO ni gasta ciclos.', example: 'if explorar(Sur):\n    mover(Sur)\n    recolectar()' },
    { id: 'gps', name: 'Navegación GPS', branch: 'robot', cost: 6, requires: ['radar'], icon: '⚑', syntax: 'ir_a(x, y)', desc: 'Viaja directamente a cualquier casilla.', lesson: 'ir_a(x, y) lleva a NEO a unas coordenadas en solo dos ciclos, por lejos que estén. Combínalo con listas de puntos.', example: 'ir_a(3, 5)\nrecolectar()' }
  ];
  const branches = [
    { id: 'automation', name: 'Automatización', icon: '↻', description: 'Repetir, decidir, organizar', lesson: 'Esta rama enseña a NEO a trabajar solo: repetir tareas, tomar decisiones y agruparlas en rutinas.' },
    { id: 'cultivation', name: 'Agronomía', icon: '✿', description: 'Sembrar, regar, observar', lesson: 'Esta rama reúne todo sobre las plantas: sembrar, acelerar su crecimiento y multiplicar la cosecha.' },
    { id: 'data', name: 'Datos y sensores', icon: '⊕', description: 'Medir, recordar, calcular', lesson: 'Esta rama trata de información: leer sensores, guardarla en variables y listas, y hacer cálculos con ella.' },
    { id: 'robot', name: 'Ingeniería de NEO', icon: '⚙', description: 'Acelerar, explorar, viajar', lesson: 'Esta rama mejora el propio robot: velocidad, aspecto, radar y navegación.' }
  ];
  const commands = {
    mover: 'core', move: 'core', recolectar: 'core', harvest: 'core', sembrar: 'planting', plant: 'planting', esperar: 'planting', wait: 'planting',
    puede_recolectar: 'conditional', can_harvest: 'conditional', regar: 'irrigation', cultivo: 'soil', madurez: 'soil', abonar: 'fertilizer',
    pos_x: 'sensors', pos_y: 'sensors', print: 'diagnostics', inventario: 'inventory', ciclo: 'inventory', explorar: 'radar', ir_a: 'gps',
    range: 'loops', len: 'lists', str: 'math', int: 'math', abs: 'math', min: 'math', max: 'math'
  };
  const statements = { for: 'loops', if: 'conditional', while: 'while', assign: 'variables', def: 'functions', global: 'functions', return: 'functions', break: 'diagnostics', continue: 'diagnostics' };
  const expressions = { and: 'math', or: 'math', not: 'math', list: 'lists', index: 'lists', method: 'lists' };
  const byId = Object.fromEntries(techs.map(t => [t.id, t]));
  // Tecnologías nuevas que exige cada misión (sus requisitos se añaden solos).
  const missionNeeds = [[], ['loops', 'planting'], ['conditional'], ['irrigation'], ['while', 'variables'], ['functions'], ['elif', 'soil'], ['lists'], ['params'], ['pumpkin', 'fertilizer'], ['gps', 'lists'], ['params', 'lists', 'pumpkin', 'gps']];

  class Research {
    constructor(saved = {}) {
      this.owned = new Set(['core', ...(Array.isArray(saved.owned) ? saved.owned : []).filter(id => Object.hasOwn(byId, id))]);
      this.points = Number.isFinite(saved.points) ? Math.max(0, saved.points) : 0;
    }
    has(id) { return this.owned.has(id); }
    missing(id) { return byId[id].requires.filter(x => !this.has(x)); }
    canBuy(id) { const t = byId[id]; return !!t && !this.has(id) && !this.missing(id).length && this.points >= t.cost; }
    buy(id) {
      if (!this.canBuy(id)) return false;
      this.points -= byId[id].cost;
      this.owned.add(id);
      return true;
    }
    grant(id) { if (!byId[id]) return; for (const p of byId[id].requires) this.grant(p); this.owned.add(id); }
    add(n) { this.points += n; }
    json() { return { owned: [...this.owned], points: this.points }; }
    require(id, line) { if (id && !this.has(id)) throw Error((line ? 'Línea ' + line + ': ' : '') + 'Tecnología bloqueada: ' + byId[id].name + '. Desbloquéala en el árbol de progreso.'); }
    // Qué explicar al desbloquear: la tecnología y si abre o completa su rama.
    lesson(id) {
      const tech = byId[id];
      const branch = branches.find(b => b.id === tech.branch) || null;
      const owned = techs.filter(t => t.branch === tech.branch && this.has(t.id)).length;
      return { tech, branch, opensBranch: !!branch && owned === 1, completesBranch: !!branch && owned === techs.filter(t => t.branch === tech.branch).length };
    }
    validate(nodes) {
      const own = new Set();
      walk(nodes, node => { if (node.kind === 'def') own.add(node.name); });
      walk(nodes, (node, line) => {
        if (node.kind) {
          this.require(statements[node.kind], line);
          if (node.elif) this.require('elif', line);
          if ((node.kind === 'def' && node.params.length) || (node.kind === 'return' && node.value)) this.require('params', line);
        }
        if (Object.hasOwn(expressions, node.type)) this.require(expressions[node.type], line);
        if (node.type === 'binary' && ['%', '//', '**'].includes(node.op)) this.require('math', line);
        if (node.type === 'compare' && node.rest.some(r => r.op.endsWith('in'))) this.require('lists', line);
        if (node.type === 'call' && !own.has(node.name) && Object.hasOwn(commands, node.name)) this.require(commands[node.name], line);
      });
      return nodes;
    }
  }

  // Normaliza una partida guardada: conserva los campos válidos y descarta los dañados.
  function sanitizeSave(raw, total) {
    const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
    const data = isObject(raw) ? raw : {};
    const index = v => Number.isInteger(v) ? Math.min(total - 1, Math.max(0, v)) : 0;
    const level = index(data.level);
    const completed = (Array.isArray(data.completed) ? data.completed : []).filter(i => Number.isInteger(i) && i >= 0 && i < total);
    return {
      level,
      // Quien terminó una campaña más corta continúa en la misión siguiente.
      unlocked: Math.max(level, index(data.unlocked), index(Math.max(-1, ...completed) + 1)),
      completed,
      codes: Object.fromEntries(Object.entries(isObject(data.codes) ? data.codes : {}).filter(([, code]) => typeof code === 'string')),
      research: isObject(data.research) ? data.research : null,
      paint: Number.isInteger(data.paint) && data.paint >= 0 && data.paint < 6 ? data.paint : 0
    };
  }

  root.Progression = { sanitizeSave, techs, branches, commands, statements, byId, missionNeeds, Research };
  if (isNode) module.exports = root.Progression;
})(typeof window !== 'undefined' ? window : globalThis);
