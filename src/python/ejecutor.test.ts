import assert from 'node:assert/strict'
import { before, test } from 'node:test'
import { loadPyodide, type PyodideInterface } from 'pyodide'
import { IDS, type Mejora } from '../sim/arbol.ts'
import { estadoInicial, Granja } from '../sim/granja.ts'
import { ejecutar, type Accion, type Lugar, type Oyente } from './ejecutor.ts'

let py: PyodideInterface
before(async () => {
  py = await loadPyodide()
})

const correr = (archivos: Record<string, string>, oyente: Oyente = {}, abiertos: readonly Mejora[] = IDS) => {
  const estado = estadoInicial(1)
  for (const id of abiertos) estado.mejoras[id] = 1
  const granja = new Granja(estado)
  return { granja, error: ejecutar(py, granja, archivos, 'main', oyente) }
}

test('Python real, varios archivos y línea en curso', () => {
  const lugares: Lugar[] = []
  const { granja, error } = correr(
    {
      main: 'from campo import fila\nfor _ in range(tamano()):\n    fila(recolectar)\n    mover(Norte)\n',
      campo: 'def fila(accion):\n    for _ in range(tamano()):\n        accion()\n        mover(Este)\n',
    },
    { alActuar: (_: Accion, l: Lugar) => lugares.push(l) },
  )
  assert.equal(error, null)
  assert.equal(granja.estado.inventario.trigo, 18)
  assert.deepEqual(lugares[0], { archivo: 'campo', linea: 3 })
  assert.deepEqual(lugares[6], { archivo: 'main', linea: 4 })
})

test('un módulo editado se vuelve a leer', () => {
  correr({ main: 'import a', a: 'mover(Este)' })
  assert.equal(correr({ main: 'import a', a: 'mover(Norte)' }).granja.estado.y, 1)
  assert.match(correr({ main: 'import a' }).error!.explicacion, /ningún archivo ni módulo `a`/)
})

test('lo que no se ha desbloqueado no se ejecuta', () => {
  const casos: [string, Mejora[], RegExp | null][] = [
    ['recolectar()\nmover(Este)', [], null],
    ['while True:\n    recolectar()', [], /`while`.*Bucle while.*5 de trigo/],
    ['while True:\n    if puede_recolectar():\n        break', ['bucle'], /`if`/],
    ['while not puede_recolectar():\n    esperar(1)', ['bucle', 'condicion'], null],
    ['x = 1', ['bucle'], /asignación/],
    ['print(1 + 1)', ['consola'], /operadores/],
    ['for i in range(3):\n    mover(Este)', ['bucle'], /`for`/],
    ['sembrar(Frutal)', [], /`Frutal`/],
    ['exec("while True: pass")', ['bucle', 'consola'], /`exec`.*Python completo/],
    ['escanear()', [], /LiDAR/],
  ]
  for (const [main, abiertos, texto] of casos) {
    const { error, granja } = correr({ main }, {}, abiertos)
    if (texto) {
      assert.match(error!.explicacion, texto, main)
      assert.equal(granja.estado.tick, 0, main)
    } else assert.equal(error, null, main)
  }
})

test('el bloqueo también alcanza a los archivos importados', () => {
  const { error } = correr({ main: 'import a', a: 'recolectar()\nwhile False:\n    pass' }, {}, ['modulos'])
  assert.deepEqual([error!.archivo, error!.linea], ['a', 2])
})

test('los errores señalan la línea y se explican', () => {
  const casos: [string, number, RegExp][] = [
    ['x = 1\nmover("arriba")', 2, /Norte, Sur, Este u Oeste/],
    ['mover(Este)\nmovr(Este)', 2, /`movr`.*`mover`/],
    ['mover(este)', 1, /`este`.*`Este`/],
    ['recolectar', 1, /`recolectar\(\)`/],
    ['if not puede_recolectar:\n    mover(Este)', 1, /paréntesis/],
    ['for _ in range(3)\n    mover(Este)', 1, /dos puntos/],
    ['for _ in range(3):\nmover(Este)', 2, /sangrad/],
    ['mover(Este', 1, /no se cierra/],
    ['if pos_x() = 2:\n    pass', 1, /`==`/],
    ['mover(Este) mover(Este)', 1, /una sola instrucción/],
    ['mover()', 1, /espera 1 argumento/],
    ['def f(a):\n    pass\nf()', 3, /`f\(\)` le faltan argumentos/],
    ['def f():\n    return 1/0\nf()', 2, /entre cero/],
  ]
  for (const [main, linea, texto] of casos) {
    const { error } = correr({ main })
    assert.match(error!.explicacion, texto, main)
    assert.equal(error!.linea, linea, main)
  }
})

