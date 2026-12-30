/* Monta a NEO con el aspecto elegido (skins.js), igual en la granja, en la tienda y en la clasificación,
   y saca sus retratos con un motor aparte. */
(function (root) {
  const rgb = CargarModelo.rgb, { byId, slots } = Skins, POSE = MODELOS.neo_montaje;
  const claro = ([r, g, b]) => r * .3 + g * .59 + b * .11, mezcla = (a, b, k) => a.map((v, i) => v + (b[i] - v) * k);
  const PINTURA = claro(rgb(PALETA_MODELOS.pintura)), TURQUESA = claro(rgb(PALETA_MODELOS.turquesa2));
  const HUESO = rgb('#F3EDDC'), NEGRO = rgb('#24302F'), OXIDO = [rgb('#A6592C'), rgb('#7A4427')], AVISO = rgb('#F2C230');
  // Azar fijo para cada cara: el mismo dibujo en todas partes.
  const azar = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };

  // Colores de una pieza según la pintura, los detalles y el acabado. parte: base, torso, cabeza o brazo.
  function tinte(look, parte) {
    const pintura = rgb(byId[look.paint].hex), detalle = rgb(byId[look.trim].hex), f = look.finish, prenda = !parte;
    return (nombre, caras) => {
      const propio = rgb(PALETA_MODELOS[nombre]);
      if (nombre.startsWith('turquesa')) return (f === 'champion' && !prenda ? rgb('#7FF2FF') : detalle).map(v => v * claro(propio) / TURQUESA);
      if (prenda) return propio;
      if (f === 'champion' && /^(metal|goma)/.test(nombre)) return mezcla(rgb('#3A2C63'), propio, .35);
      if (!nombre.startsWith('pintura')) return propio;
      const k = claro(propio) / PINTURA, [x, y, z] = [0, 1, 2].map(j => (caras[0][j] + caras[1][j] + caras[2][j]) / 3);
      let color = pintura;
      if (f === 'champion') color = rgb('#F6BE3B');
      else if (f === 'chrome') color = mezcla(rgb('#A3B4BF'), pintura, .2);
      else if (f === 'duo' && (parte === 'cabeza' || parte === 'brazo')) color = detalle;
      else if (f === 'camo') { const n = azar(Math.round(x * 7), Math.round(y * 8), Math.round(z * 7)); color = n < .36 ? pintura : n < .7 ? pintura.map(v => v * .66) : mezcla(pintura.map(v => v * .4), detalle, .18); }
      else if (f === 'rust') { const n = azar(Math.round(x * 13), Math.round(y * 13), Math.round(z * 13)); const [a, b, c] = caras, u = b.map((q, i) => q - a[i]), w = c.map((q, i) => q - a[i]), grande = Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) > .012; color = !grande && n < .34 ? OXIDO[n < .17 ? 0 : 1] : pintura.map(v => v * (.84 + n * .16)); }
      else if (f === 'hazard' && nombre === 'pintura2') color = NEGRO;
      else if (f === 'hazard') color = parte === 'brazo' && y > -.02 ? NEGRO : mezcla(AVISO, pintura, .12);
      return color.map(v => Math.min(1, v * k));
    };
  }

  // Materiales que comparten todos los NEO de una escena.
  function materiales(scene, liso) {
    if (scene.neoMats) return scene.neoMats;
    const B = root.BABYLON, brillo = CargarModelo.material(scene), ojos = {};
    brillo.specularColor = new B.Color3(.55, .52, .45); brillo.specularPower = 28; brillo.emissiveColor = new B.Color3(.06, .05, .03);
    return scene.neoMats = { liso: liso || CargarModelo.material(scene), brillo, ojos: hex => ojos[hex] ||= Object.assign(new B.StandardMaterial('ojos', scene), { emissiveColor: B.Color3.FromHexString(hex), disableLighting: true, backFaceCulling: false }) };
  }

  // Los nudos que se animan: torso, cabeza, brazos y mástil. alCrear(malla) sirve para darle sombra.
  function crear(scene, { liso = null, alCrear = () => {}, alQuitar = () => {} } = {}) {
    const B = root.BABYLON, nudo = (nombre, padre, sitio = [0, 0, 0]) => { const n = new B.TransformNode(nombre, scene); n.parent = padre; n.position.set(...sitio); return n; };
    const raiz = nudo('NEO', null), torso = nudo('torso', raiz, POSE.torso), head = nudo('head', torso, POSE.cabeza), arms = [POSE.brazo_i, POSE.brazo_d].map(s => nudo('arm', torso, s)), mast = nudo('mast', torso, POSE.mastil);
    const mats = materiales(scene, liso), neo = { raiz, torso, head, arms, mast, eyes: [], halo: null, code: null, ring: null, look: null };
    let mallas = [];
    neo.vestir = look => {
      for (const m of mallas) { alQuitar(m); m.dispose(); }
      mallas = [];
      neo.look = look; neo.halo = neo.ring = null;
      const code = neo.code = look.finish === 'code' ? mats.code ||= codeSuit(scene) : null;
      const metal = look.finish === 'champion' || look.finish === 'chrome';
      const pon = (m, padre) => { m.parent = padre; m.receiveShadows = true; mallas.push(m); alCrear(m); return m; };
      const pieza = (modelo, padre, parte = '', material = parte && metal ? mats.brillo : mats.liso, color = tinte(look, parte)) => pon(CargarModelo.malla(modelo, MODELOS[modelo], PALETA_MODELOS, scene, material, color), padre);
      const de = slot => byId[look[slot]].model;
      // Con el traje de código (secreto.js), cada pieza del cuerpo se reparte en tres materiales.
      const deCodigo = (modelo, padre, parte) => {
        for (const [material, grupo] of [[code.suit, n => n.startsWith('pintura')], [code.neon, n => n.startsWith('turquesa')], [code.dark, n => !/^(pintura|turquesa)/.test(n)]]) {
          if (!MODELOS[modelo].c.some(grupo)) continue;
          const m = pieza(modelo, padre, '', material, n => grupo(n) ? [1, 1, 1] : null), p = m.getVerticesData(B.VertexBuffer.PositionKind), uv = [];
          // Los modelos no traen coordenadas de textura: se proyecta de lado.
          for (let i = 0; i < p.length; i += 3) uv.push((p[i] + p[i + 2]) * 1.1, p[i + 1] * 1.1);
          m.setVerticesData(B.VertexBuffer.UVKind, uv);
          // El borde encendido lo distingue de lejos. En la cabeza taparía los ojos.
          Object.assign(m, { useVertexColors: false, renderOutline: parte !== 'cabeza', outlineWidth: .014, outlineColor: code.neon.emissiveColor });
        }
      };
      const cuerpo = (modelo, padre, parte) => code ? deCodigo(modelo, padre, parte) : pieza(modelo, padre, parte);
      cuerpo(de('base'), raiz, 'base');
      cuerpo('neo_torso', torso, 'torso');
      cuerpo(de('head'), head, 'cabeza');
      cuerpo('neo_brazo_i', arms[0], 'brazo'); cuerpo('neo_brazo_d', arms[1], 'brazo');
      if (code) neo.ring = pon(code.ring(), raiz);
      neo.eyes = POSE.ojos.map((sitio, i) => {
        const ojo = pieza(de('eyes'), head, '', mats.ojos(code && look.glow === 'glowTeal' ? '#EAFFF0' : byId[look.glow].hex), () => [1, 1, 1]);
        ojo.position.set(...sitio); ojo.scaling.x = i ? 1 : -1; ojo.receiveShadows = false; ojo.isVisible = !byId[look.face].covers;
        return ojo;
      });
      if (de('hat')) pieza(de('hat'), head).position.y = POSE.tapa;
      if (de('face')) pieza(de('face'), head);
      if (de('neck')) pieza(de('neck'), torso);
      if (de('back')) pieza(de('back'), torso);
      mast.setEnabled(look.back === 'flag');
      if (look.back === 'flag') {
        pieza('neo_mastil', mast, 'base', mats.liso);
        pon(B.MeshBuilder.CreateIcoSphere('signal', { radius: .055, subdivisions: 1 }, scene), mast).material = mats.ojos('#F4C552');
        mallas.at(-1).position.y = 1.1;
      }
      if (look.finish === 'champion') {
        pieza('espalda_coraza', torso, '', mats.brillo);
        neo.halo = pon(B.MeshBuilder.CreateTorus('halo', { diameter: 1.15, thickness: .035, tessellation: 32 }, scene), torso);
        neo.halo.position.y = .36; neo.halo.material = mats.ojos('#7FF2FF');
      }
      return neo;
    };
    neo.quitar = () => { for (const m of mallas) { alQuitar(m); m.dispose(); } raiz.dispose(); };
    return neo;
  }

  // --- Retratos: un motor pequeño, fuera de la página, que dibuja un NEO y lo copia donde haga falta ---
  // Encuadres: [altura a la que mira, alto que abarca, giro].
  const PLANOS = { cuerpo: [.64, 1.62, .42], cartel: [.8, 1.95, .42], taller: [.78, 2.05, 0], cara: [1.1, 1.02, .34], paint: [.62, 1.5, .5], trim: [.62, 1.5, .5], finish: [.62, 1.5, .5], eyes: [1.02, .72, .12], glow: [1.02, .72, .12], head: [1.03, .9, .45], base: [.3, .98, .55], hat: [1.22, 1.12, .4], face: [1.02, .8, .3], neck: [.76, .85, .28], back: [.72, 1.75, 2.55], pet: [.3, .9, .5] };
  let taller = null, roto = false;
  function abrir() {
    if (taller || roto) return taller;
    const B = root.BABYLON;
    try {
      const canvas = document.createElement('canvas'); canvas.width = 300; canvas.height = 360;
      const engine = new B.Engine(canvas, true, { preserveDrawingBuffer: true, alpha: true, premultipliedAlpha: false }, false);
      const scene = new B.Scene(engine); scene.clearColor = new B.Color4(0, 0, 0, 0);
      const cielo = new B.HemisphericLight('cielo', B.Vector3.Up(), scene), sol = new B.DirectionalLight('sol', B.Vector3.Down(), scene), sombra = new B.ShadowGenerator(1024, sol);
      CargarModelo.luz(scene, cielo, sol, sombra);
      sol.direction = new B.Vector3(.55, -1, .75);
      const camera = new B.FreeCamera('camara', new B.Vector3(0, 1.75, -13.4), scene); camera.minZ = 5; camera.maxZ = 30;
      const neo = crear(scene, { alCrear: m => sombra.addShadowCaster(m), alQuitar: m => sombra.removeShadowCaster(m) });
      // Mancha de sombra bajo las ruedas.
      const t = new B.DynamicTexture('suelo', 128, scene, false), c = t.getContext(), g = c.createRadialGradient(64, 64, 10, 64, 64, 64);
      g.addColorStop(0, 'rgba(12,20,10,.62)'); g.addColorStop(1, 'rgba(12,20,10,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); t.update(); t.hasAlpha = true;
      const suelo = B.MeshBuilder.CreateGround('suelo', { width: 1.25, height: 1.15 }, scene), ms = suelo.material = new B.StandardMaterial('suelo', scene);
      Object.assign(ms, { diffuseTexture: t, useAlphaFromDiffuseTexture: true, disableLighting: true, emissiveColor: B.Color3.White() }); suelo.position.y = .001;
      // Bandera quieta, con una onda fija.
      const tela = B.MeshBuilder.CreateGround('tela', { width: 1, height: 1, subdivisionsX: 14, subdivisionsY: 1, updatable: true }, scene), v = tela.getVerticesData('position');
      for (let i = 0; i < v.length; i += 3) { const u = v[i] + .5, alto = v[i + 2]; v[i] = u; v[i + 1] = alto * .43; v[i + 2] = Math.sin(u * 7) * .05 * u; }
      tela.updateVerticesData('position', v); tela.parent = neo.mast; tela.position.y = .88;
      return taller = { canvas, engine, scene, camera, neo, suelo, tela, telas: {}, mascotas: {}, clave: '' };
    } catch { roto = true; return null; }
  }
  // Dibuja el aspecto en el lienzo 2D. giro se suma al del encuadre. Devuelve si ha podido.
  function pintar(destino, look, { plano = 'cuerpo', giro = 0, bandera = 'classic' } = {}) {
    const T = abrir();
    if (!T) return false;
    const B = root.BABYLON, { width, height } = destino, clave = JSON.stringify(look);
    if (T.canvas.width !== width || T.canvas.height !== height) T.engine.setSize(width, height);
    if (T.clave !== clave) { T.neo.vestir(look); T.clave = clave; }
    const [mira, alto, vuelta] = PLANOS[plano], mascota = plano === 'pet' && byId[look.pet].model;
    T.neo.raiz.setEnabled(!mascota);
    T.neo.raiz.rotation.y = vuelta + giro;
    for (const m of Object.values(T.mascotas)) m.setEnabled(false);
    if (mascota) {
      const m = T.mascotas[mascota] ||= CargarModelo.malla(mascota, MODELOS[mascota], PALETA_MODELOS, T.scene, materiales(T.scene).liso);
      m.setEnabled(true); m.rotation.y = vuelta + giro;
      const { min, max } = (m.rotation.y, m.computeWorldMatrix(true), m.getBoundingInfo().boundingBox.minimumWorld && { min: m.getBoundingInfo().boundingBox.minimum, max: m.getBoundingInfo().boundingBox.maximum }), k = .72 / Math.max(max.x - min.x, max.y - min.y, max.z - min.z);
      m.scaling.setAll(k); m.position.y = .3 - (min.y + max.y) / 2 * k;
    }
    const conTela = !mascota && look.back === 'flag';
    T.tela.setEnabled(conTela);
    if (conTela) {
      if (!T.telas[bandera]) {
        const x = new B.DynamicTexture('b', { width: 1024, height: 464 }, T.scene, true); x.getContext().drawImage(flagCanvas(bandera), 0, 0); x.update(); x.hasAlpha = true;
        T.telas[bandera] = Object.assign(new B.StandardMaterial('b', T.scene), { diffuseTexture: x, emissiveColor: new B.Color3(.35, .35, .35), specularColor: B.Color3.Black(), backFaceCulling: false });
      }
      T.tela.material = T.telas[bandera]; T.tela.scaling.set(.64, .68, 1);
      // Siempre de cara, hacia la derecha de quien mira.
      T.tela.rotation.y = -T.neo.raiz.rotation.y;
    }
    T.camera.position.set(0, mira + 1.5, -13.4);
    T.camera.setTarget(new B.Vector3(0, mira, 0));
    T.camera.fov = 2 * Math.atan(alto / 2 / 13.48);
    T.scene.render();
    const c = destino.getContext('2d');
    c.clearRect(0, 0, width, height);
    c.drawImage(T.canvas, 0, 0);
    return true;
  }
  // Retratos de uno en uno, para no parar la página. sigue(): deja de dibujar lo que ya no se ve.
  let cola = Promise.resolve(), listo = null;
  const hechos = new Map();
  // Sin WebGL, la foto fija del color más parecido.
  function deSerie(destino, look) {
    const n = Math.max(0, ['cream', 'red', 'blue', 'yellow', 'violet', 'green'].indexOf(look.paint)), foto = new Image();
    foto.onload = () => { const alto = destino.height, ancho = alto * 300 / 360; destino.getContext('2d').drawImage(foto, (destino.width - ancho) / 2, 0, ancho, alto); };
    foto.src = 'img/neo-' + n + '.webp';
  }
  // Los sombreadores se compilan aparte: hasta entonces saldría vacío.
  const preparado = () => listo ||= abrir() ? (taller.neo.vestir(Skins.clean({ finish: 'champion' })), taller.clave = '', taller.scene.whenReadyAsync()) : Promise.resolve();
  function retratar(destino, look, opciones, sigue = () => destino.isConnected) {
    const clave = JSON.stringify([look, opciones, destino.width, destino.height]), hecho = hechos.get(clave);
    if (hecho) { destino.getContext('2d').drawImage(hecho, 0, 0); return cola; }
    const guarda = () => {
      const copia = Object.assign(document.createElement('canvas'), { width: destino.width, height: destino.height });
      copia.getContext('2d').drawImage(destino, 0, 0);
      if (hechos.size > 240) hechos.delete(hechos.keys().next().value);
      hechos.set(clave, copia);
    };
    cola = cola.then(preparado).then(() => new Promise(ok => setTimeout(() => {
      if (!sigue()) return ok();
      try {
        if (!pintar(destino, look, opciones)) { deSerie(destino, look); return ok(); }
        if (taller.scene.isReady()) { guarda(); return ok(); }
        taller.scene.whenReadyAsync().then(() => { pintar(destino, look, opciones); guarda(); ok(); });
      } catch (error) { console.error(error); ok(); }
    })));
    return cola;
  }
  root.Neo = { crear, pintar, retratar, preparado, disponible: () => !!abrir() };
})(window);
