/* Economía de la investigación. Se carga entre progression.js y app.js.
   Las misiones pagan el camino principal y las estrellas, las mejoras. Con las 75 estrellas se ganan
   175 PI, justo lo que cuesta el árbol entero, y cosechar ya no da PI (para eso está la tienda). */
(function (root) {
  const P = typeof module !== 'undefined' ? require('./progression.js') : root.Progression;
  const { Research, rewards, byId, techs, missionNeeds } = P;
  Object.assign(rewards, { mission: 4, star: 1, harvestCap: 0 });
  const costes = {
    // Las piden las misiones, en este orden.
    loops: 6, planting: 6, tilling: 5, conditional: 5, irrigation: 4, sensors: 5, variables: 5, while: 5, math: 5, trees: 4, functions: 5, params: 5,
    elif: 4, soil: 4, lists: 6, pumpkin: 4, fertilizer: 4, measure: 5, gps: 5, cactus: 6, maze: 7,
    // Mejoras: ninguna misión las pide.
    paint: 4, speed: 5, diagnostics: 5, hats: 6, inventory: 8, radar: 10, turbo: 12, seeds: 20
  };
  for (const [id, coste] of Object.entries(costes)) byId[id].cost = coste;

  // mision: primera misión sin resolver; la interfaz la conecta con la partida.
  const Economia = root.Economia = { mision: () => 0, minimo: rewards.mission + rewards.star };
  // PI que hay que guardar para que nunca falten en una misión, aunque solo se gane lo mínimo. con: tecnología que se compraría antes.
  Research.prototype.reserva = function (con = null) {
    const futura = new Research({ owned: [...this.owned, ...(con ? [con] : [])] }), u = Economia.mision();
    let coste = 0, reserva = 0;
    for (let i = u; i < missionNeeds.length; i++) {
      for (const id of futura.pathTo(missionNeeds[i])) { coste += byId[id].cost; futura.owned.add(id); }
      reserva = Math.max(reserva, coste - Economia.minimo * (i - u));
    }
    return reserva;
  };
  // PI que faltan para comprarla sin quedarse corto después. Lo que pide la misión actual no espera a nada.
  Research.prototype.falta = function (id) {
    const urgente = this.pathTo(missionNeeds[Economia.mision()] || []).includes(id);
    return Math.max(0, byId[id].cost + (urgente ? 0 : this.reserva(id)) - this.points);
  };
  const { canBuy } = Research.prototype;
  Research.prototype.canBuy = function (id) { return canBuy.call(this, id) && !this.falta(id); };
  // Nunca se acumulan más PI de los que se pueden gastar.
  Research.prototype.add = function (n) {
    this.points = Math.min(this.points + n, techs.reduce((s, t) => s + (this.has(t.id) ? 0 : t.cost), 0));
  };
  // Partidas guardadas con los precios antiguos: ni sobra ni falta.
  Research.prototype.ajustar = function () { this.points = Math.max(this.points, this.reserva()); this.add(0); };
  if (typeof module !== 'undefined') module.exports = Economia;
})(typeof window !== 'undefined' ? window : globalThis);
