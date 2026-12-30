/* Se carga después del juego: conecta la distribución nueva sin tocar app.js. */
(() => {
  const banco = $('banco'), encargo = $('encargo'), mesa = document.querySelector('.mesa');
  const vertical = matchMedia('(max-width: 759px) and (min-height: 561px)'), baja = matchMedia('(max-height: 560px)'), ancha = matchMedia('(min-width: 1200px) and (min-height: 561px)');

  // La cámara centra la parcela en el hueco que dejan el encargo y el banco de trabajo.
  function encajar() {
    if (!view?.camera) return;
    const abajo = innerHeight - (vertical.matches ? mesa : banco).getBoundingClientRect().top;
    view.margen = vertical.matches || baja.matches ? { left: 0, top: baja.matches ? 4 : 44, bottom: abajo } : ancha.matches ? { left: 0, right: 68 + (encargo.open ? encargo.offsetWidth + 12 : 0), top: 40, bottom: abajo } : { left: encargo.getBoundingClientRect().right, right: 68, top: 4, bottom: abajo };
    view.engine.resize();
    view.resetCamera();
  }

  // El alto del editor se ajusta arrastrando el borde o con las flechas, y se recuerda.
  const tirador = $('tirador'), ALTO = 'codefarm-alto';
  const alto = px => { const v = Math.round(Math.max(190, Math.min(innerHeight * .75, px))); for (const n of [mesa, document.querySelector('.camara')]) n.style.setProperty('--alto', v + 'px'); tirador.setAttribute('aria-valuenow', v); localStorage.setItem(ALTO, v); };
  const suelta = () => { for (const n of [mesa, document.querySelector('.camara')]) n.style.removeProperty('--alto'); localStorage.removeItem(ALTO); };
  tirador.onpointerdown = e => { tirador.setPointerCapture(e.pointerId); tirador.onpointermove = m => alto(innerHeight - 14 - m.clientY + 6); };
  tirador.onpointerup = tirador.onpointercancel = () => { tirador.onpointermove = null; };
  tirador.ondblclick = suelta;
  tirador.onkeydown = e => { const paso = { ArrowUp: 24, ArrowDown: -24 }[e.key]; if (paso) { e.preventDefault(); alto(banco.offsetHeight + paso); } };
  if (localStorage.getItem(ALTO) && !vertical.matches && !baja.matches) alto(+localStorage.getItem(ALTO));

  // Donde no cabe todo, el encargo se pliega al ponerse a escribir.
  for (const e of ['focus', 'pointerdown', 'input']) $('code').addEventListener(e, () => { if (vertical.matches || baja.matches) encargo.open = false; });
  if (baja.matches) encargo.open = false;
  new ResizeObserver(encajar).observe(banco);
  addEventListener('resize', encajar);

  // --- Explicación siempre a la vista ---
  // Si la pantalla es ancha, el encargo es una columna a la derecha con la idea, el ejemplo y los pasos, y la ventana sobra.
  const LECCION = 'codefarm-leccion';
  function pintarLeccion() {
    // Los pasos ya salen debajo: del reto diario solo se toma el resto.
    const body = daily ? dailyBriefing(daily).body.filter(n => !['H3', 'OL'].includes(n.tagName)) : [el('p', 'tema', text(level, 'topic')), ...idea(level)];
    $('leccionTexto').replaceChildren(...body);
    encargo.scrollTop = 0;
  }
  function colocarLeccion() {
    document.body.classList.toggle('conLeccion', ancha.matches && encargo.open);
    encajar();
  }
  encargo.addEventListener('toggle', () => { if (ancha.matches) write(LECCION, encargo.open ? 'si' : 'no'); colocarLeccion(); });
  ancha.addEventListener('change', colocarLeccion);
  if (ancha.matches) encargo.open = read(LECCION) !== 'no';
  const enVentana = explain;
  explain = l => { if (l.brief && ancha.matches) encargo.open = true; else enVentana(l); };
  // Al arrancar, app.js ya ha pedido la ventana de la primera misión: aquí sobra.
  if (ancha.matches && lessons[0]?.brief) { if ($('lessonDialog').open) $('lessonDialog').close(); else lessons.shift(); }
  const dibujarMision = drawMission;
  drawMission = () => { dibujarMision(); pintarLeccion(); };
  colocarLeccion();

  // --- Estado: un color por situación, y un error nunca se anuncia como «finalizado» ---
  const estado = document.querySelector('.estado'), avisoError = $('fallo');
  let error = null;
  function pintarEstado(foco = document.activeElement) {
    const tipo = error ? 'error' : running ? 'marcha' : wasComplete ? 'logrado' : iterator ? 'pausa' : 'listo';
    const cambia = document.body.dataset.estado !== tipo;
    document.body.dataset.estado = tipo;
    if (cambia && foco === $('runBtn') && running) $('pauseBtn').focus();
    else if (cambia && foco === $('pauseBtn') && !running) $('runBtn').focus();
    if (error) $('worldStatus').textContent = error.line ? ui('errorLine', error.line) : ui('errorPlain');
    avisoError.hidden = !error;
    if (error) avisoError.lastElementChild.textContent = error.message.replace(/^\D+\d+\s?: /, '');
    estado.classList.toggle('vivo', running);
  }
  const alFallar = fail, alActualizar = update, alReiniciar = resetFarm;
  fail = e => { error = e; alFallar(e); pintarEstado(); };
  resetFarm = () => { error = null; alReiniciar(); };
  update = evento => {
    const foco = document.activeElement; // al desactivarse, un botón pierde el foco
    alActualizar(evento);
    pintarEstado(foco);
    metas();
    dibujaFicha();
  };
  $('code').addEventListener('input', () => { error = null; pintarEstado(); }); // al editar, el error deja de estar vigente

  // La lista de coordenadas mide 89 caracteres: partida en dos líneas cabe en cualquier ventana. Cuenta como una más.
  const gps = missions.find(m => m.id === 'gps');
  for (const k of ['code', 'solution']) gps[k] = gps[k].replace('[7, 4], [4, 4]', '[7, 4],\n          [4, 4]');
  gps.par = [gps.par[0], gps.par[1] + 1];

  // La pista recién pedida se ve entera, aunque el encargo tenga que desplazarse.
  $('hintBtn').addEventListener('click', () => $('hintText').lastElementChild?.scrollIntoView({ block: 'nearest' }));

  const rotuloSalida = () => { $('verSalida').textContent = ui($('verSalida').getAttribute('aria-expanded') === 'true' ? 'hideLog' : 'showLog'); };
  $('verSalida').onclick = () => {
    $('verSalida').setAttribute('aria-expanded', document.querySelector('.salida').classList.toggle('abierta'));
    rotuloSalida();
    $('log').scrollTop = 1e6;
  };

  // El bocadillo tapa casillas: solo sale cuando dice algo que hay que saber.
  const decir = say;
  say = (clave, ...resto) => { if (!['hello', 'go', 'bored', 'harvest', 'wake', 'buy'].includes(clave)) decir(clave, ...resto); };

  // Equivocarse no es un logro.
  achievements.splice(achievements.findIndex(l => l.id === 'oops'), 1);
  earned.delete('oops');
  drawTrophies();

  // --- Metas: la marca actual al lado del objetivo ---
  function metas() {
    const li = $('missionStars').children;
    if (daily || li.length !== 3) return;
    const [ciclos, lineas] = current().par || [0, 0], escritas = countLines(editor.value);
    const datos = [[stars[level] & 1, ui('starSolved')], [stars[level] & 2, ui('cycles', farm.ticks || '–', ciclos), farm.ticks > ciclos], [stars[level] & 4, ui('codeLines', escritas, lineas), escritas > lineas]];
    datos.forEach(([ganada, texto, pasa], i) => {
      li[i].innerHTML = Iconos.interfaz.estrella + '<span></span>';
      li[i].lastElementChild.textContent = texto;
      li[i].classList.toggle('pasa', !!pasa && !ganada);
      li[i].title = [ui('starSolvedHelp'), ui('starFastHelp', ciclos), ui('starShortHelp', lineas)][i];
    });
  }

  // --- Qué hay en cada casilla: se dice al señalarla, y el plano lo enseña todo a la vez ---
  const nombre = tipo => { const n = tipo === 'arbol' ? ui('treePlant') : t('crop.' + tipo); return n[0].toUpperCase() + n.slice(1); };
  const ficha = $('casilla');
  let senalada = null;
  function dibujaFicha() {
    const marca = view?.marcoCasilla?.('marcaRaton', .03, '#C7EB83');
    marca?.setEnabled(!!senalada);
    ficha.hidden = !senalada;
    if (!senalada) return;
    const { x, z } = senalada, i = z * farm.size + x, c = farm.cells[i], [b, s, k] = ficha.children;
    marca.position.copyFrom(view.at(x, z, .29));
    const lista = c && farm.ready(c);
    b.textContent = !c ? ui(farm.soil[i] ? 'tilled' : 'lawn') : c.rotten ? ui('rottenPlant') : nombre(c.type);
    s.textContent = !c || c.rotten || c.type === 'tesoro' ? '' : lista ? ui('canPick') + (c.fresh && c.fresh < 999 ? ' · ' + ui('manual.left', c.fresh - c.over) : '') : c.dry ? ui('thirsty') : ui('growing', c.age, c.max);
    s.className = lista ? 'lista' : c?.dry ? 'mal' : '';
    k.textContent = '(' + x + ', ' + z + ')';
    const [px, py] = view.puntoDe(x, z, c ? .95 : .4);
    ficha.style.transform = `translate(${Math.max(6, Math.min(innerWidth - ficha.offsetWidth - 6, px - ficha.offsetWidth / 2))}px, ${Math.max(6, py - ficha.offsetHeight - 6)}px)`;
  }
  const lienzo = $('farm');
  lienzo.addEventListener('pointermove', e => { senalada = e.buttons ? null : view?.casillaEn?.(e.offsetX, e.offsetY); dibujaFicha(); });
  lienzo.addEventListener('pointerup', e => { if (e.pointerType === 'touch') { senalada = view?.casillaEn?.(e.offsetX, e.offsetY); dibujaFicha(); } });
  lienzo.addEventListener('pointerleave', e => { if (e.pointerType !== 'touch') { senalada = null; dibujaFicha(); } });
  $('planoBtn').onclick = () => { const si = !view.enPlano; view.plano(si); $('planoBtn').setAttribute('aria-pressed', si); };

  // --- Campaña y menú ---
  $('campanaBtn').onclick = () => { openDialog('campana'); showCurrentMission(); };
  $('missionList').addEventListener('click', e => { if (e.target.closest('.mission')) $('campana').close(); });
  $('dailyBtn').addEventListener('click', () => $('campana').close());
  $('labList').addEventListener('click', e => { if (e.target.closest('button')) $('campana').close(); });
  $('soundFila').onclick = e => { if (e.target.id !== 'soundBtn') $('soundBtn').click(); };
  $('menu').addEventListener('click', e => { if (e.target.closest('.fila') && !e.target.closest('label, #soundFila')) $('menu').hidePopover(); });
  const contar = () => { $('campaignShort').textContent = completed().size + '/' + missions.length; };
  new MutationObserver(contar).observe($('campaignCount'), { childList: true, characterData: true, subtree: true });
  contar();

  // El reto de hoy se anuncia en el botón mientras no esté hecho.
  const reto = () => $('campanaBtn').classList.toggle('conReto', !document.querySelector('.dailyCard').classList.contains('won'));
  new MutationObserver(reto).observe(document.querySelector('.dailyCard'), { attributes: true });
  reto();

  // Volver al código inicial borra lo escrito: siempre se puede deshacer.
  const reponer = $('restoreBtn').onclick;
  $('restoreBtn').onclick = () => {
    const antes = editor.value;
    reponer();
    if (antes === editor.value) return;
    const b = el('button', 'textlink', ui('undoRestore'));
    b.onclick = () => { editor.value = antes; $('code').dispatchEvent(new Event('input')); b.closest('div').remove(); };
    const fila = el('div'); fila.append(b); $('log').append(fila); $('log').scrollTop = 1e6;
  };

  // El código que aparece en los pasos se ve como código.
  const pasos = () => { for (const li of $('missionSteps').children) if (!li.firstElementChild) li.innerHTML = li.innerHTML.replace(/\b[a-záéíóúñ_]+\([^()]*(?:\([^()]*\))?[^()]*\)(?: (?:==|!=|%) (?:"[^"]*"|\d+))?:?|\b(?:elif|while|for|def)\b/g, '<code>$&</code>'); };
  new MutationObserver(pasos).observe($('missionSteps'), { childList: true });

  const sonar = drawSound;
  drawSound = () => { sonar(); $('soundBtn').textContent = ui({ on: 'soundOn', effects: 'soundEffects', off: 'soundOff' }[sound.mode]); };
  drawSound();
  const rotulos = () => { $('runBtn').title = ui('runKeys'); $('treeBtn').title = ui('treeHelp'); $('campanaBtn').title = ui('campaignHelp'); rotuloSalida(); };
  const traducir = drawLanguage;
  drawLanguage = () => { traducir(); rotulos(); };
  rotulos();

  // --- Emojis por iconos propios ---
  const cambio = { '🔒': 'candado', '🏆': 'logros', '🛒': 'tienda', '📅': 'diario', '🧪': 'laboratorio', '👤': 'cuenta', '🔊': 'sonido', '⭐': 'estrella', '★': 'estrella', '☆': 'estrella' };
  const cosecha = { '🌾': 'hierba', '🌿': 'arbusto', '🥕': 'zanahoria', '🌽': 'maiz', '🥬': 'lechuga', '🌳': 'arbol', '🎃': 'calabaza', '🌻': 'girasol', '🌵': 'cactus', '💎': 'tesoro' };
  const busca = new RegExp('(' + [...Object.keys(cambio), ...Object.keys(cosecha)].join('|') + ')\uFE0F?', 'u');
  function limpiar(raiz) {
    const w = document.createTreeWalker(raiz, NodeFilter.SHOW_TEXT), nodos = [];
    while (w.nextNode()) if (busca.test(w.currentNode.data) && !w.currentNode.parentElement.closest('textarea,pre,script,option,#soundBtn')) nodos.push(w.currentNode);
    for (const n of nodos) {
      const caja = document.createElement('span');
      caja.className = 'conIcono';
      for (const parte of n.data.split(busca)) {
        const svg = cambio[parte] ? Iconos.interfaz[cambio[parte]] : cosecha[parte] ? Iconos.cosechas[cosecha[parte]] : '';
        if (!svg) { caja.append(parte); continue; }
        const i = document.createElement('i');
        i.innerHTML = svg;
        if (parte === '☆') i.className = 'vacia';
        if (parte === '★' || parte === '⭐') i.className = 'llena';
        caja.append(i);
      }
      n.replaceWith(caja);
    }
  }
  limpiar(document.body);
  new MutationObserver(m => { for (const x of m) for (const n of x.addedNodes) if (n.nodeType === 1) limpiar(n); else if (n.nodeType === 3 && n.parentElement) limpiar(n.parentElement); }).observe(document.body, { childList: true, subtree: true });

  // Solo para probar: en este ordenador, con ?todo, se abren las 25 misiones, todas las tecnologías y una despensa llena para la tienda.
  if (location.search === '?todo' && ['localhost', '127.0.0.1'].includes(location.hostname) && !Cloud.enabled) { toured = true; save(); Storage.prototype.setItem = () => {}; techs.forEach(t => research.owned.add(t.id)); for (const c of Object.keys(CodeFarm.crops)) stats.byType[c] = 999; unlocked = missions.length - 1; drawPerks(); drawGuide(); drawResearch(); loadLevel(14); }

  document.fonts.ready.then(() => { if (view?.setSize && farm) { view.rotulos = null; view.setSize(farm); view.size = 0; view.update(farm); encajar(); } });
  encajar();
  update();
  drawMission();
})();
