/* Escena 3D con Babylon.js: granja, robot, crecimiento animado y partículas. */
(function () {
const B = window.BABYLON;
// La parcela se centra siempre en este punto, sea cual sea su tamaño.
const CENTER = 3.5;
const GROUND = .07;
const HORIZON = '#cfe0e2';
// Azar con semilla: el paisaje es siempre el mismo.
function seeded(seed) { return () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; }; }
// Ondulación suave para el relieve y los tonos del prado.
const waves = (x, z) => (Math.sin(x * .13 + 1.3) * Math.cos(z * .11) + Math.sin(x * .05 - z * .07 + 2) + Math.sin(x * .31 + z * .23) * .35) / 2.35;
const clamp = (n, a = 0, b = 1) => Math.min(b, Math.max(a, n));
// Llega un poco más allá de su tamaño y vuelve: da vida a cada brote.
const easeOutBack = k => 1 + 2.2 * (k - 1) ** 3 + 1.2 * (k - 1) ** 2;
const TAU = Math.PI * 2;
const calm = () => window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
const colors = { grass: '#95b46b', edge: '#5c8050', earth: '#775a43', soil: '#a48158', soil2: '#96734d', wet: '#6d4f36', rich: '#5f4a35', furrow: '#886442', wood: '#ceae7b', leaf: '#518746', leaf2: '#7cae50', lime: '#9cc95c', darkleaf: '#35683d', gold: '#f0bd3f', orange: '#e88235', pumpkin: '#e2701f', cream: '#f1e7ce', neo: '#f1e7ce', metal: '#223d39', teal: '#61b9a2', glass: '#183e4c', white: '#f2f1e0', yellow: '#f5d276', stone: '#5d6b62', roof: '#ae664e', drop: '#6fc3ea', lawn: '#7fae55', lawn2: '#8aba5e', mown: '#b9b377', mown2: '#c4bd82', wheat: '#d9c46a', hedge: '#4c7a3e', hedge2: '#5b8c49', cactus: '#4f9a63', cactus2: '#66b277', berry: '#d9556b', rot: '#6e5a48', rot2: '#57483c', brown: '#6b4426', chest: '#a8682f', red: '#c9483d', blue: '#3f62a8', barn: '#a5473a', botmetal: '#223d39', botteal: '#61b9a2', trim: '#efe6d2', shingle: '#5b4a44', silo: '#b9c2c0', lens: '#11181c', path: '#7f684a', water: '#2f6c86', shore: '#6d6446', reed: '#6f8c45' };

window.FarmView = class {
  constructor(canvas) {
    this.canvas = canvas;
    this.engine = new B.Engine(canvas, true, { preserveDrawingBuffer: true, stencil: true });
    const s = this.scene = new B.Scene(this.engine);
    s.clearColor = B.Color4.FromColor3(B.Color3.FromHexString(HORIZON), 1);
    s.fogMode = B.Scene.FOGMODE_LINEAR;
    s.fogColor = B.Color3.FromHexString(HORIZON);
    s.fogStart = 24;
    s.fogEnd = 74;
    s.ambientColor = new B.Color3(.6, .65, .55);
    const cam = this.camera = new B.ArcRotateCamera('camera', -Math.PI / 2.5, Math.PI / 3.15, 12.4, new B.Vector3(CENTER, .35, CENTER), s);
    cam.attachControl(canvas, true);
    cam.lowerRadiusLimit = 5; cam.upperRadiusLimit = 16; cam.lowerBetaLimit = .25; cam.upperBetaLimit = 1.36;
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
    this.buildTextures();
    this.buildLandscape();
    this.buildDecorModels();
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
  // Grano de tierra y hierba: una textura gris que matiza el color de cada material.
  buildTextures() {
    const random = seeded(7), size = 256;
    const make = (name, spots, low, scale) => {
      const texture = new B.DynamicTexture(name, size, this.scene, true);
      const c = texture.getContext();
      c.fillStyle = '#e4e4e4';
      c.fillRect(0, 0, size, size);
      for (let i = 0; i < spots; i++) {
        const v = Math.round(low + random() * (255 - low)), x = random() * size, y = random() * size, w = 1 + random() * 3, h = w + random() * 5;
        c.fillStyle = 'rgba(' + v + ',' + v + ',' + v + ',.55)';
        // Se repite en los bordes para que no se noten las juntas.
        for (const dx of [0, -size]) for (const dy of [0, -size]) c.fillRect(x + dx, y + dy, w, h);
      }
      texture.update();
      texture.uScale = texture.vScale = scale;
      return texture;
    };
    const soil = make('grain', 2600, 120, 1);
    const lawn = make('blades', 3600, 135, 1);
    this.fieldTexture = make('meadow', 4200, 150, 46);
    for (const m of ['soil', 'soil2', 'wet', 'rich', 'earth', 'path']) this.mats[m].diffuseTexture = soil;
    for (const m of ['lawn', 'lawn2', 'mown', 'mown2']) this.mats[m].diffuseTexture = lawn;
  }
  // Une piezas de colores en una sola malla para poder repetirla cientos de veces.
  merged(name, parts) {
    const random = seeded(name.length * 31);
    const meshes = parts.map(([mesh, hex, x, y, z, jitter = 0]) => {
      const color = B.Color3.FromHexString(hex);
      const positions = mesh.getVerticesData('position');
      const moved = new Map();
      for (let i = 0; i < positions.length; i += 3) {
        const key = [0, 1, 2].map(k => positions[i + k].toFixed(3)).join();
        if (!moved.has(key)) moved.set(key, [0, 1, 2].map(() => (random() - .5) * jitter));
        moved.get(key).forEach((d, k) => { positions[i + k] += d; });
      }
      mesh.updateVerticesData('position', positions);
      mesh.setVerticesData('color', Array.from({ length: positions.length / 3 }, () => [color.r, color.g, color.b, 1]).flat());
      mesh.position.set(x, y, z);
      return mesh;
    });
    const mesh = B.Mesh.MergeMeshes(meshes, true, true);
    mesh.convertToFlatShadedMesh();
    mesh.name = name;
    mesh.material = this.mats.painted;
    mesh.isVisible = false;
    return mesh;
  }
  buildLandscape() {
    const s = this.scene, M = B.MeshBuilder, random = seeded(2024);
    const painted = this.mats.painted = new B.StandardMaterial('painted', s);
    painted.specularColor = B.Color3.Black();

    // Cielo con degradado.
    const sky = M.CreateSphere('sky', { diameter: 190, segments: 12, sideOrientation: B.Mesh.BACKSIDE }, s);
    const skyTexture = new B.DynamicTexture('sky', { width: 4, height: 256 }, s, false);
    const c = skyTexture.getContext();
    const gradient = c.createLinearGradient(0, 0, 0, 256);
    for (const [at, color] of [[0, '#5f9fd4'], [.32, '#93c3e2'], [.48, HORIZON], [1, HORIZON]]) gradient.addColorStop(at, color);
    c.fillStyle = gradient;
    c.fillRect(0, 0, 4, 256);
    skyTexture.update();
    const skyMat = new B.StandardMaterial('sky', s);
    skyMat.emissiveTexture = skyTexture;
    skyMat.disableLighting = true;
    skyMat.fogEnabled = false;
    sky.material = skyMat;
    sky.position.set(CENTER, 0, CENTER);
    sky.isPickable = false;

    // Prado llano alrededor de la granja y colinas a lo lejos.
    const ground = this.ground = M.CreateGround('meadow', { width: 170, height: 170, subdivisions: 110, updatable: true }, s);
    ground.position.set(CENTER, 0, CENTER);
    const positions = ground.getVerticesData('position'), tint = [], normals = [];
    const shades = ['#6f9a4a', '#86ab56', '#a3b563'].map(h => B.Color3.FromHexString(h));
    for (let i = 0; i < positions.length; i += 3) {
      const x = positions[i], z = positions[i + 2], far = clamp((Math.hypot(x, z) - 13) / 42);
      positions[i + 1] = GROUND + far * far * (6 + waves(x, z) * 7) + clamp(far * 5) * waves(x * 2, z * 2) * .5;
      const k = clamp(waves(x * 2.1 + 9, z * 2.1) * .5 + .5) * 2;
      const color = k < 1 ? B.Color3.Lerp(shades[0], shades[1], k) : B.Color3.Lerp(shades[1], shades[2], k - 1);
      tint.push(color.r, color.g, color.b, 1);
    }
    ground.updateVerticesData('position', positions);
    B.VertexData.ComputeNormals(positions, ground.getIndices(), normals);
    ground.updateVerticesData('normal', normals);
    ground.setVerticesData('color', tint);
    ground.refreshBoundingInfo();
    ground.updateCoordinateHeights();
    const meadow = ground.material = new B.StandardMaterial('meadow', s);
    meadow.diffuseTexture = this.fieldTexture;
    meadow.specularColor = B.Color3.Black();
    ground.receiveShadows = true;
    ground.freezeWorldMatrix();

    // Modelos que se repiten.
    const cone = (bottom, top, height) => M.CreateCylinder('part', { diameterBottom: bottom, diameterTop: top, height, tessellation: 9, updatable: true }, s);
    const ball = (d, squash = 1) => { const b = M.CreateIcoSphere('part', { radius: d / 2, subdivisions: 2, updatable: true }, s); b.scaling.y = squash; b.bakeCurrentTransformIntoVertices(); return b; };
    const greens = ['#33603c', '#3b6b40', '#437546', '#4d8049', '#588b4d'];
    this.models = {
      pine: this.merged('pine', [[cone(.26, .14, .9), '#6b4c33', 0, .4, 0], ...greens.map((g, k) => [cone(1.5 - k * .27, .1, .85 - k * .06), g, 0, .85 + k * .42, 0, .1])]),
      oak: this.merged('oak', [[cone(.3, .17, 1.1), '#70543a', 0, .5, 0], [ball(1.35, .85), '#5c8a42', 0, 1.65, 0, .13], [ball(.95), '#6b9a4a', .5, 1.4, .15, .12], [ball(.9), '#4f7c3d', -.45, 1.45, -.2, .12], [ball(.8), '#7aa751', .05, 2.05, .1, .1]]),
      shrub: this.merged('shrub', [[ball(.6, .8), '#567f3f', 0, .18, 0, .08], [ball(.45, .8), '#6a944a', .26, .14, .08, .07], [ball(.4, .8), '#4b7239', -.22, .12, -.1, .07]]),
      rock: this.merged('rock', [[ball(.6, .65), '#8a8d85', 0, .08, 0, .14], [ball(.35, .7), '#777b74', .3, .04, .1, .09]]),
      tuft: this.merged('tuft', [-.07, 0, .07].map((x, k) => [cone(.05, .004, .2 + k % 2 * .1), ['#7da04b', '#94b358', '#6d9145'][k], x, .1, k % 2 * .06, .03])),
      flower: this.merged('flower', [[cone(.02, .015, .2), '#6d9145', 0, .1, 0], [ball(.09, .6), '#f3ecd4', 0, .21, 0], [ball(.045), '#e9b93d', 0, .235, 0]]),
      poppy: this.merged('poppy', [[cone(.02, .015, .24), '#6d9145', 0, .12, 0], [ball(.1, .7), '#d2553f', 0, .25, 0]])
    };
    // La hierba de la parcela tiene tres aspectos: rastrojo, brotes verdes y espigas doradas.
    const blade = (bottom, height, lean, turn) => { const b = M.CreateCylinder('part', { diameterBottom: bottom, diameterTop: .008, height, tessellation: 4, updatable: true }, s); b.rotation.set(Math.cos(turn) * lean, 0, -Math.sin(turn) * lean); return b; };
    const spread = (count, from, to, build) => Array.from({ length: count }, (_, k) => { const a = k * 2.4, d = from + (to - from) * Math.sqrt((k + .5) / count); return build(Math.sin(a) * d, Math.cos(a) * d, k, a); }).flat();
    const stubble = spread(22, 0, .42, (x, z, k) => [[M.CreateCylinder('part', { diameterBottom: .034, diameterTop: .03, height: .07 + k % 3 * .012, tessellation: 4, updatable: true }, s), ['#d8c987', '#c2b06c', '#e3d79c'][k % 3], x, .035, z]]);
    // Restos de paja tumbados.
    const straw = spread(7, .12, .38, (x, z, k, a) => { const b = M.CreateBox('part', { width: .2, height: .012, depth: .02, updatable: true }, s); b.rotation.y = a * 1.7; return [[b, '#e6d793', x, .012, z]]; });
    this.models.grassCut = this.merged('grassCut', [...stubble, ...straw]);
    this.models.grassGrow = this.merged('grassGrow', spread(20, 0, .4, (x, z, k, a) => { const h = .24 + k % 4 * .045; return [[blade(.055, h, .22, a), ['#5fa03a', '#79b847', '#4c8b33', '#8cc955'][k % 4], x, h / 2, z]]; }));
    this.models.grassRipe = this.merged('grassRipe', spread(15, 0, .36, (x, z, k, a) => {
      const h = .5 + k % 4 * .06, lean = .16, ear = M.CreateIcoSphere('part', { radius: .034, subdivisions: 1, updatable: true }, s);
      ear.scaling.y = 2.6;
      ear.rotation.set(Math.cos(a) * lean, 0, -Math.sin(a) * lean);
      const tip = h / 2 * Math.sin(lean);
      return [[blade(.045, h, lean, a), ['#cdb04a', '#b99d3e', '#a9a849'][k % 3], x, h / 2, z], [ear, ['#f2cd5c', '#e8bb45'][k % 2], x - Math.sin(a) * -tip, h, z - Math.cos(a) * -tip]];
    }));
    const pond = { x: CENTER - 8.2, z: CENTER + 6.4, r: 2.5 };
    const wet = (x, z, margin) => Math.hypot(x - pond.x, (z - pond.z) * 1.3) < pond.r + margin;
    const scatter = (names, count, from, to, [small, big]) => {
      for (let i = 0; i < count; i++) {
        const a = random() * TAU, d = Math.sqrt(from * from + random() * (to * to - from * from));
        const x = CENTER + Math.sin(a) * d, z = CENTER + Math.cos(a) * d;
        // Deja libres el estanque, el granero y el camino.
        if (wet(x, z, .5) || (x > CENTER + 4 && z < CENTER + 5 && Math.abs(x - this.pathX(z)) < 1.6) || (d < 9.5 && x > CENTER + 4 && Math.abs(z - CENTER) < 5)) continue;
        this.place(names[Math.floor(random() * names.length)], x, z, small + random() * (big - small), random() * TAU);
      }
    };
    scatter(['pine', 'pine', 'oak'], 300, 18, 62, [1.2, 2.5]);
    scatter(['oak', 'pine', 'shrub'], 26, 10.5, 18, [.8, 1.25]);
    scatter(['shrub', 'rock'], 34, 7.8, 20, [.6, 1.3]);
    scatter(['tuft'], 420, 6.4, 17, [.8, 1.7]);
    scatter(['flower', 'poppy'], 110, 6.6, 15, [.8, 1.3]);

    // Estanque con juncos.
    const disc = (name, radius, y, mat) => { const d = M.CreateDisc(name, { radius, tessellation: 28 }, s); d.rotation.x = Math.PI / 2; d.scaling.y = .77; d.position.set(pond.x, GROUND + y, pond.z); d.material = this.mats[mat]; d.receiveShadows = true; return d; };
    disc('shore', pond.r + .28, .012, 'shore');
    disc('water', pond.r, .024, 'water');
    this.mats.water.specularColor = new B.Color3(.5, .55, .55);
    this.mats.water.specularPower = 90;
    for (let k = 0; k < 16; k++) { const a = 2.2 + k * .17; this.cylinder('reed', .035, .01, .5 + random() * .35, pond.x + Math.sin(a) * pond.r, .3, pond.z + Math.cos(a) * pond.r * .77, 'reed', 5); }

    // Nubes bajas que cruzan el valle.
    const cloudMat = new B.StandardMaterial('cloud', s);
    cloudMat.emissiveColor = new B.Color3(.55, .57, .6);
    cloudMat.specularColor = B.Color3.Black();
    cloudMat.fogEnabled = false;
    const puff = M.CreateIcoSphere('cloud', { radius: 1, subdivisions: 3 }, s);
    puff.material = cloudMat;
    puff.isVisible = false;
    this.clouds = Array.from({ length: 9 }, (_, i) => {
      const cloud = new B.TransformNode('cloud', s);
      const a = i * TAU / 9 + random();
      cloud.position.set(CENTER + Math.sin(a) * (46 + random() * 24), 19 + random() * 9, CENTER + Math.cos(a) * (46 + random() * 24));
      for (let k = 0; k < 5; k++) { const p = puff.createInstance('puff'); p.parent = cloud; p.position.set((k - 2) * 2.1, random() * .8, random() * 1.6); p.scaling.set(2.4 + random(), 1.2 + (k === 2 ? .9 : random() * .5), 1.8); }
      return cloud;
    });
  }
  // Coloca una copia de un modelo sobre el terreno. Las del paisaje no se mueven.
  place(name, x, z, scale, turn, land = null) {
    const m = this.models[name].createInstance(name);
    m.position.set(x, this.ground.getHeightAtCoordinates(x, z) - .03, z);
    m.scaling.setAll(scale);
    m.rotation.y = turn;
    m.isPickable = false;
    if (land) { m.parent = land; this.shadow.addShadowCaster(m); }
    m.freezeWorldMatrix();
    return m;
  }
  // El camino baja desde el granero hacia el sur haciendo curvas.
  pathX(z) { const d = CENTER - z; return CENTER + 7.2 + Math.sin(d * .16) * 2.2 + clamp(d / 30) * 5; }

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
    this.buildDecor();
    this.resetCamera();
  }
  buildLand() {
    const s = this.scene, n = this.size;
    const land = this.land = new B.TransformNode('land', s);
    const half = n / 2 + .35, lo = CENTER - half, hi = CENTER + half;
    // Bancal de tierra bajo la parcela.
    this.box('bed', n + .3, .2, n + .3, CENTER, .08, CENTER, 'earth', land);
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
    this.buildBarn(land, hi + 1.6, CENTER + n * .08 - .5);
    // Árboles cercanos: apoyados en el prado y con sombra.
    for (const [name, x, z, size] of [['pine', lo - 1.7, hi + 1.1, 1.25], ['oak', lo - 1.9, CENTER - 1.4, 1], ['oak', CENTER - .6, hi + 1.9, 1.15], ['pine', CENTER + 1.5, hi + 2.3, 1.4], ['shrub', lo - .9, lo - .6, .9], ['rock', lo - .8, CENTER + 1.3, .9], ['rock', CENTER + 1, lo - .8, .7], ['shrub', CENTER - 2, lo - 1, .7]]) this.place(name, x, z, size, x * 3 + z, land);
  }
  buildBarn(land, x, z) {
    const barn = new B.TransformNode('barn', this.scene);
    barn.parent = land;
    barn.position.set(x, GROUND, z);
    this.box('walls', 1.9, 1.15, 2.1, 0, .57, 0, 'barn', barn);
    // Hastiales: un triángulo delante y otro detrás, bajo las dos aguas del tejado.
    const gable = new B.Mesh('gable', this.scene), data = new B.VertexData();
    data.positions = [-1.04, 1.04].flatMap(q => [-.95, 1.14, q, .95, 1.14, q, 0, 1.86, q]);
    data.indices = [0, 1, 2, 0, 2, 1, 3, 4, 5, 3, 5, 4];
    data.normals = [-1, 1].flatMap(q => [0, 0, q, 0, 0, q, 0, 0, q]);
    data.applyToMesh(gable);
    this.mesh(gable, 0, 0, 0, 'barn', barn);
    for (const side of [-1, 1]) this.box('roof', 1.38, .09, 2.4, side * .55, 1.5, 0, 'shingle', barn).rotation.z = -side * .66;
    this.box('door', .8, .85, .05, 0, .43, -1.06, 'trim', barn);
    this.box('doorway', .68, .77, .06, 0, .4, -1.065, 'barn', barn);
    for (const turn of [-1, 1]) this.box('brace', .06, .98, .03, 0, .4, -1.105, 'trim', barn, false).rotation.z = turn * .72;
    this.box('loft', .3, .3, .05, 0, 1.4, -1.05, 'trim', barn);
    this.box('loftdark', .22, .22, .06, 0, 1.4, -1.055, 'glass', barn);
    for (const q of [-.5, .5]) { this.box('frame', .05, .36, .42, -.96, .68, q, 'trim', barn); this.box('window', .06, .28, .34, -.965, .68, q, 'glass', barn); }
    this.cylinder('silo', .95, .95, 2, 1.55, 1, .35, 'silo', 16, barn);
    this.sphere('dome', .97, 1.55, 2, .35, 'shingle', barn);
    for (const y of [.5, 1.05, 1.6]) this.cylinder('hoop', .99, .99, .05, 1.55, y, .35, 'metal', 16, barn);
    // La bandera de ESALAB, en lo alto del tejado.
    this.cylinder('flagpole', .07, .04, 1.1, 0, 2.3, -.75, 'silo', 8, barn);
    this.sphere('finial', .13, 0, 2.88, -.75, 'gold', barn);
    this.barnFlag = this.buildFlag(barn, 2.78, 'esalab');
    this.barnFlag.position.z = -.75;
    // Camino desde la puerta: sigue el relieve hasta perderse en el bosque.
    const left = [], right = [], start = z - 1;
    for (let k = 0; k <= 60; k++) {
      const pz = start - k * .8, blend = clamp(k / 9), px = x + (this.pathX(pz) - x) * blend * blend * (3 - 2 * blend), w = .42 + Math.sin(k * 1.7) * .05;
      const y = q => this.ground.getHeightAtCoordinates(q, pz) + .035;
      left.push(new B.Vector3(px - w, y(px - w), pz));
      right.push(new B.Vector3(px + w, y(px + w), pz));
    }
    const path = B.MeshBuilder.CreateRibbon('path', { pathArray: [left, right], sideOrientation: B.Mesh.DOUBLESIDE }, this.scene);
    path.parent = land;
    path.material = this.mats.path;
    path.receiveShadows = true;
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
    this.box('chassis', .74, .23, .65, 0, .2, 0, 'botmetal', r);
    for (const x of [-.37, .37]) {
      this.cylinder('wheel', .31, .31, .16, x, .15, 0, 'botmetal', 12, r).rotation.z = Math.PI / 2;
      this.cylinder('hub', .16, .16, .17, x, .15, 0, 'botteal', 12, r).rotation.z = Math.PI / 2;
    }
    const torso = this.torso = new B.TransformNode('torso', s);
    torso.parent = r;
    this.box('body', .62, .39, .59, 0, .47, 0, 'neo', torso);
    this.box('chest', .36, .18, .04, 0, .48, -.305, 'botteal', torso);
    this.box('neck', .23, .14, .23, 0, .72, 0, 'botmetal', torso);
    const head = this.head = new B.TransformNode('head', s);
    head.parent = torso;
    this.box('head', .58, .36, .48, 0, 0, 0, 'neo', head);
    this.box('visor', .47, .22, .055, 0, .01, -.25, 'glass', head);
    this.eyes = [-.13, .13].map(x => this.box('eye', .055, .07, .015, x, .025, -.286, 'botteal', head));
    // Brazos articulados en el hombro: saludan, celebran y se rascan la cabeza.
    this.arms = [-1, 1].map(side => {
      const arm = new B.TransformNode('arm', s);
      arm.parent = torso;
      arm.position.set(side * .37, .6, 0);
      this.sphere('shoulder', .15, 0, 0, 0, 'botmetal', arm);
      this.box('sleeve', .09, .28, .1, side * .02, -.15, 0, 'neo', arm);
      this.sphere('hand', .13, side * .02, -.32, 0, 'botteal', arm);
      return arm;
    });
    // Mástil a la espalda: antena con luz y bandera. No estorba a los sombreros.
    const mast = this.mast = new B.TransformNode('mast', s);
    mast.parent = torso;
    mast.position.set(.25, .5, .33);
    this.box('mount', .13, .16, .1, 0, 0, -.02, 'botmetal', mast);
    this.cylinder('pole', .045, .025, 1.25, 0, .62, 0, 'silo', 8, mast);
    this.signal = this.sphere('signal', .1, 0, 1.28, 0, 'yellow', mast);
    this.flag = this.buildFlag(mast, 1.2, 'classic');
    this.buildHats();
    this.buildExtras();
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
  setPaint(hex) { this.paint = hex; this.dress(); }
  setSkin(champion) { this.champion = champion; this.dress(); }
  // Colores del robot: los elegidos o la coraza dorada de campeón.
  dress() {
    const gold = this.champion, set = (name, hex, glow, shine) => {
      const m = this.mats[name];
      m.diffuseColor = B.Color3.FromHexString(hex);
      m.emissiveColor = B.Color3.FromHexString(glow);
      m.specularColor = new B.Color3(shine, shine * .9, shine * .7);
      m.specularPower = 40;
    };
    set('neo', gold ? '#f3b62f' : this.paint || colors.neo, gold ? '#3d2600' : '#000000', gold ? .7 : .05);
    set('botmetal', gold ? '#3a2c63' : colors.botmetal, gold ? '#120a28' : '#000000', gold ? .4 : .05);
    set('botteal', gold ? '#7ff2ff' : colors.botteal, gold ? '#2fb6d0' : '#000000', .05);
    this.armor.setEnabled(!!gold);
  }
  buildExtras() {
    const s = this.scene, group = (name, parent) => { const g = new B.TransformNode(name, s); g.parent = parent; g.setEnabled(false); return g; };
    // Coraza de campeón: hombreras, aletas, estrella y aro de energía.
    const armor = this.armor = group('armor', this.torso);
    for (const side of [-1, 1]) {
      this.sphere('pad', .27, side * .38, .66, 0, 'neo', armor).scaling.y = .7;
      const fin = this.box('fin', .05, .34, .2, side * .2, .62, .36, 'neo', armor);
      fin.rotation.set(-.5, 0, side * -.35);
      this.cylinder('jet', .13, .17, .16, side * .17, .32, .34, 'botteal', 10, armor);
    }
    const star = B.MeshBuilder.CreateCylinder('star', { diameter: .2, height: .05, tessellation: 5 }, s);
    this.mesh(star, 0, .48, -.34, 'yellow', armor).rotation.x = Math.PI / 2;
    this.halo = B.MeshBuilder.CreateTorus('halo', { diameter: 1.15, thickness: .035, tessellation: 32 }, s);
    this.mesh(this.halo, 0, .36, 0, 'botteal', armor, false);
    // Prendas de la tienda.
    this.wear = { scarf: group('scarf', this.torso), glasses: group('glasses', this.head) };
    this.cylinder('wrap', .46, .4, .13, 0, .7, 0, 'red', 14, this.wear.scarf);
    const tail = this.box('tail', .13, .34, .05, .14, .54, -.33, 'red', this.wear.scarf);
    tail.rotation.z = .12;
    this.box('fringe', .13, .05, .055, .162, .385, -.33, 'white', this.wear.scarf).rotation.z = .12;
    for (const x of [-.13, .13]) this.box('lens', .2, .13, .03, x, .03, -.31, 'lens', this.wear.glasses);
    this.box('bridge', .08, .03, .03, 0, .06, -.31, 'lens', this.wear.glasses);
    for (const x of [-.3, .3]) this.box('temple', .02, .03, .3, x, .06, -.17, 'lens', this.wear.glasses);
  }

  // --- Adornos de la tienda ---
  buildDecorModels() {
    const M = B.MeshBuilder, s = this.scene, up = { updatable: true };
    const box = (width, height, depth, turn = [0, 0, 0]) => { const b = M.CreateBox('part', { width, height, depth, ...up }, s); b.rotation.set(...turn); return b; };
    const rod = (bottom, top, height, tessellation = 9, turn = [0, 0, 0]) => { const b = M.CreateCylinder('part', { diameterBottom: bottom, diameterTop: top, height, tessellation, ...up }, s); b.rotation.set(...turn); return b; };
    const ball = (d, x = 1, y = 1, z = 1) => { const b = M.CreateIcoSphere('part', { radius: d / 2, subdivisions: 2, ...up }, s); b.scaling.set(x, y, z); b.bakeCurrentTransformIntoVertices(); return b; };
    const wood = '#8a6242', dark = '#5b4a44', stone = '#9a9d95', H = Math.PI / 2;
    const add = (name, parts) => { this.models[name] = this.merged(name, parts); };
    // Los animales miran hacia el sur (-z).
    const bird = (body, wing) => [[ball(.34, .8, .85, 1.1), body, 0, .27, 0], [ball(.17), body, 0, .47, -.13], [ball(.16, .4, .8, 1.2), wing, .14, .28, .02], [ball(.16, .4, .8, 1.2), wing, -.14, .28, .02], [rod(.07, 0, .1, 4, [-H, 0, 0]), '#e8962e', 0, .46, -.26], [box(.02, .13, .02), '#e8962e', .06, .07, 0], [box(.02, .13, .02), '#e8962e', -.06, .07, 0], [ball(.03), '#1c2321', .07, .5, -.19], [ball(.03), '#1c2321', -.07, .5, -.19]];
    add('hen', [...bird('#f4efe2', '#d9cfb8'), [box(.03, .1, .13), '#cf3f35', 0, .58, -.12], [ball(.06), '#cf3f35', 0, .4, -.22], [ball(.18, .4, 1, .8), '#d9cfb8', 0, .38, .2]]);
    add('chick', [...bird('#f8d549', '#eab92c')]);
    add('sheep', [[ball(.75, .8, .75, 1.1), '#f3efe4', 0, .52, 0, .05], [ball(.3, .8, 1, 1), '#4a413c', 0, .68, -.46], [ball(.26, 1, .6, .8), '#f3efe4', 0, .82, -.4, .03], [ball(.12, 1.6, .5, .7), '#4a413c', .16, .72, -.4], [ball(.12, 1.6, .5, .7), '#4a413c', -.16, .72, -.4], ...[[-.16, -.2], [.16, -.2], [-.16, .22], [.16, .22]].map(([x, z]) => [rod(.07, .08, .3, 6), '#4a413c', x, .14, z])]);
    add('scarecrow', [[rod(.08, .07, 1.5), wood, 0, .7, 0], [box(1.1, .07, .07), wood, 0, 1, 0], [box(.42, .5, .22), '#4b78a8', 0, .85, 0], [box(.3, .16, .17), '#4b78a8', .32, 1, 0], [box(.3, .16, .17), '#4b78a8', -.32, 1, 0], [ball(.32), '#e6cf9a', 0, 1.27, 0], [rod(.62, .62, .04, 14), '#d9b84f', 0, 1.4, 0], [rod(.34, .24, .2, 12), '#d9b84f', 0, 1.51, 0], [box(.43, .06, .23), '#d9b84f', 0, .64, 0], [ball(.05), '#1c2321', .07, 1.3, -.15], [ball(.05), '#1c2321', -.07, 1.3, -.15], ...[-1, 1].map(k => [rod(.02, .12, .18, 5, [0, 0, k * H]), '#e8d27a', k * .54, 1, 0])]);
    add('well', [[rod(.95, .9, .5, 12), stone, 0, .24, 0, .03], [rod(.7, .7, .02, 12), '#2f6c86', 0, .5, 0], [box(.08, 1.1, .08), wood, .42, .85, 0], [box(.08, 1.1, .08), wood, -.42, .85, 0], [rod(.07, .07, .95, 8, [0, 0, H]), wood, 0, 1.15, 0], [box(.02, .3, .02), '#d9cfb8', 0, 1, 0], [rod(.16, .22, .2, 10), '#6d7a80', 0, .8, 0], [box(1.15, .06, .5, [.6, 0, 0]), '#a5473a', 0, 1.52, -.19], [box(1.15, .06, .5, [-.6, 0, 0]), '#a5473a', 0, 1.52, .19]]);
    add('hive', [[box(.5, .08, .5), wood, 0, .2, 0], ...[[-.2, -.2], [.2, -.2], [-.2, .2], [.2, .2]].map(([x, z]) => [box(.05, .2, .05), wood, x, .08, z]), [box(.42, .2, .42), '#f1e2b4', 0, .34, 0], [box(.42, .2, .42), '#e9c463', 0, .55, 0], [box(.5, .07, .5), dark, 0, .69, 0], [box(.18, .04, .03), '#1c2321', 0, .3, -.215]]);
    add('statue', [[box(.9, .16, .9), stone, 0, .06, 0], [box(.62, .42, .62), '#b4b6ad', 0, .34, 0], ...Array.from({ length: 7 }, (_, k) => [ball(.42, 1, 1.15, 1), k % 2 ? '#ffd24a' : '#f0b52e', Math.sin(k * TAU / 7) * .18, .78, Math.cos(k * TAU / 7) * .18]), [rod(.09, .06, .2, 6, [0, 0, .25]), '#fbe08a', .01, 1.08, 0], [box(.3, .14, .02), '#f0b52e', 0, .36, -.32]]);
    add('mill', [[rod(1.25, .8, 2.3, 8), '#efe6d2', 0, 1.1, 0], [rod(1.3, 1.24, .22, 8), stone, 0, .08, 0], [rod(.98, .1, .6, 8), '#a5473a', 0, 2.52, 0], [box(.36, .62, .06), wood, 0, .4, -.57], [box(.2, .24, .05), '#183e4c', 0, 1.45, -.48], [rod(.1, .1, .35, 8, [H, 0, 0]), dark, 0, 2.1, -.55]]);
    add('sails', [[rod(.2, .2, .08, 8, [H, 0, 0]), dark, 0, 0, 0], ...[0, 1, 2, 3].flatMap(k => { const a = k * H, at = d => [Math.sin(a) * d, Math.cos(a) * d]; return [[box(.05, 1.25, .04, [0, 0, -a]), wood, ...at(.62), 0], [box(.3, .92, .02, [0, 0, -a]), '#f6f0df', Math.sin(a) * .74 + Math.cos(a) * .14, Math.cos(a) * .74 - Math.sin(a) * .14, .01]]; })]);
    add('bee', [[ball(.07, 1, .9, 1.4), '#f0bd3f', 0, 0, 0], [box(.065, .06, .02), '#1c2321', 0, 0, .01], [ball(.06, 1.8, .2, .8), '#f4f8fa', 0, .04, 0]]);
  }
  prop(name, x, y, z, parent, scale = 1, turn = 0) {
    const m = this.models[name].createInstance(name);
    m.parent = parent;
    m.position.set(x, y, z);
    m.rotation.y = turn;
    m.scaling.setAll(scale);
    this.shadow.addShadowCaster(m);
    return m;
  }
  setDecor(ids) {
    // Al estrenar un adorno, la cámara se recoloca para que se vea.
    const more = this.decorIds && ids.length > this.decorIds.length;
    this.decorIds = ids;
    for (const [id, node] of Object.entries(this.wear)) node.setEnabled(ids.includes(id));
    if (!this.pet) { this.pet = this.prop('chick', 0, 0, 0, null, .72); this.pet.at = new B.Vector3(0, 0, 0); }
    this.pet.setEnabled(ids.includes('chick'));
    this.buildDecor();
    if (more) this.resetCamera();
  }
  buildDecor() {
    if (this.decor) { for (const m of this.decor.getChildMeshes()) this.shadow.removeShadowCaster(m); this.decor.dispose(); }
    const root = this.decor = new B.TransformNode('decor', this.scene);
    this.animals = [];
    this.bees = [];
    this.sails = null;
    if (!this.size || !this.decorIds) return;
    const places = Market.spots(this.size), half = this.size / 2 + .35;
    const height = (x, z) => this.ground.getHeightAtCoordinates(x, z);
    const put = (name, id, dx = 0, dz = 0, scale = 1, turn = 0) => { const x = CENTER + places[id][0] + dx, z = CENTER + places[id][1] + dz; return this.prop(name, x, height(x, z), z, root, scale, turn); };
    const roam = (name, id, offsets, scale, range, speed) => offsets.forEach(([dx, dz], k) => { const mesh = put(name, id, dx, dz, scale, k * 2.1); this.animals.push({ mesh, home: mesh.position.clone(), goal: mesh.position.clone(), wait: 1 + k * 1.3, range, speed, phase: k * 2 }); });
    for (const id of this.decorIds) {
      if (id === 'flowers') for (let k = 0; k < Math.round(half * 9); k++) for (const side of [0, 1]) {
        const q = -half + k * half * 2 / (half * 9 - 1), off = half + .2 + (k * 7 % 5) * .07;
        // Delante y a la izquierda de la valla; las piedras y el camino quedan libres.
        this.prop(k % 3 ? 'flower' : 'poppy', CENTER + (side ? -off : q), GROUND, CENTER + (side ? q : -off), root, 1.1 + k % 4 * .15, k);
      }
      else if (id === 'hens') roam('hen', id, [[0, 0], [.7, .3], [-.5, -.4]], 1.05, .9, .5);
      else if (id === 'sheep') roam('sheep', id, [[0, 0], [-1.2, .3]], 1, .6, .28);
      else if (id === 'scarecrow') put('scarecrow', id, 0, 0, 1, .25);
      else if (id === 'well') put('well', id, 0, 0, 1, -.3);
      else if (id === 'statue') put('statue', id, 0, 0, 1, .15);
      else if (id === 'hives') {
        const hives = [put('hive', id), put('hive', id, .75, .25, 1, .4)];
        for (let k = 0; k < 6; k++) this.bees.push({ mesh: this.prop('bee', 0, 0, 0, root), home: hives[k % 2].position, phase: k * 1.7 });
      } else if (id === 'windmill') {
        const mill = put('mill', id, 0, 0, 1.15, .25);
        this.sails = this.prop('sails', 0, 2.1, -.76, mill);
      }
    }
    this.moveDecor(0);
  }
  moveDecor(dt) {
    const still = this.calm;
    if (this.sails && !still) this.sails.rotation.z -= dt * .9;
    for (const a of this.animals) {
      if (still) continue;
      const m = a.mesh, dx = a.goal.x - m.position.x, dz = a.goal.z - m.position.z, d = Math.hypot(dx, dz);
      if (d > .05) {
        const step = Math.min(d, a.speed * dt), turn = Math.atan2(-dx, -dz) - m.rotation.y;
        m.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * Math.min(1, dt * 6);
        m.position.x += dx / d * step;
        m.position.z += dz / d * step;
        m.position.y = a.home.y + Math.abs(Math.sin(this.time * 9 + a.phase)) * .03;
        m.rotation.x = 0;
      } else {
        // Parados, picotean o pastan.
        m.rotation.x = -Math.max(0, Math.sin(this.time * (a.speed * 9) + a.phase)) * .38;
        if ((a.wait -= dt) <= 0) { a.wait = 2 + Math.random() * 4; const q = Math.random() * TAU, far = Math.random() * a.range; a.goal.set(a.home.x + Math.sin(q) * far, 0, a.home.z + Math.cos(q) * far * .7); }
      }
    }
    for (const b of this.bees) { const t = (still ? 0 : this.time) + b.phase; b.mesh.position.set(b.home.x + Math.sin(t * 1.3) * .5, b.home.y + .75 + Math.sin(t * 2.7) * .2, b.home.z + Math.cos(t * 1.1) * .45); b.mesh.rotation.y = t * 1.3; }
    const pet = this.pet;
    if (!pet?.isEnabled()) return;
    const r = this.robot.position, dx = r.x - pet.at.x, dz = r.z - pet.at.z, d = Math.hypot(dx, dz);
    if (d > 2.6 || !d) pet.at.set(r.x - .5, 0, r.z - .35);
    else if (d > .62) { const step = (d - .62) * Math.min(1, dt * 7) / d; pet.at.x += dx * step; pet.at.z += dz * step; }
    const hop = d > .7 && !still ? Math.abs(Math.sin(this.time * 13)) * .12 : 0;
    pet.position.set(pet.at.x, .27 + hop, pet.at.z);
    pet.rotation.y = Math.atan2(-dx, -dz);
  }

  // --- Carácter de NEO ---
  // confused, wave y sleep; con seconds a 0 dura hasta el siguiente cambio.
  setMood(name, seconds = 0) { this.moodName = name; this.moodLeft = seconds || Infinity; }
  moveMood(dt) {
    this.moodLeft -= dt;
    if (this.moodLeft <= 0) this.moodName = '';
    const name = this.party > 0 ? 'party' : this.moodName, t = this.calm ? 0 : this.time, sway = Math.sin(t * 2) * .05;
    // [brazo izquierdo, brazo derecho, giro de cabeza a un lado, cabeza hacia delante]
    const pose = name === 'party' ? [-2.7 + Math.sin(t * 16) * .25, 2.7 - Math.sin(t * 16) * .25, 0, 0]
      : name === 'confused' ? [-.1, 2.55 + Math.sin(t * 11) * .16, -.28, .05]
      : name === 'wave' ? [-.1, 2.5 + Math.sin(t * 9) * .35, .12, 0]
      : name === 'sleep' ? [-.05, .05, .16, -.28 + Math.sin(t * 1.4) * .04]
      : this.acting > 0 ? [-.5, .5, 0, 0] : [-.12 - sway, .12 + sway, 0, 0];
    const now = this.pose ||= [0, 0, 0, 0];
    pose.forEach((v, k) => { now[k] += (v - now[k]) * Math.min(1, dt * 9); });
    this.arms[0].rotation.z = now[0];
    this.arms[1].rotation.z = now[1];
    this.head.rotation.z = now[2];
    this.head.rotation.x += now[3];
    if (name === 'sleep') for (const eye of this.eyes) eye.scaling.y = .15;
    this.signal.scaling.setAll(name === 'sleep' ? .7 : 1);
  }
  // Punto de la pantalla sobre la cabeza de NEO, para el bocadillo.
  headPoint() {
    const w = this.canvas.clientWidth, h = this.canvas.clientHeight, at = this.robot.position.add(new B.Vector3(0, 1.2, 0));
    const p = B.Vector3.Project(at, B.Matrix.IdentityReadOnly, this.scene.getTransformMatrix(), this.camera.viewport.toGlobal(w, h));
    return [p.x, p.y];
  }
  setFlag(id) {
    this.flagId = id;
    this.flag.material = this.flagCloth(id);
    this.flag.span = Market.flagSpan(id);
  }

  // Tela de cada bandera: la de ESALAB es una imagen y las demás se dibujan en flag.js.
  flagCloth(id) {
    const cloths = this.cloths ||= {};
    if (cloths[id]) return cloths[id];
    let texture;
    if (id === 'esalab') texture = new B.Texture(FLAG_IMAGE, this.scene);
    else {
      texture = new B.DynamicTexture('flag-' + id, { width: 1024, height: 256 }, this.scene, true);
      texture.getContext().drawImage(flagCanvas(id), 0, 0);
      texture.update();
    }
    texture.anisotropicFilteringLevel = 16;
    const cloth = cloths[id] = new B.StandardMaterial('flag-' + id, this.scene);
    cloth.diffuseTexture = texture;
    cloth.emissiveColor = new B.Color3(.3, .3, .3);
    cloth.specularColor = B.Color3.Black();
    cloth.backFaceCulling = false;
    return cloth;
  }
  // Bandera: una tela cuyos vértices se mueven en waveFlag.
  buildFlag(parent, y, id) {
    const steps = this.flagSteps = 16, data = new B.VertexData();
    data.positions = new Array((steps + 1) * 6).fill(0);
    data.uvs = [];
    data.indices = [];
    for (let k = 0; k <= steps; k++) {
      data.uvs.push(k / steps, 1, k / steps, 0);
      if (k < steps) data.indices.push(k * 2, k * 2 + 2, k * 2 + 1, k * 2 + 1, k * 2 + 2, k * 2 + 3);
    }
    data.normals = data.positions.map((_, i) => i % 3 === 2 ? -1 : 0);
    const flag = new B.Mesh('flag', this.scene);
    data.applyToMesh(flag, true);
    flag.parent = parent;
    flag.position.y = y;
    // Los límites no se recalculan en cada fotograma: siempre se dibuja.
    flag.alwaysSelectAsActiveMesh = true;
    flag.material = this.flagCloth(id);
    flag.span = Market.flagSpan(id);
    this.shadow.addShadowCaster(flag);
    this.waveFlag(flag, 0, 0);
    return flag;
  }
  // turned: giro de lo que sostiene la bandera.
  waveFlag(flag, strength, turned) {
    const width = flag.span, height = .43, positions = [], normals = [];
    for (let k = 0; k <= this.flagSteps; k++) {
      const u = k / this.flagSteps, bend = 3.8 * width, free = Math.min(1, u * 2.5) * strength, phase = (this.wind || 0) - u * bend;
      const z = Math.sin(phase) * .07 * free, drop = Math.sin(phase * .5) * .025 * free;
      positions.push(u * width, drop, z, u * width, drop - height, z);
      const slope = -Math.cos(phase) * .27 * free, length = Math.hypot(slope, 1);
      for (let e = 0; e < 2; e++) normals.push(slope / length, 0, -1 / length);
    }
    flag.updateVerticesData('position', positions);
    flag.updateVerticesData('normal', normals);
    // El viento la lleva hacia la derecha de la cámara para que siempre se lea.
    const alpha = this.camera.alpha;
    flag.rotation.y = Math.atan2(-Math.cos(alpha), -Math.sin(alpha)) + .15 - turned;
  }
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
  // --- Plantas: cada pieza es una instancia de una malla compartida ---
  piece(shape, mat) {
    if (this.models[shape]) return this.models[shape].createInstance(shape);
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
    const add = (shape, mat, [px, py, pz], [sx, sy, sz], [from, to], { rx = 0, ry = 0, rz = 0, gone = null, tall = false } = {}) => {
      const mesh = this.piece(shape, mat);
      mesh.parent = root;
      mesh.position.set(px, py, pz);
      mesh.rotation.set(rx, ry, rz);
      mesh.setEnabled(false);
      this.shadow.addShadowCaster(mesh);
      plant.parts.push({ mesh, size: [sx, sy, sz], from, to, gone, tall });
    };
    const ring = (n, fn, turn = 0) => { for (let k = 0; k < n; k++) { const a = k * TAU / n + turn; fn(Math.sin(a), Math.cos(a), k); } };
    if (!['hierba', 'tesoro'].includes(cell.type)) add('ball', 'earth', [0, 0, 0], [.34, .08, .34], [0, .08]);
    if (cell.rotten) {
      ring(5, (sx, cz, k) => add('ball', k % 2 ? 'rot' : 'rot2', [sx * .14, .1, cz * .14], [.3, .17, .3], [0, .1]));
      add('stem', 'rot2', [.05, .15, 0], [1.4, .2, 1.4], [0, .1], { rz: .9 });
    } else if (cell.type === 'hierba') {
      const ry = (x * 5 + z * 3) % 7;
      const at = [0, 0, 0], size = [1, 1, 1];
      add('grassCut', '', at, size, [0, .05], { ry, gone: .62 });
      add('grassGrow', '', at, size, [.16, .86], { ry, gone: .99, tall: true });
      add('grassRipe', '', at, size, [.86, 1], { ry, tall: true });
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
        // tall: la pieza crece hacia arriba sin estrecharse.
        if (p.tall) { const w = Math.max(.01, Math.min(1, k * 5)); p.mesh.scaling.set(w, e, w); continue; }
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
      // La hierba lista se mece más, como un campo de espigas.
      const sway = plant.type === 'hierba' ? (plant.ripe ? .13 : .04) : .05;
      plant.root.rotation.z = Math.sin(this.time * 1.5 + plant.phase) * sway * plant.growth;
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
    this.moveMood(dt);
    this.moveDecor(dt);
    // La bandera ondea más deprisa cuando NEO se mueve y el mástil se cimbrea.
    const pace = Math.min(1, B.Vector3.Distance(this.target, r.position) * 2);
    this.wind = (this.wind || 0) + dt * (4 + pace * 9);
    if (this.champion && !this.calm) {
      this.halo.position.y = .36 + Math.sin(this.time * 2.2) * .1;
      this.halo.rotation.set(Math.sin(this.time * 1.7) * .12, 0, Math.cos(this.time * 1.7) * .12);
      if (Math.random() < dt * (3 + pace * 45)) this.burst('gold', r.position, 1, { up: .8, y: .25, spread: .5, size: .7 });
    }
    const breeze = this.calm ? 0 : 1;
    this.waveFlag(this.flag, breeze, r.rotation.y);
    if (this.barnFlag) this.waveFlag(this.barnFlag, breeze, 0);
    // La bandera VIP destella.
    if (this.flagId === 'vip') {
      const glow = .36 + Math.sin(this.time * 3) * .1 * breeze;
      this.flag.material.emissiveColor.set(glow, glow, glow);
      if (breeze && Math.random() < dt * 5) { const a = this.flag.getAbsolutePosition(), q = Math.random() * 1.6, side = this.camera.alpha; this.burst('gold', new B.Vector3(a.x - Math.sin(side) * q, a.y - .2, a.z + Math.cos(side) * q), 1, { up: .5, y: 0, spread: .2, size: .6 }); }
    }
    this.mast.rotation.x = this.calm ? 0 : pace * .16 + Math.sin(this.time * 2) * .015;
    if (!this.calm) for (const cloud of this.clouds) { cloud.position.x += dt * .35; if (cloud.position.x > 80) cloud.position.x = -75; }

    for (const c of this.cells) {
      if (c.wet > 0) c.wet -= dt;
      const mat = this.mats[c.wet > 0 ? 'wet' : !c.tilled ? (c.crop?.type === 'hierba' && c.plant?.growth < .5 ? (c.lawn === 'lawn' ? 'mown' : 'mown2') : c.lawn) : c.crop?.fertilized ? 'rich' : c.soil];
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
    // Al reiniciar la misma misión, las plantas aparecen ya crecidas en vez de rebrotar todas.
    const restarted = this.farm && this.farm !== f && this.farm.mission === f.mission;
    this.farm = f;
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
      if (restarted) { plant.growth = target; plant.drawn = false; }
      const ripe = f.ready(crop);
      if (ripe && !plant.ripe && plant.drawn && crop.type !== 'hierba') this.burst('gold', plant.root.position, 4, { spread: .45, up: 1.5, y: .4, size: .7 });
      plant.ripe = ripe;
    });
    for (const plant of known.values()) if (fly && plant.root.isEnabled()) this.flying.push({ plant, from: plant.root.position.clone(), t: 0 }); else this.removePlant(plant);

    if (!event || event.type === 'move' || event.type === 'gps') return;
    const here = this.at(event.x, event.z, .3);
    if (['harvest', 'plant', 'water', 'fertilize', 'till', 'swap', 'giant', 'treasure', 'rot'].includes(event.type)) this.acting = 1;
    if (event.type === 'harvest') { const hay = event.crop === 'hierba'; this.burst(hay ? 'gold' : 'leaf2', here, hay ? 16 : 10, { up: 2.2, spread: hay ? .8 : .5 }); if (!hay) this.burst('earth', here, 5, { up: 1.4 }); }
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
  zoom(amount) { this.camera.radius = clamp(this.camera.radius + amount, 5, 16); }
  resetCamera() { this.camera.alpha = -Math.PI / 2.5; this.camera.beta = 1.08; this.camera.radius = 5.9 + this.size * .9 + (this.decorIds?.some(id => ['hens', 'well', 'statue'].includes(id)) ? .6 : 0); }
};
})();
