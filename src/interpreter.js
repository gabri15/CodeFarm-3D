/* Intérprete educativo de un subconjunto de Python. No usa eval.
   test.cjs compara sus resultados con los de Python. */
(function (root) {
  const { t: say } = typeof module !== 'undefined' ? require('./i18n.js') : root.I18n;
  const problem = (key, ...values) => Object.assign(Error(say('error.' + key, ...values)), { key });
  const MAX_STEPS = 100000;
  const MAX_DEPTH = 200;
  const MAX_LIST = 1000;
  const MAX_TEXT = 5000;
  const KEYWORDS = new Set(['for', 'in', 'if', 'elif', 'else', 'while', 'def', 'return', 'break', 'continue', 'pass', 'and', 'or', 'not', 'is', 'global', 'True', 'False', 'None']);
  const UNSUPPORTED = new Set(['import', 'from', 'class', 'try', 'except', 'with', 'lambda', 'yield', 'del', 'raise', 'assert', 'async', 'await']);
  const TOKEN = /^(?:[fF]?"(?:[^"\\]|\\.)*"|[fF]?'(?:[^'\\]|\\.)*'|\d+(?:\.\d+)?|[\p{L}_][\p{L}\p{N}_]*|\*\*=|\*\*|\/\/=|\/\/|[+\-*/%]=|==|!=|<=|>=|[()[\]{},.:=+*/%<>-])/u;
  const isName = t => t !== undefined && /^[\p{L}_]/u.test(t) && !/^[fF]["']/.test(t);

  function atLine(line, error) {
    if (!error.line) { error.line = line; error.message = say('error.line', line) + ': ' + error.message; }
    return error;
  }

  function tokenize(text) {
    const out = [];
    let i = 0;
    while (i < text.length) {
      if (/\s/.test(text[i])) { i++; continue; }
      if (text[i] === '#') break;
      const m = text.slice(i).match(TOKEN);
      if (!m) throw /["']/.test(text[i]) ? problem('quotes') : problem('symbol', text[i]);
      out.push(m[0]);
      i += m[0].length;
    }
    return out;
  }

  // Pasa los textos con triple comilla a una sola línea, sin mover las demás de sitio.
  const PIECES = /#[^\n]*|"""[\s\S]*?"""|'''[\s\S]*?'''|"(?:[^"\\\n]|\\.)*"|'(?:[^'\\\n]|\\.)*'/g;
  const flatten = code => code.replace(PIECES, piece => {
    if (!/^("""|''')/.test(piece)) return piece;
    const lines = piece.slice(3, -3).split('\n');
    return '"' + lines.join('\\n').replace(/"/g, '\\"') + '"' + '\n'.repeat(lines.length - 1);
  });

  // Une en una sola fila las líneas con paréntesis, corchetes o llaves sin cerrar.
  function readRows(code) {
    const rows = [];
    let open = null;
    flatten(code.replace(/\r\n/g, '\n')).split('\n').forEach((raw, index) => {
      const text = raw.replace(/\t/g, '    ');
      try {
        const tokens = tokenize(text);
        if (!tokens.length) return;
        const row = open || { line: index + 1, indent: text.match(/^ */)[0].length, tokens: [], depth: 0 };
        row.tokens.push(...tokens);
        for (const t of tokens) row.depth += '([{'.includes(t) ? 1 : ')]}'.includes(t) ? -1 : 0;
        if (row.depth > 0 && (open || tokens.includes('=') || /[,([{]$/.test(tokens.at(-1)))) open = row;
        else { open = null; rows.push(row); }
      } catch (e) { throw atLine(index + 1, e); }
    });
    if (open) rows.push(open);
    return rows;
  }

  const unescape = text => text.replace(/\\(.)/g, (_, c) => ({ n: '\n', t: '\t' }[c] || c));
  // Trozos de f"hay {n} y {x:.2f}": textos y { value, format }.
  function fstring(text) {
    const parts = [];
    let plain = '';
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if ((c === '{' || c === '}') && text[i + 1] === c) { plain += c; i++; continue; }
      if (c === '}') throw problem('near', c);
      if (c !== '{') { plain += c === '\\' ? c + text[++i] : c; continue; }
      let depth = 0, end = i + 1, colon = -1;
      for (; end < text.length; end++) {
        const e = text[end];
        if ('([{'.includes(e)) depth++;
        else if (e === '}' && !depth) break;
        else if (')]}'.includes(e)) depth--;
        else if (e === ':' && !depth && colon < 0) colon = end;
      }
      if (end === text.length) throw problem('missing', '}');
      const p = new ExpressionParser(tokenize(text.slice(i + 1, colon < 0 ? end : colon)));
      const format = colon < 0 ? '' : text.slice(colon + 1, end);
      if (!/^0?\d*(\.\d+f|d)?$/.test(format)) throw problem('near', format);
      parts.push(unescape(plain), { value: p.expression(), format });
      p.end();
      plain = '';
      i = end;
    }
    parts.push(unescape(plain));
    return parts;
  }

  class ExpressionParser {
    constructor(tokens) { this.tokens = tokens; this.i = 0; }
    get next() { return this.tokens[this.i]; }
    get done() { return this.i >= this.tokens.length; }
    take(token) { if (this.next !== token) return false; this.i++; return true; }
    expect(token, message) { if (!this.take(token)) throw message || problem('missing', token); }
    name(message) {
      const t = this.next;
      if (!isName(t) || KEYWORDS.has(t)) throw message;
      this.i++;
      return t;
    }
    end() { if (!this.done) throw problem('near', this.next); }

    // Uno o varios valores separados por comas; varios forman una tupla.
    expressions() {
      const first = this.expression();
      if (this.next !== ',') return first;
      const items = [first];
      while (this.take(',') && !this.done && !['=', ':', ')', ']'].includes(this.next)) items.push(this.expression());
      return { type: 'tuple', items };
    }
    // Variables que reciben un valor en un for: x, o x, y.
    target() {
      const one = () => {
        if (!this.take('(')) return { type: 'name', name: this.name(problem('variableName')) };
        const inner = this.target();
        this.expect(')');
        return inner;
      };
      const first = one();
      if (this.next !== ',') return first;
      const items = [first];
      while (this.take(',') && this.next !== 'in' && this.next !== ')') items.push(one());
      return { type: 'tuple', items };
    }
    expression() {
      const value = this.or();
      if (!this.take('if')) return value;
      const test = this.or();
      this.expect('else');
      return { type: 'ternary', test, value, other: this.expression() };
    }
    // Lo que sigue al valor en [valor for x in lista if condición].
    comprehension(item) {
      const loops = [];
      while (this.take('for')) {
        const target = this.target();
        this.expect('in');
        const loop = { target, iter: this.or(), tests: [] };
        while (this.take('if')) loop.tests.push(this.or());
        loops.push(loop);
      }
      return { type: 'comprehension', item, loops };
    }
    or() {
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
        if (op === 'is' && this.tokens[this.i + 1] === 'not') { this.i++; op = 'is not'; }
        if (!['==', '!=', '<', '>', '<=', '>=', 'in', 'not in', 'is', 'is not'].includes(op)) break;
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
      if (this.take('+')) return this.unary();
      const base = this.postfix();
      return this.take('**') ? { type: 'binary', op: '**', left: base, right: this.unary() } : base;
    }
    // Argumentos de una llamada: primero valores y después nombre=valor.
    arguments() {
      const args = [], named = [];
      while (this.next !== ')') {
        if (isName(this.next) && this.tokens[this.i + 1] === '=') {
          const name = this.name(problem('parameter'));
          this.i++;
          named.push({ name, value: this.expression() });
        } else {
          if (named.length) throw this.done ? problem('missing', ')') : problem('near', this.next);
          const value = this.expression();
          args.push(this.next === 'for' ? this.comprehension(value) : value);
        }
        if (!this.take(',')) break;
      }
      this.expect(')');
      return { args, named };
    }
    // Una posición, o un tramo como [1:3].
    subscript(value) {
      const part = () => this.next === ':' || this.next === ']' ? null : this.expressions();
      const index = part();
      if (!this.take(':')) {
        if (!index) throw problem('incomplete');
        this.expect(']');
        return { type: 'index', value, index };
      }
      const end = part();
      const step = this.take(':') ? part() : null;
      this.expect(']');
      return { type: 'slice', value, start: index, end, step };
    }
    postfix() {
      let node = this.atom();
      while (true) {
        if (this.take('(')) {
          if (node.type !== 'name') throw problem('callName');
          node = { type: 'call', name: node.name, ...this.arguments() };
        } else if (this.take('[')) node = this.subscript(node);
        else if (this.take('.')) {
          const name = this.name(problem('dotName'));
          this.expect('(');
          node = { type: 'method', value: node, name, ...this.arguments() };
        } else return node;
      }
    }
    atom() {
      const t = this.tokens[this.i++];
      if (t === undefined) throw problem('incomplete');
      if (t === '(') {
        if (this.take(')')) return { type: 'tuple', items: [] };
        let value = this.expressions();
        if (this.next === 'for') value = this.comprehension(value);
        this.expect(')');
        return value;
      }
      if (t === '[') {
        const items = [];
        while (this.next !== ']') {
          items.push(this.expression());
          if (items.length === 1 && this.next === 'for') { const value = this.comprehension(items[0]); this.expect(']'); return value; }
          if (!this.take(',')) break;
        }
        this.expect(']');
        return { type: 'list', items };
      }
      if (t === '{') {
        const entries = [];
        while (this.next !== '}') {
          const key = this.expression();
          this.expect(':');
          entries.push({ key, value: this.expression() });
          if (!this.take(',')) break;
        }
        this.expect('}');
        return { type: 'dict', entries };
      }
      if (/^\d/.test(t)) return { type: 'value', value: Number(t) };
      if (/^[fF]["']/.test(t)) return { type: 'fstring', parts: fstring(t.slice(2, -1)) };
      if (/^["']/.test(t)) return { type: 'value', value: unescape(t.slice(1, -1)) };
      if (t === 'True' || t === 'False') return { type: 'value', value: t === 'True' };
      if (t === 'None') return { type: 'value', value: null };
      if (UNSUPPORTED.has(t)) throw problem('unsupported', t);
      if (isName(t) && !KEYWORDS.has(t)) return { type: 'name', name: t };
      throw problem('near', t);
    }
  }

  function parseStatement(row, context) {
    const p = new ExpressionParser(row.tokens);
    const node = { line: row.line };
    const word = p.next;
    const colon = () => { p.expect(':', problem('colon')); if (!p.done) throw problem('blockNext'); };
    if (word === 'for') {
      p.i++;
      node.kind = 'for';
      node.target = p.target();
      p.expect('in');
      node.iter = p.expressions();
      colon();
    } else if (word === 'if' || word === 'while' || word === 'elif') {
      p.i++;
      node.kind = word === 'elif' ? 'if' : word;
      if (word === 'elif') node.elif = true;
      node.test = p.expression();
      if (p.next === '=') throw problem('compareEquals');
      colon();
    } else if (word === 'else') { p.i++; node.kind = 'else'; colon(); }
    else if (word === 'def') {
      p.i++;
      node.kind = 'def';
      node.name = p.name(problem('functionName'));
      node.params = [];
      // Valores por defecto de los últimos parámetros.
      node.defaults = [];
      p.expect('(');
      while (p.next !== ')') {
        const param = p.name(problem('parameter'));
        if (node.params.includes(param)) throw problem('repeated', param);
        node.params.push(param);
        if (p.take('=')) node.defaults.push(p.expression());
        else if (node.defaults.length) throw problem('parameter');
        if (!p.take(',')) break;
      }
      p.expect(')');
      colon();
    } else if (word === 'return') {
      if (!context.inFunction) throw problem('returnOutside');
      p.i++;
      node.kind = 'return';
      node.value = p.done ? null : p.expressions();
      p.end();
    } else if (word === 'pass' || word === 'break' || word === 'continue') {
      if (word !== 'pass' && !context.inLoop) throw problem('loopOnly', word);
      p.i++;
      node.kind = word;
      p.end();
    } else if (word === 'global') {
      p.i++;
      node.kind = 'global';
      node.names = [];
      do node.names.push(p.name(problem('variableName'))); while (p.take(','));
      p.end();
    } else {
      let value = p.expressions();
      const op = p.next;
      if (['=', '+=', '-=', '*=', '/=', '%=', '//=', '**='].includes(op)) {
        const assignable = v => v.type === 'name' || v.type === 'index' || (op === '=' && v.type === 'tuple' && v.items.length > 0 && v.items.every(assignable));
        const targets = [];
        // a = b = 0 asigna el mismo valor a las dos.
        do {
          if (!assignable(value)) throw problem('assign');
          targets.push(value);
          p.i++;
          value = p.expressions();
        } while (op === '=' && p.next === '=');
        Object.assign(node, { kind: 'assign', targets, op, value });
      } else {
        if (op === ':') throw problem('unknownStatement');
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
      if (!next || next.indent <= row.indent) throw atLine(row.line, problem('needBlock'));
      return block(next.indent, context);
    }
    function block(indent, context) {
      const out = [];
      let previousIf = null;
      while (position < rows.length) {
        const row = rows[position];
        if (row.indent < indent) break;
        if (row.indent > indent) throw atLine(row.line, problem('indent'));
        let node;
        try { node = parseStatement(row, context); } catch (e) { throw atLine(row.line, e); }
        position++;
        if (node.kind === 'else' || node.elif) {
          if (!previousIf) throw atLine(row.line, problem('needIf', node.elif ? 'elif' : 'else'));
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
    if (position < rows.length) throw atLine(rows[position].line, problem('indent'));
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

  // --- Valores. Números y textos son los de JavaScript; las listas, matrices ---
  class Tuple extends Array {}
  const tuple = items => Tuple.from(items);
  class Dict {
    constructor(entries = []) { this.data = new Map(); for (const [k, v] of entries) this.set(k, v); }
    // Como en Python, 1 y True son la misma clave; 1 y "1", no.
    static id(key) {
      if (typeof key === 'string') return 's' + key;
      if (isNumber(key)) return 'n' + Number(key);
      if (key instanceof Tuple) return 't' + JSON.stringify(Array.from(key, Dict.id));
      if (key === null) return '-';
      throw problem('badKey', typeName(key));
    }
    get size() { return this.data.size; }
    has(key) { return this.data.has(Dict.id(key)); }
    get(key) { return this.data.get(Dict.id(key))[1]; }
    set(key, value) {
      const id = Dict.id(key), old = this.data.get(id);
      this.data.set(id, [old ? old[0] : key, value]);
      if (this.size > MAX_LIST) throw problem('tooLong');
    }
    delete(key) { this.data.delete(Dict.id(key)); }
    keys() { return Array.from(this.data.values(), e => e[0]); }
    values() { return Array.from(this.data.values(), e => e[1]); }
    items() { return Array.from(this.data.values(), tuple); }
  }
  const isNumber = v => typeof v === 'number' || typeof v === 'boolean';
  const isText = v => typeof v === 'string';
  const isList = v => Array.isArray(v) && !(v instanceof Tuple);
  const truthy = v => Array.isArray(v) ? v.length > 0 : v instanceof Dict ? v.size > 0 : !!v;
  function typeName(v) {
    if (v === null || v === undefined) return 'None';
    return say('error.' + (v instanceof Tuple ? 'aTuple' : Array.isArray(v) ? 'aList' : v instanceof Dict ? 'aDict' : isText(v) ? 'aText' : 'aNumber'));
  }
  function format(v, nested = false) {
    if (v === null || v === undefined) return 'None';
    if (v === true) return 'True';
    if (v === false) return 'False';
    const all = list => Array.from(list, x => format(x, true)).join(', ');
    if (v instanceof Tuple) return '(' + all(v) + (v.length === 1 ? ',)' : ')');
    if (Array.isArray(v)) return '[' + all(v) + ']';
    if (v instanceof Dict) return '{' + v.items().map(([k, x]) => format(k, true) + ': ' + format(x, true)).join(', ') + '}';
    if (!nested || !isText(v)) return String(v);
    const quote = v.includes("'") && !v.includes('"') ? '"' : "'";
    return quote + v.replace(/\\/g, '\\\\').replace(/\n/g, '\\n').replaceAll(quote, '\\' + quote) + quote;
  }
  // Formato en una cadena f: ceros delante, ancho y decimales.
  function formatAs(v, spec) {
    if (!spec) return format(v);
    const [, zero, width, decimals] = spec.match(/^(0?)(\d*)(?:\.(\d+)f|d)?$/);
    if (Number(width) > MAX_TEXT || decimals > 20) throw problem('tooLong');
    if (isText(v) && !/[fd]$/.test(spec)) return v.padEnd(width);
    if (!isNumber(v)) throw problem('needNumbers', '{:' + spec + '}');
    const text = decimals === undefined ? String(Number(v)) : Number(v).toFixed(decimals);
    return zero && text[0] === '-' ? '-' + text.slice(1).padStart(width - 1, '0') : text.padStart(width, zero || ' ');
  }
  function equal(a, b) {
    if (Array.isArray(a) && Array.isArray(b)) return isList(a) === isList(b) && a.length === b.length && a.every((v, i) => equal(v, b[i]));
    if (a instanceof Dict && b instanceof Dict) return a.size === b.size && a.keys().every(k => b.has(k) && equal(a.get(k), b.get(k)));
    return isNumber(a) && isNumber(b) ? Number(a) === Number(b) : (a ?? null) === (b ?? null);
  }
  // Orden de dos valores: negativo, cero o positivo.
  function order(a, b) {
    if (isNumber(a) && isNumber(b)) return a - b;
    if (isText(a) && isText(b)) return a < b ? -1 : a > b ? 1 : 0;
    if (!Array.isArray(a) || !Array.isArray(b) || isList(a) !== isList(b)) throw problem('compare', typeName(a), typeName(b));
    for (let i = 0; i < Math.min(a.length, b.length); i++) if (!equal(a[i], b[i])) return order(a[i], b[i]);
    return a.length - b.length;
  }
  function contains(item, group) {
    if (isText(group) && isText(item)) return group.includes(item);
    if (group instanceof Dict) return group.has(item);
    if (!Array.isArray(group)) throw problem('inNeeds');
    return group.some(v => equal(v, item));
  }
  function compare(op, a, b) {
    if (op === '==') return equal(a, b);
    if (op === '!=') return !equal(a, b);
    if (op === 'is' || op === 'is not') return ((a ?? null) === (b ?? null)) === (op === 'is');
    if (op === 'in') return contains(a, b);
    if (op === 'not in') return !contains(a, b);
    const d = order(a, b);
    return op === '<' ? d < 0 : op === '>' ? d > 0 : op === '<=' ? d <= 0 : d >= 0;
  }
  function limitList(list) { if (list.length > MAX_LIST) throw problem('tooLong'); return list; }
  function limitText(text) { if (text.length > MAX_TEXT) throw problem('tooLong'); return text; }
  function repeat(value, n) {
    if (!Number.isInteger(Number(n))) throw problem('operate', '*', typeName(value), typeName(n));
    const times = Math.max(0, Number(n));
    if (value.length * times > MAX_TEXT) throw problem('tooLong');
    if (isText(value)) return value.repeat(times);
    const out = Array.from({ length: value.length * times }, (_, i) => value[i % value.length]);
    return isList(value) ? limitList(out) : tuple(limitList(out));
  }
  function operate(op, a, b) {
    const sequence = v => isText(v) || Array.isArray(v);
    if (op === '+' && isText(a) && isText(b)) return limitText(a + b);
    if (op === '+' && Array.isArray(a) && Array.isArray(b) && isList(a) === isList(b)) return isList(a) ? limitList([...a, ...b]) : tuple(limitList([...a, ...b]));
    if (op === '*' && sequence(a) && isNumber(b)) return repeat(a, b);
    if (op === '*' && sequence(b) && isNumber(a)) return repeat(b, a);
    if (!isNumber(a) || !isNumber(b)) throw problem('operate', op, typeName(a), typeName(b));
    if ((op === '/' || op === '//' || op === '%') && Number(b) === 0) throw problem('zero');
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
  function position(list, index) {
    if (!Array.isArray(list) && !isText(list)) throw problem('noIndex');
    if (!Number.isInteger(index)) throw problem('indexInteger');
    const i = index < 0 ? list.length + index : index;
    if (i < 0 || i >= list.length) throw problem('indexRange', index);
    return i;
  }
  function itemOf(group, index) {
    if (!(group instanceof Dict)) return group[position(group, index)];
    if (!group.has(index)) throw problem('noKey', format(index, true));
    return group.get(index);
  }
  function slice(list, start, end, step) {
    if (!Array.isArray(list) && !isText(list)) throw problem('noIndex');
    if (![start, end, step].every(n => n === null || Number.isInteger(n)) || step === 0) throw problem('indexInteger');
    const by = step ?? 1, size = list.length;
    const [low, high] = by > 0 ? [0, size] : [-1, size - 1];
    const edge = n => Math.min(high, Math.max(low, n < 0 ? n + size : n));
    const from = start === null ? (by > 0 ? 0 : size - 1) : edge(start);
    const to = end === null ? (by > 0 ? size : -1) : edge(end);
    const out = [];
    for (let i = from; by > 0 ? i < to : i > to; i += by) out.push(list[i]);
    return isText(list) ? out.join('') : isList(list) ? out : tuple(out);
  }
  // Valores que recorre un for.
  function iterate(v) {
    if (Array.isArray(v) || isText(v)) return v;
    if (v instanceof Dict) return v.keys();
    throw problem('forNeeds');
  }
  function numbers(name, args) { if (!args.every(isNumber)) throw problem('needNumbers', name); return args.map(Number); }
  // Redondea como Python: los empates van al par.
  function round(n, digits = 0) {
    if (digits > 0) return Number(n.toFixed(digits));
    const down = Math.floor(n);
    return n - down === .5 ? down + Math.abs(down % 2) : Math.round(n);
  }
  function best(name, args, sign) {
    const list = args.length === 1 ? [...iterate(args[0])] : args;
    if (!list.length) throw problem('needNumbers', name);
    return list.reduce((a, b) => order(b, a) * sign > 0 ? b : a);
  }
  // Al revés conserva el orden de los empates, igual que Python.
  const sorted = (list, reverse) => truthy(reverse) ? [...list].reverse().sort(order).reverse() : [...list].sort(order);
  function find(list, v) {
    const i = list.findIndex(x => equal(x, v));
    if (i < 0) throw problem('notFound', format(v, true));
    return i;
  }
  function needText(v) { if (!isText(v)) throw problem('needText'); return v; }

  // nombre: [mínimo y máximo de valores, función, argumentos con nombre]
  const functions = {
    range: [1, 3, (...args) => {
      const [start, end, step] = args.length === 1 ? [0, args[0], 1] : [args[0], args[1], args[2] ?? 1];
      if (!args.every(Number.isInteger) || step === 0) throw problem('range');
      const out = [];
      for (let i = start; step > 0 ? i < end : i > end; i += step) {
        if (out.length > MAX_STEPS) throw problem('steps');
        out.push(i);
      }
      return out;
    }],
    len: [1, 1, v => { if (v instanceof Dict) return v.size; if (!Array.isArray(v) && !isText(v)) throw problem('len'); return v.length; }],
    str: [0, 1, (v = '') => limitText(format(v))],
    int: [0, 1, (v = 0) => {
      const n = isNumber(v) || isText(v) && /^\s*[+-]?\d+\s*$/.test(v) ? Math.trunc(Number(v)) : NaN;
      if (!Number.isFinite(n)) throw problem('int');
      return n;
    }],
    float: [0, 1, (v = 0) => {
      const n = isNumber(v) || isText(v) && v.trim() ? Number(v) : NaN;
      if (!Number.isFinite(n)) throw problem('int');
      return n;
    }],
    bool: [0, 1, (v = false) => truthy(v)],
    abs: [1, 1, n => Math.abs(numbers('abs', [n])[0])],
    round: [1, 2, (...args) => round(...numbers('round', args))],
    min: [1, Infinity, (...args) => best('min', args, -1)],
    max: [1, Infinity, (...args) => best('max', args, 1)],
    sum: [1, 1, list => numbers('sum', [...iterate(list)]).reduce((a, b) => a + b, 0)],
    sorted: [1, 1, (list, { reverse }) => sorted(iterate(list), reverse), ['reverse']],
    reversed: [1, 1, list => [...iterate(list)].reverse()],
    enumerate: [1, 2, (list, start = 0) => Array.from(iterate(list), (v, i) => tuple([i + start, v]))],
    zip: [1, Infinity, (...lists) => {
      const all = lists.map(l => [...iterate(l)]);
      return Array.from({ length: Math.min(...all.map(l => l.length)) }, (_, i) => tuple(all.map(l => l[i])));
    }],
    any: [1, 1, list => [...iterate(list)].some(truthy)],
    all: [1, 1, list => [...iterate(list)].every(truthy)],
    list: [0, 1, (v = []) => limitList([...iterate(v)])],
    tuple: [0, 1, (v = []) => tuple(limitList([...iterate(v)]))],
    dict: [0, 1, v => new Dict(v === undefined ? [] : v instanceof Dict ? v.items() : iterate(v))]
  };
  const lookups = { index: [1, 1, find], count: [1, 1, (list, v) => list.filter(x => equal(x, v)).length] };
  const methods = {
    tuple: lookups,
    list: {
      ...lookups,
      append: [1, 1, (list, v) => { list.push(v); limitList(list); }],
      pop: [0, 1, (list, i = -1) => { if (!list.length) throw problem('emptyList'); return list.splice(position(list, i), 1)[0]; }],
      insert: [2, 2, (list, i, v) => { if (!Number.isInteger(i)) throw problem('indexInteger'); list.splice(i, 0, v); limitList(list); }],
      remove: [1, 1, (list, v) => { list.splice(find(list, v), 1); }],
      sort: [0, 0, (list, { reverse }) => { list.splice(0, list.length, ...sorted(list, reverse)); }, ['reverse']],
      reverse: [0, 0, list => { list.reverse(); }],
      extend: [1, 1, (list, more) => { list.push(...iterate(more)); limitList(list); }],
      clear: [0, 0, list => { list.length = 0; }],
      copy: [0, 0, list => [...list]]
    },
    dict: {
      get: [1, 2, (d, key, other = null) => d.has(key) ? d.get(key) : other],
      keys: [0, 0, d => d.keys()],
      values: [0, 0, d => d.values()],
      items: [0, 0, d => d.items()],
      pop: [1, 2, (d, key, other) => { if (other !== undefined && !d.has(key)) return other; const v = itemOf(d, key); d.delete(key); return v; }],
      clear: [0, 0, d => { d.data.clear(); }],
      copy: [0, 0, d => new Dict(d.items())]
    },
    text: {
      upper: [0, 0, s => s.toUpperCase()],
      lower: [0, 0, s => s.toLowerCase()],
      strip: [0, 0, s => s.trim()],
      split: [0, 1, (s, by) => by === undefined ? s.split(/\s+/).filter(Boolean) : s.split(needText(by))],
      join: [1, 1, (s, list) => limitText([...iterate(list)].map(needText).join(s))],
      replace: [2, 2, (s, a, b) => limitText(s.replaceAll(needText(a), () => needText(b)))],
      startswith: [1, 1, (s, x) => s.startsWith(needText(x))],
      endswith: [1, 1, (s, x) => s.endsWith(needText(x))],
      find: [1, 1, (s, x) => s.indexOf(needText(x))],
      count: [1, 1, (s, x) => s.split(needText(x)).length - 1],
      isdigit: [0, 0, s => /^\d+$/.test(s)]
    }
  };
  const kindOf = v => v instanceof Tuple ? 'tuple' : Array.isArray(v) ? 'list' : v instanceof Dict ? 'dict' : isText(v) ? 'text' : '';

  function* execute(nodes, farm, globals = Object.create(null)) {
    const routines = Object.create(null);
    let steps = 0;
    let depth = 0;
    let written = '';
    const tick = () => { farm.steps = ++steps; if (steps > MAX_STEPS) throw problem('steps'); };

    function lookup(name, scope) {
      if (scope.locals && name in scope.locals) return scope.locals[name];
      if (name in globals) return globals[name];
      if (Object.hasOwn(farm.directions, name)) return name;
      if (name in routines || Object.hasOwn(functions, name) || farm.has(name)) throw problem('parentheses', name);
      throw problem('unknownName', name);
    }
    function store(name, value, scope) {
      if (scope.locals && !scope.global.has(name)) scope.locals[name] = value;
      else globals[name] = value;
    }

    function* evaluate(node, scope, line) {
      switch (node.type) {
        case 'value': return node.value;
        case 'name': return lookup(node.name, scope);
        case 'list': return yield* evaluateAll(node.items, scope, line);
        case 'tuple': return tuple(yield* evaluateAll(node.items, scope, line));
        case 'dict': {
          const out = new Dict();
          for (const { key, value } of node.entries) out.set(yield* evaluate(key, scope, line), yield* evaluate(value, scope, line));
          return out;
        }
        case 'fstring': {
          let out = '';
          for (const part of node.parts) out += isText(part) ? part : formatAs(yield* evaluate(part.value, scope, line), part.format);
          return limitText(out);
        }
        case 'ternary': return yield* evaluate(truthy(yield* evaluate(node.test, scope, line)) ? node.value : node.other, scope, line);
        case 'comprehension': {
          const out = [];
          yield* comprehend(node, 0, { locals: Object.create(scope.locals), global: new Set() }, line, out);
          return limitList(out);
        }
        case 'not': return !truthy(yield* evaluate(node.value, scope, line));
        case 'negative': { const v = yield* evaluate(node.value, scope, line); if (!isNumber(v)) throw problem('needNumbers', '-'); return -v; }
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
        case 'index': { const group = yield* evaluate(node.value, scope, line); return itemOf(group, yield* evaluate(node.index, scope, line)); }
        case 'slice': {
          const parts = [];
          for (const part of [node.value, node.start, node.end, node.step]) parts.push(part && (yield* evaluate(part, scope, line)));
          return slice(...parts);
        }
        case 'method': return yield* method(node, scope, line);
        default: return yield* call(node, scope, line);
      }
    }
    function* evaluateAll(args, scope, line) { const out = []; for (const arg of args) out.push(yield* evaluate(arg, scope, line)); return out; }

    function* comprehend(node, level, scope, line, out) {
      if (level === node.loops.length) { out.push(yield* evaluate(node.item, scope, line)); return; }
      const { target, iter, tests } = node.loops[level];
      for (const value of iterate(yield* evaluate(iter, scope, line))) {
        tick();
        yield* assignTo(target, value, scope, line);
        let wanted = true;
        for (const test of tests) wanted = wanted && truthy(yield* evaluate(test, scope, line));
        if (wanted) yield* comprehend(node, level + 1, scope, line, out);
      }
    }

    // Argumentos con nombre; allowed son los que admite la función.
    function* evaluateNamed(named, allowed, scope, line) {
      const out = {};
      for (const { name, value } of named) {
        if (!allowed.includes(name)) throw problem('unsupported', name + '=');
        out[name] = yield* evaluate(value, scope, line);
      }
      return out;
    }
    // Llama a una función o a un método de Python.
    function* use([min, max, fn, allowed], self, node, scope, line) {
      const args = yield* evaluateAll(node.args, scope, line);
      const named = yield* evaluateNamed(node.named, allowed || [], scope, line);
      if (args.length < min || args.length > max) throw min === max ? problem('arguments', node.name, min) : problem('argumentsRange', node.name, min, max === Infinity ? '…' : max);
      return fn(...self, ...args, ...(allowed ? [named] : [])) ?? null;
    }
    function* method(node, scope, line) {
      const value = yield* evaluate(node.value, scope, line);
      const own = methods[kindOf(value)] || {};
      if (Object.hasOwn(own, node.name)) return yield* use(own[node.name], [value], node, scope, line);
      throw !isList(value) && Object.hasOwn(methods.list, node.name) ? problem('listOnly', node.name) : problem('method', node.name);
    }
    // Llama a una función escrita por el jugador.
    function* routine(fn, node, scope, line) {
      const { params, values } = fn;
      const args = yield* evaluateAll(node.args, scope, line);
      const named = yield* evaluateNamed(node.named, params.slice(args.length), scope, line);
      const required = params.length - values.length;
      const locals = Object.create(null);
      let complete = args.length <= params.length;
      params.forEach((param, i) => {
        if (i < args.length) locals[param] = args[i];
        else if (Object.hasOwn(named, param)) locals[param] = named[param];
        else if (i >= required) locals[param] = values[i - required];
        else complete = false;
      });
      if (!complete) throw values.length ? problem('argumentsRange', node.name, required, params.length) : problem('arguments', node.name, params.length);
      if (++depth > MAX_DEPTH) throw problem('recursion');
      farm.used.add('function-call');
      if (params.length) farm.used.add('function-args');
      const signal = yield* run(fn.body, { locals, global: new Set() });
      depth--;
      return signal?.kind === 'return' ? signal.value : null;
    }
    function* call(node, scope, line) {
      const { name } = node;
      if (routines[name]) return yield* routine(routines[name], node, scope, line);
      if (Object.hasOwn(functions, name)) return yield* use(functions[name], [], node, scope, line);
      const args = yield* evaluateAll(node.args, scope, line);
      const { sep, end } = yield* evaluateNamed(node.named, name === 'print' ? ['sep', 'end'] : [], scope, line);
      if (name === 'print') {
        written = limitText(written + args.map(v => format(v)).join(needText(sep ?? ' ')) + needText(end ?? '\n'));
        if (written.endsWith('\n')) yield* flush(line);
        return null;
      }
      const { result, action } = farm.call(name, args);
      if (action) yield { line, action: true };
      return isList(result) ? tuple(result) : result;
    }
    // Un print con end="" espera al siguiente para salir en la misma línea.
    function* flush(line) {
      farm.print(written.replace(/\n$/, ''));
      written = '';
      yield { line, action: true };
    }

    function* assignTo(target, value, scope, line) {
      if (target.type === 'name') { store(target.name, value, scope); return; }
      if (target.type === 'tuple') {
        const values = [...iterate(value)];
        if (values.length !== target.items.length) throw problem('unpack', target.items.length, values.length);
        for (let i = 0; i < values.length; i++) yield* assignTo(target.items[i], values[i], scope, line);
        return;
      }
      const group = yield* evaluate(target.value, scope, line);
      const index = yield* evaluate(target.index, scope, line);
      if (group instanceof Dict) group.set(index, value);
      else if (isList(group)) group[position(group, index)] = value;
      else throw Array.isArray(group) || isText(group) ? problem('fixed', typeName(group)) : problem('noIndex');
    }
    function* assign({ targets, op, value, line }, scope) {
      if (op === '=') {
        const result = yield* evaluate(value, scope, line);
        for (const target of targets) yield* assignTo(target, result, scope, line);
        return;
      }
      const [target] = targets;
      if (target.type === 'name' && scope.locals && !(target.name in scope.locals) && !scope.global.has(target.name) && target.name in globals) throw problem('global', target.name);
      const current = yield* evaluate(target, scope, line);
      const change = yield* evaluate(value, scope, line);
      // lista += otra cambia la propia lista, no una copia.
      if (op === '+=' && isList(current)) { current.push(...iterate(change)); limitList(current); }
      else yield* assignTo(target, operate(op.slice(0, -1), current, change), scope, line);
    }

    function* run(list, scope) {
      for (const node of list) {
        const { line } = node;
        try {
          tick();
          yield { line, action: false };
          let signal;
          switch (node.kind) {
            case 'def': routines[node.name] = { ...node, values: yield* evaluateAll(node.defaults, scope, line) }; break;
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
              farm.used.add('for');
              const items = iterate(yield* evaluate(node.iter, scope, line));
              if (node.iter.type !== 'call' || node.iter.name !== 'range') farm.used.add('list-loop');
              for (const item of items) {
                tick();
                yield* assignTo(node.target, item, scope, line);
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
    if (written) yield* flush(nodes.at(-1).line);
  }

  root.Interpreter = { parse, execute, walk, builtins: Object.keys(functions), keywords: [...KEYWORDS] };
  if (typeof module !== 'undefined') module.exports = root.Interpreter;
})(typeof window !== 'undefined' ? window : globalThis);
