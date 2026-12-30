/* Manual del jardinero: una ficha por planta. Los números salen de la simulación; los consejos, de textos.js. */
(() => {
  const { crops } = CodeFarm;
  const nombre = tipo => { const n = tipo === 'arbol' ? ui('treePlant') : t('crop.' + tipo); return n[0].toUpperCase() + n.slice(1); };
  // Las plantas que hay en la parcela o que la misión pide sembrar.
  function enMision() {
    const vistas = new Set([...farm.cells.map(c => c?.type), ...Object.keys(crops).filter(tipo => current().solution.includes('"' + tipo + '"'))]);
    if (vistas.size > 2) vistas.delete('hierba'); // la hierba rebrota en cualquier césped
    return vistas;
  }
  function datos(tipo) {
    const { grow, soil, amount = 1, rot, tech } = crops[tipo], antes = tech && tools().has('seeds') ? 1 : 0;
    // Hay misiones con otra caducidad; 9999 significa que esa planta no caduca.
    const fresh = farm.cells.find(c => c?.type === tipo && c.fresh && c.fresh < 999)?.fresh || crops[tipo].fresh;
    return [ui('manual.grows', grow - antes), ui('manual.' + (!tech ? 'wild' : soil ? 'soil' : 'lawn')), ui('manual.gives', amount), rot ? ui('manual.risky') : fresh ? ui('manual.rots', fresh) : ui('manual.keeps')];
  }
  function ficha(tipo, aqui) {
    const { tech, fresh, rot } = crops[tipo], nodo = el('article', 'ficha' + (aqui ? ' aqui' : ''));
    const dibujo = el('i');
    dibujo.innerHTML = Iconos.cosechas[tipo];
    const cabeza = el('h3', '', nombre(tipo) + ' ');
    if (tech) cabeza.append(el('code', '', '"' + I18n.crop(tipo) + '"'));
    const lista = el('ul');
    lista.append(...datos(tipo).map((d, i) => el('li', i === 3 && (fresh || rot) ? 'ojo' : '', d)));
    const cuerpo = el('div');
    if (aqui) cuerpo.append(el('small', '', ui('manual.here')));
    cuerpo.append(cabeza, lista, prose('p', '', ui('manual.tips.' + tipo)));
    if (tech && !tools().has(tech)) cuerpo.append(el('p', 'muted', '🔒 ' + ui('manual.locked', techName(tech))));
    nodo.append(dibujo, cuerpo);
    return nodo;
  }
  function abrir() {
    const vistas = enMision(), tipos = Object.keys(crops).filter(tipo => tipo !== 'tesoro');
    $('manualFichas').replaceChildren(...[true, false].flatMap(aqui => tipos.filter(tipo => vistas.has(tipo) === aqui).map(tipo => ficha(tipo, aqui))));
    $('manualCuidados').replaceChildren(...['regar', 'abonar', 'podrida'].flatMap(id => [el('dt', '', id === 'podrida' ? ui('rottenPlant') : I18n.command(id) + '()'), prose('dd', '', ui('manual.cares.' + id))]));
    openDialog('manual');
    $('manual').scrollTop = 0;
  }
  $('manualBtn').onclick = $('manualFila').onclick = abrir;
})();
