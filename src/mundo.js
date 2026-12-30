/* Nueva escena sobre la actual: misma granja facetada, con un solo lenguaje de formas,
   luz con rebote y la parcela como protagonista. Se carga entre world.js y app.js. */
(function () {
const B = window.BABYLON, Base = window.FarmView;
const CENTER = 3.5, GROUND = .07, TAU = Math.PI * 2;
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));

// Paleta del mundo. Tres verdes para todo lo que crece y un acento por cultivo.
const P = {
  verde1: '#4F8040', verde2: '#6E9F4B', verde3: '#93BE5E',
  tierra1: '#8C735B', tierra2: '#846B53', tierraMojada: '#5F4A3A', surco: '#7A634D',
  cesped1: '#87A269', cesped2: '#7F9A61', siega1: '#B5B36F', siega2: '#ABA966',
  madera: '#8C6640', maderaOscura: '#6B4B30',
  crema: '#F1E7CE', cremaSombra: '#D9CBAA', metal: '#2A4640', turquesa: '#6FCBB2', visor: '#14303A',
  maiz: '#F2C14E', zanahoria: '#EC8A3E', calabaza: '#E07F2F', calabaza2: '#C96A24', baya: '#D9596B', cactus1: '#4E9468', cactus2: '#69AD7E', semilla: '#EADFA2', pipa: '#6B4A2F'
};

