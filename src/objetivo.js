/* El objetivo se enseña sobre la granja: un cartel encima de los cultivos y una marca en cada casilla que cuenta.
   Sale unos segundos al entrar en la misión y con «Ver en la granja»; con el programa en marcha, cada avance sale sobre NEO. */
(() => {
  const fila0 = (x, z) => z === 0, con = (...tipos) => (x, z, c) => tipos.includes(c?.type), toda = () => true;
  // [icono, casillas]; el texto está en ui.goals. Lo que hay que averiguar (el girasol campeón, el orden) no se señala.
  const OBJETIVOS = {
    hello: ['hierba', (x, z) => !x && !z], walk: ['hierba', fila0], loop: ['hierba', fila0],
    meadow: ['hierba', toda], seeds: ['arbusto', fila0], till: ['zanahoria', fila0],
    ripe: ['maiz', (x, z, c) => c && farm.ready(c)], water: ['zanahoria', fila0],
    diagonal: ['arbusto', (x, z) => x === z], count: ['maiz', toda], until: ['lechuga', fila0],
    chess: ['arbol', (x, z) => (x + z) % 2 === 0], function: ['maiz', toda], params: ['zanahoria', (x, z) => z < 2],
    types: ['maiz', con('maiz', 'zanahoria')], list: ['lechuga', fila0],
    giant: ['calabaza', toda], compost: ['maiz', fila0], champion: ['girasol', fila0],
    gps: ['maiz', con('maiz')], order: ['girasol', fila0], sort: ['cactus', fila0],
    corridor: ['tesoro', con('tesoro')], maze: ['tesoro', con('tesoro')], master: ['maiz', toda]
  };
  const DURA = 7000, cartel = $('cartel'), avance = $('avance'), lento = matchMedia('(prefers-reduced-motion: reduce)');
  let hasta = 0, pendiente = false, casillas = [], marcas = [], pieza = null, progreso = 0, avanceHasta = 0, cuadro = 0;

  function objetivo() {
    const m = current(), propio = !daily && OBJETIVOS[m.id];
    const texto = propio ? ui('goals.' + m.id) : here('goal');
    const [icono, vale] = propio || [m.crop || farm.cells.find(Boolean)?.type || 'arbusto', farm.cells.some(Boolean) ? (x, z, c) => !!c : toda];
    return { icono, texto, casillas: farm.cells.flatMap((c, i) => vale(i % farm.size, Math.floor(i / farm.size), c) ? [{ x: i % farm.size, z: Math.floor(i / farm.size), alto: c ? 1.05 : .55 }] : []) };
  }
  function marca() {
    if (!pieza) {
      const B = BABYLON;
      pieza = B.MeshBuilder.CreatePolyhedron('objetivo', { type: 1, size: .1 }, view.scene);
      const mat = pieza.material = new B.StandardMaterial('objetivo', view.scene);
      mat.diffuseColor = B.Color3.FromHexString('#F4C552'); mat.emissiveColor = B.Color3.FromHexString('#8A6A1E'); mat.specularColor = B.Color3.Black();
      pieza.isVisible = false;
    }
    const m = pieza.createInstance('objetivo'); m.isPickable = false; return m;
  }
  function quitar() { hasta = 0; cartel.hidden = true; for (const m of marcas) m.dispose(); marcas = []; }
  function mostrar() {
    quitar();
    if (!view?.puntoDe || !farm) return;
    const o = objetivo();
    casillas = o.casillas;
    if (!casillas.length) return;
    cartel.firstElementChild.innerHTML = Iconos.cosechas[o.icono] || '';
    cartel.lastElementChild.textContent = o.texto;
    cartel.hidden = false;
    // En el reto diario, averiguar qué casillas cuentan es el problema: solo sale el cartel.
    marcas = daily?.daily ? [] : casillas.map(marca);
    hasta = performance.now() + DURA;
    seguir();
  }
  // Si coincide con los botones de arriba, se aparta por el lado más corto.
  const poner = (nodo, [px, py]) => {
    let x = Math.max(6, Math.min(innerWidth - nodo.offsetWidth - 6, px - nodo.offsetWidth / 2)), y = Math.max(6, py - nodo.offsetHeight - 12);
    const hud = document.querySelector('.hud').getBoundingClientRect(), dx = hud.right + 8 - x, dy = hud.bottom + 8 - y;
    if (dx > 0 && dy > 0) { if (dx < dy) x += dx; else y += dy; }
    nodo.style.transform = `translate(${Math.round(x)}px, ${Math.round(y)}px)`;
  };
  // Un solo bucle, y solo mientras hay algo que mover.
  function pinta() {
    cuadro = 0;
    const ahora = performance.now();
    if (hasta && ahora > hasta) quitar();
    if (hasta) {
      const arriba = Math.max(...casillas.map(c => c.z)), primera = casillas.filter(c => c.z === arriba), x = primera.reduce((s, c) => s + c.x, 0) / primera.length;
      poner(cartel, view.puntoDe(x, arriba, casillas.length === 1 ? (look.hat === 'noHat' ? 1.7 : 2) : primera[0].alto + .3));
      marcas.forEach((m, i) => { const c = casillas[i], neo = c.x === farm.x && c.z === farm.z; m.position.copyFrom(view.at(c.x, c.z, (neo ? (look.hat === 'noHat' ? 1.4 : 1.72) : c.alto) + (lento.matches ? 0 : Math.sin(ahora / 260 - (c.x + c.z) * .6) * .06))); m.rotation.y = lento.matches ? 0 : ahora / 700; });
    }
    avance.hidden = ahora > avanceHasta;
    if (!avance.hidden) poner(avance, view.headPoint());
    if (hasta || !avance.hidden) seguir();
  }
  const seguir = () => { cuadro ||= requestAnimationFrame(pinta); };
  // Si hay una ventana abierta, espera a que se cierre.
  const ocupado = () => !!document.querySelector('dialog[open]') || Tour.open;
  const pedir = () => { pendiente = ocupado(); if (!pendiente) mostrar(); };
  document.addEventListener('close', () => { if (pendiente) setTimeout(() => { if (pendiente && !ocupado()) pedir(); }, 60); }, true);

  const dibujar = drawMission;
  drawMission = () => { dibujar(); requestAnimationFrame(pedir); }; // tras update(), que coloca la granja nueva
  const actualizar = update;
  update = evento => {
    actualizar(evento);
    if (running || evento) { pendiente = false; if (hasta) quitar(); }
    const n = Math.min(farm.progress, current().target);
    if (evento && n > progreso && view?.headPoint) {
      avance.textContent = n + ' / ' + current().target;
      avanceHasta = performance.now() + 1100;
      seguir();
    }
    progreso = n;
  };
  $('verObjetivo').onclick = mostrar;
  $('farm').addEventListener('pointerdown', () => { if (hasta) hasta = Math.min(hasta, performance.now() + 1500); });
})();