test('print llega a la salida y escanear devuelve posiciones', () => {
  const salida: string[] = []
  correr({ main: 'for x, y in escanear():\n    print(x, y)\nprint("fin", end="")' }, { alImprimir: (t: string) => salida.push(t) })
  assert.equal(salida.length, 10)
  assert.equal(salida.at(-1), 'fin')
})

test('mismo programa y semilla, mismo resultado', () => {
  const main = 'for i in range(200):\n    recolectar()\n    sembrar(Trigo)\n    mover(Este)\n    if pos_x() == 0: mover(Norte)'
  assert.deepEqual(correr({ main }).granja.estado, correr({ main }).granja.estado)
})

const salidaDe = (main: string, archivos: Record<string, string> = {}, abiertos?: readonly Mejora[]) => {
  const salida: string[] = []
  const { error, granja } = correr({ main, ...archivos }, { alImprimir: (t: string) => salida.push(t) }, abiertos)
  return { salida: salida.join('\n'), error, granja }
}

test('programas de todo tipo dan lo que darían en Python', () => {
  const casos: [string, string][] = [
    ['l = [5, 2, 9, 1]\nfor i in range(len(l)):\n    for j in range(len(l) - 1):\n        if l[j] > l[j + 1]:\n            l[j], l[j + 1] = l[j + 1], l[j]\nprint(l)', '[1, 2, 5, 9]'],
    ['def f(n):\n    return n if n < 2 else f(n - 1) + f(n - 2)\nprint(f(15))', '610'],
    ['class Robot:\n    def __init__(self, n):\n        self.n = n\n    def andar(self):\n        for _ in range(self.n):\n            mover(Este)\nRobot(2).andar()\nprint(pos_x())', '2'],
    ['def g():\n    yield from range(3)\nprint(sum(x * x for x in g()))', '5'],
    ['try:\n    mover("x")\nexcept RuntimeError:\n    print("pillado")\nfinally:\n    print("fin")', 'pillado\nfin'],
    ['def main():\n    print("ok")\nif __name__ == "__main__":\n    main()', 'ok'],
    ['from collections import deque\nq = deque([(0, 0)])\nv = {(0, 0)}\nwhile q:\n    x, y = q.popleft()\n    for dx, dy in ((1, 0), (0, 1)):\n        p = (x + dx, y + dy)\n        if p not in v and max(p) < tamano():\n            v.add(p)\n            q.append(p)\nprint(len(v))', '9'],
    ['match cultivo():\n    case "trigo":\n        print("sí")\n    case _:\n        print("no")', 'sí'],
    ['n = 0\ndef f():\n    global n\n    n += 1\nf()\nprint(f"{n:03d} ñ")', '001 ñ'],
    ['print("antes")\nimport sys\nsys.exit()\nprint("después")', 'antes'],
    ['\ufeffx =\u00a01\r\nprint(x)\r\n', '1'], // copiado de un PDF, con saltos de Windows
    ['', ''],
  ]
  for (const [main, espera] of casos) {
    const { salida, error } = salidaDe(main)
    assert.equal(error, null, `${main}\n${error?.explicacion} ${error?.original}`)
    assert.equal(salida, espera, main)
  }
})

test('una variable puede llamarse como una función del robot o como algo sin desbloquear', () => {
  const pocos: Mejora[] = ['bucle', 'condicion', 'operadores', 'variables', 'consola']
  assert.equal(salidaDe('tamano = tamano()\nif tamano > 2:\n    print(tamano)').salida, '3')
  assert.equal(salidaDe('def f(edad):\n    if edad > 3:\n        return edad\nprint(f(4))').salida, '4')
  assert.equal(salidaDe('cantidad = 0\nwhile cantidad < 3:\n    cantidad += 1\nprint(cantidad)', {}, pocos).salida, '3')
  assert.equal(salidaDe('max = 0\nx = 5\nif x > max:\n    max = x\nprint(max)', {}, pocos).salida, '5')
  assert.match(salidaDe('max = max(1, 2)', {}, pocos).error!.explicacion, /`max`.*Listas/)
})

