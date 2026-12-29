/* Catálogo de comandos y sugerencias del editor. No depende del navegador. */
(function (root) {
  const isNode = typeof module !== 'undefined';
  const { directions, crops } = isNode ? require('./logic.js') : root.CodeFarm;
  // insert: texto que se escribe; | marca dónde queda el cursor.
  // start: solo se sugiere al principio de la línea.
  const reference = [
    { tech: 'core', name: 'mover', label: 'mover(dirección)', insert: 'mover(|)', help: 'Avanza una casilla: Norte, Sur, Este u Oeste. Los bordes se conectan.' },
    { tech: 'core', name: 'recolectar', label: 'recolectar()', insert: 'recolectar()|', help: 'Recoge el cultivo maduro de la casilla actual.' },
    { tech: 'planting', name: 'sembrar', label: 'sembrar("cultivo")', insert: 'sembrar(|)', help: 'Planta maíz, zanahoria, lechuga o, si la has investigado, calabaza.' },
    { tech: 'planting', name: 'esperar', label: 'esperar(ciclos)', insert: 'esperar(|)', help: 'Deja pasar entre 1 y 25 ciclos.' },
    { tech: 'irrigation', name: 'regar', label: 'regar()', insert: 'regar()|', help: 'Adelanta dos etapas el crecimiento de la planta.' },
    { tech: 'fertilizer', name: 'abonar', label: 'abonar()', insert: 'abonar()|', help: 'La planta dará el doble al recogerla.' },
    { tech: 'gps', name: 'ir_a', label: 'ir_a(x, y)', insert: 'ir_a(|)', help: 'Viaja a unas coordenadas de 0 a 7 en dos ciclos.' },
    { tech: 'conditional', name: 'puede_recolectar', label: 'puede_recolectar()', insert: 'puede_recolectar()|', help: 'True si la planta está madura.' },
    { tech: 'radar', name: 'explorar', label: 'explorar(dirección)', insert: 'explorar(|)', help: 'True si la casilla vecina tiene un cultivo maduro.' },
    { tech: 'soil', name: 'cultivo', label: 'cultivo()', insert: 'cultivo()|', help: 'Nombre de la planta actual o "vacio".' },
    { tech: 'soil', name: 'madurez', label: 'madurez()', insert: 'madurez()|', help: 'Etapas que ha crecido la planta actual.' },
    { tech: 'sensors', name: 'pos_x', label: 'pos_x()', insert: 'pos_x()|', help: 'Columna del robot, de 0 a 7.' },
    { tech: 'sensors', name: 'pos_y', label: 'pos_y()', insert: 'pos_y()|', help: 'Fila del robot, de 0 a 7.' },
    { tech: 'inventory', name: 'inventario', label: 'inventario("cultivo")', insert: 'inventario(|)', help: 'Unidades recogidas de un cultivo, o de todos si no indicas ninguno.' },
    { tech: 'inventory', name: 'ciclo', label: 'ciclo()', insert: 'ciclo()|', help: 'Ciclos transcurridos.' },
    { tech: 'diagnostics', name: 'print', label: 'print(valor)', insert: 'print(|)', help: 'Escribe en la terminal.' },
    { tech: 'loops', name: 'for', label: 'for i in range(8):', insert: 'for i in range(|8):', help: 'Repite el bloque un número de veces.', start: true },
    { tech: 'loops', name: 'range', label: 'range(n)', insert: 'range(|)', help: 'Números del 0 al n − 1.' },
    { tech: 'conditional', name: 'if', label: 'if condición:', insert: 'if |:', help: 'Ejecuta el bloque si se cumple la condición.', start: true },
    { tech: 'elif', name: 'elif', label: 'elif condición:', insert: 'elif |:', help: 'Prueba otra condición si las anteriores fallan.', start: true },
    { tech: 'conditional', name: 'else', label: 'else:', insert: 'else:|', help: 'Bloque para el resto de casos.', start: true },
    { tech: 'while', name: 'while', label: 'while condición:', insert: 'while |:', help: 'Repite mientras se cumpla la condición.', start: true },
    { tech: 'functions', name: 'def', label: 'def nombre():', insert: 'def |():', help: 'Define una rutina propia.', start: true },
    { tech: 'params', name: 'return', label: 'return valor', insert: 'return |', help: 'Termina la rutina y devuelve un resultado.', start: true },
    { tech: 'functions', name: 'global', label: 'global variable', insert: 'global |', help: 'Permite cambiar una variable de fuera de la rutina.', start: true },
    { tech: 'diagnostics', name: 'break', label: 'break', insert: 'break|', help: 'Sale del bucle.', start: true },
    { tech: 'diagnostics', name: 'continue', label: 'continue', insert: 'continue|', help: 'Pasa a la siguiente vuelta.', start: true },
    { tech: 'loops', name: 'pass', label: 'pass', insert: 'pass|', help: 'No hace nada; rellena un bloque vacío.', start: true },
    { tech: 'lists', name: 'len', label: 'len(lista)', insert: 'len(|)', help: 'Cantidad de elementos.' },
    { tech: 'lists', name: 'append', label: '.append(valor)', insert: 'append(|)', help: 'Añade un elemento al final de la lista.', method: true },
    { tech: 'lists', name: 'pop', label: '.pop()', insert: 'pop()|', help: 'Quita y devuelve el último elemento.', method: true },
    { tech: 'math', name: 'and', label: 'and', insert: 'and |', help: 'Verdadero si se cumplen las dos condiciones.', inline: true },
    { tech: 'math', name: 'or', label: 'or', insert: 'or |', help: 'Verdadero si se cumple alguna condición.', inline: true },
    { tech: 'math', name: 'not', label: 'not', insert: 'not |', help: 'Invierte una condición.', inline: true },
    { tech: 'math', name: 'min', label: 'min(a, b)', insert: 'min(|)', help: 'El menor de los valores.' },
    { tech: 'math', name: 'max', label: 'max(a, b)', insert: 'max(|)', help: 'El mayor de los valores.' },
    { tech: 'math', name: 'abs', label: 'abs(n)', insert: 'abs(|)', help: 'El número sin signo.' },
    { tech: 'math', name: 'int', label: 'int(n)', insert: 'int(|)', help: 'Convierte en número entero.' },
    { tech: 'math', name: 'str', label: 'str(valor)', insert: 'str(|)', help: 'Convierte en texto.' }
  ];
  const cropNames = owned => Object.keys(crops).filter(c => c !== 'calabaza' || owned.has('pumpkin'));
  const directionNames = Object.keys(directions).slice(0, 4);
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
      found.set(m[1], { name: m[1], label: m[1] + '(' + m[2].trim() + ')', insert: m[1] + (m[2].trim() ? '(|)' : '()|'), help: 'Rutina propia' });
      for (const param of m[2].split(',').map(s => s.trim()).filter(Boolean)) if (!found.has(param)) found.set(param, { name: param, label: param, insert: param + '|', help: 'Parámetro' });
    }
    for (const m of code.matchAll(new RegExp('^\\s*(?:for\\s+(' + word + ')\\s+in\\b|(' + word + ')\\s*=(?!=))', 'gmu'))) {
      const name = m[1] || m[2];
      if (!found.has(name)) found.set(name, { name, label: name, insert: name + '|', help: 'Variable' });
    }
    return [...found.values()].filter(v => v.name !== prefix);
  }

  /* Devuelve { from, items } para la posición del cursor.
     recommended: nombres de los comandos propios de la misión, que van primero. */
  function suggest(code, caret, owned, { recommended = [], all = false } = {}) {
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
      const m = line.match(/(?:\b(?:sembrar|plant|inventario)\(\s*|\bcultivo\(\)\s*[!=]=\s*)["']([\p{L}]*)$/u);
      if (!m) return none;
      const end = quote + (/\(\s*["'][^"']*$/.test(line) ? ')' : '');
      return { from: caret - m[1].length, items: cropNames(owned).filter(n => matches(n, m[1])).map(n => value(n, n, n + end, 'Cultivo')) };
    }
    const prefix = (line.match(new RegExp(word + '$', 'u')) || [''])[0];
    const before = line.slice(0, line.length - prefix.length);
    if (/\b(?:mover|move|explorar)\(\s*$/.test(before)) return { from: caret - prefix.length, items: directionNames.filter(n => matches(n, prefix)).map(n => value(n, n, n + ')', 'Dirección')) };
    if (/\b(?:def|for|global)\s+$/.test(before) || /[\d]$/.test(before)) return none;
    const from = caret - prefix.length;
    const available = reference.filter(r => owned.has(r.tech));
    if (/[\p{L}\p{N}_\])]\.$/u.test(before)) return { from, items: available.filter(r => r.method && matches(r.name, prefix)) };
    const inSowing = /\b(?:sembrar|plant|inventario)\(\s*$/.test(before);
    const cropItems = inSowing ? cropNames(owned).filter(n => matches(n, prefix)).map(n => ({ ...value(n, '"' + n + '"', '"' + n + '")', 'Cultivo'), over: code[caret] === ')' ? 1 : 0 })) : [];
    if (!prefix && !all && !inSowing) return none;
    const atStart = !before.trim();
    const rank = r => recommended.includes(r.name) ? 0 : 1;
    const general = available
      .filter(r => !r.method && (atStart ? !r.inline : !r.start) && matches(r.name, prefix))
      .map(r => ({ ...r, recommended: recommended.includes(r.name) }))
      .sort((a, b) => rank(a) - rank(b));
    // Si ya hay un paréntesis detrás del cursor, solo se completa el nombre.
    if (code[caret] === '(') for (const item of general) item.insert = item.insert.replace(/\(.*$/, '|');
    const own = ownNames(code.slice(0, from) + ' ' + code.slice(caret), prefix).filter(v => matches(v.name, prefix));
    if (inSowing && !prefix) return { from, items: [...cropItems, ...own.filter(v => v.help !== 'Rutina propia')] };
    return { from, items: [...cropItems, ...own, ...general] };
  }

  root.Autocomplete = { reference, suggest };
  if (isNode) module.exports = root.Autocomplete;
})(typeof window !== 'undefined' ? window : globalThis);
