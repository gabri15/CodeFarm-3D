/* Simulación de la granja. No depende del navegador ni de los gráficos. */
(function (root) {
  const isNode = typeof module !== 'undefined';
  const { missions } = isNode ? require('./missions.js') : root.Campaign;
  const { parse, execute } = isNode ? require('./interpreter.js') : root.Interpreter;
  const SIZE = 8;
  const directions = { Norte: [0, -1], Sur: [0, 1], Este: [1, 0], Oeste: [-1, 0], North: [0, -1], South: [0, 1], East: [1, 0], West: [-1, 0] };
  // grow: ciclos hasta madurar.
  const crops = { maiz: { grow: 4 }, zanahoria: { grow: 4 }, lechuga: { grow: 4 }, calabaza: { grow: 8 } };
  const wrap = n => ((n % SIZE) + SIZE) % SIZE;
  const arity = { mover: [1, 1], recolectar: [0, 0], sembrar: [0, 1], esperar: [0, 1], puede_recolectar: [0, 0], regar: [0, 0], abonar: [0, 0], cultivo: [0, 0], madurez: [0, 0], pos_x: [0, 0], pos_y: [0, 0], ir_a: [2, 2], explorar: [1, 1], inventario: [0, 1], ciclo: [0, 0] };
  const aliases = { move: 'mover', harvest: 'recolectar', plant: 'sembrar', wait: 'esperar', can_harvest: 'puede_recolectar' };

  class Farm {
    constructor(level = 0, perks = new Set()) { this.perks = perks; this.reset(level); }
    reset(level) {
      this.level = level;
      this.x = 0;
      this.z = 0;
      this.ticks = 0;
      this.harvested = 0;
      this.planted = 0;
      this.fails = 0;
      this.watered = 0;
      this.byType = Object.fromEntries(Object.keys(crops).map(type => [type, 0]));
      this.used = new Set();
      this.last = '';
      this.event = null;
      this.direction = 'Este';
      const { field } = missions[level];
      this.cells = Array.from({ length: SIZE * SIZE }, (_, i) => {
        const start = field?.(i % SIZE, Math.floor(i / SIZE));
        return start ? this.plant(start.type, start.age) : null;
      });
      this.onTime = null;
    }
    get directions() { return directions; }
    get mission() { return missions[this.level]; }
    get cell() { return this.cells[this.z * SIZE + this.x]; }
    plant(type, age = 0) { return { type, age, max: crops[type].grow, fertilized: false }; }
    has(name) { return Object.hasOwn(arity, aliases[name] || name); }
    tick(n = 1) {
      for (let i = 0; i < n; i++) {
        this.ticks++;
        for (const c of this.cells) if (c) c.age = Math.min(c.max, c.age + 1);
      }
    }
    ready() { return !!this.cell && this.cell.age >= this.cell.max; }
    // El último suceso alimenta los sonidos y las animaciones.
    emit(type, text, data = {}) { this.event = { type, x: this.x, z: this.z, ...data }; this.last = text; }
    print(text) { this.emit('print', text); }
    cropName(value) {
      const type = String(value).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');
      if (!Object.hasOwn(crops, type)) throw Error('Cultivo desconocido: ' + value);
      return type;
    }
    direct(value) {
      if (typeof value !== 'string' || !Object.hasOwn(directions, value)) throw Error('Dirección desconocida. Usa Norte, Sur, Este u Oeste.');
      return directions[value];
    }
    call(rawName, args) {
      const name = aliases[rawName] || rawName;
      if (!Object.hasOwn(arity, name)) throw Error('Comando desconocido: ' + rawName);
      const [min, max] = arity[name];
      if (args.length < min || args.length > max) throw Error(rawName + '() necesita ' + (min === max ? min : 'entre ' + min + ' y ' + max) + ' valor(es) entre paréntesis');
      const result = this[name](...args);
      this.checkTime();
      return { result: result ?? null, action: Farm.actions.has(name) };
    }
    // Congela si el objetivo se alcanzó antes de agotar los ciclos.
    checkTime() { if (this.onTime === null && this.goal) this.onTime = !this.mission.limit || this.ticks <= this.mission.limit; }

    mover(direction) {
      const [dx, dz] = this.direct(direction);
      this.x = wrap(this.x + dx);
      this.z = wrap(this.z + dz);
      this.direction = direction;
      this.emit('move', 'Movimiento ' + direction);
      this.tick();
    }
    ir_a(x, y) {
      if (![x, y].every(n => Number.isInteger(n) && n >= 0 && n < SIZE)) throw Error('ir_a(x, y) acepta coordenadas de 0 a 7.');
      this.x = x;
      this.z = y;
      this.emit('gps', 'Viaje a (' + x + ', ' + y + ')');
      this.tick(2);
    }
    recolectar() {
      const { cell } = this;
      const ok = this.ready();
      if (ok) {
        const amount = cell.fertilized ? 2 : 1;
        this.byType[cell.type] += amount;
        this.harvested += amount;
        this.cells[this.z * SIZE + this.x] = null;
        this.emit('harvest', 'Recogido: ' + cell.type + (amount > 1 ? ' ×2' : ''), { crop: cell.type });
      } else { this.fails++; this.emit('fail', 'No hay un cultivo maduro aquí'); }
      this.tick();
      return ok;
    }
    sembrar(value = 'zanahoria') {
      const type = this.cropName(value);
      if (type === 'calabaza' && !this.perks.has('pumpkin')) throw Error('Investiga «Calabazas» en el árbol para sembrar calabaza.');
      const ok = !this.cell;
      if (ok) {
        this.cells[this.z * SIZE + this.x] = this.plant(type, this.perks.has('seeds') ? 1 : 0);
        this.planted++;
        this.emit('plant', 'Sembrado: ' + type, { crop: type });
      } else this.emit('fail', 'La casilla ya está ocupada');
      this.tick();
      return ok;
    }
    esperar(n = 1) {
      if (!Number.isInteger(n) || n < 1 || n > 25) throw Error('esperar() acepta de 1 a 25 ciclos.');
      this.emit('wait', 'Espera: ' + n + ' ciclos');
      this.tick(n);
    }
    regar() {
      const { cell } = this;
      const ok = !!cell && cell.age < cell.max;
      if (ok) {
        cell.age = Math.min(cell.max, cell.age + 2);
        this.watered++;
        this.emit('water', 'Riego aplicado');
      } else this.emit('fail', 'No hay un cultivo que necesite riego');
      this.tick();
      return ok;
    }
    abonar() {
      const { cell } = this;
      const ok = !!cell && cell.age < cell.max && !cell.fertilized;
      if (ok) { cell.fertilized = true; this.emit('fertilize', 'Abono aplicado: dará el doble'); }
      else this.emit('fail', 'No hay un cultivo que se pueda abonar');
      this.tick();
      return ok;
    }
    puede_recolectar() { return this.ready(); }
    explorar(direction) {
      const [dx, dz] = this.direct(direction);
      const c = this.cells[wrap(this.z + dz) * SIZE + wrap(this.x + dx)];
      return !!c && c.age >= c.max;
    }
    cultivo() { return this.cell?.type || 'vacio'; }
    madurez() { return this.cell?.age || 0; }
    pos_x() { return this.x; }
    pos_y() { return this.z; }
    inventario(type) { return type === undefined ? this.harvested : this.byType[this.cropName(type)]; }
    ciclo() { return this.ticks; }

    get progress() { return this.mission.progress ? this.mission.progress(this) : this.harvested; }
    get extraReady() { return this.mission.extra ? this.mission.extra.ready(this) : true; }
    get goal() { return this.progress >= this.mission.target && this.extraReady; }
    get failure() {
      if (this.onTime) return this.mission.fail?.(this) || '';
      const { limit } = this.mission;
      return this.mission.fail?.(this) || (limit && this.ticks > limit ? 'Has superado los ' + limit + ' ciclos' : '');
    }
    get complete() { return this.goal && !this.failure; }
  }
  Farm.actions = new Set(['mover', 'ir_a', 'recolectar', 'sembrar', 'esperar', 'regar', 'abonar']);

  root.CodeFarm = { Farm, missions, parse, execute, directions, crops };
  if (isNode) module.exports = root.CodeFarm;
})(typeof window !== 'undefined' ? window : globalThis);
