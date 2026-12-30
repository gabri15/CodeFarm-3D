/* Vista isométrica dibujada con canvas 2D para navegadores sin WebGL. */
window.FallbackView = class {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    if (!this.ctx) { const fresh = canvas.cloneNode(); canvas.replaceWith(fresh); this.canvas = fresh; this.ctx = fresh.getContext('2d'); }
    this.camera = { alpha: -Math.PI / 2.5, radius: 15.7 };
    this.farm = null;
    this.paint = '#f4eedc';
    this.hat = 0;
    this.shown = new WeakMap();
    this.rx = this.rz = 0;
    this.last = performance.now();
    this.drag = null;
    const c = this.canvas;
    c.addEventListener('pointerdown', e => { this.drag = e.clientX; c.setPointerCapture(e.pointerId); });
    c.addEventListener('pointermove', e => { if (this.drag !== null) { this.camera.alpha += (e.clientX - this.drag) * .009; this.drag = e.clientX; } });
    for (const type of ['pointerup', 'pointercancel']) c.addEventListener(type, () => { this.drag = null; });
    c.addEventListener('wheel', e => { e.preventDefault(); this.zoom(e.deltaY * .012); }, { passive: false });
    const frame = () => { this.draw(); requestAnimationFrame(frame); };
    requestAnimationFrame(frame);
  }
  update(f) {
    // Al reiniciar la misma misión, las plantas aparecen ya crecidas en vez de rebrotar todas.
    if (this.farm && this.farm !== f && this.farm.mission === f.mission) for (const plant of f.cells) if (plant) this.shown.set(plant, plant.age / plant.max);
    this.farm = f;
    this.giants = f.cells.some(c => c?.type === 'calabaza') ? f.giants() : [];
  }
  setLook(look) {
    this.look = look;
    this.champion = look.finish === 'champion';
    this.paint = this.champion ? '#f3b62f' : look.finish === 'code' ? '#1f9d4d' : Skins.byId[look.paint].hex;
    // Esta vista solo sabe dibujar los cuatro primeros sombreros.
    this.hat = Math.max(0, ['straw', 'cap', 'crown', 'wizard'].indexOf(look.hat) + 1);
  }
  setFlag(id) { this.cloth = id; }
  setDecor(ids) { this.decor = ids; }
  setMood(name, seconds = 0) { this.moodName = name; this.moodUntil = seconds ? performance.now() + seconds * 1000 : Infinity; }
  headPoint() { return this.frame && this.farm ? this.point(this.rx, this.rz, 1.35) : null; }
  emoji([x, y], icon, size) {
    const c = this.ctx;
    c.font = size + 'px "Apple Color Emoji","Segoe UI Emoji","Noto Color Emoji",sans-serif';
    c.textAlign = 'center';
    c.textBaseline = 'alphabetic';
    c.fillStyle = '#26372b';
    c.fillText(icon, x, y);
  }
  celebrate() { this.party = performance.now(); }
  turn(angle) { this.camera.alpha += angle; }
  zoom(amount) { this.camera.radius = Math.min(23, Math.max(7, this.camera.radius + amount)); }
  // Ángulo horario del norte en pantalla, en radianes.
  get heading() { return this.camera.alpha + Math.PI / 4; }
  resetCamera() { this.camera.alpha = -Math.PI / 2.5; this.camera.radius = 15.7; }
  // Crecimiento mostrado (0 a 1): se acerca poco a poco al real.
  growth(plant, dt) {
    let g = this.shown.get(plant) ?? 0;
    g += (plant.age / plant.max - g) * Math.min(1, dt * 5);
    this.shown.set(plant, g);
    return g;
  }

  // --- Dibujo ---
  point(x, z, y = 0) {
    const { co, si, s, w, h } = this.frame;
    const c = (this.farm.size - 1) / 2;
    x -= c; z -= c;
    return [w * .5 + (x * co - z * si) * s, h * .54 + (x * si + z * co) * s * .54 - y * s * .92];
  }
  poly(points, color) {
    const c = this.ctx;
    c.fillStyle = color;
    c.beginPath();
    points.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p));
    c.closePath();
    c.fill();
  }
  quad(x, z, dx, dz, y, color) { this.poly([this.point(x, z, y), this.point(x + dx, z, y), this.point(x + dx, z + dz, y), this.point(x, z + dz, y)], color); }
  cube(x, z, y, dx, dz, dy, top, side1, side2) {
    const ring = level => [this.point(x, z, level), this.point(x + dx, z, level), this.point(x + dx, z + dz, level), this.point(x, z + dz, level)];
    const b = ring(y), t = ring(y + dy);
    const faces = [0, 1, 2, 3].sort((i, j) => (b[i][1] + b[(i + 1) % 4][1]) - (b[j][1] + b[(j + 1) % 4][1]));
    for (const i of faces.slice(2)) this.poly([b[i], b[(i + 1) % 4], t[(i + 1) % 4], t[i]], i % 2 ? side1 : side2);
    this.poly(t, top);
  }
  blob([x, y], rx, ry, color) { const c = this.ctx; c.fillStyle = color; c.beginPath(); c.ellipse(x, y, Math.max(0, rx), Math.max(0, ry), 0, 0, Math.PI * 2); c.fill(); }
  line(a, b, width, color) { const c = this.ctx; c.strokeStyle = color; c.lineWidth = width; c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); }
  plant(x, z, plant, dt) {
    const { s } = this.frame;
    const g = this.growth(plant, dt);
    const sway = Math.sin(performance.now() / 650 + x * 1.7 + z) * .03 * g;
    const at = (dx, y, k = 1) => this.point(x + dx + sway * k, z, .23 + y);
    const ripe = plant.age >= plant.max;
    const green = ['#558d42', '#70a54a'];
    if (plant.rotten) { this.blob(at(0, .1), s * .28, s * .15, '#6e5a48'); this.blob(at(.1, .17), s * .14, s * .09, '#57483c'); return; }
    switch (plant.type) {
      case 'hierba': {
        // Rastrojo recién cortado, brotes verdes y espigas doradas.
        const spots = [[-.3, -.25], [0, -.3], [.3, -.22], [-.16, -.02], [.17, .02], [-.32, .24], [0, .27], [.31, .25]];
        spots.forEach(([dx, dz], i) => {
          const foot = this.point(x + dx, z + dz, .21);
          const tip = (h, lean) => this.point(x + dx + sway * h * 3 + lean, z + dz, .21 + h);
          const lean = (i % 3 - 1) * .06;
          if (g < .5) this.line(foot, tip(.06, 0), Math.max(2, s * .045), '#dccb86');
          if (ripe) { const h = .48 + i % 3 * .06, top = tip(h, lean); this.line(foot, top, Math.max(1.5, s * .03), '#bfa142'); this.blob(top, s * .04, s * .09, '#f2cd5c'); }
          else if (g > .18) for (const side of [-.05, .05]) this.line(foot, tip((.08 + i % 3 * .03) + g * .24, lean + side), Math.max(1.5, s * .035), i % 2 ? '#5fa03a' : '#4c8b33');
        });
        break;
      }
      case 'arbusto': this.blob(at(0, .2 * g), s * .3 * g, s * .27 * g, green[0]); this.blob(at(-.12, .3 * g), s * .17 * g, s * .16 * g, green[1]); if (ripe) for (const i of [-1, 0, 1]) this.blob(at(i * .15, .22 + (i & 1) * .1), s * .05, s * .05, '#d9556b'); break;
      case 'arbol': this.line(at(0, 0, 0), at(0, .5 * g), s * .13, '#6b4426'); for (let k = 0; k < 3; k++) { const [cx, cy] = at(0, (.25 + k * .3) * g); const r = s * (.42 - k * .09) * g; this.poly([[cx, cy - r * 1.4], [cx + r, cy], [cx - r, cy]], green[k % 2]); } break;
      case 'girasol': { const r = s * (.1 + plant.size * .008) * g; this.line(at(0, 0, 0), at(0, .75 * g), s * .06, green[0]); const [cx, cy] = at(0, .8 * g); if (g > .6) for (let k = 0; k < plant.size; k++) { const a = k * Math.PI * 2 / plant.size; this.blob([cx + Math.cos(a) * r * 1.3, cy + Math.sin(a) * r * 1.3], r * .4, r * .4, '#f0bd3f'); } this.blob([cx, cy], r, r, '#6b4426'); break; }
      case 'cactus': { const h = (.22 + plant.size * .1) * g; this.line(at(0, .05, 0), at(0, h, .3), s * .24, '#4f9a63'); if (plant.size > 3) this.line(at(.12, h * .5, .2), at(.24, h * .8, .3), s * .1, '#66b277'); break; }
      case 'tesoro': this.cube(x - .27, z - .2, .23, .54, .4, .32, '#c98a3f', '#8a5426', '#a8682f'); this.blob(at(0, .3, 0), s * .07, s * .07, '#f0bd3f'); break;
      case 'calabaza': for (const i of [-1, 1]) this.blob(at(i * .2, .08), s * .15 * g, s * .08 * g, green[1]); if (g > .5) { this.blob(at(0, .16), s * .27 * g, s * .21 * g, '#e2701f'); this.blob(at(0, .16), s * .11 * g, s * .21 * g, '#ee8a3a'); this.line(at(0, .32), at(.04, .42), s * .05, '#35683d'); } break;
      case 'lechuga': this.blob(at(0, .07), s * .32 * g, s * .16 * g, green[0]); this.blob(at(0, .13), s * .23 * g, s * .15 * g, green[1]); if (g > .7) this.blob(at(0, .18), s * .12, s * .1, '#bfe07c'); break;
      default: for (const i of [-1, 0, 1]) {
        const top = (plant.type === 'maiz' ? .85 : .38) * g;
        this.line(at(i * .24, 0, 0), at(i * .24, top), Math.max(2, s * .05), green[0]);
        for (const side of [-1, 1]) this.line(at(i * .24, top * .5), at(i * .24 + side * .13 * g, top * .85), s * .06, green[1]);
        if (ripe) this.blob(at(i * .24, plant.type === 'maiz' ? .58 : .03), s * .07, s * (plant.type === 'maiz' ? .13 : .08), plant.type === 'maiz' ? '#f0c75b' : '#e98b45');
      }
    }
    if (plant.size && g > .85) {
      const c = this.ctx, [cx, cy] = at(0, plant.type === 'cactus' ? .5 + plant.size * .1 : 1.2);
      this.blob([cx, cy], s * .19, s * .19, '#1d3028');
      c.fillStyle = '#f5e9b8'; c.font = 'bold ' + Math.round(s * .23) + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle';
      c.fillText(plant.size, cx, cy);
    }
  }
  robot(dt) {
    const f = this.farm, { s } = this.frame;
    if (Math.abs(f.x - this.rx) + Math.abs(f.z - this.rz) > 1.8) { this.rx = f.x; this.rz = f.z; }
    else { this.rx += (f.x - this.rx) * Math.min(1, dt * 12); this.rz += (f.z - this.rz) * Math.min(1, dt * 12); }
    const x = this.rx, z = this.rz;
    return { x, z: z + .02, draw: () => {
      const since = (performance.now() - (this.party || -9999)) / 1000;
      const y = since < 1.3 ? Math.abs(Math.sin(since * 7)) * .35 : 0;
      this.flag(x + .2, z - .2, y);
      this.cube(x - .34, z - .29, .23 + y, .68, .58, .22, '#34564c', '#213b39', '#31534b');
      this.cube(x - .27, z - .23, .45 + y, .54, .46, .39, this.paint, ...(this.champion ? ['#b9801a', '#dca024'] : ['#b8c5ac', '#d4ddc4']));
      this.cube(x - .28, z - .24, .88 + y, .56, .48, .28, this.paint, ...(this.champion ? ['#b9801a', '#dca024'] : ['#a6bbad', '#d5dec7']));
      const [cx, cy] = this.point(x, z, 1 + y);
      const c = this.ctx;
      c.fillStyle = '#153a45'; c.fillRect(cx - s * .19, cy - s * .08, s * .38, s * .14);
      const asleep = this.moodName === 'sleep' && performance.now() < this.moodUntil, wears = id => this.look?.face === id || this.look?.neck === id;
      c.fillStyle = '#7ed6bc'; for (const e of [-.12, .06]) c.fillRect(cx + s * e, cy - s * (asleep ? .02 : .045), s * .06, s * (asleep ? .015 : .055));
      if (wears('glasses')) { c.fillStyle = '#11181c'; for (const e of [-.19, .02]) c.fillRect(cx + s * e, cy - s * .08, s * .17, s * .11); c.fillRect(cx - s * .05, cy - s * .06, s * .1, s * .025); }
      if (wears('scarf')) { const [bx, by] = this.point(x, z, .86 + y); c.fillStyle = '#c9483d'; c.fillRect(bx - s * .3, by - s * .05, s * .6, s * .1); c.fillRect(bx + s * .08, by, s * .12, s * .3); }
      if (this.champion) this.emoji(this.point(x, z, .5 + y), '⭐', s * .24);
      if (!this.hat) return;
      const color = ['#d9c46a', '#c9483d', '#f0bd3f', '#3f62a8'][this.hat - 1], [hx, hy] = this.point(x, z, 1.2 + y);
      if (this.hat !== 3) this.blob([hx, hy], s * .4, s * .16, color);
      this.poly(this.hat === 4 ? [[hx - s * .24, hy], [hx, hy - s * .65], [hx + s * .24, hy]] : this.hat === 3 ? [[hx - s * .25, hy], [hx - s * .28, hy - s * .3], [hx - s * .12, hy - s * .14], [hx, hy - s * .34], [hx + s * .12, hy - s * .14], [hx + s * .28, hy - s * .3], [hx + s * .25, hy]] : [[hx - s * .22, hy], [hx - s * .17, hy - s * .24], [hx + s * .17, hy - s * .24], [hx + s * .22, hy]], color);
    } };
  }
  // Prado y bosque alrededor de la parcela; las posiciones dependen solo del tamaño.
  scenery(n) {
    if (this.sceneryFor === n) return this.sceneryList;
    let seed = 41;
    const random = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const c = (n - 1) / 2, list = [];
    for (const [kind, count, from, to] of [['patch', 40, 0, n * 2.4], ['tuft', 130, .5, n * 1.7], ['pine', 70, 1.5, n * 2.2]]) for (let i = 0; i < count; i++) {
      const a = random() * Math.PI * 2, d = n * .72 + from + random() * to;
      list.push({ kind, x: c + Math.sin(a) * d, z: c + Math.cos(a) * d, size: .8 + random() * .7 });
    }
    this.sceneryFor = n;
    // Los pinos dejan sitio a los adornos de la tienda.
    const places = [...Object.values(Market.spots(n)), [n / 2 + 1.6, n * .15 - 2.1]];
    return this.sceneryList = list.filter(p => p.kind !== 'pine' || !places.some(([e, north]) => { const dx = p.x - c - e, dz = p.z - c + north; return Math.abs(dx) < 1.9 && dz > -1 && dz < 3.2; }));
  }
  pine(x, z, size) {
    const { s } = this.frame;
    this.blob(this.point(x + .12, z + .05), s * .42 * size, s * .2 * size, '#3f5f2f55');
    this.line(this.point(x, z), this.point(x, z, .4 * size), s * .12 * size, '#6b4c33');
    for (let k = 0; k < 4; k++) { const [cx, cy] = this.point(x, z, (.35 + k * .36) * size), w = s * (.55 - k * .11) * size; this.poly([[cx, cy - w * 1.35], [cx + w, cy], [cx, cy + w * .22], [cx - w, cy]], ['#33603c', '#3b6b40', '#477a47', '#558a4c'][k]); }
  }
  flag(x, z, y, id = this.cloth || 'classic') {
    const { s } = this.frame, foot = this.point(x, z, .8 + y), [px, py] = this.point(x, z, 1.95 + y), now = performance.now() / 260;
    this.line(foot, [px, py], Math.max(2, s * .04), '#b9c2c0');
    if (!this.logo) { this.logo = new Image(); this.logo.src = FLAG_IMAGE; }
    const image = id === 'esalab' ? this.logo : flagCanvas(id), wide = image.naturalWidth || image.width, tall = image.naturalHeight || image.height, width = s * Market.flagSpan(id) * .94, height = s * .4, steps = 24;
    // La tela se dibuja en franjas verticales, cada una un poco más arriba o abajo.
    if (image.complete !== false && wide) for (let k = 0; k < steps; k++) {
      const dy = Math.sin(now - k * .27) * s * .03 * Math.min(1, k / 8);
      this.ctx.drawImage(image, wide * k / steps, 0, wide / steps, tall, px + width * k / steps, py + s * .04 + dy, width / steps + .6, height);
    }
    this.blob([px, py], s * .05, s * .05, '#f5d276');
  }
  // Granero con la bandera de ESALAB en el tejado.
  barn(x, z) {
    this.flag(x, z, 1, 'esalab');
    this.cube(x - .85, z - .85, 0, 1.7, 1.7, 1.15, '#8e3a30', '#93402f', '#a5473a');
    const p = (dx, dz, y) => this.point(x + dx, z + dz, y), slopes = [-1, 1].map(k => ({ y: this.point(x + k, z)[1], shape: [p(k * 1, -1, 1.1), p(k * 1, 1, 1.1), p(0, 1, 1.85), p(0, -1, 1.85)] })), gables = [-1, 1].map(k => ({ y: this.point(x, z + k)[1], shape: [p(-.85, k * .85, 1.15), p(.85, k * .85, 1.15), p(0, k * .85, 1.8)] }));
    for (const g of gables) this.poly(g.shape, '#a5473a');
    slopes.sort((a, b) => a.y - b.y).forEach((side, k) => this.poly(side.shape, k ? '#5b4a44' : '#4a3b36'));
  }
  draw() {
    const f = this.farm, c = this.ctx;
    if (!f || !c) return;
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight, dpr = Math.min(devicePixelRatio || 1, 2), n = f.size;
    if (this.canvas.width !== Math.round(w * dpr) || this.canvas.height !== Math.round(h * dpr)) { this.canvas.width = Math.round(w * dpr); this.canvas.height = Math.round(h * dpr); }
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.lineCap = 'round';
    const bg = c.createLinearGradient(0, 0, 0, h);
    bg.addColorStop(0, '#9cb765'); bg.addColorStop(1, '#7da350');
    c.fillStyle = bg; c.fillRect(0, 0, w, h);
    const a = this.heading;
    this.frame = { w, h, co: Math.cos(a), si: Math.sin(a), s: Math.min(w / (n * 1.45 + 2.4), h / (n * .75 + 3.4)) * 15.7 / this.camera.radius };
    const dt = Math.min(.05, (performance.now() - this.last) / 1000);
    this.last = performance.now();
    const scenery = this.scenery(n);
    for (const { x, z, size, kind } of scenery) if (kind === 'patch') this.blob(this.point(x, z), this.frame.s * size, this.frame.s * size * .5, '#6d964722');
    else if (kind === 'tuft') for (const d of [-.07, 0, .07]) this.line(this.point(x, z), this.point(x + d * 1.6, z, .2 * size), 1.5, '#5f8a3e');
    this.cube(-.65, -.65, 0, n + .3, n + .3, .18, '#8a6848', '#5f4632', '#755639');
    f.cells.forEach((_, i) => {
      const x = i % n, z = Math.floor(i / n), odd = (x + z) % 2;
      const crop = f.cells[i], mown = crop?.type === 'hierba' && crop.age / crop.max < .5;
      const barro = f.mud?.[i] > 1 && (f.mud[i] > 6 ? '#4f3828' : f.mud[i] > 3 ? '#7b5c40' : '#a08560'), marca = f.marks?.[i];
      if (marca || barro) { this.quad(x - .47, z - .47, .94, .94, .2, marca ? ['', '#f4c552', '#7fcb5a', '#e0604f', '#5a9be0'][marca] : barro); return; }
      if (!f.soil[i]) { this.quad(x - .47, z - .47, .94, .94, .2, mown ? (odd ? '#b9b377' : '#c4bd82') : odd ? '#7fae55' : '#8aba5e'); return; }
      this.quad(x - .47, z - .47, .94, .94, .2, odd ? '#b18b5d' : '#a17a51');
      for (let k = -1; k <= 1; k++) this.quad(x - .36, z + k * .23, .72, .035, .21, '#8e6847');
    });
    const items = [this.robot(dt)];
    for (const { x, z, size, kind } of scenery) if (kind === 'pine') items.push({ x, z, draw: () => this.pine(x, z, size) });
    const bx = n + .8, bz = n * .35 + 1.6;
    items.push({ x: bx, z: bz, draw: () => this.barn(bx, bz) });
    // Adornos de la tienda: aquí se dibujan como figuras planas.
    const middle = (n - 1) / 2, places = Market.spots(n);
    for (const id of [...this.decor || [], this.look?.pet]) {
      if (id === 'chick') { this.px = (this.px ?? this.rx) + (this.rx - .55 - (this.px ?? this.rx)) * Math.min(1, dt * 6); this.pz = (this.pz ?? this.rz) + (this.rz + .3 - (this.pz ?? this.rz)) * Math.min(1, dt * 6); const x = this.px, z = this.pz; items.push({ x, z, draw: () => this.emoji(this.point(x, z, .2), '🐥', this.frame.s * .4) }); }
      if (!places[id]) continue;
      const { icon } = Market.itemById[id], big = { windmill: 1.5, statue: 1.1, flowers: .42, hens: .6, hives: .55 }[id] || .9;
      const many = { flowers: Array.from({ length: n }, (_, k) => [k - middle, 0]), hens: [[0, 0], [.8, .3], [-.7, -.3]], sheep: [[0, 0], [-1, 1]], hives: [[0, 0], [.9, .2]] }[id] || [[0, 0]];
      for (const [dx, dz] of many) { const x = middle + places[id][0] + dx, z = middle - places[id][1] - dz; items.push({ x, z, draw: () => { const p = this.point(x, z), size = this.frame.s * big; this.blob(p, size * .4, size * .16, '#3f5f2f55'); this.emoji(p, icon, size); } }); }
    }
    const covered = new Set();
    for (const g of this.giants || []) {
      for (let k = 0; k < g.n * g.n; k++) covered.add(f.index(g.x + k % g.n, g.z + Math.floor(k / g.n)));
      const x = g.x + (g.n - 1) / 2, z = g.z + (g.n - 1) / 2;
      items.push({ x, z, draw: () => { const p = this.point(x, z, g.n * .3), r = this.frame.s * g.n * .48; this.blob(p, r, r * .75, '#e2701f'); this.blob(p, r * .6, r * .75, '#ee8a3a'); this.blob(p, r * .2, r * .75, '#e2701f'); this.line([p[0], p[1] - r * .7], [p[0] + r * .1, p[1] - r * .95], r * .14, '#35683d'); } });
    }
    f.cells.forEach((plant, i) => { if (plant && !covered.has(i)) { const x = i % n, z = Math.floor(i / n); items.push({ x, z, draw: () => this.plant(x, z, plant, dt) }); } });
    const hedge = (x, z, dx, dz) => items.push({ x: x + dx / 2, z: z + dz / 2, draw: () => this.cube(x, z, .2, dx, dz, .4, '#6b9c55', '#3f6834', '#4c7a3e') });
    f.walls?.forEach((bits, i) => {
      const x = i % n, z = Math.floor(i / n);
      if (bits & 1) hedge(x - .56, z - .56, 1.12, .12);
      if (bits & 8) hedge(x - .56, z - .56, .12, 1.12);
      if (bits & 4 && z === n - 1) hedge(x - .56, z + .44, 1.12, .12);
      if (bits & 2 && x === n - 1) hedge(x + .44, z - .56, .12, 1.12);
    });
    items.sort((p, q) => this.point(p.x, p.z)[1] - this.point(q.x, q.z)[1]).forEach(i => i.draw());
  }
};
