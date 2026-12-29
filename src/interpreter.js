/* Intérprete educativo de un subconjunto de Python. No usa eval. */
(function (root) {
  const MAX_STEPS = 15000;
  const MAX_DEPTH = 30;
  const MAX_LIST = 1000;
  const KEYWORDS = new Set(['for', 'in', 'if', 'elif', 'else', 'while', 'def', 'return', 'break', 'continue', 'pass', 'and', 'or', 'not', 'global', 'True', 'False', 'None']);
  const UNSUPPORTED = new Set(['import', 'from', 'class', 'try', 'except', 'with', 'lambda', 'yield', 'del', 'raise', 'assert', 'async', 'await']);
  const TOKEN = /^(?:"(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|\d+(?:\.\d+)?|[\p{L}_][\p{L}\p{N}_]*|\*\*|\/\/=|\/\/|[+\-*/%]=|==|!=|<=|>=|[()[\],.:=+*/%<>-])/u;
  const isName = t => t !== undefined && /^[\p{L}_]/u.test(t);

  function atLine(line, error) {
    if (!error.message.startsWith('Línea ')) error.message = 'Línea ' + line + ': ' + error.message;
    return error;
  }

  function tokenize(text) {
    const out = [];
    let i = 0;
    while (i < text.length) {
      if (/\s/.test(text[i])) { i++; continue; }
      if (text[i] === '#') break;
      const m = text.slice(i).match(TOKEN);
      if (!m) throw Error(/["']/.test(text[i]) ? 'Falta cerrar las comillas' : 'Símbolo no admitido: ' + text[i]);
      out.push(m[0]);
      i += m[0].length;
    }
    return out;
  }

  // Une en una sola fila las líneas con paréntesis o corchetes sin cerrar.
  function readRows(code) {
    const rows = [];
    let open = null;
    code.split(/\r?\n/).forEach((raw, index) => {
      const text = raw.replace(/\t/g, '    ');
      try {
        const tokens = tokenize(text);
        if (!tokens.length) return;
        const row = open || { line: index + 1, indent: text.match(/^ */)[0].length, tokens: [], depth: 0 };
        row.tokens.push(...tokens);
        for (const t of tokens) row.depth += '(['.includes(t) ? 1 : ')]'.includes(t) ? -1 : 0;
        if (row.depth > 0 && (open || tokens.includes('=') || /[,([]$/.test(tokens.at(-1)))) open = row;
        else { open = null; rows.push(row); }
      } catch (e) { throw atLine(index + 1, e); }
    });
    if (open) rows.push(open);
    return rows;
  }

  class ExpressionParser {
    constructor(tokens) { this.tokens = tokens; this.i = 0; }
    get next() { return this.tokens[this.i]; }
    get done() { return this.i >= this.tokens.length; }
    take(token) { if (this.next !== token) return false; this.i++; return true; }
    expect(token, message) { if (!this.take(token)) throw Error(message || 'Falta ' + token); }
    name(message) {
      const t = this.next;
      if (!isName(t) || KEYWORDS.has(t)) throw Error(message);
      this.i++;
      return t;
    }
    end() { if (!this.done) throw Error('Expresión no válida cerca de ' + this.next); }

    expression() {
      let left = this.and();
      while (this.take('or')) left = { type: 'or', left, right: this.and() };
      return left;
    }
    and() {
      let left = this.not();
      while (this.take('and')) left = { type: 'and', left, right: this.not() };
      return left;
    }
    not() { return this.take('not') ? { type: 'not', value: this.not() } : this.comparison(); }
    comparison() {
      const first = this.sum();
      const rest = [];
      while (true) {
        let op = this.next;
        if (op === 'not' && this.tokens[this.i + 1] === 'in') { this.i++; op = 'not in'; }
        if (!['==', '!=', '<', '>', '<=', '>=', 'in', 'not in'].includes(op)) break;
        this.i++;
        rest.push({ op, value: this.sum() });
      }
      return rest.length ? { type: 'compare', first, rest } : first;
    }
    binary(ops, operand) {
      let left = operand();
      while (ops.includes(this.next)) left = { type: 'binary', op: this.tokens[this.i++], left, right: operand() };
      return left;
    }
    sum() { return this.binary(['+', '-'], () => this.product()); }
    product() { return this.binary(['*', '/', '//', '%'], () => this.unary()); }
    unary() {
      if (this.take('-')) return { type: 'negative', value: this.unary() };
      const base = this.postfix();
      return this.take('**') ? { type: 'binary', op: '**', left: base, right: this.unary() } : base;
    }
    list(close) {
      const items = [];
      while (this.next !== close) {
        items.push(this.expression());
        if (!this.take(',')) break;
      }
      this.expect(close, 'Falta ' + close);
      return items;
    }
    postfix() {
      let node = this.atom();
      while (true) {
        if (this.take('(')) {
          if (node.type !== 'name') throw Error('Solo se pueden llamar funciones por su nombre');
          node = { type: 'call', name: node.name, args: this.list(')') };
        } else if (this.take('[')) {
          const index = this.expression();
          this.expect(']');
          node = { type: 'index', value: node, index };
        } else if (this.take('.')) {
          const name = this.name('Falta el nombre tras el punto');
          this.expect('(', 'Falta ( tras .' + name);
          node = { type: 'method', value: node, name, args: this.list(')') };
        } else return node;
      }
    }
    atom() {
      const t = this.tokens[this.i++];
      if (t === undefined) throw Error('Expresión incompleta');
      if (t === '(') { const value = this.expression(); this.expect(')'); return value; }
      if (t === '[') return { type: 'list', items: this.list(']') };
      if (/^\d/.test(t)) return { type: 'value', value: Number(t) };
      if (/^["']/.test(t)) return { type: 'value', value: t.slice(1, -1).replace(/\\(.)/g, (_, c) => ({ n: '\n', t: '\t' }[c] || c)) };
      if (t === 'True' || t === 'False') return { type: 'value', value: t === 'True' };
      if (t === 'None') return { type: 'value', value: null };
      if (UNSUPPORTED.has(t)) throw Error(t + ' no está disponible en este modo educativo');
      if (isName(t) && !KEYWORDS.has(t)) return { type: 'name', name: t };
      throw Error('Expresión no válida cerca de ' + t);
    }
  }

  function parseStatement(row, context) {
    const p = new ExpressionParser(row.tokens);
    const node = { line: row.line };
    const word = p.next;
    const colon = () => { p.expect(':', 'Falta : al final de la línea'); if (!p.done) throw Error('Escribe el bloque en la línea siguiente, con 4 espacios'); };
    if (word === 'for') {
      p.i++;
      node.kind = 'for';
      node.var = p.name('Falta el nombre de la variable del for');
      p.expect('in', 'Falta in en el for');
      node.iter = p.expression();
      colon();
    } else if (word === 'if' || word === 'while' || word === 'elif') {
      p.i++;
      node.kind = word === 'elif' ? 'if' : word;
      if (word === 'elif') node.elif = true;
      node.test = p.expression();
      if (p.next === '=') throw Error('Para comparar usa == en vez de =');
      colon();
    } else if (word === 'else') { p.i++; node.kind = 'else'; colon(); }
    else if (word === 'def') {
      p.i++;
      node.kind = 'def';
      node.name = p.name('Falta el nombre de la función');
      node.params = [];
      p.expect('(', 'Falta ( en la definición');
      while (p.next !== ')') {
        const param = p.name('Parámetro no válido');
        if (node.params.includes(param)) throw Error('Parámetro repetido: ' + param);
        node.params.push(param);
        if (!p.take(',')) break;
      }
      p.expect(')');
      colon();
    } else if (word === 'return') {
      if (!context.inFunction) throw Error('return solo se usa dentro de una función');
      p.i++;
      node.kind = 'return';
      node.value = p.done ? null : p.expression();
      p.end();
    } else if (word === 'pass' || word === 'break' || word === 'continue') {
      if (word !== 'pass' && !context.inLoop) throw Error(word + ' solo se usa dentro de un bucle');
      p.i++;
      node.kind = word;
      p.end();
    } else if (word === 'global') {
      p.i++;
      node.kind = 'global';
      node.names = [];
      do node.names.push(p.name('Falta el nombre de la variable')); while (p.take(','));
      p.end();
    } else {
      const value = p.expression();
      const op = p.next;
      if (['=', '+=', '-=', '*=', '/=', '%=', '//='].includes(op)) {
        if (value.type !== 'name' && value.type !== 'index') throw Error('No se puede asignar a esa expresión');
        p.i++;
        Object.assign(node, { kind: 'assign', target: value, op, value: p.expression() });
      } else {
        if (op === ':') throw Error('Instrucción desconocida. ¿Falta if, for, while o def?');
        Object.assign(node, { kind: 'expr', value });
      }
      p.end();
    }
    return node;
  }

  function parse(code) {
    const rows = readRows(code);
    let position = 0;
    function body(row, context) {
      const next = rows[position];
      if (!next || next.indent <= row.indent) throw atLine(row.line, Error('falta un bloque indentado'));
      return block(next.indent, context);
    }
    function block(indent, context) {
      const out = [];
      let previousIf = null;
      while (position < rows.length) {
        const row = rows[position];
        if (row.indent < indent) break;
        if (row.indent > indent) throw atLine(row.line, Error('indentación inesperada'));
        let node;
        try { node = parseStatement(row, context); } catch (e) { throw atLine(row.line, e); }
        position++;
        if (node.kind === 'else' || node.elif) {
          if (!previousIf) throw atLine(row.line, Error((node.elif ? 'elif' : 'else') + ' necesita un if justo antes'));
          if (node.elif) {
            node.body = body(row, context);
            previousIf.other = [node];
            previousIf = node;
          } else { previousIf.other = body(row, context); previousIf = null; }
          continue;
        }
        if (node.kind === 'for' || node.kind === 'while') node.body = body(row, { ...context, inLoop: true });
        else if (node.kind === 'if') node.body = body(row, context);
        else if (node.kind === 'def') node.body = body(row, { inFunction: true, inLoop: false });
        previousIf = node.kind === 'if' ? node : null;
        out.push(node);
      }
      return out;
    }
    const result = block(0, { inFunction: false, inLoop: false });
    if (position < rows.length) throw atLine(rows[position].line, Error('bloque inesperado'));
    return result;
  }

  // Recorre instrucciones y expresiones; lo usan la validación y el autocompletado.
  function walk(nodes, visit) {
    const child = (value, line) => {
      if (Array.isArray(value)) value.forEach(v => child(v, line));
      else if (value && typeof value === 'object') {
        const at = value.line || line;
        if (value.kind || value.type) visit(value, at);
        for (const [key, v] of Object.entries(value)) if (key !== 'names' && key !== 'params') child(v, at);
      }
    };
    child(nodes, 0);
  }

  const isNumber = v => typeof v === 'number' || typeof v === 'boolean';
  const truthy = v => Array.isArray(v) ? v.length > 0 : !!v;
  const typeName = v => v === null || v === undefined ? 'None' : Array.isArray(v) ? 'una lista' : typeof v === 'string' ? 'un texto' : 'un número';
  function format(v, nested = false) {
    if (v === null || v === undefined) return 'None';
    if (v === true) return 'True';
    if (v === false) return 'False';
    if (Array.isArray(v)) return '[' + v.map(x => format(x, true)).join(', ') + ']';
    return nested && typeof v === 'string' ? "'" + v + "'" : String(v);
  }
  function equal(a, b) {
    if (Array.isArray(a) && Array.isArray(b)) return a.length === b.length && a.every((v, i) => equal(v, b[i]));
    return isNumber(a) && isNumber(b) ? Number(a) === Number(b) : (a ?? null) === (b ?? null);
  }
  function contains(item, group) {
    if (typeof group === 'string' && typeof item === 'string') return group.includes(item);
    if (!Array.isArray(group)) throw Error('in necesita una lista o un texto a la derecha');
    return group.some(v => equal(v, item));
  }
  function compare(op, a, b) {
    if (op === '==') return equal(a, b);
    if (op === '!=') return !equal(a, b);
    if (op === 'in') return contains(a, b);
    if (op === 'not in') return !contains(a, b);
    if (!(isNumber(a) && isNumber(b)) && !(typeof a === 'string' && typeof b === 'string')) throw Error('No se puede comparar ' + typeName(a) + ' con ' + typeName(b));
    return op === '<' ? a < b : op === '>' ? a > b : op === '<=' ? a <= b : a >= b;
  }
  function operate(op, a, b) {
    if (op === '+' && typeof a === 'string' && typeof b === 'string') {
      if (a.length + b.length > 5000) throw Error('Texto demasiado largo');
      return a + b;
    }
    if (op === '+' && Array.isArray(a) && Array.isArray(b)) return limitList([...a, ...b]);
    if (!isNumber(a) || !isNumber(b)) throw Error('No se puede usar ' + op + ' entre ' + typeName(a) + ' y ' + typeName(b));
    if ((op === '/' || op === '//' || op === '%') && Number(b) === 0) throw Error('División entre cero');
    switch (op) {
      case '+': return a + b;
      case '-': return a - b;
      case '*': return a * b;
      case '/': return a / b;
      case '//': return Math.floor(a / b);
      case '%': return ((a % b) + Number(b)) % b;
      default: return a ** b;
    }
  }
  function limitList(list) { if (list.length > MAX_LIST) throw Error('Lista demasiado larga (máximo ' + MAX_LIST + ')'); return list; }
  function position(list, index) {
    if (!Array.isArray(list) && typeof list !== 'string') throw Error('Solo las listas y los textos tienen posiciones');
    if (!Number.isInteger(index)) throw Error('La posición debe ser un número entero');
    const i = index < 0 ? list.length + index : index;
    if (i < 0 || i >= list.length) throw Error('Posición ' + index + ' fuera de la lista');
    return i;
  }
  function numbers(name, args) { if (!args.length || !args.every(isNumber)) throw Error(name + '() necesita números'); return args.map(Number); }
  const builtins = {
    range(args) {
      if (args.length < 1 || args.length > 3 || !args.every(Number.isInteger)) throw Error('range requiere enteros');
      const [start, end, step] = args.length === 1 ? [0, args[0], 1] : [args[0], args[1], args[2] ?? 1];
      if (step === 0) throw Error('range no admite paso cero');
      const out = [];
      for (let i = start; step > 0 ? i < end : i > end; i += step) {
        if (out.length > MAX_STEPS) throw Error('Límite de pasos alcanzado');
        out.push(i);
      }
      return out;
    },
    len([v]) { if (!Array.isArray(v) && typeof v !== 'string') throw Error('len() necesita una lista o un texto'); return v.length; },
    str([v]) { return format(v ?? null); },
    int([v]) { const n = Math.trunc(Number(v)); if (!Number.isFinite(n)) throw Error('int() no puede convertir ese valor'); return n; },
    abs(args) { return Math.abs(numbers('abs', args)[0]); },
    min(args) { return Math.min(...numbers('min', Array.isArray(args[0]) ? args[0] : args)); },
    max(args) { return Math.max(...numbers('max', Array.isArray(args[0]) ? args[0] : args)); }
  };

  function* execute(nodes, farm, globals = Object.create(null)) {
    const functions = Object.create(null);
    let steps = 0;
    let depth = 0;
    const tick = () => { if (++steps > MAX_STEPS) throw Error('Límite de 15.000 pasos alcanzado. ¿Hay un bucle que no termina?'); };

    function lookup(name, scope) {
      if (scope.locals && name in scope.locals) return scope.locals[name];
      if (name in globals) return globals[name];
      if (Object.hasOwn(farm.directions, name)) return name;
      if (name in functions || farm.has(name)) throw Error('Faltan los paréntesis: ' + name + '()');
      throw Error('Nombre desconocido: ' + name);
    }
    function store(name, value, scope) {
      if (scope.locals && !scope.global.has(name)) scope.locals[name] = value;
      else globals[name] = value;
    }

    function* evaluate(node, scope, line) {
      switch (node.type) {
        case 'value': return node.value;
        case 'name': return lookup(node.name, scope);
        case 'list': { const out = []; for (const item of node.items) out.push(yield* evaluate(item, scope, line)); return out; }
        case 'not': return !truthy(yield* evaluate(node.value, scope, line));
        case 'negative': { const v = yield* evaluate(node.value, scope, line); if (!isNumber(v)) throw Error('- necesita un número'); return -v; }
        case 'and': { const left = yield* evaluate(node.left, scope, line); return truthy(left) ? yield* evaluate(node.right, scope, line) : left; }
        case 'or': { const left = yield* evaluate(node.left, scope, line); return truthy(left) ? left : yield* evaluate(node.right, scope, line); }
        case 'binary': { const a = yield* evaluate(node.left, scope, line); return operate(node.op, a, yield* evaluate(node.right, scope, line)); }
        case 'compare': {
          let left = yield* evaluate(node.first, scope, line);
          for (const { op, value } of node.rest) {
            const right = yield* evaluate(value, scope, line);
            if (!compare(op, left, right)) return false;
            left = right;
          }
          return true;
        }
        case 'index': { const list = yield* evaluate(node.value, scope, line); return list[position(list, yield* evaluate(node.index, scope, line))]; }
        case 'method': return yield* method(node, scope, line);
        default: return yield* call(node, scope, line);
      }
    }
    function* evaluateAll(args, scope, line) { const out = []; for (const arg of args) out.push(yield* evaluate(arg, scope, line)); return out; }

    function* method(node, scope, line) {
      const list = yield* evaluate(node.value, scope, line);
      const args = yield* evaluateAll(node.args, scope, line);
      if (!Array.isArray(list)) throw Error('.' + node.name + '() solo funciona con listas');
      if (node.name === 'append') { if (args.length !== 1) throw Error('append() necesita un valor'); list.push(args[0]); limitList(list); return null; }
      if (node.name === 'pop') { if (!list.length) throw Error('La lista está vacía'); return list.splice(position(list, args[0] ?? -1), 1)[0]; }
      throw Error('Método desconocido: .' + node.name + '()');
    }

    function* call(node, scope, line) {
      const args = yield* evaluateAll(node.args, scope, line);
      const fn = functions[node.name];
      if (fn) {
        if (args.length !== fn.params.length) throw Error(node.name + '() espera ' + fn.params.length + ' valor(es) y recibe ' + args.length);
        if (++depth > MAX_DEPTH) throw Error('Límite de llamadas anidadas');
        farm.used.add('function-call');
        if (fn.params.length) farm.used.add('function-args');
        const locals = Object.create(null);
        fn.params.forEach((param, i) => { locals[param] = args[i]; });
        const signal = yield* run(fn.body, { locals, global: new Set() });
        depth--;
        return signal?.kind === 'return' ? signal.value : null;
      }
      if (Object.hasOwn(builtins, node.name)) return builtins[node.name](args);
      if (node.name === 'print') { farm.print(args.map(v => format(v)).join(' ')); yield { line, action: true }; return null; }
      const { result, action } = farm.call(node.name, args);
      if (action) yield { line, action: true };
      return result;
    }

    function* assign(node, scope) {
      const { target, op, line } = node;
      if (target.type === 'index') {
        const list = yield* evaluate(target.value, scope, line);
        if (!Array.isArray(list)) throw Error('Solo se pueden cambiar posiciones de una lista');
        const i = position(list, yield* evaluate(target.index, scope, line));
        const value = yield* evaluate(node.value, scope, line);
        list[i] = op === '=' ? value : operate(op.slice(0, -1), list[i], value);
        return;
      }
      const name = target.name;
      if (op === '=') { store(name, yield* evaluate(node.value, scope, line), scope); return; }
      if (scope.locals && !(name in scope.locals) && !scope.global.has(name) && name in globals) throw Error('Para cambiar ' + name + ' dentro de la función escribe antes: global ' + name);
      const current = lookup(name, scope);
      store(name, operate(op.slice(0, -1), current, yield* evaluate(node.value, scope, line)), scope);
    }

    function* run(list, scope) {
      for (const node of list) {
        const { line } = node;
        try {
          tick();
          yield { line, action: false };
          let signal;
          switch (node.kind) {
            case 'def': functions[node.name] = node; break;
            case 'pass': break;
            case 'global': if (scope.locals) node.names.forEach(name => scope.global.add(name)); break;
            case 'break': case 'continue': return { kind: node.kind };
            case 'return': return { kind: 'return', value: node.value ? yield* evaluate(node.value, scope, line) : null };
            case 'assign': farm.used.add('assign'); yield* assign(node, scope); break;
            case 'expr': yield* evaluate(node.value, scope, line); break;
            case 'if':
              if (node.elif) farm.used.add('elif');
              signal = yield* run(truthy(yield* evaluate(node.test, scope, line)) ? node.body : node.other || [], scope);
              if (signal) return signal;
              break;
            case 'while':
              while (truthy(yield* evaluate(node.test, scope, line))) {
                tick();
                farm.used.add('while');
                yield { line, action: false };
                signal = yield* run(node.body, scope);
                if (signal?.kind === 'break') break;
                if (signal?.kind === 'return') return signal;
              }
              break;
            case 'for': {
              const items = yield* evaluate(node.iter, scope, line);
              if (!Array.isArray(items) && typeof items !== 'string') throw Error('for necesita range(...) o una lista');
              if (node.iter.type !== 'call' || node.iter.name !== 'range') farm.used.add('list-loop');
              for (const item of items) {
                tick();
                store(node.var, item, scope);
                yield { line, action: false };
                signal = yield* run(node.body, scope);
                if (signal?.kind === 'break') break;
                if (signal?.kind === 'return') return signal;
              }
              break;
            }
          }
        } catch (e) { throw atLine(line, e); }
      }
      return undefined;
    }
    yield* run(nodes, { locals: null, global: new Set() });
  }

  root.Interpreter = { parse, execute, walk, builtins: Object.keys(builtins), keywords: [...KEYWORDS] };
  if (typeof module !== 'undefined') module.exports = root.Interpreter;
})(typeof window !== 'undefined' ? window : globalThis);
