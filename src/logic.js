/* Simulación de la granja. No depende del navegador ni de los gráficos. */
(function (root) {
  const isNode = typeof module !== 'undefined';
  const I18n = isNode ? require('./i18n.js') : root.I18n;
  const { missions } = isNode ? require('./missions.js') : root.Campaign;
  const { parse, execute } = isNode ? require('./interpreter.js') : root.Interpreter;
  const problem = (key, ...values) => Error(I18n.t('error.' + key, ...values));

  // [columna, fila, bit del muro]. El norte es la fila 0.
  const compass = { Norte: [0, -1, 1], Este: [1, 0, 2], Sur: [0, 1, 4], Oeste: [-1, 0, 8] };
  const directions = { ...compass, North: compass.Norte, East: compass.Este, South: compass.Sur, West: compass.Oeste };
  /* grow: ciclos hasta madurar · soil: necesita tierra arada · amount: unidades por planta
     fresh: ciclos que aguanta madura · rot: probabilidad de pudrirse al madurar · tech: tecnología para sembrarla */
  const crops = {
    hierba: { grow: 10 },
    arbusto: { grow: 4, tech: 'planting' },
    zanahoria: { grow: 5, soil: true, tech: 'tilling' },
    maiz: { grow: 4, soil: true, tech: 'tilling' },
    lechuga: { grow: 4, soil: true, fresh: 24, tech: 'tilling' },
    arbol: { grow: 7, amount: 3, tech: 'trees' },
    calabaza: { grow: 6, soil: true, rot: .25, tech: 'pumpkin' },
    girasol: { grow: 5, soil: true, sizes: [7, 15], tech: 'measure' },
    cactus: { grow: 5, soil: true, sizes: [1, 9], tech: 'cactus' },
    tesoro: { grow: 1 }
  };
  // Cantidad de argumentos admitida por cada comando.
  const arity = { marcar: [2, 3], coste: [2, 2], pasar: [2, 2], torre: [1, 1], mover: [1, 1], recolectar: [0, 0], sembrar: [1, 1], esperar: [0, 1], arar: [0, 0], puede_recolectar: [0, 0], regar: [0, 0], abonar: [0, 0], cultivo: [0, 0], madurez: [0, 0], pos_x: [0, 0], pos_y: [0, 0], tamano: [0, 0], ir_a: [2, 2], explorar: [1, 1], inventario: [0, 1], ciclo: [0, 0], medir: [0, 1], intercambiar: [1, 1], puede_mover: [1, 1] };
  const actions = new Set(['marcar', 'pasar', 'mover', 'ir_a', 'recolectar', 'sembrar', 'esperar', 'arar', 'regar', 'abonar', 'intercambiar']);
  const idOf = name => Object.hasOwn(arity, name) ? name : name === 'tamaño' ? 'tamano' : I18n.canonical.commands[name];

  function generator(seed) {
    return () => { seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  }
  // Copia propia: parcela.js da la vuelta al norte de compass, y los muros se levantan siempre con el norte en la fila 0.
  const plan = { Norte: [0, -1, 1], Este: [1, 0, 2], Sur: [0, 1, 4], Oeste: [-1, 0, 8] };
  // Muros de cada casilla como bits: norte 1, este 2, sur 4, oeste 8.
  function buildMaze(kind, size, random) {
    const walls = Array(size * size).fill(15);
    const open = (x, z, [dx, dz, bit]) => {
      walls[z * size + x] &= ~bit;
      walls[(z + dz) * size + x + dx] &= ~(bit === 1 ? 4 : bit === 4 ? 1 : bit === 2 ? 8 : 2);
    };
    if (kind === 'snake') {
      for (let z = 0; z < size; z++) {
        for (let x = 0; x < size - 1; x++) open(x, z, plan.Este);
        if (z < size - 1) open(z % 2 ? 0 : size - 1, z, plan.Sur);
      }
      return walls;
    }
    // Terreno abierto: solo hay muros en el borde.
    if (kind === 'open') return walls.map((_, i) => (i < size ? 1 : 0) | (i % size === size - 1 ? 2 : 0) | (i >= size * (size - 1) ? 4 : 0) | (i % size ? 0 : 8));
    const visited = new Set([0]);
    const path = [[0, 0]];
    while (path.length) {
      const [x, z] = path.at(-1);
      const options = Object.values(plan).filter(([dx, dz]) => x + dx >= 0 && z + dz >= 0 && x + dx < size && z + dz < size && !visited.has((z + dz) * size + x + dx));
      if (!options.length) { path.pop(); continue; }
      const next = options[Math.floor(random() * options.length)];
      open(x, z, next);
      visited.add((z + next[1]) * size + x + next[0]);
      path.push([x + next[0], z + next[1]]);
    }
    return walls;
  }

  class Farm {
    // level: número de misión, o la propia misión en el reto diario.
    constructor(level = 0, perks = null) {
      const mission = this.mission = typeof level === 'object' ? level : missions[level];
      this.level = level;
      this.perks = perks;
      this.size = mission.size;
      this.random = generator(mission.seed ?? level * 97 + 13);
      Object.assign(this, { x: 0, z: 0, ticks: 0, harvested: 0, planted: 0, fails: 0, spoiled: 0, bumps: 0, giant: 0, sorted: 0, last: '', path: '', event: null, direction: 'Este', onTime: null, ended: false });
      this.byType = Object.fromEntries(Object.keys(crops).map(type => [type, 0]));
      this.sown = new Set();
      this.measured = [];
      this.used = new Set();
      this.language = I18n.lang;
      const total = this.size * this.size;
      this.soil = Array(total).fill(mission.ground === 'soil');
      // Color de cada casilla marcada: es solo un apunte del jugador y no cambia la granja.
      this.marks = Array(total).fill(0);
      this.towers = mission.towers?.map(tower => [...tower]) || null;
      this.walls = mission.maze ? buildMaze(mission.maze, this.size, this.random) : null;
      this.cells = Array.from({ length: total }, (_, i) => {
        if (this.walls) return i === total - 1 ? this.create('tesoro', { ripe: true }) : null;
        const start = mission.field?.(i % this.size, Math.floor(i / this.size), i);
        return start ? this.create(start.type, start) : null;
      });
    }
    get directions() { return directions; }
    get cell() { return this.cells[this.index()]; }
    set cell(crop) { this.cells[this.index()] = crop; }
    index(x = this.x, z = this.z) { return z * this.size + x; }
    // dry: solo crece si se riega.
    create(type, { age = 0, ripe = false, max = crops[type].grow, dry = false, size = 0, fresh = crops[type].fresh || 0 } = {}) {
      const { sizes } = crops[type];
      return { type, age: ripe ? max : age, max, dry, fresh, size: size || (sizes ? sizes[0] + Math.floor(this.random() * (sizes[1] - sizes[0] + 1)) : 0), over: 0, fertilized: false, rotten: false };
    }
    has(name) { return !!idOf(name); }
    neighbours(i, type) {
      const x = i % this.size, z = Math.floor(i / this.size);
      return Object.values(compass).filter(([dx, dz]) => x + dx >= 0 && z + dz >= 0 && x + dx < this.size && z + dz < this.size && this.cells[this.index(x + dx, z + dz)]?.type === type).length;
    }
    grow(crop, amount) {
      if (crop.rotten || crop.age >= crop.max) return;
      crop.age = Math.min(crop.max, crop.age + amount);
      // Cada calabaza puede salir mala justo al madurar.
      if (crop.age >= crop.max && crops[crop.type].rot && this.random() < crops[crop.type].rot) this.rot(crop);
    }
    rot(crop) { crop.rotten = true; this.spoiled++; }
    tick(n = 1) {
      for (let k = 0; k < n; k++) {
        this.ticks++;
        this.cells.forEach((c, i) => {
          if (!c || c.rotten) return;
          if (c.age >= c.max) { if (c.fresh && ++c.over > c.fresh) this.rot(c); return; }
          // Los árboles vecinos se quitan luz: crecen más despacio.
          if (!c.dry && (c.type !== 'arbol' || this.ticks % (1 + this.neighbours(i, 'arbol')) === 0)) this.grow(c, 1);
        });
      }
    }
    ready(crop = this.cell) { return !!crop && !crop.rotten && crop.age >= crop.max; }
    // El último suceso alimenta los sonidos, las animaciones y la terminal.
    emit(type, key, data = {}, ...values) { this.event = { type, x: this.x, z: this.z, ...data }; this.last = I18n.t('log.' + key, ...values); }
    fail(key) { this.fails++; this.emit('fail', key); return false; }
    print(text) { this.event = { type: 'print', x: this.x, z: this.z }; this.last = text; }
    label(type) { return I18n.t('crop.' + type); }
    cropId(value) {
      const text = String(value).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      const id = Object.hasOwn(crops, text) ? text : I18n.canonical.crops[text];
      if (!Object.hasOwn(crops, id)) throw problem('unknownCrop', value);
      return id;
    }
    direct(value) {
      if (typeof value !== 'string' || !Object.hasOwn(directions, value)) throw problem('direction', ...Object.keys(compass).map(d => I18n.direction(d)));
      return directions[value];
    }
    // Casilla vecina o null si hay un muro. Sin muros, los bordes se conectan.
    beside(value) {
      const [dx, dz, bit] = this.direct(value);
      if (this.walls && this.walls[this.index()] & bit) return null;
      const wrap = n => (n + this.size) % this.size;
      return [wrap(this.x + dx), wrap(this.z + dz)];
    }
    call(name, args) {
      const id = idOf(name);
      if (!id) throw problem('unknownCommand', name);
      const [min, max] = arity[id];
      if (args.length < min || args.length > max) throw problem(min === max ? 'arguments' : 'argumentsRange', name, min, max);
      // cultivo() responde en español y crop() en inglés.
      if (name !== I18n.names.commands[id]) this.language = 'es';
      else if (name !== id) this.language = 'en';
      const { only } = this.mission;
      if (only && actions.has(id) && id !== 'marcar' && !only.includes(id)) throw problem('notHere', name);
      const result = this[id](...args);
      if (this.onTime === null && this.goal) this.onTime = !this.mission.limit || this.ticks <= this.mission.limit;
      return { result: result ?? null, action: actions.has(id) };
    }

    mover(direction) {
      const next = this.beside(direction);
      this.direction = I18n.canonical.directions[direction] || direction;
      if (next) { [this.x, this.z] = next; this.path = (this.path + this.direction[0]).slice(-8); this.emit('move', 'move', {}, I18n.direction(this.direction)); }
      else { this.bumps++; this.emit('bump', 'bump'); }
      // El barro frena: entrar en la casilla cuesta más ciclos.
      this.tick(next && this.mission.mud ? this.mission.mud[this.index()] : 1);
      return !!next;
    }
    ir_a(x, y) {
      if (![x, y].every(n => Number.isInteger(n) && n >= 0 && n < this.size)) throw problem('coordinates', this.size - 1);
      if (this.walls) throw problem('mazeGps');
      this.x = x;
      this.z = y;
      this.emit('gps', 'gps', {}, x, y);
      this.tick(2);
    }
    collect(crop, amount) {
      this.byType[crop.type] += amount;
      this.harvested += amount;
      if (crops[crop.type].sizes) this.measured.push(crop.size);
    }
    // Al retirar una planta del césped vuelve a brotar la hierba.
    clear(i) { this.cells[i] = this.soil[i] || this.walls ? null : this.create('hierba'); }
    recolectar() {
      const crop = this.cell;
      let ok = false;
      if (crop?.rotten) { this.clear(this.index()); this.emit('rot', 'cleared', { crop: crop.type }); }
      else if (!this.ready()) this.fail('notRipe');
      else {
        ok = true;
        const factor = crop.fertilized ? 2 : 1;
        const giant = crop.type === 'calabaza' ? this.giants().find(g => this.x >= g.x && this.x < g.x + g.n && this.z >= g.z && this.z < g.z + g.n) : null;
        const line = crop.type === 'cactus' ? this.cactusRow() : null;
        if (giant) {
          for (let z = giant.z; z < giant.z + giant.n; z++) for (let x = giant.x; x < giant.x + giant.n; x++) this.clear(this.index(x, z));
          this.collect(crop, giant.n ** 3);
          this.giant = Math.max(this.giant, giant.n);
          this.emit('giant', 'giant', { crop: crop.type, n: giant.n }, giant.n, giant.n ** 3);
        } else if (line) {
          for (const i of line) this.clear(i);
          this.collect(crop, line.length ** 2);
          this.sorted = Math.max(this.sorted, line.length);
          this.emit('giant', 'cactusRow', { crop: crop.type, n: line.length }, line.length ** 2);
        } else {
          const amount = (crops[crop.type].amount || 1) * factor;
          this.clear(this.index());
          this.collect(crop, amount);
          this.emit(crop.type === 'tesoro' ? 'treasure' : 'harvest', 'harvest', { crop: crop.type }, this.label(crop.type), amount);
        }
      }
      this.tick();
      return ok;
    }
    // Cuadrados de calabazas maduras que se han fusionado, de mayor a menor.
    giants() {
      const found = [];
      const taken = new Set();
      const good = (x, z) => { const i = this.index(x, z); return this.cells[i]?.type === 'calabaza' && this.ready(this.cells[i]) && !taken.has(i); };
      for (let n = this.size; n > 1; n--) for (let z = 0; z + n <= this.size; z++) for (let x = 0; x + n <= this.size; x++) {
        const block = Array.from({ length: n * n }, (_, k) => [x + k % n, z + Math.floor(k / n)]);
        if (!block.every(([a, b]) => good(a, b))) continue;
        block.forEach(([a, b]) => taken.add(this.index(a, b)));
        found.push({ x, z, n });
      }
      return found;
    }
    // Fila seguida de cactus ordenados de menor a mayor hacia el este.
    cactusRow() {
      const at = x => this.cells[this.index(x, this.z)];
      const line = [];
      let from = this.x;
      while (from > 0 && at(from - 1)?.type === 'cactus') from--;
      for (let x = from; x < this.size && at(x)?.type === 'cactus'; x++) line.push(this.index(x, this.z));
      const ordered = line.every((i, k) => this.ready(this.cells[i]) && (k === 0 || this.cells[line[k - 1]].size <= this.cells[i].size));
      return ordered && line.length > 1 ? line : null;
    }
    sembrar(value) {
      const type = this.cropId(value);
      const { tech, soil } = crops[type];
      if (!tech) throw problem('cannotSow', value);
      if (this.perks && !this.perks.has(tech)) throw Object.assign(problem('locked', I18n.t('tech.' + tech + '.0')), { locked: tech });
      let ok = false;
      if (this.walls || (this.cell && this.cell.type !== 'hierba' && !this.cell.rotten)) this.fail('occupied');
      else if (soil && !this.soil[this.index()]) this.fail('needSoil');
      else {
        ok = true;
        this.cell = this.create(type, { age: this.perks?.has('seeds') ? 1 : 0 });
        this.planted++;
        this.sown.add(type);
        this.emit('plant', 'plant', { crop: type }, this.label(type));
      }
      this.tick();
      return ok;
    }
    arar() {
      const i = this.index();
      let ok = false;
      if (this.walls || this.soil[i] || (this.cell && this.cell.type !== 'hierba')) this.fail('noTill');
      else { ok = true; this.soil[i] = true; this.cells[i] = null; this.emit('till', 'till'); }
      this.tick();
      return ok;
    }
    esperar(n = 1) {
      if (!Number.isInteger(n) || n < 1 || n > 25) throw problem('wait');
      this.emit('wait', 'wait', {}, n);
      this.tick(n);
    }
    regar() {
      const { cell } = this;
      const ok = !!cell && !cell.rotten && cell.age < cell.max;
      if (ok) { this.emit('water', 'water'); this.grow(cell, 2); } else this.fail('noWater');
      this.tick();
      return ok;
    }
    abonar() {
      const { cell } = this;
      const ok = !!cell && !cell.rotten && cell.age < cell.max && !cell.fertilized;
      if (ok) { cell.fertilized = true; this.emit('fertilize', 'fertilize'); } else this.fail('noFertilize');
      this.tick();
      return ok;
    }
    intercambiar(direction) {
      const next = this.beside(direction);
      const [dx, dz] = this.direct(direction);
      // No se intercambia a través del borde.
      const inside = next && next[0] === this.x + dx && next[1] === this.z + dz;
      const other = inside ? this.index(...next) : -1;
      const ok = inside && !!this.cell && !!this.cells[other];
      if (ok) {
        [this.cell, this.cells[other]] = [this.cells[other], this.cell];
        this.emit('swap', 'swap', { to: next });
      } else this.fail('noSwap');
      this.tick();
      return ok;
    }
    // --- Solo para El Laboratorio, salvo marcar() ---
    at(x, y) {
      const height = this.cells.length / this.size;
      if (![x, y].every(Number.isInteger) || x < 0 || y < 0 || x >= this.size || y >= height) throw problem('coordinates', this.size - 1);
      return this.index(x, y);
    }
    marcar(x, y, color = 1) {
      const i = this.at(x, y);
      if (![0, 1, 2, 3, 4].includes(color)) throw problem('markColor');
      this.marks[i] = color;
      this.event = { type: 'mark', x, z: y };
    }
    coste(x, y) {
      if (!this.mission.mud) throw problem('notHere', I18n.command('coste'));
      return this.mission.mud[this.at(x, y)];
    }
    tower(n) {
      if (!this.towers) throw problem('notHere', I18n.command('torre'));
      if (![0, 1, 2].includes(n)) throw problem('tower');
      return this.towers[n];
    }
    torre(n) { return [...this.tower(n)]; }
    pasar(from, to) {
      const a = this.tower(from), b = this.tower(to), size = a.at(-1);
      const ok = from !== to && !!size && !(b.at(-1) < size);
      if (ok) {
        const source = this.index(from * 2, a.length - 1), target = this.index(to * 2, b.length);
        b.push(a.pop());
        [this.cells[source], this.cells[target]] = [null, this.cells[source]];
        [this.x, this.z] = [to * 2, b.length - 1];
        this.emit('swap', 'pass', { to: [this.x, this.z] }, size, from, to);
      } else this.fail(size && from !== to ? 'tooBig' : 'noPass');
      this.tick();
      return ok;
    }
    puede_recolectar() { return this.ready(); }
    puede_mover(direction) { return !!this.beside(direction); }
    explorar(direction) { const next = this.beside(direction); return !!next && this.ready(this.cells[this.index(...next)]); }
    cultivo() { return I18n.crop(!this.cell ? 'vacio' : this.cell.rotten ? 'podrida' : this.cell.type, this.language); }
    madurez() { return this.cell?.age || 0; }
    pos_x() { return this.x; }
    pos_y() { return this.z; }
    tamano() { return this.size; }
    medir(direction) {
      if (this.walls) { const i = this.cells.findIndex(c => c?.type === 'tesoro'); return i < 0 ? null : [i % this.size, Math.floor(i / this.size)]; }
      const next = direction === undefined ? [this.x, this.z] : this.beside(direction);
      return this.cells[this.index(...next)]?.size || 0;
    }
    inventario(type) { return type === undefined ? this.harvested : this.byType[this.cropId(type)]; }
    ciclo() { return this.ticks; }

    get progress() { return this.mission.progress ? this.mission.progress(this) : this.harvested; }
    get extraReady() { return this.mission.extra ? this.mission.extra(this) : true; }
    get goal() { return this.progress >= this.mission.target && this.extraReady; }
    // Motivo por el que ya no se puede completar: 'rule', 'time' o ''.
    get failure() {
      if (this.mission.fail?.(this)) return 'rule';
      return !this.onTime && this.mission.limit && this.ticks > this.mission.limit ? 'time' : '';
    }
    get complete() { return this.goal && !this.failure && (!this.mission.atEnd || this.ended); }
  }

  root.CodeFarm = { Farm, missions, parse, execute, directions, crops, buildMaze, generator };
  if (isNode) module.exports = root.CodeFarm;
})(typeof window !== 'undefined' ? window : globalThis);