window.FarmView = class extends Base {
  constructor(canvas) {
    super(canvas);
    const s = this.scene, [cielo, sol] = s.lights;
    // La misma luz que el visor: sol con sombra nítida y rebote del suelo. Antes todo el suelo se daba sombra a sí mismo y no había contraste.
    this.shadow.mapSize = 2048;
    CargarModelo.luz(s, cielo, sol, this.shadow);
    // El fondo se aclara antes: queda detrás de la parcela.
    s.fogStart = 15; s.fogEnd = 62;
    this.camera.upperRadiusLimit = 90;
    this.camera.upperBetaLimit = 1.25; this.camera.lowerBetaLimit = .01;
    // El prado, más apagado que la parcela: lo vivo es lo que se cultiva.
    const tono = this.ground.getVerticesData('color');
    for (let i = 0; i < tono.length; i += 4) { const g = tono[i] * .3 + tono[i + 1] * .59 + tono[i + 2] * .11; for (let k = 0; k < 3; k++) tono[i + k] = (tono[i + k] * .72 + g * .28) * .8; }
    this.ground.updateVerticesData('color', tono);
  }

  // El estanque: juncos en matas, piedras en la orilla y agua más oscura en el centro.
  buildLandscape() {
    super.buildLandscape();
    const s = this.scene, cx = CENTER - 8.2, cz = CENTER + 6.4;
    for (const m of s.meshes.filter(m => m.name === 'reed')) m.dispose();
    const hondo = B.MeshBuilder.CreateDisc('hondo', { radius: 1.75, tessellation: 11 }, s);
    hondo.rotation.x = Math.PI / 2; hondo.scaling.y = .74; hondo.position.set(cx + .15, GROUND + .03, cz + .1);
    hondo.material = Object.assign(new B.StandardMaterial('hondo', s), { diffuseColor: B.Color3.FromHexString('#285C72'), specularColor: B.Color3.Black() });
    const orilla = (nombre, a, r, talla) => { const m = this.plantilla(nombre).createInstance(nombre); m.position.set(cx + Math.sin(a) * r, GROUND - .02, cz + Math.cos(a) * r * .77); m.rotation.y = a * 3; m.scaling.setAll(talla); m.freezeWorldMatrix(); };
    if (MODELOS.junco) for (const [a, r, t] of [[2.1, 2.45, 1.1], [2.35, 2.6, .85], [2.75, 2.5, 1.2], [3.9, 2.5, 1], [4.15, 2.6, .8], [5.3, 2.5, 1.15], [.4, 2.55, .9]]) orilla('junco', a, r, t);
    if (MODELOS.roca_2) for (const [a, r, t] of [[3.3, 2.75, .7], [3.5, 2.85, .45], [4.7, 2.75, .85], [1.2, 2.75, .65], [1.35, 2.9, .4]]) orilla('roca_2', a, r, t);
  }

  // --- Modelos de Blender (modelos_datos.js) ---
  // tinte: fn(nombreDeColor) -> color [r, g, b] o null para dejar fuera esa cara.
  pieza(nombre, tinte = null, material = this.mats.modelos) { return CargarModelo.malla(nombre, MODELOS[nombre], PALETA_MODELOS, this.scene, material, tinte); }
  plantilla(nombre) {
    // El cactus que aún crece va sin flor: la flor dice que ya se puede recoger.
    if (nombre.endsWith('_verde') && !this.models[nombre]) { const m = this.models[nombre] = this.pieza(nombre.slice(0, -6), c => c.startsWith('flor') ? null : CargarModelo.rgb(PALETA_MODELOS[c])); m.isVisible = false; m.receiveShadows = true; }
    if (!this.models[nombre]) { const m = this.models[nombre] = this.pieza(nombre); m.isVisible = false; m.receiveShadows = true; }
    return this.models[nombre];
  }
  // El decorado del bosque se reparte dentro de la clase base: aquí solo se cambia el modelo que usa.
  merged(nombre, partes) {
    const nuevo = { pine: 'pino', oak: 'roble', shrub: 'mata', rock: 'roca_1', tuft: 'mechon', flower: 'flor', poppy: 'amapola', grassCut: 'hierba_1', grassGrow: 'hierba_2', grassRipe: 'hierba_3',
      hen: 'gallina', chick: 'pollito', sheep: 'oveja', scarecrow: 'espantapajaros', well: 'pozo', hive: 'colmena', bee: 'abeja', mill: 'molino', sails: 'aspas', statue: 'estatua' }[nombre];
    if (!nuevo || !MODELOS[nuevo]) return super.merged(nombre, partes);
    for (const [m] of partes) m.dispose();
    const m = this.pieza(nuevo); m.isVisible = false; m.name = nombre;
    return m;
  }
  // Junto a la parcela no hay matojos ni flores que distraigan.
  place(nombre, x, z, talla, giro, land = null) {
    const m = super.place(nombre, x, z, talla, giro, land);
    if (['tuft', 'flower', 'poppy'].includes(nombre) && Math.hypot(x - CENTER, z - CENTER) < 9.5) m.setEnabled(false);
    return m;
  }
  // Una copia de un modelo, colgada de un nodo.
  copia(nombre, padre, x = 0, y = 0, z = 0, giro = 0, sombra = true) {
    const m = this.plantilla(nombre).createInstance(nombre);
    m.parent = padre; m.position.set(x, y, z); m.rotation.y = giro;
    if (sombra) this.shadow.addShadowCaster(m);
    return m;
  }

  // --- Formas ---
  // Bloque con las aristas matadas: la pieza básica de NEO, los bancales y la madera.
  bisel(w, h, d, b = .04) {
    const punto = (e, sx, sy, sz) => [sx * (w / 2 - (e === 0 ? 0 : b)), sy * (h / 2 - (e === 1 ? 0 : b)), sz * (d / 2 - (e === 2 ? 0 : b))];
    const caras = [], U = [-1, 1];
    for (const s of U) {
      caras.push([[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, c]) => punto(0, s, a, c)));
      caras.push([[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, c]) => punto(1, a, s, c)));
      caras.push([[1, 1], [1, -1], [-1, -1], [-1, 1]].map(([a, c]) => punto(2, a, c, s)));
    }
    for (const a of U) for (const c of U) {
      caras.push([punto(0, a, c, 1), punto(0, a, c, -1), punto(1, a, c, -1), punto(1, a, c, 1)]);
      caras.push([punto(0, a, 1, c), punto(0, a, -1, c), punto(2, a, -1, c), punto(2, a, 1, c)]);
      caras.push([punto(1, 1, a, c), punto(1, -1, a, c), punto(2, -1, a, c), punto(2, 1, a, c)]);
      for (const e of U) caras.push([punto(0, a, c, e), punto(1, a, c, e), punto(2, a, c, e)]);
    }
    const positions = [], indices = [], uvs = [];
    for (const cara of caras) {
      const n = positions.length / 3;
      cara.forEach((p, i) => { positions.push(...p); uvs.push(...[[0, 0], [1, 0], [1, 1], [0, 1]][i]); });
      const [p, q, r] = cara, u = p.map((v, i) => v - q[i]), v = r.map((x, i) => x - q[i]);
      const normal = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      const fuera = normal[0] * (p[0] + r[0]) + normal[1] * (p[1] + r[1]) + normal[2] * (p[2] + r[2]) > 0;
      for (let i = 1; i < cara.length - 1; i++) indices.push(n, n + (fuera ? i : i + 1), n + (fuera ? i + 1 : i));
    }
    const normals = [], data = new B.VertexData(), mesh = new B.Mesh('bisel', this.scene);
    B.VertexData.ComputeNormals(positions, indices, normals);
    Object.assign(data, { positions, indices, normals, uvs });
    data.applyToMesh(mesh, true);
    return mesh;
  }
  bloque(w, h, d, x, y, z, mat, parent, { b = .04, sombra = true } = {}) { return this.mesh(this.bisel(w, h, d, b), x, y, z, mat, parent, sombra); }

  buildTextures() {
    super.buildTextures();
    const pinta = (nombre, hex) => { (this.mats[nombre] ||= Object.assign(new B.StandardMaterial(nombre, this.scene), { specularColor: B.Color3.Black() })).diffuseColor = B.Color3.FromHexString(hex); };
    for (const [nombre, hex] of Object.entries({ soil: P.tierra1, soil2: P.tierra2, wet: P.tierraMojada, furrow: P.surco, lawn: P.cesped1, lawn2: P.cesped2, mown: P.siega1, mown2: P.siega2, wood: P.madera, tabla: P.maderaOscura, bancal: '#54402F', botmetal: P.metal, botteal: P.turquesa, glass: P.visor, junta: P.cremaSombra })) pinta(nombre, hex);
    for (const [nombre, hex] of Object.entries({ barro1: '#A08560', barro2: '#7B5C40', barro3: '#4F3828', marca1: '#F4C552', marca2: '#7FCB5A', marca3: '#E0604F', marca4: '#5A9BE0' })) pinta(nombre, hex);
    for (const n of [1, 2, 3, 4]) Object.assign(this.mats['marca' + n], { alpha: .8, emissiveColor: this.mats['marca' + n].diffuseColor.scale(.35), zOffset: -1 });
    // Fuera el grano de ruido: el resto del mundo es liso y facetado.
    for (const m of ['soil', 'soil2', 'wet', 'rich', 'lawn', 'lawn2', 'mown', 'mown2', 'earth']) this.mats[m].diffuseTexture = null;
    this.mats.modelos = CargarModelo.material(this.scene);
    pinta('ojos', '#BFF7E6');
    this.mats.ojos.emissiveColor = B.Color3.FromHexString('#5FD9BC');
  }

  // --- NEO: piezas de Blender montadas sobre los mismos nudos que anima la clase base ---
  buildRobot() {
    const s = this.scene, r = this.robot = new B.TransformNode('NEO', s), M = this.montaje = MODELOS.neo_montaje;
    // La chapa, el metal y el turquesa van con su material: la pintura y el traje de campeón los cambian en marcha.
    const claro = n => { const [a, b, c] = CargarModelo.rgb(PALETA_MODELOS[n]); return a * .3 + b * .59 + c * .11; };
    const grupos = [['neo', 'pintura', /^pintura/], ['botmetal', 'metal2', /^(metal|goma)/], ['botteal', 'turquesa2', /^turquesa/]];
    const chapa = (nombre, padre) => {
      const usa = MODELOS[nombre].c;
      const pon = (m) => { m.parent = padre; m.receiveShadows = true; this.shadow.addShadowCaster(m); return m; };
      for (const [mat, base, cual] of grupos) if (usa.some(c => cual.test(c))) pon(this.pieza(nombre, c => cual.test(c) ? [0, 0, 0].fill(claro(c) / claro(base)) : null, this.mats[mat]));
      if (usa.some(c => !grupos.some(g => g[2].test(c)))) pon(this.pieza(nombre, c => grupos.some(g => g[2].test(c)) ? null : CargarModelo.rgb(PALETA_MODELOS[c])));
    };
    for (const m of ['neo', 'botmetal', 'botteal']) { this.mats[m].backFaceCulling = false; this.mats[m].twoSidedLighting = true; }
    const nudo = (nombre, clave, padre) => { const n = new B.TransformNode(nombre, s); n.parent = padre; n.position.set(...(M[clave] || [0, 0, 0])); return n; };
    chapa('neo_base', r);
    const torso = this.torso = nudo('torso', 'torso', r), head = this.head = nudo('head', 'cabeza', torso);
    chapa('neo_torso', torso);
    chapa('neo_cabeza', head);
    this.eyes = M.ojos.map(p => { const e = this.pieza('neo_ojo', null, this.mats.ojos); e.parent = head; e.position.set(...p); return e; });
    this.arms = ['brazo_i', 'brazo_d'].map(k => { const a = nudo('arm', k, torso); chapa('neo_' + k, a); return a; });
    const mast = this.mast = nudo('mast', 'mastil', torso);
    chapa('neo_mastil', mast);
    this.signal = this.mesh(B.MeshBuilder.CreateIcoSphere('signal', { radius: .055, subdivisions: 1 }, s), 0, 1.1, 0, 'yellow', mast);
    this.flag = this.buildFlag(mast, 1.03, 'classic');
    this.buildHats();
    this.buildExtras();
    this.target = new B.Vector3(0, .29, 0);
    Object.assign(this, { party: 0, targetAngle: -Math.PI / 2, acting: 0, travel: null, time: 0 });
  }
  buildHats() {
    if (!MODELOS.gorro_1) { super.buildHats(); return; }
    this.hats = [1, 2, 3, 4].map(k => { const g = new B.TransformNode('hat', this.scene); g.parent = this.head; g.position.y = this.montaje.tapa ?? .24; const m = this.pieza('gorro_' + k); m.parent = g; m.receiveShadows = true; this.shadow.addShadowCaster(m); g.setEnabled(false); return g; });
  }

  buildExtras() {
    super.buildExtras();
    for (const [clave, modelo] of [['scarf', 'bufanda'], ['glasses', 'gafas']]) {
      if (!MODELOS[modelo]) continue;
      for (const m of this.wear[clave].getChildMeshes()) m.dispose();
      this.pieza(modelo).parent = this.wear[clave];
    }
  }

  // La bandera de NEO cuelga hacia atrás y solo se abre hacia los lados: nunca le cruza la cabeza.
  // Dentro de ese margen busca la derecha de la cámara, y si se ve del revés se le da la vuelta al dibujo para que se lea.
  waveFlag(flag, strength, turned) {
    super.waveFlag(flag, strength, turned);
    if (flag !== this.flag) return;
    const ATRAS = -Math.PI / 2, TOPE = 1.15, vuelta = a => Math.atan2(Math.sin(a), Math.cos(a)), alfa = this.camera.alpha;
    const quiere = clamp(vuelta(flag.rotation.y - ATRAS), -TOPE, TOPE);
    flag.abre ??= 0;
    flag.abre += (quiere - flag.abre) * Math.min(1, (this.pasoDt || 0) * 5);
    flag.rotation.y = ATRAS + flag.abre;
    const giro = flag.rotation.y + turned, reves = -Math.sin(alfa) * Math.cos(giro) - Math.cos(alfa) * Math.sin(giro) < 0;
    if (flag.reves === reves) return;
    flag.reves = reves;
    const uvs = [];
    for (let k = 0; k <= this.flagSteps; k++) { const u = reves ? 1 - k / this.flagSteps : k / this.flagSteps; uvs.push(u, 1, u, 0); }
    flag.updateVerticesData('uv', uvs);
  }

  // La parcela puede ser más ancha que alta, y la fila 0 es la del sur: la más cercana a la cámara.
  at(x, z, y = .27) { return new B.Vector3(CENTER + x - (this.size - 1) / 2, y, CENTER + z - (this.alto - 1) / 2); }
  update(f, event = null) {
    const alto = f.alto || f.size;
    if (alto !== this.alto) { this.alto = alto; this.size = 0; } // obliga a la clase base a rehacer el terreno
    super.update(f, event);
    this.dibujaMarcas(f);
    if (event?.type === 'bump') this.bump.z *= -1;
  }
  setSize(f) {
    this.alto = f.alto || f.size;
    super.setSize(f);
    // Barro: cuanto más cuesta entrar, más oscuro, con el número pintado en la casilla.
    f.mission.mud?.forEach((coste, i) => {
      const x = i % f.size, z = Math.floor(i / f.size), p = this.at(x, z), c = this.cells[i];
      if (coste > 1) c.lawn = 'barro' + (coste > 6 ? 3 : coste > 3 ? 2 : 1);
      this.rotulo(coste, p.x - .25, .285, p.z + .22, .46, this.land);
    });
  }
  // Marcas de marcar(): una lámina de color sobre la casilla.
  dibujaMarcas(f) {
    this.cells.forEach((c, i) => {
      const color = f.marks[i];
      if ((c.marca || 0) === color) return;
      c.marca = color;
      if (!color) { c.lamina?.setEnabled(false); return; }
      if (!c.lamina) { c.lamina = B.MeshBuilder.CreatePlane('lamina', { size: .86 }, this.scene); c.lamina.rotation.x = Math.PI / 2; c.lamina.position.copyFrom(c.base.position); c.lamina.position.y = .278; c.lamina.parent = this.land; c.lamina.isPickable = false; }
      c.lamina.material = this.mats['marca' + color];
      c.lamina.setEnabled(true);
    });
  }

  // --- Terreno: bancales biselados, marco bajo y coordenadas pintadas ---
  buildLand() {
    const s = this.scene, n = this.size, m = this.alto, land = this.land = new B.TransformNode('land', s);
    const mx = n / 2 + .3, mz = m / 2 + .3;
    this.bloque(n + .3, .24, m + .3, CENTER, .1, CENTER, 'bancal', land, { b: .04 });
    this.cells = [];
    for (let z = 0; z < m; z++) for (let x = 0; x < n; x++) {
      const p = this.at(x, z), impar = (x + z) % 2;
      const base = this.bloque(.95, .16, .95, p.x, .19, p.z, 'lawn', land, { b: .035, sombra: false });
      const rows = [-1, 0, 1].map(k => this.bloque(.76, .05, .1, p.x, .275, p.z + k * .26, 'furrow', land, { b: .022, sombra: false }));
      this.cells.push({ base, rows, soil: impar ? 'soil' : 'soil2', lawn: impar ? 'lawn' : 'lawn2', tilled: false, crop: null, plant: null, wet: 0 });
    }
    if (this.walls) this.buildWalls(land);
    for (const l of [-1, 1]) {
      this.bloque(mx * 2 + .34, .2, .34, CENTER, .17, CENTER + l * mz, 'wood', land, { b: .035 });
      this.bloque(.34, .2, mz * 2 - .34, CENTER + l * mx, .17, CENTER, 'wood', land, { b: .035 });
      for (const k of [-mz, mz]) MODELOS.poste ? this.copia('poste', land, CENTER + l * mx, .05, CENTER + k) : this.bloque(.42, .32, .42, CENTER + l * mx, .2, CENTER + k, 'tabla', land, { b: .05 });
    }
    // Las coordenadas de pos_x() y pos_y(), y los nombres de las direcciones que usa mover(). En una sola casilla no hacen falta.
    if (n > 1) {
      for (let k = 0; k < n; k++) this.rotulo(k, this.at(k, 0).x, .275, CENTER - mz, .32, land);
      if (m > 1) for (let k = 0; k < m; k++) this.rotulo(k, CENTER - mx, .275, this.at(0, k).z, .32, land);
      const [norte, este] = typeof ui === 'function' ? ui('compass').split(',') : ['N', 'E'];
      this.rotulo(norte, CENTER, .275, CENTER + mz, .32, land);
      this.rotulo(este, CENTER + mx, .275, CENTER, .32, land);
    }
    // El granero va detrás, sin camino: acompaña, no compite.
    this.buildBarn(land, CENTER + mx - .7, CENTER + mz + 3);
    for (const [nombre, x, z, t] of [['pine', -mx - 1.9, mz + 1.5, 1.2], ['oak', -mx - 2.6, -.4, .95], ['oak', -1.3, mz + 2.4, 1.05], ['pine', mx + 2.4, mz + 1.8, 1.3], ['shrub', -mx - 1.1, mz + .5, .8], ['rock', mx + 1.3, -mz - .4, .7]]) this.place(nombre, CENTER + x, CENTER + z, t, x * 3 + z, land);
  }
  buildBarn(land, x, z) {
    if (!MODELOS.granero) { super.buildBarn(land, x, z); land.getChildMeshes().find(m => m.name === 'path')?.dispose(); return; }
    const barn = new B.TransformNode('barn', this.scene);
    barn.parent = land;
    barn.position.set(x, GROUND, z);
    this.copia('granero', barn);
    this.copia('silo', barn, 1.62, 0, .35);
    this.cylinder('flagpole', .07, .04, 1.1, 0, 2.4, -.75, 'silo', 8, barn);
    this.barnFlag = this.buildFlag(barn, 2.88, 'esalab');
    this.barnFlag.position.z = -.75;
  }
  buildWalls(land) {
    if (!MODELOS.seto) { super.buildWalls(land); return; }
    const n = this.size;
    this.walls.forEach((bits, i) => {
      const x = i % n, z = Math.floor(i / n), p = this.at(x, z), pon = (dx, dz, giro) => this.copia('seto', land, p.x + dx, .26, p.z + dz, giro);
      if (bits & 1) pon(0, .5, 0);
      if (bits & 8) pon(-.5, 0, Math.PI / 2);
      if (bits & 4 && !z) pon(0, -.5, Math.PI);
      if (bits & 2 && x === n - 1) pon(.5, 0, -Math.PI / 2);
    });
  }
  rotulo(texto, x, y, z, lado, parent, placa = false) {
    const clave = 'rotulo' + texto + placa;
    this.rotulos ||= {};
    if (!this.rotulos[clave]) {
      const t = new B.DynamicTexture(clave, 128, this.scene, true);
      if (placa) { const c = t.getContext(); c.fillStyle = '#F3EDDC'; c.beginPath(); c.roundRect(4, 14, 120, 100, 22); c.fill(); }
      t.drawText(String(texto), null, placa ? 92 : 98, 'bold ' + (placa ? 80 : 104) + 'px "Atkinson Hyperlegible Next", sans-serif', placa ? '#22352A' : '#FFF6DE', null, true);
      t.hasAlpha = true;
      t.anisotropicFilteringLevel = 8;
      const m = this.rotulos[clave] = new B.StandardMaterial(clave, this.scene);
      Object.assign(m, { diffuseTexture: t, emissiveColor: new B.Color3(.45, .43, .36), specularColor: B.Color3.Black(), useAlphaFromDiffuseTexture: true, zOffset: -2 });
    }
    const p = B.MeshBuilder.CreatePlane('rotulo', { size: lado }, this.scene);
    p.rotation.x = Math.PI / 2;
    p.position.set(x, y, z);
    p.material = this.rotulos[clave];
    p.parent = parent;
    return p;
  }

  // --- Cultivos: tres modelos por planta, uno por fase ---
  makePlant(x, z, cell) {
    const root = new B.TransformNode('plant', this.scene), { type, size } = cell;
    root.position.copyFrom(this.at(x, z));
    const plant = { root, home: root.position.clone(), rotten: cell.rotten, parts: [], growth: 0, target: 0, pulse: 0, phase: x * 1.7 + z * 2.3, type, ripe: false, cell };
    // Girasoles, cactus y el cofre miran a la cámara; lo demás gira para que no salgan copias idénticas.
    const giro = ['girasol', 'cactus', 'tesoro'].includes(type) ? 0 : [0, .5, -.45, .9, -.8, .25][(x * 5 + z * 3) % 6];
    const add = (modelo, from, to, gone = null, tall = false) => {
      // Las plantas altas nacen un poco más cerca de la cámara: así su copa cae dentro de su casilla y no en la de detrás.
      const mesh = this.copia(modelo, root, 0, 0, -({ arbol: .3, maiz: .15, girasol: .2, cactus: .1, zanahoria: .12 }[type] || 0) * (/_[12]$/.test(modelo) ? .5 : 1), giro);
      mesh.setEnabled(false);
      plant.parts.push({ mesh, size: [1, 1, 1], from, to, gone, tall });
    };
    if (type === 'tesoro') add('cofre', 0, .2);
    else if (cell.rotten) add('podrida', 0, .1);
    else if (type === 'hierba') { add('hierba_1', 0, .05, .62); add('hierba_2', .16, .86, .99, true); add('hierba_3', .86, 1, null, true); }
    else {
      const madura = { girasol: 'girasol_' + size, cactus: 'cactus_m' + size }[type] || type + '_3';
      // El cactus no tiene fase intermedia: crece el que toca por tamaño.
      if (type === 'cactus') { add('cactus_1', 0, .12, .5); add(madura + '_verde', .34, .9, .99); add(madura, .94, 1); }
      else { add(type + '_1', 0, .12, .46); add(type + '_2', .34, .62, .97); add(madura, .86, 1); }
    }
    if (size) this.addLabel(plant, size);
    return plant;
  }
  makeGiant(g) {
    const plant = super.makeGiant(g);
    if (MODELOS.calabaza_gigante) {
      for (const p of plant.parts) { this.shadow.removeShadowCaster(p.mesh); p.mesh.dispose(); }
      const mesh = this.copia('calabaza_gigante', plant.root);
      plant.parts = [{ mesh, size: [1, 1, 1], from: 0, to: 1, gone: null, tall: false }];
    }
    return plant;
  }
  // La medida va en una estaca delante de la planta: no tapa a las demás.
  addLabel(plant, valor) {
    const mesh = plant.label = this.rotulo(valor, .34, .19, -.36, .4, plant.root, true);
    mesh.rotation.x = 0;
    mesh.billboardMode = B.Mesh.BILLBOARDMODE_ALL; // como una estaca de huerto: siempre legible
    mesh.setEnabled(false);
  }
  growPlant(plant, dt) {
    super.growPlant(plant, dt);
    if (plant.type === 'tesoro' || plant.scale) return;
    // El cultivo se agacha bajo NEO en vez de atravesarlo.
    const p = plant.root.position, r = this.robot.position, k = clamp((Math.hypot(p.x - r.x, p.z - r.z) - .18) / .55);
    const e = .16 + .84 * k * k * (3 - 2 * k);
    // Lo alto se queda bajo para no invadir la casilla de detrás. [ancho, alto]
    const [an, al] = this.talla?.[plant.type] || { arbol: [.78, .54], zanahoria: [.88, .7], maiz: [.88, .6], girasol: [.88, .7], cactus: [.86, .68], hierba: [.92, .72], arbusto: [.84, .84] }[plant.type] || [.88, .88];
    plant.root.scaling.x *= an; plant.root.scaling.z *= an; plant.root.scaling.y *= al * e;
    if (e < 1) { plant.root.scaling.x *= .82 + .18 * e; plant.root.scaling.z *= .82 + .18 * e; }
  }

  // --- Cámara: el norte arriba, el este a la derecha y la parcela en el hueco libre ---
  // Acerca la cámara todo lo que cabe: ninguna esquina ni la bandera de NEO se salen del hueco libre.
  resetCamera() {
    const c = this.camera, tan = Math.tan(.35 / 2), H = this.canvas.clientHeight || 1, W = this.canvas.clientWidth || 1, n = this.size || 4, alto = this.alto || n;
    const m = { left: 0, right: 0, top: 0, bottom: 0, ...this.margen }, aire = 14, lx = Math.max(2, n / 2 + .55), lz = alto / 2 + .55;
    // De frente, alta y lejana: las columnas salen rectas y ninguna planta tapa la casilla de detrás.
    // Medido con la parcela llena: se ve el 97 % de cada planta. Con la cámara anterior, el 68 %, y alguna solo el 8 %.
    const v = this.enPlano ? { giro: 0, caida: .02, fov: .35 } : this.vista || { giro: 0, caida: [.84, .84, .84, .84, .76, .68][alto] || .6, fov: .35 }; // las parcelas pequeñas admiten una cámara más baja
    c.fov = v.fov;
    const a = c.alpha = -Math.PI / 2 + v.giro, b = c.beta = v.caida;
    const ojo = [Math.cos(a) * Math.sin(b), Math.cos(b), Math.sin(a) * Math.sin(b)], der = [-Math.sin(a), 0, Math.cos(a)];
    const arr = [-Math.cos(a) * Math.cos(b), Math.sin(b), -Math.sin(a) * Math.cos(b)], por = (p, q) => p[0] * q[0] + p[1] * q[1] + p[2] * q[2];
    const puntos = [[-lx, .3, -lz], [lx, .3, -lz], [lx, .3, lz], [-lx, .3, lz], [-n / 2, 1.75, alto / 2], [n / 2, 1.3, alto / 2]].map(p => (p[1] -= c.target.y, p));
    const hueco = { x: W - m.left - m.right - 2 * aire, y: H - m.top - m.bottom - 2 * aire };
    for (let r = 4.5; r <= 90; r += .1) {
      const X = [], Y = [];
      for (const p of puntos) { const k = H / 2 / tan / (r - por(p, ojo)); X.push(por(p, der) * k); Y.push(por(p, arr) * k); }
      const [x0, x1, y0, y1] = [Math.min(...X), Math.max(...X), Math.min(...Y), Math.max(...Y)];
      if (r < 89.9 && (x1 - x0 > hueco.x || y1 - y0 > hueco.y)) continue;
      c.radius = r;
      this.centro = { x: (m.left - m.right) / 2 - (x0 + x1) / 2, y: (m.bottom - m.top) / 2 - (y0 + y1) / 2 };
      break;
    }
    this.scene.fogStart = c.radius + 6; this.scene.fogEnd = c.radius + 54;
  }
  // --- Plano: un icono por casilla, visto desde arriba ---
  plano(si) {
    this.enPlano = si;
    this.resetCamera();
    if (!si) this.update(this.farm); // vuelve a enseñar las plantas que no están bajo una calabaza gigante
  }
  iconoDe(crop, lista) {
    const clave = [crop.rotten ? 'podrida' : crop.type, crop.size || '', lista].join('|');
    this.iconosPlano ||= {};
    if (!this.iconosPlano[clave]) {
      const t = new B.DynamicTexture('plano' + clave, 128, this.scene, true), m = this.iconosPlano[clave] = new B.StandardMaterial('plano' + clave, this.scene), img = new Image();
      t.hasAlpha = true;
      Object.assign(m, { diffuseTexture: t, useAlphaFromDiffuseTexture: true, specularColor: B.Color3.Black(), emissiveColor: new B.Color3(.42, .42, .42), zOffset: -2 });
      img.onload = () => {
        const c = t.getContext(); c.globalAlpha = lista || crop.rotten ? 1 : .62; c.drawImage(img, 4, 4, 120, 120); c.globalAlpha = 1;
        if (crop.size) { c.fillStyle = '#F3EDDC'; c.beginPath(); c.roundRect(66, 74, 60, 50, 14); c.fill(); c.fillStyle = '#182A14'; c.font = 'bold 42px "Atkinson Hyperlegible Next", sans-serif'; c.textAlign = 'center'; c.fillText(crop.size, 96, 114); }
        t.update();
      };
      img.src = 'data:image/svg+xml;utf8,' + encodeURIComponent(Iconos.cosechas[crop.rotten ? 'podrida' : crop.type].replace('<svg ', '<svg xmlns="http://www.w3.org/2000/svg" width="240" height="240" '));
    }
    return this.iconosPlano[clave];
  }
  dibujaPlano() {
    this.cells.forEach((c, i) => {
      if (c.icono && (!this.enPlano || !c.crop)) c.icono.setEnabled(false);
      if (c.plant && this.enPlano) c.plant.root.setEnabled(false);
      if (c.surcos !== (c.tilled && !c.crop && !this.enPlano)) { c.surcos = c.tilled && !c.crop && !this.enPlano; for (const f of c.rows) f.setEnabled(c.surcos); }
      if (!this.enPlano || !c.crop) return;
      const lista = this.farm.ready(c.crop);
      if (!c.icono) { c.icono = B.MeshBuilder.CreatePlane('icono', { size: 1 }, this.scene); c.icono.rotation.x = Math.PI / 2; c.icono.parent = this.land; c.icono.position.copyFrom(c.base.position); c.icono.position.y = .33; }
      c.icono.setEnabled(true); c.icono.scaling.setAll(lista || c.crop.rotten ? .84 : .6); c.icono.material = this.iconoDe(c.crop, lista);
    });
    for (const g of this.giants.values()) g.root.setEnabled(!this.enPlano);
  }
  // Marco de la casilla en la que está NEO, y otro para la que se señala con el ratón.
  marcoCasilla(clave, grosor, hex) {
    if (this[clave]) return this[clave];
    const g = this[clave] = new B.TransformNode(clave, this.scene), m = new B.StandardMaterial(clave, this.scene);
    m.diffuseColor = m.emissiveColor = B.Color3.FromHexString(hex); m.disableLighting = true;
    for (const [x, z, w, d] of [[0, .46, 1, grosor], [0, -.46, 1, grosor], [.46, 0, grosor, 1], [-.46, 0, grosor, 1]]) { const b = B.MeshBuilder.CreateBox('b', { width: w, height: .02, depth: d }, this.scene); b.position.set(x, 0, z); b.parent = g; b.material = m; b.isPickable = false; }
    return g;
  }
  // Casilla bajo un punto de la pantalla, o null.
  casillaEn(x, y) {
    const r = this.scene.createPickingRay(x, y, B.Matrix.Identity(), this.camera), k = (.27 - r.origin.y) / r.direction.y, p = r.origin.add(r.direction.scale(k));
    const cx = Math.round(p.x - CENTER + (this.size - 1) / 2), cz = Math.round(p.z - CENTER + (this.alto - 1) / 2);
    return k > 0 && cx >= 0 && cz >= 0 && cx < this.size && cz < this.alto ? { x: cx, z: cz } : null;
  }
  puntoDe(x, z, alto = .3) {
    const p = B.Vector3.Project(this.at(x, z, alto), B.Matrix.IdentityReadOnly, this.scene.getTransformMatrix(), this.camera.viewport.toGlobal(this.canvas.clientWidth, this.canvas.clientHeight));
    return [p.x, p.y];
  }
  zoom(cantidad) { this.camera.radius = clamp(this.camera.radius + cantidad, 4.5, 90); }
  animate(dt) {
    this.pasoDt = dt;
    super.animate(dt);
    this.head.position.y += this.montaje.cabeza[1] - .89; // la clase base lo coloca a la altura del robot antiguo
    this.robot.scaling.setAll(this.enPlano ? .62 : .74);
    if (this.farm && this.size) {
      this.marcoCasilla('marcaNeo', .05, '#F3EDDC').position.copyFrom(this.at(this.farm.x, this.farm.z, .285));
      this.dibujaPlano();
    }
    if (!this.centro) return;
    const px = 2 * this.camera.radius * Math.tan(this.camera.fov / 2) / (this.canvas.clientHeight || 1);
    this.camera.targetScreenOffset.set(this.centro.x * px, this.centro.y * px);
  }
};

// El granero está ahora detrás de la parcela: el molino se aparta a la derecha para no atravesar el silo.
const sitios = Market.spots;
Market.spots = lado => ({ ...sitios(lado), windmill: [lado / 2 + 3.4, lado / 2 + 1.2] });

// La vista sin WebGL dibuja la fila 0 arriba: se le da la granja del revés.
window.FallbackView = class extends window.FallbackView {
  update(f) {
    const n = f.size, alto = f.alto || n, voltear = l => Array.from({ length: alto }, (_, z) => l.slice((alto - 1 - z) * n, (alto - z) * n)).flat(), v = (valor) => ({ value: valor });
    super.update(Object.create(f, { z: v(alto - 1 - f.z), cells: v(voltear(f.cells)), soil: v(voltear(f.soil)), marks: v(voltear(f.marks)), mud: v(f.mission.mud && voltear(f.mission.mud)), walls: v(f.walls && voltear(f.walls)), giants: v(() => f.giants().map(g => ({ ...g, z: alto - g.z - g.n }))) }));
  }
};
})();
