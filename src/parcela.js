/* La parcela mide lo que pide cada misión, y la casilla (0, 0) está abajo a la izquierda:
   NEO empieza junto a la cámara y pos_y() crece hacia el norte, como en unos ejes. Se carga tras la simulación y antes que app.js. */
(function (root) {
  const isNode = typeof module !== 'undefined';
  const C = isNode ? require('./logic.js') : root.CodeFarm, P = isNode ? require('./progression.js') : root.Progression;
  const Daily = isNode ? require('./daily.js') : root.Daily, I18n = isNode ? require('./i18n.js') : root.I18n;
  const { missions, directions } = C;

  // --- Medidas: [ancho, alto]. Las que faltan usan la parcela entera. ---
  // ponytail: el alto nunca supera al ancho; si hiciera falta, la clase Farm tendría que crear las filas que faltan.
  const medidas = { hello: [1, 1], walk: [4, 1], loop: [6, 1], seeds: [5, 1], till: [5, 1], water: [6, 1], until: [5, 1], params: [6, 2], list: [6, 1], compost: [6, 1], champion: [6, 1], order: [6, 1], sort: [6, 1], master: [8, 4] };
  for (const m of missions) if (medidas[m.id]) [m.size, m.alto] = medidas[m.id];

  // --- Norte y sur ---
  const girar = codigo => codigo.replace(/\b(Norte|Sur)\b/g, d => d === 'Norte' ? 'Sur' : 'Norte');
  const norteEs = dz => { directions.Norte[1] = dz; directions.Sur[1] = -dz; };
  // La mano en la pared sirve igual en cualquier orientación: esos programas no cambian.
  for (const m of missions) if (m.id !== 'maze') for (const k of ['code', 'solution']) m[k] = girar(m[k]);
  for (const t of P.techs) t.example = girar(t.example);
  const { challenge } = Daily;
  Daily.challenge = day => {
    const reto = challenge(day);
    if (reto.template !== 'labyrinth') reto.solution = girar(reto.solution);
    if (reto.template === 'orchard') reto.alto = reto.target / reto.size;
    if (reto.template === 'cacti') reto.alto = 1;
    return reto;
  };

  C.Farm = class extends C.Farm {
    constructor(...datos) {
      // La clase base levanta los muros con el norte en la fila 0: se construye así y se les da la vuelta.
      norteEs(-1);
      try { super(...datos); } finally { norteEs(1); }
      this.alto = this.mission.alto || this.size;
      this.cells.length = this.soil.length = this.size * this.alto;
      if (this.walls) this.walls = this.walls.map(b => b & 10 | (b & 1) << 2 | (b & 4) >> 2);
    }
    beside(value) {
      const [dx, dz, bit] = this.direct(value);
      if (this.walls && this.walls[this.index()] & bit) return null;
      return [(this.x + dx + this.size) % this.size, (this.z + dz + this.alto) % this.alto];
    }
    ir_a(x, y) {
      if (Number.isInteger(y) && y >= this.alto && y < this.size) throw Error(I18n.t('error.coordinates', this.alto - 1));
      return super.ir_a(x, y);
    }
  };

  // --- Textos: donde se decía sur y bajar, ahora es norte y subir ---
  const parejas = {
    es: [['Sur', 'Norte'], ['sur', 'norte'], ['baja', 'sube'], ['Baja', 'Sube'], ['bajar', 'subir'], ['abajo', 'arriba']],
    en: [['South', 'North'], ['south', 'north'], ['down', 'up']],
    fr: [['South', 'North'], ['sud', 'nord'], ['descend', 'monte'], ['descends', 'monte'], ['Descends', 'Monte'], ['redescends', 'remonte'], ['redescendre', 'remonter']],
    pt: [['South', 'North'], ['sul', 'norte'], ['desce', 'sobe'], ['Desce', 'Sobe'], ['descer', 'subir'], ['abaixo', 'acima']]
  };
  const sitios = ['missions.meadow.steps.2', 'missions.meadow.hints.1', 'missions.function.steps.2', 'missions.function.hints.0', 'missions.params.steps.1', 'missions.params.hints.0', 'missions.corridor.steps.0', 'missions.corridor.steps.1', 'missions.corridor.c.0', 'missions.master.steps.1', 'missions.master.hints.0', 'missions.master.c.0', 'daily.path.steps.2', 'daily.columns.steps.2', 'daily.orchard.hints.1', 'tech.sensors.2'];
  for (const [idioma, pares] of Object.entries(parejas)) {
    const cambio = Object.fromEntries([...pares.map(([a, b]) => [b, a]), ...pares]);
    for (const sitio of sitios) {
      const ruta = sitio.split('.'), ultima = ruta.pop(), nodo = ruta.reduce((n, k) => n[k], root.Locales[idioma]);
      nodo[ultima] = nodo[ultima].replace(/[A-Za-zÀ-ÿ]+/g, p => Object.hasOwn(cambio, p) ? cambio[p] : p);
    }
  }
  if (isNode) module.exports = C;
})(typeof window !== 'undefined' ? window : globalThis);
