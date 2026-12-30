/* Árbol tecnológico, estrellas, logros y partida guardada. Textos en src/i18n/. */
(function (root) {
  const isNode = typeof module !== 'undefined';
  const I18n = isNode ? require('./i18n.js') : root.I18n;
  const { walk } = isNode ? require('./interpreter.js') : root.Interpreter;
  const { missions } = isNode ? require('./missions.js') : root.Campaign;
  const { Yard, items, flags, STREAK_GOAL } = isNode ? require('./market.js') : root.Market;

  // unlocks: comandos e instrucciones que se explican al desbloquearla. example: programa de muestra.
  const techs = [
    { id: 'core', branch: 'root', cost: 0, requires: [], icon: '⌖', unlocks: ['recolectar', 'mover'], example: 'recolectar()\nmover(Este)' },

    { id: 'loops', branch: 'automation', cost: 5, requires: ['core'], icon: '↻', unlocks: ['for', 'range', 'pass'], example: 'for i in range(4):\n    recolectar()\n    mover(Este)' },
    { id: 'conditional', branch: 'automation', cost: 5, requires: ['loops'], icon: '◇', unlocks: ['if', 'else', 'puede_recolectar', 'not'], example: 'if puede_recolectar():\n    recolectar()\nelse:\n    mover(Este)' },
    { id: 'while', branch: 'automation', cost: 7, requires: ['conditional', 'variables'], icon: '∞', unlocks: ['while'], example: 'while not puede_recolectar():\n    esperar(1)\nrecolectar()' },
    { id: 'functions', branch: 'automation', cost: 8, requires: ['while'], icon: 'ƒ', unlocks: ['def', 'global'], example: 'def avanzar():\n    recolectar()\n    mover(Este)\n\navanzar()' },
    { id: 'params', branch: 'automation', cost: 7, requires: ['functions'], icon: 'ƒ+', unlocks: ['def()', 'return'], example: 'def plantar(semilla, veces):\n    for i in range(veces):\n        sembrar(semilla)\n        mover(Este)\n\nplantar("arbusto", 3)' },
    { id: 'elif', branch: 'automation', cost: 4, requires: ['conditional', 'sensors'], icon: '⋔', unlocks: ['elif'], example: 'if pos_x() == 0:\n    mover(Sur)\nelif pos_x() == 2:\n    mover(Norte)\nelse:\n    mover(Este)' },
    { id: 'diagnostics', branch: 'automation', cost: 4, requires: ['loops'], icon: '>_', unlocks: ['print', 'break', 'continue', 'marcar'], example: 'for i in range(8):\n    print(i)\n    if i == 3:\n        break' },

    { id: 'planting', branch: 'cultivation', cost: 5, requires: ['core'], icon: '✿', unlocks: ['sembrar', 'esperar'], example: 'sembrar("arbusto")\nesperar(4)\nrecolectar()' },
    { id: 'tilling', branch: 'cultivation', cost: 5, requires: ['planting'], icon: '▤', unlocks: ['arar'], example: 'arar()\nsembrar("zanahoria")\nesperar(5)\nrecolectar()' },
    { id: 'irrigation', branch: 'cultivation', cost: 6, requires: ['tilling'], icon: '♧', unlocks: ['regar'], example: 'arar()\nsembrar("maiz")\nregar()\nesperar(1)\nrecolectar()' },
    { id: 'trees', branch: 'cultivation', cost: 6, requires: ['planting'], icon: '▲', unlocks: [], example: 'sembrar("arbol")\nesperar(7)\nrecolectar()' },
    { id: 'soil', branch: 'cultivation', cost: 6, requires: ['tilling', 'conditional'], icon: '▦', unlocks: ['cultivo', 'madurez'], example: 'if cultivo() == "hierba":\n    recolectar()' },
    { id: 'pumpkin', branch: 'cultivation', cost: 8, requires: ['soil'], icon: '◉', unlocks: [], example: 'arar()\nsembrar("calabaza")\nesperar(6)\nif cultivo() == "podrida":\n    sembrar("calabaza")' },
    { id: 'fertilizer', branch: 'cultivation', cost: 7, requires: ['irrigation'], icon: '✚', unlocks: ['abonar'], example: 'arar()\nsembrar("maiz")\nabonar()\nesperar(4)\nrecolectar()' },
    { id: 'cactus', branch: 'cultivation', cost: 8, requires: ['measure'], icon: '⇄', unlocks: ['intercambiar'], example: 'if medir() > medir(Este):\n    intercambiar(Este)' },
    { id: 'seeds', branch: 'cultivation', cost: 9, requires: ['fertilizer'], icon: '❋', unlocks: [], example: '' },

    { id: 'sensors', branch: 'data', cost: 5, requires: ['core'], icon: '⊕', unlocks: ['pos_x', 'pos_y', 'tamano'], example: 'pos_x()\npos_y()\ntamano()' },
    { id: 'variables', branch: 'data', cost: 6, requires: ['sensors'], icon: 'x', unlocks: ['=', '+='], example: 'recogidas = 0\nrecolectar()\nrecogidas += 1' },
    { id: 'math', branch: 'data', cost: 6, requires: ['variables'], icon: '±', unlocks: ['%', '//', 'and', 'or', 'min', 'max', 'abs', 'int', 'str'], example: 'if pos_x() % 2 == 0 and pos_y() == 0:\n    recolectar()' },
    { id: 'lists', branch: 'data', cost: 8, requires: ['variables', 'loops'], icon: '[ ]', unlocks: ['[ ]', 'len', 'append', 'pop', 'in'], example: 'plan = [Este, Sur]\nplan.append(Oeste)\nfor d in plan:\n    mover(d)' },
    { id: 'measure', branch: 'data', cost: 8, requires: ['lists'], icon: '◫', unlocks: ['medir'], example: 'mejor = medir()\nif medir(Este) > mejor:\n    mejor = medir(Este)' },
    { id: 'inventory', branch: 'data', cost: 5, requires: ['variables'], icon: '≡', unlocks: ['inventario', 'ciclo'], example: 'recolectar()\nif inventario("hierba") > 0:\n    esperar(ciclo())' },

    { id: 'speed', branch: 'robot', cost: 7, requires: ['core'], icon: '»', unlocks: [], example: '' },
    { id: 'paint', branch: 'robot', cost: 3, requires: ['core'], icon: '◐', unlocks: [], example: '' },
    { id: 'hats', branch: 'robot', cost: 5, requires: ['paint'], icon: '♛', unlocks: [], example: '' },
    { id: 'turbo', branch: 'robot', cost: 10, requires: ['speed', 'loops'], icon: '⚡', unlocks: [], example: '' },
    { id: 'gps', branch: 'robot', cost: 8, requires: ['sensors'], icon: '⚑', unlocks: ['ir_a'], example: 'ir_a(2, 1)\nrecolectar()' },
    { id: 'radar', branch: 'robot', cost: 6, requires: ['gps', 'conditional'], icon: '◎', unlocks: ['explorar'], example: 'if explorar(Sur):\n    mover(Sur)\n    recolectar()' },
    { id: 'maze', branch: 'robot', cost: 9, requires: ['gps', 'while'], icon: '⌗', unlocks: ['puede_mover'], example: 'if puede_mover(Este):\n    mover(Este)' }
  ];
  const branches = [{ id: 'automation', icon: '↻' }, { id: 'cultivation', icon: '✿' }, { id: 'data', icon: '⊕' }, { id: 'robot', icon: '⚙' }];
  const byId = Object.fromEntries(techs.map(t => [t.id, t]));
  // Qué tecnología exige cada comando; se deduce de unlocks.
  const requirement = Object.fromEntries(techs.flatMap(t => t.unlocks.map(name => [name, t.id])));
  // Comandos que solo existen dentro de un reto de El Laboratorio.
  Object.assign(requirement, { coste: 'lab', pasar: 'lab', torre: 'lab' });
  const statements = { for: 'loops', if: 'conditional', while: 'while', assign: 'variables', def: 'functions', global: 'functions', return: 'functions', break: 'diagnostics', continue: 'diagnostics' };
  const expressions = { and: 'math', or: 'math', list: 'lists', index: 'lists', slice: 'lists', method: 'lists', tuple: 'lists', dict: 'lists', comprehension: 'lists', ternary: 'conditional', fstring: 'diagnostics' };
  // Funciones de Python que se abren con una tecnología aunque no tengan ficha en la guía.
  const extras = { sum: 'lists', sorted: 'lists', reversed: 'lists', enumerate: 'lists', zip: 'lists', any: 'lists', all: 'lists', list: 'lists', tuple: 'lists', dict: 'lists', round: 'math', float: 'math', bool: 'math' };
  const missionNeeds = missions.map(m => m.needs);

  // Recompensas: por misión, por estrella nueva y por cosecha (con tope por programa).
  const rewards = { mission: 8, star: 1, harvestPerPoint: 5, harvestCap: 5 };
  const countLines = code => code.split('\n').filter(line => line.trim() && !line.trim().startsWith('#')).length;
  // Bits: 1 completada, 2 rápida, 4 compacta. Quien ha visto la solución solo opta a la primera.
  function starsFor(farm, code, seen = false) {
    if (!farm.complete) return 0;
    if (seen) return 1;
    const [ticks, lines] = farm.mission.par;
    return 1 | (farm.ticks <= ticks ? 2 : 0) | (countLines(code) <= lines ? 4 : 0);
  }
  const starCount = bits => (bits & 1) + (bits >> 1 & 1) + (bits >> 2 & 1);

  /* Logros. check recibe { farm, stats, stars, completed, research, error }.
     stats acumula la partida completa; farm es el programa actual. */
  const total = stars => stars.reduce((sum, bits) => sum + starCount(bits || 0), 0);
  const sowed = type => s => !!s.farm?.sown.has(type);
  const done = id => s => s.completed.has(missions.findIndex(m => m.id === id));
  // Lo que NEO acaba de escribir con print, sin mayúsculas, tildes ni signos.
  const said = s => s.farm?.event?.type === 'print' ? String(s.farm.last).toLowerCase().normalize('NFD').replace(/[^a-z0-9]/g, '') : '';
  const achievements = [
    { id: 'hello', icon: '👋', check: s => s.stats.runs > 0 },
    { id: 'oops', icon: '🩹', check: s => !!s.error },
    { id: 'endless', icon: '🌀', check: s => s.error === 'steps' },
    { id: 'bush', icon: '🌿', check: sowed('arbusto') },
    { id: 'carrot', icon: '🥕', check: sowed('zanahoria') },
    { id: 'tree', icon: '🌳', check: sowed('arbol') },
    { id: 'pumpkin', icon: '🎃', check: sowed('calabaza') },
    { id: 'sunflower', icon: '🌻', check: s => (s.stats.byType.girasol || 0) > 0 },
    { id: 'rotten', icon: '🥀', check: s => (s.farm?.spoiled || 0) > 0 },
    { id: 'giant', icon: '🏆', check: s => (s.farm?.giant || 0) >= 3 },
    { id: 'sorted', icon: '🌵', check: s => (s.farm?.sorted || 0) >= 6 },
    { id: 'bump', icon: '🧱', check: s => (s.farm?.bumps || 0) > 0 },
    { id: 'maze', icon: '🗝️', check: done('maze') },
    { id: 'function', icon: '🧩', check: s => !!s.farm?.used.has('function-call') },
    { id: 'hay', icon: '🌾', check: s => (s.stats.byType.hierba || 0) >= 50 },
    { id: 'harvest100', icon: '🧺', check: s => s.stats.harvested >= 100 },
    { id: 'harvest500', icon: '🚜', check: s => s.stats.harvested >= 500 },
    { id: 'perfect', icon: '⭐', check: s => s.stars.includes(7) },
    { id: 'stars30', icon: '🌟', check: s => total(s.stars) >= 30 },
    { id: 'stars75', icon: '💫', check: s => total(s.stars) >= missions.length * 3 },
    { id: 'tech10', icon: '🔬', check: s => s.research.owned.size >= 10 },
    { id: 'techAll', icon: '🧠', check: s => s.research.owned.size >= techs.length },
    { id: 'chapter1', icon: '🌱', check: done('till') },
    { id: 'campaign', icon: '👑', check: s => s.completed.size >= missions.length },
    { id: 'shopper', icon: '🛒', check: s => !!s.yard?.items.length },
    { id: 'decorator', icon: '🏡', check: s => !!s.yard && items.filter(i => i.group === 'farm').every(i => s.yard.has(i.id)) },
    { id: 'flags', icon: '🚩', check: s => !!s.yard && Object.keys(flags).filter(f => s.yard.hasFlag(f)).length >= 5 },
    { id: 'daily', icon: '📅', check: s => (s.yard?.best || 0) >= 1 },
    { id: 'streak7', icon: '🔥', check: s => (s.yard?.best || 0) >= STREAK_GOAL },
    { id: 'vip', icon: '💎', check: s => !!s.yard?.vip },
    // Secretos: salen como ??? hasta que se consiguen (secreto.js).
    { id: 'matrix', icon: '🕶️', secret: true, check: s => /(despierta|wakeup|reveilletoi|acorda)neo/.test(said(s)) },
    { id: 'konami', icon: '🎮', secret: true, check: s => s.farm?.path === 'NNSSOEOE' },
    { id: 'answer', icon: '🌌', secret: true, check: s => said(s) === '42' },
    { id: 'esalab', icon: '🔭', secret: true, check: s => !!s.visited }
  ];

  class Research {
    constructor(saved = {}) {
      this.owned = new Set(['core', ...(Array.isArray(saved.owned) ? saved.owned : []).filter(id => Object.hasOwn(byId, id))]);
      this.points = Number.isFinite(saved.points) ? Math.max(0, Math.floor(saved.points)) : 0;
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
    // Tecnologías que faltan para una misión, en orden de compra.
    pathTo(ids) {
      const out = [];
      const add = id => { if (this.has(id) || out.includes(id)) return; byId[id].requires.forEach(add); out.push(id); };
      ids.forEach(add);
      return out;
    }
    require(id, line) {
      if (!id || this.has(id)) return;
      if (id === 'lab') throw Object.assign(Error(I18n.t('error.line', line) + ': ' + I18n.t('error.labOnly')), { line });
      const error = Error(I18n.t('error.line', line) + ': ' + I18n.t('error.locked', I18n.t('tech.' + id + '.0')));
      error.line = line;
      error.locked = id;
      throw error;
    }
    // Qué contar al desbloquear: si abre o completa su rama.
    lesson(id) {
      const tech = byId[id];
      const family = techs.filter(t => t.branch === tech.branch);
      const owned = family.filter(t => this.has(t.id)).length;
      return { tech, opensBranch: tech.branch !== 'root' && owned === 1, completesBranch: tech.branch !== 'root' && owned === family.length };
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
        if (node.type === 'not') this.require('conditional', line);
        if (node.type === 'binary' && ['%', '//', '**'].includes(node.op)) this.require('math', line);
        if (node.type === 'compare' && node.rest.some(r => r.op.endsWith('in'))) this.require('lists', line);
        if (node.type === 'call' && !own.has(node.name)) {
          const id = I18n.canonical.commands[node.name] || node.name;
          if (Object.hasOwn(requirement, id)) this.require(requirement[id], line);
          else if (Object.hasOwn(extras, id)) this.require(extras[id], line);
        }
      });
      return nodes;
    }
  }

  // Normaliza una partida guardada: conserva los campos válidos y descarta los dañados.
  function sanitizeSave(raw) {
    const isObject = v => v !== null && typeof v === 'object' && !Array.isArray(v);
    const data = isObject(raw) ? raw : {};
    const last = missions.length - 1;
    const index = v => Number.isInteger(v) ? Math.min(last, Math.max(0, v)) : 0;
    const list = v => Array.isArray(v) ? v : [];
    const level = index(data.level);
    const stars = missions.map((_, i) => { const bits = list(data.stars)[i]; return Number.isInteger(bits) && bits > 0 && bits < 8 && bits & 1 ? bits : 0; });
    const best = stars.reduce((max, bits, i) => bits ? i + 1 : max, 0);
    const stats = isObject(data.stats) ? data.stats : {};
    const amount = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
    const byType = Object.fromEntries(Object.entries(isObject(stats.byType) ? stats.byType : {}).map(([k, v]) => [k, amount(v)]));
    return {
      level,
      unlocked: Math.max(level, index(data.unlocked), index(best)),
      stars,
      codes: Object.fromEntries(Object.entries(isObject(data.codes) ? data.codes : {}).filter(([, code]) => typeof code === 'string')),
      briefed: list(data.briefed).filter(Number.isInteger),
      // Misiones cuya solución se ha mirado.
      seen: missions.map(m => m.id).filter(id => list(data.seen).includes(id)),
      achievements: list(data.achievements).filter(id => achievements.some(a => a.id === id)),
      stats: { runs: amount(stats.runs), harvested: amount(stats.harvested), byType },
      yard: new Yard(data.yard, byType).json(),
      research: isObject(data.research) ? data.research : {},
      // Mejores marcas de cada reto superado en El Laboratorio.
      lab: Object.fromEntries(Object.entries(isObject(data.lab) ? data.lab : {}).filter(([id, r]) => /^[a-z]{1,20}$/.test(id) && isObject(r) && ['ticks', 'steps', 'lines'].every(k => Number.isInteger(r[k]) && r[k] > 0)).map(([id, { ticks, steps, lines }]) => [id, { ticks, steps, lines }])),
      // Mejores marcas de cada misión superada, [ciclos, líneas], y del último reto diario.
      marks: missions.map((_, i) => { const m = list(data.marks)[i]; return stars[i] && Array.isArray(m) && m.length === 2 && m.every(v => Number.isInteger(v) && v > 0) ? m : null; }),
      mark: isObject(data.mark) && /^\d{4}-\d\d-\d\d$/.test(data.mark.day) && ['ticks', 'lines'].every(k => Number.isInteger(data.mark[k]) && data.mark[k] > 0) ? { day: data.mark.day, ticks: data.mark.ticks, lines: data.mark.lines } : null,
      // NEO lleva el traje de código: solo si se ha descubierto.
      coded: data.coded === true && list(data.achievements).includes('matrix'),
      // Ya ha visto la visita guiada.
      toured: data.toured === true,
      paint: Number.isInteger(data.paint) && data.paint >= 0 && data.paint < 6 ? data.paint : 0,
      hat: Number.isInteger(data.hat) && data.hat >= 0 && data.hat < 5 ? data.hat : 0
    };
  }

  root.Progression = { sanitizeSave, techs, branches, requirement, byId, missionNeeds, Research, rewards, starsFor, starCount, countLines, achievements };
  if (isNode) module.exports = root.Progression;
})(typeof window !== 'undefined' ? window : globalThis);
