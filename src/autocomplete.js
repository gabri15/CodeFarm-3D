/* Catálogo de comandos y sugerencias del editor. No depende del navegador. */
(function (root) {
  const isNode = typeof module !== 'undefined';
  const I18n = isNode ? require('./i18n.js') : root.I18n;
  const { crops } = isNode ? require('./logic.js') : root.CodeFarm;
  const { requirement } = isNode ? require('./progression.js') : root.Progression;
  /* id: [tipo, argumentos]. action: orden para NEO · value: expresión · start: principio de línea
     inline: operador · method: tras un punto · symbol: solo aparece en la guía.
     En los textos, «dir», «crop»... se traducen; | marca dónde queda el cursor. */
  const entries = {
    recolectar: ['action', ''], mover: ['action', 'dir'], sembrar: ['action', '"crop"'], esperar: ['action', 'n'], arar: ['action', ''], regar: ['action', ''], abonar: ['action', ''], intercambiar: ['action', 'dir'], ir_a: ['action', 'x, y'],
    puede_recolectar: ['value', ''], puede_mover: ['value', 'dir'], explorar: ['value', 'dir'], cultivo: ['value', ''], madurez: ['value', ''], medir: ['value', 'dir', true], pos_x: ['value', ''], pos_y: ['value', ''], tamano: ['value', ''], inventario: ['value', '"crop"', true], ciclo: ['value', ''],
    marcar: ['action', 'x, y, color'], print: ['action', 'value'],
    coste: ['value', 'x, y'], pasar: ['action', 'from, to'], torre: ['value', 'tower'],
    for: ['start', 'for i in range(4):', 'for i in range(|4):'], range: ['value', 'n'], if: ['start', 'if condition:', 'if |:'], else: ['start', 'else:', 'else:|'], elif: ['start', 'elif condition:', 'elif |:'], while: ['start', 'while condition:', 'while |:'],
    def: ['start', 'def name():', 'def |():'], 'def()': ['symbol', 'def name(value):'], return: ['start', 'return value', 'return |'], global: ['start', 'global name', 'global |'], break: ['start', 'break', 'break|'], continue: ['start', 'continue', 'continue|'], pass: ['start', 'pass', 'pass|'],
    '=': ['symbol', 'name = value'], '+=': ['symbol', 'name += value'], '[ ]': ['symbol', '[value, value]'], '%': ['symbol', 'a % b'], '//': ['symbol', 'a // b'],
    len: ['value', 'list'], append: ['method', 'value'], pop: ['method', ''], in: ['inline', 'value in list', 'in |'], and: ['inline', 'and', 'and |'], or: ['inline', 'or', 'or |'], not: ['inline', 'not', 'not |'],
    min: ['value', 'a, b'], max: ['value', 'a, b'], abs: ['value', 'n'], int: ['value', 'n'], str: ['value', 'value']
  };
  const words = text => text.replace(/\b(?:dir|crop|n|value|list|condition|name|color|from|to|tower)\b/g, w => I18n.t('signature.' + w));
  // Fichas de los comandos en el idioma indicado: sirven a la guía, las lecciones y el editor.
  function reference(lang) {
    return Object.entries(entries).map(([id, [kind, detail, third]]) => {
      const name = I18n.command(id, lang);
      const call = ['action', 'value', 'method'].includes(kind);
      return {
        id, name, tech: requirement[id], help: I18n.t('help.' + id), [kind]: true,
        label: call ? (kind === 'method' ? '.' : '') + name + '(' + words(detail) + ')' : words(detail),
        insert: kind === 'symbol' ? null : call ? name + (detail && third !== true ? '(|)' : third ? '(|)' : '()|') : third
      };
    });
  }
  const cropNames = (owned, lang) => Object.keys(crops).filter(c => crops[c].tech && owned.has(crops[c].tech)).map(c => I18n.crop(c, lang));
  const allCrops = lang => [...Object.keys(crops), 'podrida', 'vacio'].map(c => I18n.crop(c, lang));
  const directionNames = lang => Object.keys(I18n.names.directions).map(d => I18n.direction(d, lang));
  const word = '[\\p{L}_][\\p{L}\\p{N}_]*';

  // Estado del texto antes del cursor: comilla abierta o comentario.
  function openQuote(line) {
    let quote = null;
    for (let i = 0; i < line.length; i++) {
      if (quote) { if (line[i] === '\\') i++; else if (line[i] === quote) quote = null; }
      else if (line[i] === '"' || line[i] === "'") quote = line[i];
      else if (line[i] === '#') return '#';
    }
    return quote;
  }
  function ownNames(code, prefix) {
    const found = new Map();
    for (const m of code.matchAll(new RegExp('^\\s*def\\s+(' + word + ')\\s*\\(([^)]*)\\)', 'gmu'))) {
      found.set(m[1], { name: m[1], label: m[1] + '(' + m[2].trim() + ')', insert: m[1] + (m[2].trim() ? '(|)' : '()|'), help: I18n.t('ui.ownRoutine'), routine: true });
      for (const param of m[2].split(',').map(s => s.split('=')[0].trim()).filter(Boolean)) if (!found.has(param)) found.set(param, { name: param, label: param, insert: param + '|', help: I18n.t('ui.parameter') });
    }
    const names = word + '(?:\\s*,\\s*' + word + ')*';
    for (const m of code.matchAll(new RegExp('^\\s*(?:for\\s+(' + names + ')\\s+in\\b|(' + names + ')\\s*=(?!=))', 'gmu'))) {
      for (const name of (m[1] || m[2]).split(/\s*,\s*/)) if (!found.has(name)) found.set(name, { name, label: name, insert: name + '|', help: I18n.t('ui.variable') });
    }
    return [...found.values()].filter(v => v.name !== prefix);
  }

  /* Devuelve { from, items } para la posición del cursor.
     recommended: nombres de los comandos propios de la misión, que van primero. */
  function suggest(code, caret, owned, options = {}) {
    const main = find(code, caret, owned, options, I18n.lang);
    if (main.items.length) return main;
    // Los comandos del otro idioma también valen.
    const other = find(code, caret, owned, options, I18n.lang === 'es' ? 'en' : 'es');
    return other.items.length ? other : main;
  }
  function find(code, caret, owned, { recommended = [], all = false }, lang) {
    const none = { from: caret, items: [] };
    const line = code.slice(code.lastIndexOf('\n', caret - 1) + 1, caret);
    const quote = openQuote(line);
    if (quote === '#') return none;
    const matches = (name, prefix) => name.toLowerCase().startsWith(prefix.toLowerCase());
    // Un valor completa también las comillas y el paréntesis; over indica
    // cuántos de esos caracteres ya estaban escritos detrás del cursor.
    const value = (n, label, text, help) => {
      let over = 0;
      const end = text.slice(text.indexOf(n) + n.length);
      while (over < end.length && code[caret + over] === end[over]) over++;
      return { name: n, label, insert: text + '|', over, help };
    };
    if (quote) {
      const m = line.match(/(?:\b(sembrar|plant|inventario|stock)\(\s*|\b(?:cultivo|crop)\(\)\s*[!=]=\s*)["']([\p{L}]*)$/u);
      if (!m) return none;
      const end = quote + (m[1] ? ')' : '');
      const names = /^(sembrar|plant)$/.test(m[1]) ? cropNames(owned, lang) : allCrops(lang);
      return { from: caret - m[2].length, items: names.filter(n => matches(n, m[2])).map(n => value(n, n, n + end, I18n.t('ui.cropTag'))) };
    }
    const prefix = (line.match(new RegExp(word + '$', 'u')) || [''])[0];
    const before = line.slice(0, line.length - prefix.length);
    if (/\b(?:mover|move|explorar|scout|puede_mover|can_move|intercambiar|swap|medir|measure)\(\s*$/.test(before)) return { from: caret - prefix.length, items: directionNames(lang).filter(n => matches(n, prefix)).map(n => value(n, n, n + ')', I18n.t('ui.direction'))) };
    if (/\b(?:def|for|global)\s+$/.test(before) || /[\d]$/.test(before)) return none;
    const from = caret - prefix.length;
    const available = reference(lang).filter(r => r.insert && owned.has(r.tech));
    if (/[\p{L}\p{N}_\])]\.$/u.test(before)) return { from, items: available.filter(r => r.method && matches(r.name, prefix)) };
    const inSowing = /\b(?:sembrar|plant)\(\s*$/.test(before);
    const cropItems = inSowing ? cropNames(owned, lang).filter(n => matches(n, prefix)).map(n => ({ ...value(n, '"' + n + '"', '"' + n + '")', I18n.t('ui.cropTag')), over: code[caret] === ')' ? 1 : 0 })) : [];
    if (!prefix && !all && !inSowing) return none;
    const atStart = !before.trim();
    const rank = r => recommended.includes(r.id) ? 0 : 1;
    const general = available
      .filter(r => !r.method && (atStart ? !r.inline : !r.start) && matches(r.name, prefix))
      .map(r => ({ ...r, recommended: recommended.includes(r.id) }))
      .sort((a, b) => rank(a) - rank(b));
    // Si ya hay un paréntesis detrás del cursor, solo se completa el nombre.
    if (code[caret] === '(') for (const item of general) item.insert = item.insert.replace(/\(.*$/, '|');
    const own = ownNames(code.slice(0, from) + ' ' + code.slice(caret), prefix).filter(v => matches(v.name, prefix));
    if (inSowing && !prefix) return { from, items: [...cropItems, ...own.filter(v => !v.routine)] };
    return { from, items: [...cropItems, ...own, ...general] };
  }

  root.Autocomplete = { reference, suggest };
  if (isNode) module.exports = root.Autocomplete;
})(typeof window !== 'undefined' ? window : globalThis);
