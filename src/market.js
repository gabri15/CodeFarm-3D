/* Tienda, banderas, racha del reto diario y aspecto de NEO. Textos en src/i18n/. */
(function (root) {
  const isNode = typeof module !== 'undefined';
  // Dibujo de cada cosecha en la despensa y en las banderas.
  const cropIcons = { hierba: '🌾', arbusto: '🌿', zanahoria: '🥕', maiz: '🌽', lechuga: '🥬', arbol: '🌳', calabaza: '🎃', girasol: '🌻', cactus: '🌵', tesoro: '💎' };
  // cost: lo que se paga de cada cosecha. group: 'farm' decora la granja y 'neo' viste al robot.
  const items = [
    { id: 'flowers', group: 'farm', icon: '🌷', cost: { hierba: 15 } },
    { id: 'hens', group: 'farm', icon: '🐔', cost: { hierba: 10, maiz: 12 } },
    { id: 'scarecrow', group: 'farm', icon: '👒', cost: { hierba: 20, zanahoria: 5 } },
    { id: 'well', group: 'farm', icon: '🪣', cost: { arbusto: 5, arbol: 9 } },
    { id: 'sheep', group: 'farm', icon: '🐑', cost: { hierba: 25, lechuga: 4 } },
    { id: 'hives', group: 'farm', icon: '🐝', cost: { arbol: 6, girasol: 2 } },
    { id: 'windmill', group: 'farm', icon: '🌬️', cost: { arbol: 15, maiz: 40 } },
    { id: 'statue', group: 'farm', icon: '🏆', cost: { calabaza: 27, cactus: 20 } },
    { id: 'scarf', group: 'neo', icon: '🧣', cost: { hierba: 12 } },
    { id: 'glasses', group: 'neo', icon: '🕶️', cost: { arbusto: 5, zanahoria: 8 } },
    { id: 'chick', group: 'neo', icon: '🐥', cost: { maiz: 20, zanahoria: 5 } }
  ];
  const itemById = Object.fromEntries(items.map(i => [i.id, i]));
  // Cantidad total recogida (aunque ya se haya gastado) que da cada bandera.
  const flags = { hierba: 20, arbusto: 5, zanahoria: 10, maiz: 25, lechuga: 5, arbol: 12, calabaza: 10, girasol: 3, cactus: 20, tesoro: 1 };
  // Banderas que se pueden elegir desde el principio.
  const freeFlags = ['classic', 'flames', 'pirate', 'duck'];
  // Largo de cada tela; el alto es siempre .43.
  const flagSpan = id => id === 'classic' ? .8 : freeFlags.includes(id) ? .95 : 1.7;
  const STREAK_GOAL = 7;

  // Sitio de cada adorno respecto al centro de la parcela: [este, norte].
  function spots(size) {
    const half = size / 2 + .35;
    return { flowers: [0, -half - .32], hens: [-half * .1, -half - 1.5], scarecrow: [-half - .8, .2], well: [-half - .1, -half - 1.6], sheep: [-half - 2.3, half * .4 + .5], hives: [half - .3, half + 1], windmill: [half + 1.3, half + 2.7], statue: [half + .1, -half - 1.1] };
  }

  // --- Fechas: el día cambia a medianoche en la hora del jugador ---
  const pad = n => String(n).padStart(2, '0');
  const dayKey = date => date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate());
  const isDay = v => typeof v === 'string' && /^\d{4}-\d\d-\d\d$/.test(v) && !Number.isNaN(Date.parse(v));
  const daysBetween = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

  class Yard {
    constructor(raw = {}, byType = {}) {
      const data = raw !== null && typeof raw === 'object' && !Array.isArray(raw) ? raw : {};
      const list = v => (Array.isArray(v) ? v : []).filter((id, i, all) => Object.hasOwn(itemById, id) && all.indexOf(id) === i);
      const amount = v => Number.isFinite(v) && v > 0 ? Math.floor(v) : 0;
      this.byType = byType;
      this.spent = Object.fromEntries(Object.keys(cropIcons).map(type => [type, Math.min(amount(data.spent?.[type]), byType[type] || 0)]).filter(([, n]) => n));
      this.items = list(data.items);
      this.placed = list(data.placed).filter(id => this.items.includes(id));
      this.last = Object.hasOwn(flags, data.last) ? data.last : '';
      // La VIP se guarda al conseguirla: no se pierde aunque se rompa la racha.
      this.vip = data.vip === true;
      this.flag = data.flag === 'auto' || freeFlags.includes(data.flag) || (data.flag === 'vip' && this.vip) || (Object.hasOwn(flags, data.flag) && this.hasFlag(data.flag)) ? data.flag : 'classic';
      this.won = isDay(data.won) ? data.won : '';
      this.streak = this.won ? amount(data.streak) : 0;
      this.best = Math.max(this.streak, amount(data.best));
      this.champion = this.best >= STREAK_GOAL;
      this.skin = this.champion && data.skin === true;
      // Reto elegido para un día: no cambia aunque se desbloqueen tecnologías.
      this.day = isDay(data.day) ? data.day : '';
      this.challenge = typeof data.challenge === 'string' ? data.challenge : '';
    }
    json() { const { spent, items, placed, last, flag, vip, won, streak, best, skin, day, challenge } = this; return { spent, items, placed, last, flag, vip, won, streak, best, skin, day, challenge }; }

    stock(type) { return (this.byType[type] || 0) - (this.spent[type] || 0); }
    has(id) { return this.items.includes(id); }
    missing(id) { return Object.entries(itemById[id].cost).filter(([type, n]) => this.stock(type) < n).map(([type, n]) => [type, n - this.stock(type)]); }
    canBuy(id) { return Object.hasOwn(itemById, id) && !this.has(id) && !this.missing(id).length; }
    buy(id) {
      if (!this.canBuy(id)) return false;
      for (const [type, n] of Object.entries(itemById[id].cost)) this.spent[type] = (this.spent[type] || 0) + n;
      this.items.push(id);
      this.placed.push(id);
      return true;
    }
    toggle(id) {
      if (!this.has(id)) return;
      this.placed = this.placed.includes(id) ? this.placed.filter(x => x !== id) : [...this.placed, id];
    }
    hasFlag(type) { return (this.byType[type] || 0) >= flags[type]; }
    // Bandera visible. En automático, la última cosecha cuya bandera ya se tiene.
    get shownFlag() { return this.flag !== 'auto' ? this.flag : this.last || 'classic'; }
    // Bandera VIP: todas las estrellas de la campaña y la semana perfecta.
    earnVip(stars, all) {
      if (this.vip || stars < all || !this.champion) return false;
      this.vip = true;
      this.flag = 'vip';
      return true;
    }
    harvested(type) { if (Object.hasOwn(flags, type) && this.hasFlag(type)) this.last = type; }

    // La racha sigue viva si se ganó hoy o ayer.
    streakOn(today) { const gap = this.won ? daysBetween(this.won, today) : Infinity; return gap <= 1 ? this.streak : 0; }
    // Anota la victoria de un día. Devuelve si cuenta y si estrena el aspecto de campeón.
    win(today) {
      if (this.won && daysBetween(this.won, today) <= 0) return { counted: false, unlocked: false };
      this.streak = this.streakOn(today) + 1;
      this.won = today;
      this.best = Math.max(this.best, this.streak);
      const unlocked = !this.champion && this.best >= STREAK_GOAL;
      if (unlocked) this.champion = this.skin = true;
      return { counted: true, unlocked };
    }
  }

  root.Market = { items, itemById, flags, freeFlags, flagSpan, cropIcons, spots, Yard, dayKey, STREAK_GOAL };
  if (isNode) module.exports = root.Market;
})(typeof window !== 'undefined' ? window : globalThis);