test('no hay atajos para saltarse el árbol', () => {
  const casos: [string, Mejora[]][] = [
    ['__builtins__.get("exec")("mover(Este)")', []],
    ['mover.__globals__', []],
    ['exec = exec\nexec("mover(Este)")', ['variables']],
    ['pos_x = pos_x\nmover(Este)', ['variables']],
    ['getattr(mover, "x")', ['variables']],
    ['type X = int', []],
    ['x = 1\ndel x', ['variables']],
  ]
  for (const [main, abiertos] of casos) {
    const { error, granja } = salidaDe(main, {}, abiertos)
    assert.match(error?.explicacion ?? '', /Falta desbloquear/, main)
    assert.equal(granja.estado.tick, 0, main)
  }
})

test('las costumbres de otros lenguajes y los despistes se explican', () => {
  const casos: [string, number, RegExp][] = [
    ['x = 1\nif x > 3:\n    pass\nelse if x > 1:\n    pass', 4, /`elif`/],
    ['x = 1\nif (x > 0) {\n    mover(Este)\n}', 2, /llaves/],
    ['i = 0\ni++', 2, /`\+= 1`/],
    ['x = 1\nif x > 0 && x < 3:\n    pass', 2, /`and`/],
    ['if !puede_recolectar():\n    pass', 1, /`not`/],
    ['for (int i = 0; i < 3; i++)', 1, /range\(3\)/],
    ['function f() {\n}', 1, /`def nombre\(\):`/],
    ['// nota', 1, /`#`/],
    ['whlie True:\n    pass', 1, /`while`/],
    ['print(“hola”)', 1, /Comillas tipográficas/],
    ['print("a" 3)', 1, /coma/],
    ['return 3', 1, /`return`.*función/],
    ['break', 1, /`break`.*bucle/],
    ['x = mover(Este) + 1', 1, /`None`/],
    ['edad = 3\nedad()', 2, /`int`, no una función/],
    ['for i in range(tamano() / 2):\n    pass', 1, /`\/\/`/],
    ['l = [1]\nl.add(2)', 2, /`list` no tienen `add`/],
    ['a, b = 1, 2, 3', 1, /número de variables/],
    ['mover(direccion=Este)', 1, /argumentos con nombre/],
    ['print(pos_x)', 1, /`pos_x\(\)`/],
    ['input("¿cuántos? ")', 1, /teclado/],
    ['esperar(float("nan"))', 1, /entero entre 1 y 100/],
    ['l = []\nl.append(l)\nmover(l)', 3, /Norte, Sur/],
    ['raise ValueError("mío")', 1, /`ValueError`/],
    ['print("\ud800")', 1, /UnicodeEncodeError/],
  ]
  for (const [main, linea, texto] of casos) {
    const { error } = correr({ main })
    assert.match(error!.explicacion, texto, main)
    assert.equal(error!.linea, linea, main)
  }
})

test('los errores entre archivos señalan el archivo culpable', () => {
  const casos: [Record<string, string>, string, number, RegExp][] = [
    [{ main: 'import a\na.f()', a: 'def f():\n    mover("no")' }, 'a', 2, /Norte, Sur/],
    [{ main: 'import a', a: 'def f()\n    pass' }, 'a', 1, /dos puntos/],
    [{ main: 'from a import y', a: 'x = 1' }, 'main', 1, /`a` no define `y`/],
    [{ main: 'import a', a: 'import b\nx = 1', b: 'from a import x' }, 'b', 1, /el uno al otro/],
    [{ main: 'mover(Este)\nimport random', random: 'x = 1' }, 'main', 1, /otro nombre/],
  ]
  for (const [archivos, archivo, linea, texto] of casos) {
    const { error } = correr(archivos)
    assert.match(error!.explicacion, texto)
    assert.deepEqual([error!.archivo, error!.linea], [archivo, linea])
  }
})

test('las posiciones del LiDAR son tuplas: se comparan y caben en un conjunto', () => {
  assert.equal(salidaDe('print((pos_x(), pos_y()) in escanear(), len(set(escanear())))').salida, 'True 9')
})

test('el azar sale de la semilla', () => {
  const main = 'import random\nprint([random.randint(1, 99) for _ in range(5)])'
  assert.equal(salidaDe(main).salida, salidaDe(main).salida)
})

test('un bucle que solo consulta se detiene y dice por qué', () => {
  const { error } = salidaDe('recolectar()\nsembrar(Trigo)\nwhile not puede_recolectar():\n    pass')
  assert.match(error!.explicacion, /no pasa el tiempo.*esperar\(1\)/)
  assert.equal(error!.linea, 3)
})
