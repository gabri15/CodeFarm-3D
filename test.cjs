/* Pruebas de la simulación, el intérprete, la campaña, los idiomas y la partida guardada. */
const assert = require('node:assert/strict');
const I18n = require('./src/i18n.js');
const { Farm, missions, parse, execute, crops } = require('./src/logic.js');
const { Research, techs, branches, byId, requirement, rewards, starsFor, countLines, sanitizeSave, achievements } = require('./src/progression.js');
const Autocomplete = require('./src/autocomplete.js');
const locales = globalThis.Locales;
const index = id => missions.findIndex(m => m.id === id);

function run(code, level = 0, perks = null) {
  const farm = new Farm(level, perks), env = Object.create(null);
  const nodes = parse(code);
  if (perks) new Research({ owned: [...perks] }).validate(nodes);
  for (const _ of execute(nodes, farm, env)); // agota el programa
  farm.ended = true;
  return { farm, env };
}
const value = (expr, level) => run('x = ' + expr, level).env.x;
// Granja vacía de tierra arada para probar cultivos.
const field = code => run(code, index('params')).farm;

I18n.set('es');

// --- Campaña ---
assert.equal(missions.length, 25);
for (const lang of Object.keys(I18n.languages)) {
  I18n.set(lang);
  const research = new Research();
  missions.forEach((m, i) => {
    // Con los puntos de las misiones anteriores basta para lo que pide cada una.
    for (const id of research.pathTo(m.needs)) assert.ok(research.buy(id), lang + ': faltan puntos para ' + id + ' en ' + m.id);
    const code = I18n.code(m.solution);
    const { farm } = run(code, i, research.owned);
    assert.ok(farm.complete, lang + ': la solución de ' + m.id + ' no completa la misión');
    assert.equal(starsFor(farm, code), 7, m.id + ': la solución debe lograr las tres estrellas');
    // El código inicial es válido, pero no resuelve la misión.
    const start = I18n.code(m.code, I18n.t('missions.' + m.id + '.c'));
    assert.ok(!/#\{/.test(start), m.id);
    const nodes = research.validate(parse(start));
    const initial = new Farm(i, research.owned);
    try { for (const _ of execute(nodes, initial)); } catch (e) { assert.equal(e.key, 'steps', m.id + ': ' + e.message); }
    initial.ended = true;
    assert.ok(!initial.complete, m.id + ': el código inicial ya completa la misión');
    for (const id of m.show) assert.ok(research.has(requirement[id]), m.id + ' muestra ' + id + ' sin tenerlo');
    research.add(rewards.mission);
  });
}
I18n.set('es');
console.log('25 misiones en todos los idiomas: OK');

// --- Idiomas ---
const shape = node => Array.isArray(node) ? node.map(shape) : node && typeof node === 'object' ? Object.fromEntries(Object.keys(node).sort().map(k => [k, shape(node[k])])) : (String(node).match(/\{\d\}/g) || []).sort().filter((v, i, all) => all.indexOf(v) === i).join();
for (const lang of ['en', 'fr', 'pt']) assert.deepEqual(shape(locales[lang]), shape(locales.es), 'textos de ' + lang);
for (const m of missions) {
  const words = locales.es.missions[m.id];
  assert.equal(new Set(m.code.match(/#\{\d\}/g)).size, words.c.length, m.id + ': comentarios');
  assert.equal(!!m.extra, !!words.extra, m.id);
  assert.equal(!!m.fail, !!words.rule, m.id);
}
for (const t of techs) assert.equal(locales.es.tech[t.id].length, 3, t.id);
for (const b of branches) assert.equal(locales.es.branch[b.id].length, 3);
for (const a of achievements) assert.equal(locales.es.achievement[a.id].length, 3, a.id);
for (const lang of Object.keys(I18n.languages)) assert.ok(locales[lang].privacy.sections.every(([title, items]) => title && items.every(Boolean)), lang);
assert.equal(I18n.detect(['de-DE', 'fr-CA', 'es']), 'fr');
assert.equal(I18n.detect(['pt-BR', 'en']), 'pt');
assert.equal(I18n.detect(['de']), 'en');
// Los comandos valen en ambos idiomas y cultivo()/crop() responden en el suyo.
assert.equal(value('cultivo() == "hierba"'), true);
assert.equal(value('crop() == "grass"'), true);
assert.equal(run('harvest()\nmove(East)').farm.x, 1);
console.log('Idiomas: OK');

// --- Cultivos y mecánicas ---
assert.throws(() => run('sembrar("tesoro")'), /No se puede sembrar/);
assert.throws(() => run('sembrar("patata")'), /Cultivo desconocido/);
assert.equal(run('sembrar("zanahoria")').farm.fails, 1);
assert.equal(run('arar()\nsembrar("zanahoria")').farm.cell.type, 'zanahoria');
assert.equal(run('recolectar()').farm.cell.type, 'hierba');
assert.equal(field('sembrar("maiz")\nabonar()\nesperar(4)\nrecolectar()').byType.maiz, 2);
assert.equal(field('sembrar("lechuga")\nesperar(4)\nesperar(23)').cell.rotten, false);
assert.equal(field('sembrar("lechuga")\nesperar(4)\nesperar(25)').cell.rotten, true);
assert.equal(field('sembrar("lechuga")\nesperar(25)\nesperar(9)\nsembrar("maiz")').cell.type, 'maiz');
// Los árboles juntos tardan más.
const alone = field('sembrar("arbol")\nesperar(7)');
const crowded = field('sembrar("arbol")\nmover(Este)\nsembrar("arbol")\nesperar(5)\nmover(Oeste)');
assert.equal(alone.ready(), true);
assert.equal(crowded.ready(), false);
assert.equal(field('sembrar("arbol")\nesperar(7)\nrecolectar()').byType.arbol, 3);
// Calabaza gigante y fila de cactus.
const patch = new Farm(index('params'));
for (const i of [0, 1, 6, 7]) patch.cells[i] = patch.create('calabaza', { ripe: true });
assert.deepEqual(patch.giants(), [{ x: 0, z: 0, n: 2 }]);
patch.recolectar();
assert.equal(patch.byType.calabaza, 8);
assert.equal(patch.cells[7], null);
const unsorted = run('recolectar()', index('sort')).farm;
assert.equal(unsorted.byType.cactus, 1);
assert.equal(run('mover(Oeste)\nx = intercambiar(Este)', index('sort')).env.x, false);
// Laberintos: siempre hay camino hasta el tesoro.
for (const id of ['corridor', 'maze']) {
  const f = new Farm(index(id));
  const seen = new Set([0]), queue = [0];
  while (queue.length) {
    const i = queue.pop();
    f.x = i % f.size; f.z = Math.floor(i / f.size);
    for (const d of ['Norte', 'Este', 'Sur', 'Oeste']) { const next = f.beside(d); if (next && !seen.has(f.index(...next))) { seen.add(f.index(...next)); queue.push(f.index(...next)); } }
  }
  assert.equal(seen.size, f.size ** 2, id);
}
assert.equal(run('mover(Norte)', index('maze')).farm.bumps, 1);
assert.throws(() => run('ir_a(1, 1)', index('maze')), /GPS/);
assert.throws(() => run('sembrar("cactus")', index('params'), new Set(['core', 'planting'])), /bloqueada/);
assert.throws(() => run('ir_a(8, 0)', index('gps')), /0 a 7/);
// recolectar() solo toca la casilla de NEO, salvo en calabazas fusionadas y cactus ordenados.
for (const type of Object.keys(crops)) {
  const farm = new Farm(index('params'));
  farm.cells = farm.cells.map((_, i) => farm.create(type, { ripe: true, size: i % farm.size + 1 }));
  const before = farm.cells.slice();
  farm.recolectar();
  const touched = farm.cells.filter((c, i) => c !== before[i]).length;
  assert.equal(touched, { calabaza: farm.size ** 2, cactus: farm.size }[type] || 1, type);
}
console.log('Cultivos, laberintos y fusiones: OK');

// --- Lenguaje ---
for (const [expr, expected] of [['not 3 > 5', true], ['not False and False', false], ['1 < 2 < 3', true], ['3 > 2 > 1', true], ['2 ** 3 ** 2', 512], ['-7 // 2', -4], ['-7 % 4', 1], ['[1, 2, 3][-1]', 3], ['2 in [1, 2]', true], ['len("abc")', 3], ['max(1, 5, 3)', 5]]) assert.equal(value(expr), expected, expr);
assert.equal(run('x = False and recolectar()').farm.harvested, 0);
assert.equal(run('x = True or recolectar()').farm.harvested, 0);
assert.equal(run('print("casilla #1") # comentario').farm.last, 'casilla #1');
assert.equal(run('def f(a, b):\n    return a + b\nx = f(2, 3)').env.x, 5);
assert.equal(run('x = 1\ndef f():\n    x = 2\nf()').env.x, 1);
assert.equal(run('x = 1\ndef f():\n    global x\n    x = 2\nf()').env.x, 2);
for (const [code, message, line] of [
  ['mover(Abajo)', /Nombre desconocido/, 1],
  ['while True:\n    pass', /Límite/, null],
  ['x = 1\nx = x / 0', /entre cero/, 2],
  ['if True\n    pass', /Falta :/, 1],
  ['recolectar', /paréntesis/, 1],
  ['recolectar(9)', /necesita 0/, 1],
  ['mover()', /necesita 1/, 1],
  ['for i in range(2):\nrecolectar()', /bloque indentado/, 1],
  ['x = (1', /Falta \)/, 1]
]) assert.throws(() => run(code), e => message.test(e.message) && /^Línea \d+: /.test(e.message) && (line === null || e.line === line), code);
for (const [code, message] of [
  ['d = {"a": 1}\nd["b"]', /no tiene la clave 'b'/],
  ['d = {[1]: 2}', /una lista como clave/],
  ['a, b = 1, 2, 3', /2 variables para 3 valores/],
  ['t = (1, 2)\nt[0] = 5', /una parte de una tupla/],
  ['x = "abc"\nx[0] = "z"', /una parte de un texto/],
  ['[1, 2].remove(3)', /No está en la lista: 3/],
  ['"-".join([1, 2])', /str\(\)/],
  ['{"a": 1}.append(2)', /solo funciona con listas/],
  ['def f(a, b=1):\n    return a\nf()', /entre 1 y 2/],
  ['def f(a=1, b):\n    pass', /Parámetro no válido/],
  ['recolectar(veces=2)', /veces=/],
  ['print(f"{x")', /Falta }/],
  ['def f(n):\n    return f(n + 1)\nf(0)', /anidadas/],
  ['l = [0]\nfor x in l:\n    l.append(x)', /demasiado largo/],
  ['x = "a"\nwhile True:\n    x = x * 2', /demasiado largo/]
]) assert.throws(() => run(code), e => message.test(e.message) && !!e.line, code);

// Programas y lo que escribe Python 3 al ejecutarlos.
const printed = code => {
  const farm = new Farm(0), out = [];
  for (const { action } of execute(parse(code), farm)) if (action && farm.event.type === 'print') out.push(farm.last);
  return out.join('\n');
};
for (const [code, expected] of [
  ['a, b = 1, 2\na, b = b, a\nprint(a, b)', '2 1'],
  ['x = y = 3\nprint(x + y)', '6'],
  ['(a, b), c = (1, 2), 3\nprint(a, b, c)', '1 2 3'],
  ['for i, (a, b) in enumerate([(1, 2), (3, 4)]):\n    print(i, a, b)', '0 1 2\n1 3 4'],
  ['l = [3, 1, 2]\nl[0], l[2] = l[2], l[0]\nprint(l)', '[2, 1, 3]'],
  ['def f(a, b=2, c=3):\n    return a, b, c\nprint(f(1), f(1, c=9), f(1, 5, 6), f(b=0, a=1))', '(1, 2, 3) (1, 2, 9) (1, 5, 6) (1, 0, 3)'],
  ['def f():\n    return\nprint(f())', 'None'],
  ['def f(l):\n    l.append(1)\nx = []\nf(x)\nf(x)\nprint(x)', '[1, 1]'],
  ['def fact(n):\n    return 1 if n < 2 else n * fact(n - 1)\nprint(fact(15))', '1307674368000'],
  ['d = {"a": 1, "b": 2}\nd["c"] = d["a"] + d["b"]\nd["a"] += 10\nfor k in d:\n    print(k, d[k])\nprint(d, len(d), "a" in d, d.get("z"), d.get("z", 0))', 'a 11\nb 2\nc 3\n{\'a\': 11, \'b\': 2, \'c\': 3} 3 True None 0'],
  ['d = {}\nfor c in "banana":\n    d[c] = d.get(c, 0) + 1\nprint(d)\nfor k, v in d.items():\n    print(k, v)\nprint(d.pop("b"), d)', '{\'b\': 1, \'a\': 3, \'n\': 2}\nb 1\na 3\nn 2\n1 {\'a\': 3, \'n\': 2}'],
  ['d = {(0, 1): "x", 1: "y", True: "z"}\nprint(d)\nprint(d[(0, 1)], d[1])', '{(0, 1): \'x\', 1: \'z\'}\nx z'],
  ['print(f"{3.14159:.2f} {7:03d} {-5:04d} {12:5d}|{\'ab\':5}|")', '3.14 007 -005    12|ab   |'],
  ['x = {"a": [1, 2]}\nprint(f"{x[\'a\'][1]} {{ok}} {len(x)}")', '2 {ok} 1'],
  ['print("a", "b", sep="-", end="!")\nprint("c")\nprint()\nprint("fin", end="")', 'a-b!c\n\nfin'],
  ['print("x\\ty\\\\n")', 'x	y\\n'],
  ['print(["a\\nb", "it\'s", \'di "hola"\'])', '[\'a\\nb\', "it\'s", \'di "hola"\']'],
  ['"""texto\nlargo"""\nprint(1)', '1'],
  ['def f():\n    """doc\n    de dos líneas"""\n    return 5\nprint(f())', '5'],
  ['s = """a\nb"""\nprint(s)', 'a\nb'],
  ['# no es """\nprint("# tampoco")\n# """', '# tampoco'],
  ['print(\'\'\'uno "dos"\'\'\')', 'uno "dos"'],
  ['m = [[i * j for j in range(3)] for i in range(3)]\nprint(m)\nm[1][2] = 9\nprint(m[1], sum([sum(f) for f in m]))', '[[0, 0, 0], [0, 1, 2], [0, 2, 4]]\n[0, 1, 9] 16'],
  ['print([(x, y) for x in range(3) for y in range(x)])', '[(1, 0), (2, 0), (2, 1)]'],
  ['x = 5\nprint([x for x in range(3)], x)', '[0, 1, 2] 5'],
  ['print(sum(x * x for x in range(5)), max(len(s) for s in ["a", "bbb"]))', '30 3'],
  ['l = [1, 2, 3, 4]\nl.insert(1, 9)\nl.remove(3)\nl.reverse()\nprint(l, l.index(9), l.count(1), l.pop(0), l)\nl.extend((7, 8))\nl += [0]\nl.sort()\nprint(l)\nl.sort(reverse=True)\nprint(l)\nl.clear()\nprint(l)', '[2, 9, 1] 2 1 4 [2, 9, 1]\n[0, 1, 2, 7, 8, 9]\n[9, 8, 7, 2, 1, 0]\n[]'],
  ['a = [1]\nb = a\nc = a.copy()\nb += [2]\nprint(a, b, c, a is b, a == b, a is c)', '[1, 2] [1, 2] [1] True True False'],
  ['a = [1, 2]\na = a + [3]\nprint(a[-1], a[-2:])', '3 [2, 3]'],
  ['t = 1,\nprint(t, len(t), (1), ())', '(1,) 1 1 ()'],
  ['x = None\nprint(x is None, x is not None, x == None, not x)', 'True False True True'],
  ['print(1 is not None)', 'True'],
  ['print("5" * 2, 2 * [0], (1, 2) * 2)', '55 [0, 0] (1, 2, 1, 2)'],
  ['print(+5, -+5, 2 ** 3 ** 2, -2 ** 2, (-2) ** 2)', '5 -5 512 -4 4'],
  ['x = 2\nx **= 5\nx //= 3\nx %= 4\nprint(x)', '2'],
  ['print(sorted(["b", "a", "C"]), sorted("hola"), sorted([(2, "a"), (1, "z"), (2, "A")]))', '[\'C\', \'a\', \'b\'] [\'a\', \'h\', \'l\', \'o\'] [(1, \'z\'), (2, \'A\'), (2, \'a\')]'],
  ['print(sorted([3, 1, 2], reverse=True), list(reversed([1, 2])), list("abc"), tuple([1, 2]))', '[3, 2, 1] [2, 1] [\'a\', \'b\', \'c\'] (1, 2)'],
  ['print(list(zip([1, 2, 3], "ab")), list(enumerate("ab", 1)))', '[(1, \'a\'), (2, \'b\')] [(1, \'a\'), (2, \'b\')]'],
  ['print(round(2.5), round(3.5), round(-2.5), round(2.4), round(-0.6))', '2 4 -2 2 -1'],
  ['print(int("12") + int(" 7 "), int(3.9), int(-3.9), int(True))', '19 3 -3 1'],
  ['print("a b  c".split(), "a,b,,c".split(","), "-".join(["x", "y"]), " x ".strip() + "|")', '[\'a\', \'b\', \'c\'] [\'a\', \'b\', \'\', \'c\'] x-y x|'],
  ['print("hola".find("l"), "hola".count("a"), "hola".startswith("ho"), "12".isdigit(), "".isdigit())', '2 1 True True False'],
  ['print(bool([]), bool({}), bool("0"), bool(0), any([]), all([]))', 'False False True False False True'],
  ['print(min("hola"), max([1, 5, 3]), min((2, 1)), max("a", "b"))', 'a 5 1 b'],
  ['print(sum([]), sum([True, True]))', '0 2'],
  ['n = 0\nwhile n < 10:\n    n += 1\n    if n % 2:\n        continue\n    if n > 6:\n        break\n    print(n)', '2\n4\n6'],
  ['def f(n):\n    for i in range(n):\n        for j in range(n):\n            if i * j == 6:\n                return i, j\nprint(f(5), f(2))', '(2, 3) None'],
  ['x = 1\ndef f():\n    x = 2\n    return x\nprint(f(), x)', '2 1'],
  ['x = 1\ndef f():\n    global x, y\n    x += 1\n    y = 5\nf()\nprint(x, y)', '2 5'],
  ['def f(x):\n    x = x + 1\n    return x\nx = 1\nprint(f(x), x)', '2 1'],
  ['def primo(n):\n    if n < 2:\n        return False\n    i = 2\n    while i * i <= n:\n        if n % i == 0:\n            return False\n        i += 1\n    return True\nprint([n for n in range(40) if primo(n)])', '[2, 3, 5, 7, 11, 13, 17, 19, 23, 29, 31, 37]'],
  ['def mcd(a, b):\n    while b:\n        a, b = b, a % b\n    return a\nprint(mcd(48, 18), mcd(17, 5))', '6 1'],
  ['l = [5, 2, 9, 1, 7]\nn = len(l)\nfor i in range(n):\n    for j in range(0, n - i - 1):\n        if l[j] > l[j + 1]:\n            l[j], l[j + 1] = l[j + 1], l[j]\nprint(l)', '[1, 2, 5, 7, 9]'],
  ['def fib(n):\n    a, b = 0, 1\n    r = []\n    while a < n:\n        r.append(a)\n        a, b = b, a + b\n    return r\nprint(fib(100))', '[0, 1, 1, 2, 3, 5, 8, 13, 21, 34, 55, 89]'],
  ['def hanoi(n, a, b, c):\n    if n == 0:\n        return 0\n    return hanoi(n - 1, a, c, b) + 1 + hanoi(n - 1, c, b, a)\nprint(hanoi(6, "A", "B", "C"))', '63'],
  ['def bus(l, x):\n    a, b = 0, len(l) - 1\n    while a <= b:\n        m = (a + b) // 2\n        if l[m] == x:\n            return m\n        if l[m] < x:\n            a = m + 1\n        else:\n            b = m - 1\n    return -1\nprint(bus([1, 3, 5, 7, 9], 7), bus([1, 3], 2))', '3 -1'],
  ['cola = [(0, 0)]\nvistos = {(0, 0): 0}\nwhile cola:\n    x, y = cola.pop(0)\n    for dx, dy in [(1, 0), (0, 1), (-1, 0), (0, -1)]:\n        p = (x + dx, y + dy)\n        if 0 <= p[0] < 4 and 0 <= p[1] < 4 and p not in vistos:\n            vistos[p] = vistos[(x, y)] + 1\n            cola.append(p)\nprint(vistos[(3, 3)], len(vistos))', '6 16'],
  ['x = [1, 2, 3]\nprint(x[10:], x[-10:2], x[::-2], "hola"[1:3], (1, 2, 3)[1:])', '[] [1, 2] [3, 1] ol (2, 3)'],
  ['x = [1,\n     2,\n     3]\nd = {\n    "a": 1,\n    "b": 2,\n}\nprint(x, d)', '[1, 2, 3] {\'a\': 1, \'b\': 2}'],
  ['print({"a": None, "b": [1, (2,)], "c": {"d": "e"}})', '{\'a\': None, \'b\': [1, (2,)], \'c\': {\'d\': \'e\'}}'],
  ['print({1: 2} == {1: 2}, [1, 2] == (1, 2), (1, 2) == (1, 2), {1: 2, 3: 4} == {3: 4, 1: 2})', 'True False True True'],
  ['if 0.1 + 0.2 != 0.3 and not []:\n    print("ok")', 'ok'],
  ['print(1 if 0 else 2 if 0 else 3)', '3'],
  ['print(not 1 == 2, not (1 == 2) or True)', 'True True'],
  ['l = [0] * 3\nl[1] = 5\nprint(l)', '[0, 5, 0]'],
  ['a = "x"\nb = 3\nprint(a * b, b * a, a + str(b))', 'xxx xxx x3']
]) assert.equal(printed(code), expected, code);

// Lo nuevo también se desbloquea en el árbol.
for (const [code, id] of [['a, b = 1, 2', 'lists'], ['d = {}', 'lists'], ['x = sorted("ba")', 'lists'], ['x = round(2)', 'math'], ['x = 1 if True else 2', 'conditional'], ['x = f"{1}"', 'diagnostics']]) {
  const research = new Research();
  research.grant('variables');
  if (id === 'conditional') research.owned.delete('conditional');
  assert.throws(() => research.validate(parse(code)), e => e.locked === id, code);
}
I18n.set('en');
assert.throws(() => run('move(Down)'), /^Error: Line 1: Unknown name: Down/);
I18n.set('es');
console.log('Intérprete y errores: OK');

// --- Árbol tecnológico ---
const ids = new Set(techs.map(t => t.id));
assert.equal(techs.length, 30);
for (const t of techs) {
  assert.ok(t.requires.every(r => ids.has(r)), t.id);
  if (t.example) {
    // Cada ejemplo funciona con lo que exige su tecnología y las de su camino.
    const research = new Research();
    research.grant(t.id);
    const outside = { hierba: 'planting' };
    const code = t.example;
    if (/sembrar/.test(code)) research.grant(/zanahoria|maiz|calabaza/.test(code) ? 'tilling' : outside.hierba);
    if (/calabaza/.test(code)) research.grant('pumpkin');
    if (/puede_recolectar|if /.test(code)) research.grant('conditional');
    if (/esperar/.test(code)) research.grant('planting');
    for (const lang of ['es', 'en']) { I18n.set(lang); run(I18n.code(code), t.id === 'maze' ? index('maze') : 0, research.owned); }
    I18n.set('es');
  }
}
for (const needs of missions.map(m => m.needs)) assert.ok(needs.every(id => ids.has(id)));
const fresh = new Research();
assert.throws(() => fresh.validate(parse('for i in range(4):\n    recolectar()')), e => e.locked === 'loops');
assert.throws(() => fresh.validate(parse('harvest()\nplant("bush")')), e => e.locked === 'planting' && e.line === 2);
assert.equal(fresh.buy('loops'), false);
fresh.add(10);
assert.equal(fresh.buy('conditional'), false);
assert.equal(fresh.buy('loops'), true);
assert.equal(fresh.lesson('loops').opensBranch, true);
assert.deepEqual(new Research().pathTo(['while']), ['loops', 'conditional', 'sensors', 'variables', 'while']);
// El error indica qué tecnología falta, para poder señalarla en el árbol.
assert.throws(() => run('arar()', 0, new Set(['core'])), e => e.locked === 'tilling');
assert.throws(() => run('sembrar("maiz")', 0, new Set(['core', 'loops', 'planting'])), e => e.locked === 'tilling' && e.line === 1);
console.log('Árbol tecnológico: OK');

// --- Estrellas y logros ---
assert.equal(countLines('# nota\n\nrecolectar()\n'), 1);
const slow = run('esperar(1)\nrecolectar()').farm;
assert.equal(starsFor(slow, 'esperar(1)\nrecolectar()'), 1);
// Ver la solución deja la misión en una estrella.
const quick = run('recolectar()').farm;
assert.deepEqual([starsFor(quick, 'recolectar()'), starsFor(quick, 'recolectar()', true), starsFor(run('mover(Este)').farm, 'mover(Este)', true)], [7, 1, 0]);
const state = { farm: null, stats: { runs: 0, harvested: 0, byType: {} }, stars: missions.map(() => 0), completed: new Set(), research: new Research(), error: null };
assert.deepEqual(achievements.filter(a => a.check(state)).map(a => a.id), []);
const done = { ...state, stars: missions.map(() => 7), completed: new Set(missions.keys()) };
for (const id of ['maze', 'campaign', 'stars75', 'perfect']) assert.ok(achievements.find(a => a.id === id).check(done), id);
// Secretos: el programa los descubre al escribir o al moverse.
const found = code => achievements.filter(a => a.secret && a.check({ ...state, farm: run(code).farm })).map(a => a.id);
for (const words of ['Despierta, NEO', 'Wake up, Neo!', 'Réveille-toi, NEO…', 'acorda neo']) assert.deepEqual(found('print("' + words + '")'), ['matrix'], words);
assert.deepEqual(found('print(6 * 7)'), ['answer']);
assert.deepEqual(found('print(420)'), []);
const konami = ['Norte', 'Norte', 'Sur', 'Sur', 'Oeste', 'Este', 'Oeste', 'Este'].map(d => 'mover(' + d + ')');
assert.deepEqual(found(['mover(Este)', ...konami].join('\n')), ['konami']);
assert.deepEqual(found(konami.slice(1).join('\n')), []);
assert.deepEqual([{ coded: true }, { coded: true, achievements: ['matrix'] }].map(d => sanitizeSave(d).paint.finish), ['plain', 'code']);
console.log('Estrellas y logros: OK');

// --- Autocompletado ---
const all = new Set(ids);
const suggest = (code, owned = all, options) => Autocomplete.suggest(code, code.length, owned, options).items.map(i => i.name);
assert.deepEqual(suggest('rec', new Set(['core'])), ['recolectar']);
assert.deepEqual(suggest('sem', new Set(['core'])), []);
assert.deepEqual(suggest('mover('), ['Norte', 'Sur', 'Este', 'Oeste']);
assert.deepEqual(suggest('sembrar("', new Set(['core', 'planting'])), ['arbusto']);
assert.equal(suggest('p', all, { recommended: ['pos_y'] })[0], 'pos_y');
assert.ok(suggest('semilla = 1\nsem').includes('semilla'));
assert.deepEqual(suggest('# rec'), []);
I18n.set('en');
assert.deepEqual(suggest('har', new Set(['core'])), ['harvest']);
assert.deepEqual(suggest('rec', new Set(['core'])), ['recolectar']);
I18n.set('es');
for (const id of Object.keys(requirement)) assert.ok(Autocomplete.reference().some(r => r.id === id), 'falta la ficha de ' + id);
console.log('Autocompletado: OK');

// --- Partida guardada ---
const blank = sanitizeSave(null);
assert.equal(blank.stars.length, 25);
for (const raw of [undefined, 5, 'x', [], { stars: 5 }, { stars: {}, codes: null, stats: 3 }, { level: 'a', unlocked: {}, research: [], achievements: 'x', briefed: 4 }]) assert.deepEqual(sanitizeSave(raw), blank);
const good = { ...blank, level: 2, unlocked: 3, stars: missions.map((_, i) => i < 2 ? 7 : 0), codes: { hello: 'recolectar()' }, briefed: [0, 1], seen: ['loop'], achievements: ['hello'], stats: { runs: 4, harvested: 9, byType: { hierba: 9 } }, research: { owned: ['core', 'loops'], points: 7 }, paint: { ...blank.paint, paint: 'blue', hat: 'straw' } };
assert.deepEqual(sanitizeSave(JSON.parse(JSON.stringify(good))), good);
assert.equal(sanitizeSave({ level: 99 }).level, 24);
assert.deepEqual([{}, { toured: 'x' }, { toured: true }].map(d => sanitizeSave(d).toured), [false, false, true]);
assert.deepEqual(sanitizeSave({ seen: ['loop', 'loop', 'nada', 3] }).seen, ['loop']);
assert.equal(sanitizeSave({ stars: [2, 9, -1, 1] }).stars.slice(0, 4).join(), '0,0,0,1');
assert.deepEqual(new Research({ owned: ['constructor', 'loops'], points: 'x' }).json(), { owned: ['core', 'loops'], points: 0 });
console.log('Partidas guardadas: OK');

// --- Tienda, banderas y racha ---
const { Yard, items: goods, flags: banners, freeFlags, cropIcons, dayKey } = require('./src/market.js');
const store = { hierba: 30, maiz: 12 };
const yard = new Yard({}, store);
assert.equal(yard.buy('windmill'), false);
assert.equal(yard.buy('hens'), true);
assert.equal(yard.buy('hens'), false);
assert.deepEqual([yard.stock('hierba'), yard.stock('maiz'), yard.placed.join()], [20, 0, 'hens']);
yard.toggle('hens');
assert.deepEqual([yard.placed.length, yard.has('hens')], [0, true]);
// Gastar no quita banderas: cuentan lo recogido en total.
assert.equal(yard.buy('flowers') && yard.hasFlag('hierba'), true);
assert.equal(yard.hasFlag('maiz'), false);
yard.flag = 'auto';
yard.harvested('maiz');
assert.equal(yard.shownFlag, 'classic');
for (const id of freeFlags) { assert.equal(new Yard({ flag: id }, {}).flag, id); for (const lang of ['es', 'en', 'fr', 'pt']) assert.ok(locales[lang].flag[id], lang + id); }
assert.equal(new Yard({ flag: 'spain' }, {}).flag, 'classic');
assert.equal(new Yard({ flag: 'esalab' }, store).flag, 'classic');
assert.equal(new Yard({ flag: 'vip' }, store).flag, 'classic');
yard.harvested('hierba');
assert.equal(yard.shownFlag, 'hierba');
assert.deepEqual(new Yard(JSON.parse(JSON.stringify(yard.json())), store).json(), yard.json());
for (const raw of [null, 3, [], { spent: 4, items: 'x', placed: ['hens'], flag: 'cactus', won: 'ayer', streak: 9 }]) assert.deepEqual(new Yard(raw, store).json(), new Yard({}, store).json());
for (const g of goods) assert.ok(Object.keys(g.cost).every(c => cropIcons[c] && banners[c]), g.id);
const days = Array.from({ length: 12 }, (_, i) => dayKey(new Date(2026, 1, 24 + i, 23, 30)));
const player = new Yard({}, {});
days.slice(0, 6).forEach(d => assert.deepEqual(player.win(d), { counted: true, unlocked: false }));
assert.equal(player.win(days[5]).counted, false);
assert.equal(player.win(days[2]).counted, false);
assert.equal(player.streakOn(days[6]), 6);
assert.deepEqual(player.win(days[6]), { counted: true, unlocked: true });
assert.deepEqual([player.streak, player.champion, player.streakOn(days[8])], [7, true, 0]);
player.win(days[9]);
assert.deepEqual([player.streak, player.best, player.champion], [1, 7, true]);
// VIP: hacen falta las dos cosas, y se conserva.
assert.equal(player.earnVip(74, 75), false);
assert.equal(new Yard({}, {}).earnVip(75, 75), false);
assert.equal(player.earnVip(75, 75), true);
assert.equal(player.earnVip(75, 75), false);
assert.deepEqual([new Yard(player.json(), {}).flag, new Yard(player.json(), {}).vip], ['vip', true]);
const broken = new Yard({}, {});
days.slice(0, 5).forEach(d => broken.win(d));
broken.win(days[6]);
assert.deepEqual([broken.streak, broken.champion], [1, false]);
console.log('Tienda y racha: OK');

// --- Aspecto de NEO ---
const Skins = require('./src/skins.js');
require('./src/skins_textos.js');
global.window = globalThis;
require('./src/modelos_datos.js');
const plainLook = Skins.clean(null), option = id => Skins.byId[id];
for (const raw of [null, 7, 'x', [], { hat: 3, paint: {} }, { hat: 'constructor', face: 'straw' }]) assert.deepEqual(Skins.clean(raw), plainLook);
assert.equal(Skins.clean(2).paint, 'blue', 'el número de color de antes');
assert.deepEqual([Skins.clean({ hat: 'viking' }).hat, Skins.clean({ hat: 'viking' }, o => !o.cost).hat], ['viking', 'noHat'], 'lo que no se tiene no se lleva');
const veteran = sanitizeSave({ paint: 3, hat: 2, stats: { byType: { hierba: 12 } }, yard: { items: ['scarf', 'glasses'], placed: ['scarf'], skin: true } });
assert.deepEqual([veteran.paint.paint, veteran.paint.hat, veteran.paint.neck, veteran.paint.face, veteran.paint.finish], ['yellow', 'cap', 'scarf', 'noFace', 'champion'], 'la partida anterior conserva su aspecto');
assert.deepEqual([veteran.yard.items.length, veteran.yard.placed.length], [2, 0]);
assert.deepEqual(sanitizeSave({ ...blank, paint: { ...plainLook, hat: 'chef', flag: 'race' } }).paint, { ...plainLook, hat: 'chef' });
const lookIds = Object.values(Skins.slots).flat().map(o => o.id);
assert.equal(new Set(lookIds).size, lookIds.length, 'identificadores repetidos');
assert.ok(goods.length <= 100, 'el servidor anota 100 compras como mucho (json_ids)');
for (const o of Object.values(Skins.byId)) {
  assert.ok(/^[A-Za-z0-9_]{1,30}$/.test(o.id) && !['cost', 'tech', 'needs'].filter(k => o[k])[1], o.id);
  if (o.model) assert.ok(MODELOS[o.model], 'falta el modelo ' + o.model);
  if (o.tech) assert.ok(Progression.byId[o.tech], o.id);
  if (o.needs) assert.ok(require('./src/progression.js').achievements.some(a => a.id === o.needs), o.id);
}
for (const list of Object.values(Skins.slots)) assert.ok(!list[0].cost && !list[0].tech && !list[0].needs, 'lo primero de cada parte es de serie');
const buyer = new Yard({}, { hierba: 12 });
assert.deepEqual([buyer.buy('scarf'), buyer.buy('scarf'), buyer.placed.length, buyer.stock('hierba')], [true, false, 0, 0]);
console.log('Aspecto de NEO: OK, ' + lookIds.length + ' opciones');

// --- Reto diario: textos de cada variante (los retos se juegan en test-granja.cjs) ---
const { templates } = require('./src/daily.js');
I18n.set('es');
for (const lang of ['es', 'en', 'fr', 'pt']) {
  I18n.set(lang);
  for (const t of templates) {
    const texts = globalThis.Locales[lang].daily[t.id];
    assert.ok(texts.title && texts.steps.length > 1 && texts.hints.length === 2, lang + t.id);
    for (const field of ['goal', 'idea']) assert.ok(texts[field].length === t.variants && texts[field].every(s => s.length > 5), lang + t.id + field);
  }
  for (const g of goods) assert.equal(I18n.t('goods.' + g.id).length, 2);
  for (const c of Object.keys(banners)) assert.equal(typeof I18n.t('flag.' + c), 'string');
}
I18n.set('es');
console.log('Reto diario: OK');
assert.ok(Object.keys(crops).every(c => I18n.names.crops[c]));
