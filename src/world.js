/* Escena 3D con Babylon.js: granja, robot, crecimiento animado y partículas. */
(function () {
const B = window.BABYLON;
// En la simulación z crece hacia el sur; en la escena, hacia el fondo (norte).
const sceneZ = z => 7 - z;
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
// Llega un poco más allá de su tamaño y vuelve: da vida a cada brote.
const easeOutBack = k => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
const TAU = Math.PI * 2;
const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const colors = { grass: '#95b46b', edge: '#5c8050', earth: '#775a43', soil: '#a48158', soil2: '#96734d', wet: '#6d4f36', rich: '#5f4a35', furrow: '#886442', wood: '#ceae7b', leaf: '#518746', leaf2: '#7cae50', lime: '#9cc95c', darkleaf: '#35683d', gold: '#f0bd3f', orange: '#e88235', pumpkin: '#e2701f', cream: '#f1e7ce', neo: '#f1e7ce', metal: '#223d39', teal: '#61b9a2', glass: '#183e4c', white: '#f2f1e0', yellow: '#f5d276', stone: '#5d6b62', roof: '#ae664e', drop: '#6fc3ea' };

window.FarmView = class {
  constructor(canvas) {
    this.canvas = canvas;
    this.engine = new B.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true });
    const s = this.scene = new B.Scene(this.engine);
    s.clearColor = new B.Color4(.66, .79, .64, 1);
    s.ambientColor = new B.Color3(.6, .65, .55);
    const cam = this.camera = new B.ArcRotateCamera('camera', -Math.PI / 2.5, Math.PI / 3.15, 12.4, new B.Vector3(3.55, .35, 3.55), s);
    cam.attachControl(canvas, true);
    cam.lowerRadiusLimit = 7; cam.upperRadiusLimit = 23; cam.lowerBetaLimit = .25; cam.upperBetaLimit = 1.35;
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
    this.buildLand();
    this.buildRobot();
    this.buildParticles();
    this.engine.runRenderLoop(() => { this.animate(Math.min(.05, this.engine.getDeltaTime() / 1000)); s.render(); });
    window.addEventListener('resize', () => this.engine.resize());
    new ResizeObserver(() => this.engine.resize()).observe(canvas);
  }

  // --- Escenario ---
  buildLand() {
    const s = this.scene;
    this.box('terrain', 9.55, .65, 9.55, 3.5, -.4, 3.5, 'edge');
    this.box('grass', 9.55, .22, 9.55, 3.5, -.04, 3.5, 'grass');
    this.cells = [];
    for (let z = 0; z < 8; z++) for (let x = 0; x < 8; x++) {
      const soil = (x + z) % 2 ? 'soil' : 'soil2';
      const base = this.box('plot', .94, .19, .94, x, .17, sceneZ(z), soil);
      for (let k = -1; k <= 1; k++) this.box('row', .72, .024, .047, x, .278, sceneZ(z) + k * .24, 'furrow', null, false);
      this.cells.push({ base, soil, crop: null, plant: null, wet: 0 });
    }
    for (let z = -.85; z <= 7.9; z += 1.75) for (const x of [-.85, 7.85]) if (!(x < 0 && z > 2 && z < 5)) this.box('post', .11, .63, .11, x, .34, z, 'wood');
    for (let x = -.85; x <= 7.9; x += 1.75) for (const z of [-.85, 7.85]) this.box('post', .11, .63, .11, x, .34, z, 'wood');
    for (const y of [.23, .48]) {
      this.box('rail', 8.7, .075, .08, 3.5, y, -.85, 'wood', null, false);
      this.box('rail', 8.7, .075, .08, 3.5, y, 7.85, 'wood', null, false);
      this.box('rail', .08, .075, 8.7, 7.85, y, 3.5, 'wood', null, false);
      this.box('rail', .08, .075, 3.5, -.85, y, .9, 'wood', null, false);
      this.box('rail', .08, .075, 3.5, -.85, y, 6.1, 'wood', null, false);
    }
    this.box('depot', 1.8, 1.3, 1.6, 9.25, .62, 5.7, 'cream');
    const roof = this.cylinder('roof', 2.2, 0, 1, 9.25, 1.76, 5.7, 'roof', 4);
    roof.rotation.y = Math.PI / 4;
    this.box('door', .65, .85, .07, 9.25, .45, 4.87, 'metal');
    this.box('window', .45, .4, .07, 9.85, .85, 4.87, 'glass');
    this.box('depotbase', 2.3, .22, 2.1, 9.25, -.04, 5.7, 'edge');
    for (const [x, z, t] of [[-1.6, -1.7, 1.25], [8.6, -1.5, 1.6], [-1.8, 8.6, 1.35], [9.1, 8.1, 1.1]]) this.tree(x, z, t);
    for (const [x, z] of [[-1.3, 5.9], [8.7, 1.1], [2, 8.5], [5, -1.2]]) {
      const rock = B.MeshBuilder.CreateSphere('stone', { diameter: .5, segments: 2 }, s);
      rock.position.set(x, .04, z);
      rock.scaling.y = .65;
      rock.material = this.mats.stone;
      this.shadow.addShadowCaster(rock);
    }
  }
  buildRobot() {
    const s = this.scene;
    const r = this.robot = new B.TransformNode('NEO', s);
    r.position.set(0, .29, sceneZ(0));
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
    this.target = new B.Vector3(0, .29, sceneZ(0));
    this.targetAngle = -Math.PI / 2;
    this.acting = 0;
    this.travel = null;
    this.time = 0;
  }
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
  tree(x, z, t) {
    this.cylinder('trunk', .22, .13, t, x, t * .4, z, 'earth', 6);
    for (let k = 0; k < 3; k++) this.cylinder('crown', t * (1 - k * .19), 0, t * .7, x, t * .7 + k * t * .34, z, k === 1 ? 'leaf2' : 'leaf', 7);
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
        ball: () => M.CreateSphere(key, { diameter: 1, segments: 6 }, s)
      };
      const mesh = shapes[shape]();
      if (shape !== 'ball') { mesh.position.y = .5; mesh.bakeCurrentTransformIntoVertices(); }
      mesh.material = this.mats[mat];
      mesh.isVisible = false;
      this.templates[key] = mesh;
    }
    return this.templates[key].createInstance(key);
  }
  makePlant(x, z, cell) {
    const root = new B.TransformNode('plant', this.scene);
    root.position.set(x, .27, sceneZ(z));
    const plant = { root, parts: [], growth: 0, target: 0, pulse: 0, phase: x * 1.7 + z * 2.3, type: cell.type, ripe: false, cell };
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
    add('ball', 'earth', [0, 0, 0], [.34, .08, .34], [0, .08]);
    if (cell.type === 'maiz') {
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
    plant.pulse = Math.max(0, plant.pulse - dt * 2.4);
    const still = this.calm;
    const stretch = Math.sin(plant.pulse * Math.PI * 2) * .13 * plant.pulse;
    const breathe = plant.ripe && !still ? Math.sin(this.time * 3 + plant.phase) * .025 : 0;
    plant.root.scaling.set(1 - stretch * .6 - breathe * .4, 1 + stretch + breathe, 1 - stretch * .6 - breathe * .4);
    if (!still) {
      plant.root.rotation.z = Math.sin(this.time * 1.5 + plant.phase) * .05 * plant.growth;
      plant.root.rotation.x = Math.cos(this.time * 1.1 + plant.phase) * .03 * plant.growth;
    }
    if (plant.ripe && !still && Math.random() < dt * .12) this.burst('gold', plant.root.position, 2, { spread: .3, up: .9, y: .5, size: .5 });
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
      // Al cruzar un borde aparece en el lado contrario.
      if (diff.length() > 3.5) r.position.copyFrom(this.target);
      else r.position.addInPlace(diff.scale(Math.min(1, dt * 10)));
      r.rotation.x = -Math.min(.09, Math.hypot(diff.x, diff.z) * .12);
    }
    const turn = Math.atan2(Math.sin(this.targetAngle - r.rotation.y), Math.cos(this.targetAngle - r.rotation.y));
    r.rotation.y += turn * Math.min(1, dt * 10);
    this.acting = Math.max(0, this.acting - dt * 3);
    const squash = Math.sin(this.acting * Math.PI) * .14;
    this.torso.scaling.set(1 + squash * .5, 1 - squash, 1 + squash * .5);
    this.head.position.y = .89 + Math.sin(this.time * 2.5) * .012;
    this.head.rotation.x = -squash * 1.6;
    const blink = this.time % 3.7 < .12 ? .15 : 1;
    for (const eye of this.eyes) eye.scaling.y = blink;

    for (const c of this.cells) {
      if (c.wet > 0) c.wet -= dt;
      const mat = this.mats[c.wet > 0 ? 'wet' : c.crop?.fertilized ? 'rich' : c.soil];
      if (c.base.material !== mat) c.base.material = mat;
      if (c.plant) this.growPlant(c.plant, dt);
    }
    this.flying = this.flying.filter(f => {
      f.t = Math.min(1, f.t + dt * 2.1);
      const p = f.plant.root;
      B.Vector3.LerpToRef(f.from, r.position, f.t * f.t, p.position);
      p.position.y = f.from.y + Math.sin(f.t * Math.PI) * 1.1 + f.t * .5;
      p.rotation.y += dt * 9;
      p.scaling.setAll(Math.max(.02, 1 - f.t * f.t));
      if (f.t < 1) return true;
      this.removePlant(f.plant);
      return false;
    });
    this.moveParticles(dt);
  }

  // Sincroniza la escena con la simulación. event es el último suceso de la granja.
  update(f, event = null) {
    this.target.set(f.x, .29, sceneZ(f.z));
    this.targetAngle = { Norte: Math.PI, Este: -Math.PI / 2, Sur: 0, Oeste: Math.PI / 2, North: Math.PI, East: -Math.PI / 2, South: 0, West: Math.PI / 2 }[f.direction] || 0;
    if (event?.type === 'gps') this.travel = { from: this.robot.position.clone(), k: 0 };
    for (let i = 0; i < 64; i++) {
      const crop = f.cells[i];
      const v = this.cells[i];
      const x = i % 8;
      const z = Math.floor(i / 8);
      if (v.crop !== crop) {
        if (v.plant) {
          if (event?.type === 'harvest' && event.x === x && event.z === z) this.flying.push({ plant: v.plant, from: v.plant.root.position.clone(), t: 0 });
          else this.removePlant(v.plant);
        }
        v.crop = crop;
        v.plant = crop ? this.makePlant(x, z, crop) : null;
      }
      if (!crop) continue;
      const target = .1 + .9 * crop.age / crop.max;
      if (target !== v.plant.target) { if (v.plant.target) v.plant.pulse = 1; v.plant.target = target; }
      const ripe = crop.age >= crop.max;
      if (ripe && !v.plant.ripe && v.plant.drawn) this.burst('gold', v.plant.root.position, 4, { spread: .45, up: 1.5, y: .4, size: .7 });
      v.plant.ripe = ripe;
    }
    if (!event || event.type === 'move' || event.type === 'gps') return;
    const here = new B.Vector3(event.x, .3, sceneZ(event.z));
    if (['harvest', 'plant', 'water', 'fertilize'].includes(event.type)) this.acting = 1;
    if (event.type === 'harvest') { this.burst('leaf2', here, 10, { up: 2.2 }); this.burst('earth', here, 5, { up: 1.4 }); }
    else if (event.type === 'plant') this.burst('earth', here, 11, { up: 1.7 });
    else if (event.type === 'water') { this.burst('drop', here, 18, { fall: true, y: .95, spread: .5 }); this.cells[event.z * 8 + event.x].wet = 2.2; }
    else if (event.type === 'fertilize') this.burst('gold', here, 14, { up: 1.5, y: .3, spread: .6 });
  }
  // Ángulo horario del norte en pantalla, en radianes.
  get heading() { return this.camera.alpha + Math.PI / 2; }
  resetCamera() { this.camera.alpha = -Math.PI / 2.5; this.camera.beta = Math.PI / 3.15; this.camera.radius = 12.4; }
};
})();
