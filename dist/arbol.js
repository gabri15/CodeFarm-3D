/* Árbol de tecnologías: el tronco a la izquierda y cada rama según lo que hace falta para llegar.
   Se carga después de app.js y sustituye a su dibujo por columnas; la ficha de abajo es la del juego. */
(() => {
  // De los requisitos, el que hace de rama madre: por defecto, el primero.
  const madre = Object.fromEntries(techs.filter(x => x.requires.length).map(x => [x.id, x.requires[0]]));
  const hijas = id => techs.filter(x => madre[x.id] === id);
  // Misión que estrena cada tecnología, o la primera a la que lleva su rama.
  const pide = id => { const i = missionNeeds.findIndex(n => n.includes(id)); return i < 0 ? Infinity : i; };
  const lleva = id => Math.min(pide(id), ...hijas(id).map(x => lleva(x.id)));
  // Lo que antes se necesita va más arriba; las mejoras que no pide ninguna misión, al final de su rama.
  const sitio = {}, orden = [];
  let fila = 0;
  (function colocar(id, columna) {
    const suyas = hijas(id).sort((a, b) => (lleva(a.id) > lleva(b.id)) - (lleva(a.id) < lleva(b.id)));
    orden.push(id);
    const arriba = fila;
    suyas.forEach(x => colocar(x.id, columna + 1));
    if (!suyas.length) fila++;
    sitio[id] = { columna, fila: suyas.length ? sitio[suyas[0].id].fila : arriba };
  })('core', 0);
  const COLUMNAS = Math.max(...Object.values(sitio).map(s => s.columna)) + 1, FILAS = fila;

  const marco = $('treeRoot'), ficha = $('treeBranches');
  let elegida = null;
  const camino = () => needFor(pending ?? Math.min(unlocked, missions.length - 1));

  const motivo = id => { const m = pide(id); return m === Infinity ? ui('techExtra') : ui('techFor', m + 1, text(m, 'title')); };

  function nodo(id, ruta) {
    const tech = byId[id], { columna, fila } = sitio[id], tiene = research.has(id), puede = research.canBuy(id), abierta = !research.missing(id).length;
    const b = el('button', 'nodo ' + (tiene ? 'tiene' : puede ? 'puede' : abierta ? 'abierta' : 'cerrada') + (ruta.includes(id) ? ' ruta' : '') + (pide(id) === Infinity && id !== 'core' ? ' mejora' : ''));
    b.dataset.tech = id;
    b.style.gridArea = (fila + 1) + ' / ' + (columna + 1);
    b.setAttribute('aria-pressed', id === elegida);
    const dato = tiene ? '' : tech.cost;
    b.append(el('span', 'nodoIcono', tech.icon), el('b', '', techName(id)), el('small', '', dato));
    b.title = tiene ? ui('techOwned') : motivo(id);
    b.onclick = () => elegir(id);
    return b;
  }
  function ramas() {
    const x = c => (c + .5) / COLUMNAS * 100, y = f => (f + .5) / FILAS * 100, NS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('viewBox', '0 0 100 100'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('aria-hidden', 'true');
    const linea = (de, a, clase) => {
      const p = document.createElementNS(NS, 'path'), s = sitio[de], d = sitio[a];
      p.setAttribute('d', `M${x(s.columna)} ${y(s.fila)}H${(s.columna + 1) / COLUMNAS * 100}V${y(d.fila)}H${x(d.columna)}`);
      p.setAttribute('class', clase);
      svg.append(p);
    };
    // Las encendidas se pintan al final, encima.
    for (const viva of [false, true]) for (const [a, de] of Object.entries(madre)) if (research.has(a) === viva) linea(de, a, viva ? 'viva' : research.has(de) ? 'brote' : '');
    return svg;
  }
  function dibujaFicha(ruta) {
    const id = elegida, carta = techCard(byId[id], ruta), faltan = research.missing(id), falta = research.falta(id);
    delete carta.dataset.tech;
    if (!research.has(id)) {
      const boton = carta.querySelector(':scope > button');
      carta.querySelector('p').after(el('p', 'para', motivo(id)));
      if (!faltan.length && falta) {
        boton.textContent = ui('lack', falta);
        const guarda = research.reserva(id);
        if (research.points >= byId[id].cost && guarda) boton.before(el('p', 'para', ui('techSaved', ui('rp', guarda))));
      }
    }
    ficha.replaceChildren(carta);
  }
  function elegir(id) {
    elegida = id;
    for (const b of marco.querySelectorAll('.nodo')) {
      b.setAttribute('aria-pressed', b.dataset.tech === id);
      b.classList.toggle('requisito', byId[id].requires.includes(b.dataset.tech) && !research.has(b.dataset.tech));
    }
    dibujaFicha(camino());
  }
  drawTree = () => {
    drawResearch();
    const ruta = camino(), foco = marco.contains(document.activeElement) || ficha.contains(document.activeElement);
    // Se abre por lo que toca ahora: lo que pide la misión o, si no pide nada, lo que ya se puede pagar.
    if (!elegida || !$('treeDialog').open || research.has(elegida)) elegida = ruta[0] || orden.find(id => research.canBuy(id)) || orden.find(id => !research.has(id)) || 'core';
    const lienzo = el('div', 'arbol');
    lienzo.style.setProperty('--columnas', COLUMNAS); lienzo.style.setProperty('--filas', FILAS);
    lienzo.append(ramas(), ...orden.map(id => nodo(id, ruta)));
    marco.replaceChildren(lienzo);
    elegir(elegida);
    if (foco) marco.querySelector('[aria-pressed=true]').focus({ preventScroll: true });
  };
  showTech = (id, behavior = 'auto') => {
    elegir(id);
    const b = marco.querySelector('[data-tech="' + id + '"]');
    b.focus({ preventScroll: true });
    b.scrollIntoView({ block: 'nearest', inline: 'center', behavior });
  };
  // Ya no hay ramas por tipo que abrir o completar.
  const leccion = Research.prototype.lesson;
  Research.prototype.lesson = function (id) { return { ...leccion.call(this, id), opensBranch: false, completesBranch: false }; };
  const saldo = drawResearch;
  drawResearch = () => { saldo(); if (research.owned.size === techs.length) { $('headerRP').textContent = ''; $('treeRP').textContent = ui('treeFull'); } };

  Economia.mision = () => stars[unlocked] ? missions.length : unlocked;
  research.ajustar();
  save();
  drawResearch();
})();
