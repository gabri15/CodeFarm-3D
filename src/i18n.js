/* Idiomas: textos, nombres de comandos y traducción del código de ejemplo.
   Los comandos existen en español e inglés y ambos funcionan siempre. */
(function (root) {
  const isNode = typeof module !== 'undefined';
  const locales = root.Locales = root.Locales || {};
  if (isNode) for (const code of ['es', 'en', 'fr', 'pt']) require('./i18n/' + code + '.js');

  // [español, inglés]. El español es el nombre canónico interno.
  const names = {
    commands: { mover: 'move', recolectar: 'harvest', sembrar: 'plant', esperar: 'wait', arar: 'till', puede_recolectar: 'can_harvest', regar: 'water', abonar: 'fertilize', cultivo: 'crop', madurez: 'ripeness', pos_x: 'pos_x', pos_y: 'pos_y', tamano: 'world_size', ir_a: 'go_to', explorar: 'scout', inventario: 'stock', ciclo: 'tick_count', medir: 'measure', intercambiar: 'swap', puede_mover: 'can_move', marcar: 'mark', coste: 'cost', pasar: 'transfer', torre: 'tower' },
    crops: { hierba: 'grass', arbusto: 'bush', arbol: 'tree', zanahoria: 'carrot', maiz: 'corn', lechuga: 'lettuce', calabaza: 'pumpkin', girasol: 'sunflower', cactus: 'cactus', tesoro: 'treasure', vacio: 'empty', podrida: 'rotten' },
    directions: { Norte: 'North', Sur: 'South', Este: 'East', Oeste: 'West' },
    // Variables y funciones de los ejemplos.
    words: { fila: 'row', columna: 'column', vuelta: 'lap', semilla: 'seed', semillas: 'seeds', plan: 'plan', punto: 'point', puntos: 'points', recogidas: 'collected', sanas: 'healthy', mejor: 'best', mejor_x: 'best_x', petalos: 'petals', direcciones: 'directions', cosechar_fila: 'harvest_row', plantar_fila: 'plant_row', trabajar_fila: 'work_row', avanzar: 'advance', plantar: 'plant_many', veces: 'times', contador: 'counter',
      // Soluciones de El Laboratorio.
      resolver: 'solve', disco: 'disc', destino: 'target', actual: 'current', libre: 'free', donde: 'where', fijas: 'fixed', filas: 'rows', cabe: 'fits', probar: 'try_row', otra: 'other', precio: 'price', previa: 'previous', abiertas: 'open_tiles', cerradas: 'closed_tiles', nuevo: 'new_price', vecina: 'neighbour', camino: 'path', casilla: 'tile', pasos: 'moves' }
  };
  const toEnglish = Object.assign({}, ...Object.values(names));
  const back = group => Object.fromEntries(Object.entries(group).map(([es, en]) => [en, es]));
  const canonical = { commands: back(names.commands), crops: back(names.crops), directions: back(names.directions) };
  let current = 'es';

  const usesSpanish = (lang = current) => lang === 'es';
  const lookup = (table, key) => key.split('.').reduce((node, part) => node?.[part], table);
  const I18n = root.I18n = {
    languages: { es: 'Español', en: 'English', fr: 'Français', pt: 'Português' },
    names,
    canonical,
    get lang() { return current; },
    set(lang) { if (Object.hasOwn(locales, lang)) current = lang; },
    detect(preferred = []) {
      for (const tag of preferred) { const code = String(tag).slice(0, 2).toLowerCase(); if (Object.hasOwn(locales, code)) return code; }
      return 'en';
    },
    // {0}, {1}... se sustituyen por los valores.
    t(key, ...values) {
      const text = lookup(locales[current], key) ?? lookup(locales.es, key);
      return typeof text === 'string' ? text.replace(/\{(\d)\}/g, (_, i) => values[i] ?? '') : text ?? key;
    },
    command: (id, lang) => usesSpanish(lang) ? id : names.commands[id] || id,
    crop: (id, lang) => usesSpanish(lang) ? id : names.crops[id] || id,
    direction: (id, lang) => usesSpanish(lang) ? id : names.directions[id] || id,
    // Escribe un programa de ejemplo en el idioma de los comandos; #{n} es un comentario traducido.
    code(source, comments = []) {
      const text = usesSpanish() ? source : source.replace(/[\p{L}_][\p{L}\p{N}_]*/gu, word => Object.hasOwn(toEnglish, word) ? toEnglish[word] : word);
      return text.replace(/#\{(\d)\}/g, (_, i) => '# ' + (comments[i] ?? ''));
    }
  };
  if (isNode) module.exports = I18n;
})(typeof window !== 'undefined' ? window : globalThis);
