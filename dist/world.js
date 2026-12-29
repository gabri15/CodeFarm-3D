/* Escena 3D con Babylon.js: granja, robot, crecimiento animado y partículas. */
(function () {
const B = window.BABYLON;
// La parcela se centra siempre en este punto, sea cual sea su tamaño.
const CENTER = 3.5;
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
// Llega un poco más allá de su tamaño y vuelve: da vida a cada brote.
const easeOutBack = k => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
const TAU = Math.PI * 2;
const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const colors = { grass: '#95b46b', edge: '#5c8050', earth: '#775a43', soil: '#a48158', soil2: '#96734d', wet: '#6d4f36', rich: '#5f4a35', furrow: '#886442', wood: '#ceae7b', leaf: '#518746', leaf2: '#7cae50', lime: '#9cc95c', darkleaf: '#35683d', gold: '#f0bd3f', orange: '#e88235', pumpkin: '#e2701f', cream: '#f1e7ce', neo: '#f1e7ce', metal: '#223d39', teal: '#61b9a2', glass: '#183e4c', white: '#f2f1e0', yellow: '#f5d276', stone: '#5d6b62', roof: '#ae664e', drop: '#6fc3ea', lawn: '#7fae55', lawn2: '#8aba5e', wheat: '#d9c46a', hedge: '#4c7a3e', hedge2: '#5b8c49', cactus: '#4f9a63', cactus2: '#66b277', berry: '#d9556b', rot: '#6e5a48', rot2: '#57483c', brown: '#6b4426', chest: '#a8682f', red: '#c9483d', blue: '#3f62a8' };

window.FarmView = class {
  constructor(canvas) {
    this.canvas = canvas;
    this.engine = new B.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true });
    const s = this.scene = new B.Scene(this.engine);
    s.clearColor = new B.Color4(.66, .79, .64, 1);
    s.ambientColor = new B.Color3(.6, .65, .55);
    const cam = this.camera = new B.ArcRotateCamera('camera', -Math.PI / 2.5, Math.PI / 3.15, 12.4, new B.Vector3(CENTER, .35, CENTER), s);
    cam.attachControl(canvas, true);
    cam.lowerRadiusLimit = 5; cam.upperRadiusLimit = 23; cam.lowerBetaLimit = .25; cam.upperBetaLimit = 1.35;
    cam.wheelPrecision = 40; cam.pinchPrecision = 75; cam.panningSensibility = 0; cam.inertia = .72; cam.fov = .76;
    const hemi = new B.HemisphericLight('sky', new B.Vector3(.2, 1, -.4), s);
    hemi.intensity = .9;
    const sun = new B.DirectionalLight('sun', new B.Vector3(-.6, -1, .65), s);
    sun.position = new B.Vector3(9, 15, -9);
    sun.intensity = 1.25;
    this.shadow = new B.ShadowGenerator(1024, sun);
    this.shadow.useBlurExponentialShadowMap = true;
    this.shadow.blurKernel = 16;
    this.mats = {};
    for (const [name, hex] of Object.entries(colors)) {
      const m = new B.StandardMaterial(name, s);
      m.diffuseColor = B.Color3.FromHexString(hex);
      m.specularColor = new B.Color3(.05, .05, .05);
      this.mats[name] = m;
    }
    this.templates = {};
    this.flying = [];
    this.size = 0;
    this.cells = [];
    this.giants = new Map();
    this.buildRobot();
    this.buildParticles();
    this.engine.runRenderLoop(() => { this.animate(Math.min(.05, this.engine.getDeltaTime() / 1000)); s.render(); });
    window.addEventListener('resize', () => this.engine.resize());
    new ResizeObserver(() => this.engine.resize()).observe(canvas);
  }

  // --- Escenario ---
  // Posición en la escena: x crece hacia el este y z hacia el norte (al revés que las filas).
  at(x, z, y = .27) { const o = CENTER - (this.size - 1) / 2; return new B.Vector3(x + o, y, this.size - 1 - z + o); }
  setSize(f) {
    this.size = f.size;
    this.walls = f.walls;
    for (const c of this.cells) if (c.plant) this.removePlant(c.plant);
    for (const plant of this.giants.values()) this.removePlant(plant);
    for (const { plant } of this.flying) this.removePlant(plant);
    this.giants.clear();
    this.flying = [];
    if (this.land) {
      for (const m of this.land.getChildMeshes()) this.shadow.removeShadowCaster(m);
      this.land.dispose();
    }
    this.buildLand();
    this.resetCamera();
  }
  buildLand() {
    const s = this.scene, n = this.size;
    const land = this.land = new B.TransformNode('land', s);
    const half = n / 2 + .35, lo = CENTER - half, hi = CENTER + half;
    const wide = n + 1.55;
    this.box('terrain', wide, .65, wide, CENTER, -.4, CENTER, 'edge', land);
    this.box('grass', wide, .22, wide, CENTER, -.04, CENTER, 'grass', land);
    this.cells = [];
    for (let z = 0; z < n; z++) for (let x = 0; x < n; x++) {
      const p = this.at(x, z);
      const odd = (x + z) % 2;
      const base = this.box('plot', .94, .19, .94, p.x, .17, p.z, 'lawn', land);
      const rows = [-1, 0, 1].map(k => this.box('row', .72, .024, .047, p.x, .278, p.z + k * .24, 'furrow', land, false));
      this.cells.push({ base, rows, soil: odd ? 'soil' : 'soil2', lawn: odd ? 'lawn' : 'lawn2', tilled: false, crop: null, plant: null, wet: 0 });
    }
    if (this.walls) this.buildWalls(land);
    else {
      const posts = Math.max(3, Math.round(n * .7));
      for (let k = 0; k <= posts; k++) {
        const q = lo + (hi - lo) * k / posts;
        for (const [x, z] of [[q, lo], [q, hi], [lo, q], [hi, q]]) this.box('post', .11, .63, .11, x, .34, z, 'wood', land);
      }
      for (const y of [.23, .48]) for (const q of [lo, hi]) {
        this.box('rail', half * 2, .075, .08, CENTER, y, q, 'wood', land, false);
        this.box('rail', .08, .075, half * 2, q, y, CENTER, 'wood', land, false);
      }
    }
    const dx = hi + 1.5, dz = CENTER + n * .28;
    this.box('depot', 1.8, 1.3, 1.6, dx, .62, dz, 'cream', land);
    this.cylinder('roof', 2.2, 0, 1, dx, 1.76, dz, 'roof', 4, land).rotation.y = Math.PI / 4;
    this.box('door', .65, .85, .07, dx, .45, dz - .83, 'metal', land);
    this.box('window', .45, .4, .07, dx + .6, .85, dz - .83, 'glass', land);
    this.box('depotbase', 2.3, .22, 2.1, dx, -.04, dz, 'edge', land);
    for (const [x, z, h] of [[lo - .75, lo - .85, 1.25], [lo - .95, hi + .75, 1.35], [hi + 1.2, hi + 1, 1.1]]) this.tree(x, z, h, land);
    for (const [x, z] of [[lo - .45, CENTER + 1], [CENTER - 1, hi + .5], [CENTER + 1, lo - .4]]) this.sphere('stone', .45, x, .04, z, 'stone', land).scaling.y = .65;
  }
  // Setos: cada casilla dibuja sus muros norte y oeste; el borde añade sur y este.
  buildWalls(land) {
    const n = this.size;
    this.walls.forEach((bits, i) => {
      const x = i % n, z = Math.floor(i / n), p = this.at(x, z), mat = (x + z) % 2 ? 'hedge' : 'hedge2';
      if (bits & 1) this.box('hedge', 1.12, .52, .13, p.x, .5, p.z + .5, mat, land);
      if (bits & 8) this.box('hedge', .13, .52, 1.12, p.x - .5, .5, p.z, mat, land);
      if (bits & 4 && z === n - 1) this.box('hedge', 1.12, .52, .13, p.x, .5, p.z - .5, mat, land);
      if (bits & 2 && x === n - 1) this.box('hedge', .13, .52, 1.12, p.x + .5, .5, p.z, mat, land);
    });
  }
  buildRobot() {
    const s = this.scene;
    const r = this.robot = new B.TransformNode('NEO', s);
    this.box('chassis', .74, .23, .65, 0, .2, 0, 'metal', r);
    for (const x of [-.37, .37]) {
      this.cylinder('wheel', .31, .31, .16, x, .15, 0, 'metal', 12, r).rotation.z = Math.PI / 2;
      this.cylinder('hub', .16, .16, .17, x, .15, 0, 'teal', 12, r).rotation.z = Math.PI / 2;
    }
    const torso = this.torso = new B.TransformNode('torso', s);
    torso.parent = r;
    this.box('body', .62, .39, .59, 0, .47, 0, 'neo', torso);
    this.box('chest', .36, .18, .04, 0, .48, -.305, 'teal', torso);
    this.box('neck', .23, .14, .23, 0, .72, 0, 'metal', torso);
    const head = this.head = new B.TransformNode('head', s);
    head.parent = torso;
    this.box('head', .58, .36, .48, 0, 0, 0, 'neo', head);
    this.box('visor', .47, .22, .055, 0, .01, -.25, 'glass', head);
    this.eyes = [-.13, .13].map(x => this.box('eye', .055, .07, .015, x, .025, -.286, 'teal', head));
    this.box('antenna', .035, .18, .035, .15, .25, 0, 'metal', head);
    this.sphere('signal', .1, .15, .36, 0, 'yellow', head);
    this.buildHats();
    this.target = new B.Vector3(0, .29, 0);
    this.party = 0;
    this.targetAngle = -Math.PI / 2;
    this.acting = 0;
    this.travel = null;
    this.time = 0;
  }
  buildHats() {
    const group = () => { const g = new B.TransformNode('hat', this.scene); g.parent = this.head; g.position.y = .19; g.setEnabled(false); return g; };
    const [straw, cap, crown, wizard] = this.hats = [group(), group(), group(), group()];
    this.cylinder('brim', .8, .8, .04, 0, .01, 0, 'wheat', 16, straw);
    this.cylinder('top', .42, .34, .2, 0, .12, 0, 'wheat', 16, straw);
    this.cylinder('band', .43, .42, .05, 0, .05, 0, 'red', 16, straw);
    this.cylinder('top', .5, .34, .2, 0, .1, 0, 'red', 14, cap);
    this.box('peak', .4, .04, .26, 0, .03, -.32, 'red', cap);
    this.cylinder('ring', .46, .46, .12, 0, .06, 0, 'gold', 12, crown);
    for (let k = 0; k < 6; k++) this.cylinder('point', .13, 0, .16, Math.sin(k * TAU / 6) * .19, .2, Math.cos(k * TAU / 6) * .19, 'gold', 5, crown);
    this.cylinder('brim', .78, .78, .04, 0, .01, 0, 'blue', 16, wizard);
    this.cylinder('cone', .46, 0, .62, 0, .32, 0, 'blue', 14, wizard);
    this.sphere('star', .12, 0, .3, -.2, 'yellow', wizard);
  }
  setHat(index) { this.hats.forEach((h, i) => h.setEnabled(i === index - 1)); }
  setPaint(hex) { this.mats.neo.diffuseColor = B.Color3.FromHexString(hex); }

  mesh(m, x, y, z, mat, parent, shadow = true) {
    if (parent) m.parent = parent;
    m.position.set(x, y, z);
    m.material = this.mats[mat];
    m.receiveShadows = true;
    if (shadow) this.shadow.addShadowCaster(m);
    return m;
  }
  box(name, width, height, depth, x, y, z, mat, parent = null, shadow = true) { return this.mesh(B.MeshBuilder.CreateBox(name, { width, height, depth }, this.scene), x, y, z, mat, parent, shadow); }
  cylinder(name, diameterBottom, diameterTop, height, x, y, z, mat, tessellation = 8, parent = null) { return this.mesh(B.MeshBuilder.CreateCylinder(name, { diameterBottom, diameterTop, height, tessellation }, this.scene), x, y, z, mat, parent); }
  sphere(name, diameter, x, y, z, mat, parent) { return this.mesh(B.MeshBuilder.CreateSphere(name, { diameter, segments: 5 }, this.scene), x, y, z, mat, parent); }
  tree(x, z, t, land) {
    this.cylinder('trunk', .22, .13, t, x, t * .4, z, 'earth', 6, land);
    for (let k = 0; k < 3; k++) this.cylinder('crown', t * (1 - k * .19), 0, t * .7, x, t * .7 + k * t * .34, z, k === 1 ? 'leaf2' : 'leaf', 7, land);
  }

  // --- Plantas: cada pieza es una instancia de una malla compartida ---
  piece(shape, mat) {
    const key = shape + ':' + mat;
    if (!this.templates[key]) {
      const s = this.scene;
      const M = B.MeshBuilder;
      const shapes = {
        stem: () => M.CreateCylinder(key, { diameterBottom: .06, diameterTop: .04, height: 1, tessellation: 6 }, s),
        // La base de estas piezas está en el origen para que crezcan desde abajo.
        blade: () => M.CreateCylinder(key, { diameterBottom: .13, diameterTop: 0, height: 1, tessellation: 5 }, s),
        root: () => M.CreateCylinder(key, { diameterBottom: .06, diameterTop: .2, height: 1, tessellation: 9 }, s),
        box: () => M.CreateBox(key, { size: 1 }, s),
        ball: () => M.CreateSphere(key, { diameter: 1, segments: 6 }, s)
      };
      const mesh = shapes[shape]();
      if (shape !== 'ball' && shape !== 'box') { mesh.position.y = .5; mesh.bakeCurrentTransformIntoVertices(); }
      mesh.material = this.mats[mat];
      mesh.isVisible = false;
      this.templates[key] = mesh;
    }
    return this.templates[key].createInstance(key);
  }
  makePlant(x, z, cell) {
    const root = new B.TransformNode('plant', this.scene);
    root.position.copyFrom(this.at(x, z));
    const plant = { root, home: root.position.clone(), rotten: cell.rotten, parts: [], growth: 0, target: 0, pulse: 0, phase: x * 1.7 + z * 2.3, type: cell.type, ripe: false, cell };
    // from–to: tramo del crecimiento (0 a 1) en el que aparece la pieza; gone: cuándo desaparece.
    const add = (shape, mat, [px, py, pz], [sx, sy, sz], [from, to], { rx = 0, ry = 0, rz = 0, gone = null } = {}) => {
      const mesh = this.piece(shape, mat);
      mesh.parent = root;
      mesh.position.set(px, py, pz);
      mesh.rotation.set(rx, ry, rz);
      mesh.setEnabled(false);
      this.shadow.addShadowCaster(mesh);
      plant.parts.push({ mesh, size: [sx, sy, sz], from, to, gone });
    };
    const ring = (n, fn, turn = 0) => { for (let k = 0; k < n; k++) { const a = k * TAU / n + turn; fn(Math.sin(a), Math.cos(a), k); } };
    if (!['hierba', 'tesoro'].includes(cell.type)) add('ball', 'earth', [0, 0, 0], [.34, .08, .34], [0, .08]);
    if (cell.rotten) {
      ring(5, (sx, cz, k) => add('ball', k % 2 ? 'rot' : 'rot2', [sx * .14, .1, cz * .14], [.3, .17, .3], [0, .1]));
      add('stem', 'rot2', [.05, .15, 0], [1.4, .2, 1.4], [0, .1], { rz: .9 });
    } else if (cell.type === 'hierba') {
      ring(6, (sx, cz, k) => add('blade', k % 3 === 0 ? 'wheat' : k % 2 ? 'leaf2' : 'lime', [sx * .24, 0, cz * .24], [.6, .3 + (k % 3) * .07, .6], [0, .85], { rx: cz * .25, rz: -sx * .25 }), x + z);
    } else if (cell.type === 'arbusto') {
      add('ball', 'leaf', [0, .24, 0], [.6, .5, .6], [.05, .8]);
      ring(4, (sx, cz, k) => add('ball', k % 2 ? 'leaf2' : 'leaf', [sx * .2, .2, cz * .2], [.4, .38, .4], [.2, .9]), .4);
      ring(6, (sx, cz, k) => add('ball', 'berry', [sx * .3, .2 + (k % 3) * .11, cz * .3], [.09, .09, .09], [.85, 1]));
    } else if (cell.type === 'arbol') {
      add('stem', 'brown', [0, 0, 0], [3, .55, 3], [.02, .5]);
      for (let k = 0; k < 3; k++) add('blade', k === 1 ? 'leaf2' : 'leaf', [0, .3 + k * .3, 0], [6.4 - k * 1.5, .55, 6.4 - k * 1.5], [.1 + k * .2, .6 + k * .2]);
    } else if (cell.type === 'girasol') {
      const big = .55 + cell.size / 24;
      add('stem', 'leaf', [0, 0, 0], [1.3, .85, 1.3], [.03, .7]);
      add('blade', 'leaf2', [0, .2, 0], [1.3, .36, .5], [.2, .6], { rz: .95 });
      add('blade', 'leaf2', [0, .32, 0], [1.3, .36, .5], [.3, .7], { rz: -.95 });
      ring(cell.size, (sx, cz) => add('ball', 'gold', [sx * .2 * big, .86 + cz * .2 * big * .75, -.04 - cz * .1], [.13 * big, .16 * big, .06], [.7, 1]));
      add('ball', 'brown', [0, .86, -.06], [.3 * big, .3 * big, .14], [.6, .95]);
    } else if (cell.type === 'cactus') {
      const h = .22 + cell.size * .1;
      add('ball', 'cactus', [0, h / 2, 0], [.3, h, .3], [.02, .8]);
      if (cell.size > 2) { add('ball', 'cactus2', [.2, h * .5, 0], [.2, .13, .14], [.5, .9]); add('ball', 'cactus2', [.27, h * .62, 0], [.13, h * .35, .13], [.6, 1]); }
      if (cell.size > 4) { add('ball', 'cactus2', [-.2, h * .4, 0], [.2, .13, .14], [.5, .9]); add('ball', 'cactus2', [-.27, h * .52, 0], [.13, h * .35, .13], [.6, 1]); }
      add('ball', 'berry', [0, h, 0], [.13, .1, .13], [.85, 1]);
    } else if (cell.type === 'tesoro') {
      add('box', 'chest', [0, .17, 0], [.58, .3, .4], [0, .2]);
      add('box', 'brown', [0, .37, 0], [.6, .13, .42], [0, .2]);
      add('box', 'gold', [0, .27, -.21], [.13, .15, .04], [0, .2]);
      for (const px of [-.2, .2]) add('box', 'gold', [px, .27, 0], [.05, .36, .44], [0, .2]);
    } else if (cell.type === 'maiz') {
      for (const [i, px] of [-.25, 0, .25].entries()) {
        const pz = i === 1 ? .1 : -.06;
        const h = i === 1 ? .92 : .78;
        add('stem', 'darkleaf', [px, 0, pz], [1, h, 1], [.04, .72]);
        add('blade', 'leaf2', [px, .12, pz], [1.15, .44, .4], [.16, .55], { rz: .85, ry: i });
        add('blade', 'leaf', [px, .24, pz], [1.15, .44, .4], [.3, .68], { rz: -.85, ry: i });
        add('blade', 'leaf2', [px, .4, pz], [1, .38, .4], [.45, .8], { rx: -.8, ry: i });
        add('blade', 'yellow', [px, h - .03, pz], [.5, .16, .5], [.6, .85]);
        add('ball', 'gold', [px + .055, h * .58, pz - .05], [.13, .27, .13], [.7, 1], { rz: -.25 });
      }
    } else if (cell.type === 'zanahoria') {
      for (const [i, px] of [-.24, 0, .24].entries()) {
        const pz = i === 1 ? .12 : -.08;
        for (let k = 0; k < 4; k++) add('blade', k % 2 ? 'leaf2' : 'leaf', [px, .05, pz], [.5, .42 + (k % 2) * .08, .5], [.05 + k * .07, .62 + k * .06], { rx: Math.cos(k * TAU / 4) * .42, rz: Math.sin(k * TAU / 4) * .42 });
        add('root', 'orange', [px, -.02, pz], [1, .16, 1], [.6, 1]);
      }
    } else if (cell.type === 'calabaza') {
      for (let k = 0; k < 5; k++) {
        const a = k * TAU / 5;
        add('ball', k % 2 ? 'leaf' : 'leaf2', [Math.sin(a) * .29, .09, Math.cos(a) * .29], [.27, .06, .24], [.04 + k * .06, .34 + k * .06], { rx: Math.cos(a) * .4, rz: -Math.sin(a) * .4 });
      }
      add('stem', 'leaf', [0, 0, 0], [1, .28, 1], [.04, .3]);
      for (let k = 0; k < 5; k++) add('blade', 'yellow', [0, .25, 0], [.8, .17, .5], [.32, .5], { rx: Math.cos(k * TAU / 5) * .9, rz: Math.sin(k * TAU / 5) * .9, gone: .66 });
      for (let k = 0; k < 6; k++) { const a = k * TAU / 6; add('ball', 'pumpkin', [Math.sin(a) * .13, .22, Math.cos(a) * .13], [.33, .42, .33], [.52, 1]); }
      add('stem', 'darkleaf', [0, .4, 0], [1.5, .13, 1.5], [.78, 1], { rz: .3 });
    } else {
      for (let k = 0; k < 7; k++) { const a = k * TAU / 7; add('ball', 'leaf', [Math.sin(a) * .22, .1, Math.cos(a) * .22], [.32, .1, .3], [.04 + k * .03, .55], { rx: Math.cos(a) * -.6, rz: Math.sin(a) * .6 }); }
      for (let k = 0; k < 5; k++) { const a = k * TAU / 5 + .4; add('ball', 'leaf2', [Math.sin(a) * .13, .17, Math.cos(a) * .13], [.26, .12, .25], [.35 + k * .03, .8], { rx: Math.cos(a) * -.95, rz: Math.sin(a) * .95 }); }
      add('ball', 'lime', [0, .19, 0], [.27, .25, .27], [.65, 1]);
    }
    if (cell.size) this.addLabel(plant, cell.size, cell.type === 'cactus' ? .55 + cell.size * .1 : 1.35);
    return plant;
  }
  // Cartel con la medida de girasoles y cactus.
  addLabel(plant, value, y) {
    this.labels ||= {};
    if (!this.labels[value]) {
      const texture = new B.DynamicTexture('label' + value, 64, this.scene, true);
      const c = texture.getContext();
      c.fillStyle = '#1d3028';
      c.beginPath();
      c.arc(32, 32, 30, 0, TAU);
      c.fill();
      texture.drawText(String(value), null, 45, 'bold 36px sans-serif', '#f5e9b8', null, true);
      texture.hasAlpha = true;
      const m = this.labels[value] = new B.StandardMaterial('label' + value, this.scene);
      m.diffuseTexture = texture;
      m.emissiveColor = new B.Color3(.6, .6, .6);
      m.specularColor = B.Color3.Black();
      m.useAlphaFromDiffuseTexture = true;
    }
    const mesh = plant.label = B.MeshBuilder.CreatePlane('label', { size: .36 }, this.scene);
    mesh.material = this.labels[value];
    mesh.billboardMode = B.Mesh.BILLBOARDMODE_ALL;
    mesh.parent = plant.root;
    mesh.position.y = y;
    mesh.setEnabled(false);
  }
  // Calabaza fusionada: una sola planta grande sobre n × n casillas.
  makeGiant({ x, z, n }) {
    const plant = this.makePlant(x, z, { type: 'calabaza', age: 1, max: 1 });
    const o = (n - 1) / 2;
    plant.root.position.addInPlaceFromFloats(o, 0, -o);
    plant.home.copyFrom(plant.root.position);
    plant.scale = n * 1.12;
    plant.target = 1;
    plant.pulse = 1;
    plant.ripe = true;
    this.burst('gold', plant.home, 24, { spread: n * .5, up: 2.6, y: .6 });
    return plant;
  }
  growPlant(plant, dt) {
    const before = plant.growth;
    plant.growth += (plant.target - plant.growth) * Math.min(1, dt * 5);
    if (Math.abs(plant.target - plant.growth) < .002) plant.growth = plant.target;
    if (plant.growth !== before || !plant.drawn) {
      plant.drawn = true;
      for (const p of plant.parts) {
        let k = clamp((plant.growth - p.from) / (p.to - p.from));
        if (p.gone !== null) k *= clamp((p.gone - plant.growth) / .12);
        p.mesh.setEnabled(k > .01);
        const e = Math.max(.01, easeOutBack(k));
        p.mesh.scaling.set(p.size[0] * e, p.size[1] * e, p.size[2] * e);
      }
    }
    plant.label?.setEnabled(plant.growth > .85);
    // Tras un intercambio, la planta se desliza hasta su casilla nueva.
    plant.root.position.addInPlace(plant.home.subtract(plant.root.position).scale(Math.min(1, dt * 9)));
    plant.pulse = Math.max(0, plant.pulse - dt * 2.4);
    const still = this.calm;
    const stretch = Math.sin(plant.pulse * Math.PI * 2) * .13 * plant.pulse;
    const breathe = plant.ripe && !still ? Math.sin(this.time * 3 + plant.phase) * .025 : 0;
    const big = plant.scale || 1;
    plant.root.scaling.set((1 - stretch * .6 - breathe * .4) * big, (1 + stretch + breathe) * big, (1 - stretch * .6 - breathe * .4) * big);
    if (!still && plant.type !== 'tesoro' && !plant.scale) {
      plant.root.rotation.z = Math.sin(this.time * 1.5 + plant.phase) * .05 * plant.growth;
      plant.root.rotation.x = Math.cos(this.time * 1.1 + plant.phase) * .03 * plant.growth;
    }
    if (plant.ripe && plant.type !== 'hierba' && !still && Math.random() < dt * .12) this.burst('gold', plant.root.position, 2, { spread: .3, up: .9, y: .5, size: .5 });
  }
  removePlant(plant) {
    for (const p of plant.parts) this.shadow.removeShadowCaster(p.mesh);
    plant.root.dispose();
  }

  // --- Partículas: pequeños cubos reutilizados ---
  buildParticles() {
    this.particles = {};
    for (const mat of ['drop', 'earth', 'gold', 'leaf2']) {
      const source = B.MeshBuilder.CreateBox('particle-' + mat, { size: .075 }, this.scene);
      source.material = this.mats[mat];
      source.isVisible = false;
      this.particles[mat] = Array.from({ length: 28 }, () => {
        const mesh = source.createInstance('particle');
        mesh.setEnabled(false);
        return { mesh, life: 0, v: new B.Vector3() };
      });
    }
  }
  burst(mat, at, count, { spread = .5, up = 2, y = .1, size = 1, fall = false } = {}) {
    if (this.calm) return;
    const free = this.particles[mat].filter(p => p.life <= 0).slice(0, count);
    for (const p of free) {
      const a = Math.random() * TAU;
      const d = Math.random() * spread;
      p.life = p.total = .5 + Math.random() * .45;
      p.size = size * (.6 + Math.random() * .7);
      p.mesh.position.set(at.x + Math.sin(a) * d * (fall ? .8 : .3), at.y + y + (fall ? Math.random() * .35 : 0), at.z + Math.cos(a) * d * (fall ? .8 : .3));
      p.v.set(fall ? 0 : Math.sin(a) * spread * 2, fall ? -.4 : up * (.6 + Math.random() * .6), fall ? 0 : Math.cos(a) * spread * 2);
      p.mesh.rotation.set(Math.random() * 3, Math.random() * 3, 0);
      p.mesh.setEnabled(true);
    }
  }
  moveParticles(dt) {
    for (const pool of Object.values(this.particles)) for (const p of pool) {
      if (p.life <= 0) continue;
      p.life -= dt;
      if (p.life <= 0) { p.mesh.setEnabled(false); continue; }
      p.v.y -= 5 * dt;
      p.mesh.position.addInPlace(p.v.scale(dt));
      p.mesh.rotation.x += dt * 5;
      p.mesh.scaling.setAll(p.size * clamp(p.life / p.total * 2));
    }
  }

  // --- Bucle de animación ---
  animate(dt) {
    this.time += dt;
    this.calm = calm();
    const r = this.robot;
    if (this.travel) {
      const t = this.travel;
      t.k = Math.min(1, t.k + dt * 2.6);
      const k = t.k * t.k * (3 - 2 * t.k);
      B.Vector3.LerpToRef(t.from, this.target, k, r.position);
      r.position.y = .29 + Math.sin(k * Math.PI) * 1.7;
      if (t.k === 1) { this.travel = null; this.burst('earth', this.target, 8, { up: 1.3 }); }
    } else {
      const diff = this.target.subtract(r.position);
      r.position.addInPlace(diff.scale(Math.min(1, dt * 10)));
      r.rotation.x = -Math.min(.09, Math.hypot(diff.x, diff.z) * .12);
    }
    const turn = Math.atan2(Math.sin(this.targetAngle - r.rotation.y), Math.cos(this.targetAngle - r.rotation.y));
    if (!this.party) r.rotation.y += turn * Math.min(1, dt * 10);
    if (this.bump) {
      this.bump.k -= dt * 5;
      const push = Math.sin(clamp(this.bump.k) * Math.PI) * .16;
      r.position.x += this.bump.x * push;
      r.position.z += this.bump.z * push;
      if (this.bump.k <= 0) this.bump = null;
    }
    if (this.party > 0) {
      this.party = Math.max(0, this.party - dt);
      r.position.y = .29 + Math.abs(Math.sin(this.party * 7)) * .4 * (this.calm ? 0 : 1);
      r.rotation.y += dt * 9 * (this.calm ? 0 : 1);
    } else if (!this.travel) r.position.y = .29;
    this.acting = Math.max(0, this.acting - dt * 3);
    const squash = Math.sin(this.acting * Math.PI) * .14;
    this.torso.scaling.set(1 + squash * .5, 1 - squash, 1 + squash * .5);
    this.head.position.y = .89 + Math.sin(this.time * 2.5) * .012;
    this.head.rotation.x = -squash * 1.6;
    const blink = this.time % 3.7 < .12 ? .15 : 1;
    for (const eye of this.eyes) eye.scaling.y = blink;

    for (const c of this.cells) {
      if (c.wet > 0) c.wet -= dt;
      const mat = this.mats[c.wet > 0 ? 'wet' : !c.tilled ? c.lawn : c.crop?.fertilized ? 'rich' : c.soil];
      if (c.base.material !== mat) c.base.material = mat;
      if (c.plant) this.growPlant(c.plant, dt);
    }
    for (const plant of this.giants.values()) this.growPlant(plant, dt);
    this.flying = this.flying.filter(f => {
      f.t = Math.min(1, f.t + dt * 2.1);
      const p = f.plant.root;
      B.Vector3.LerpToRef(f.from, r.position, f.t * f.t, p.position);
      p.position.y = f.from.y + Math.sin(f.t * Math.PI) * 1.1 + f.t * .5;
      p.rotation.y += dt * 9;
      p.scaling.setAll(Math.max(.02, 1 - f.t * f.t) * (f.plant.scale || 1));
      if (f.t < 1) return true;
      this.removePlant(f.plant);
      return false;
    });
    this.moveParticles(dt);
  }

  // Sincroniza la escena con la simulación. event es el último suceso de la granja.
  update(f, event = null) {
    const renewed = f.size !== this.size || f.walls !== this.walls;
    if (renewed) this.setSize(f);
    this.target.copyFrom(this.at(f.x, f.z, .29));
    const jump = this.last && Math.abs(f.x - this.last.x) + Math.abs(f.z - this.last.z) > 1;
    // Al cruzar un borde o reiniciar, aparece directamente en su sitio.
    if (renewed || (jump && event?.type !== 'gps')) { this.robot.position.copyFrom(this.target); this.travel = null; }
    this.last = { x: f.x, z: f.z };
    this.targetAngle = { Norte: Math.PI, Este: -Math.PI / 2, Sur: 0, Oeste: Math.PI / 2 }[f.direction] || 0;
    if (event?.type === 'gps') this.travel = { from: this.robot.position.clone(), k: 0 };
    if (event?.type === 'bump') { const [x, z] = f.directions[f.direction]; this.bump = { x, z: -z, k: 1 }; }

    // Las plantas intercambiadas conservan su figura.
    const known = new Map();
    for (const v of this.cells) if (v.plant) known.set(v.crop, v.plant);
    const fly = ['harvest', 'giant', 'treasure'].includes(event?.type);
    const merged = f.byType && f.cells.some(c => c?.type === 'calabaza') ? f.giants() : [];
    const covered = new Set(merged.flatMap(g => Array.from({ length: g.n * g.n }, (_, k) => f.index(g.x + k % g.n, g.z + Math.floor(k / g.n)))));
    const keys = new Map(merged.map(g => [[g.x, g.z, g.n].join(), g]));
    for (const [key, plant] of this.giants) if (!keys.has(key)) {
      this.giants.delete(key);
      if (event?.type === 'giant') this.flying.push({ plant, from: plant.root.position.clone(), t: 0 }); else this.removePlant(plant);
    }
    for (const [key, g] of keys) if (!this.giants.has(key)) this.giants.set(key, this.makeGiant(g));

    f.cells.forEach((crop, i) => {
      const v = this.cells[i];
      const x = i % f.size, z = Math.floor(i / f.size);
      if (v.tilled !== f.soil[i] || renewed) { v.tilled = f.soil[i]; for (const row of v.rows) row.setEnabled(v.tilled); }
      if (v.crop !== crop || (crop && v.plant.rotten !== crop.rotten)) {
        v.crop = crop;
        v.plant = known.get(crop) || null;
        if (v.plant?.rotten !== crop?.rotten) v.plant = null;
        if (v.plant) { known.delete(crop); v.plant.home = this.at(x, z); }
        else if (crop) v.plant = this.makePlant(x, z, crop);
      } else known.delete(crop);
      if (!crop) return;
      const { plant } = v;
      plant.root.setEnabled(!covered.has(i));
      const target = crop.rotten ? 1 : .1 + .9 * crop.age / crop.max;
      if (target !== plant.target) { if (plant.target) plant.pulse = 1; plant.target = target; }
      const ripe = f.ready(crop);
      if (ripe && !plant.ripe && plant.drawn && crop.type !== 'hierba') this.burst('gold', plant.root.position, 4, { spread: .45, up: 1.5, y: .4, size: .7 });
      plant.ripe = ripe;
    });
    for (const plant of known.values()) if (fly && plant.root.isEnabled()) this.flying.push({ plant, from: plant.root.position.clone(), t: 0 }); else this.removePlant(plant);

    if (!event || event.type === 'move' || event.type === 'gps') return;
    const here = this.at(event.x, event.z, .3);
    if (['harvest', 'plant', 'water', 'fertilize', 'till', 'swap', 'giant', 'treasure', 'rot'].includes(event.type)) this.acting = 1;
    if (event.type === 'harvest') { this.burst('leaf2', here, 10, { up: 2.2 }); this.burst('earth', here, 5, { up: 1.4 }); }
    else if (event.type === 'plant' || event.type === 'rot') this.burst('earth', here, 11, { up: 1.7 });
    else if (event.type === 'till') this.burst('earth', here, 16, { up: 1.5, spread: .7 });
    else if (event.type === 'water') { this.burst('drop', here, 18, { fall: true, y: .95, spread: .5 }); this.cells[f.index(event.x, event.z)].wet = 2.2; }
    else if (event.type === 'fertilize') this.burst('gold', here, 14, { up: 1.5, y: .3, spread: .6 });
    else if (event.type === 'giant' || event.type === 'treasure') this.burst('gold', here, 26, { up: 3, y: .4, spread: 1 });
  }
  celebrate() {
    this.party = 1.35;
    for (const mat of Object.keys(this.particles)) this.burst(mat, this.target, 18, { up: 3.4, y: .8, spread: 1, size: 1.3 });
  }
  // Ángulo horario del norte en pantalla, en radianes.
  get heading() { return this.camera.alpha + Math.PI / 2; }
  turn(angle) { this.camera.alpha += angle; }
  zoom(amount) { this.camera.radius = clamp(this.camera.radius + amount, 5, 23); }
  resetCamera() { this.camera.alpha = -Math.PI / 2.5; this.camera.beta = Math.PI / 3.15; this.camera.radius = 5.2 + this.size * .92; }
};
})();
