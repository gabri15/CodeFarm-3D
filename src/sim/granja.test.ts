import assert from 'node:assert/strict'
import { test } from 'node:test'
import { ARBOL, IDS, RECURSOS, type Mejora, type Recurso } from './arbol.ts'
import { COMANDOS, CONSTANTES, CULTIVOS, esFertil, estadoInicial, Granja, ventana } from './granja.ts'

const nueva = (mejoras: Partial<Record<Mejora, number>> = {}, semilla = 1) => {
  const e = estadoInicial(semilla)
  Object.assign(e.mejoras, mejoras)
  e.celdas.fill(null)
  return new Granja(e)
}
const varias = (g: Granja, ...ordenes: [string, ...unknown[]][]) => ordenes.map(([n, ...a]) => g.ejecutar(n, a).valor)

test('la partida empieza con la granja madura', () => {
  const g = new Granja(estadoInicial(1))
  assert.equal(g.ejecutar('recolectar').valor, true)
  assert.equal(g.estado.inventario.trigo, 1)
})

test('el trigo madura a los 10 ciclos y se pasa a los 250', () => {
  const g = nueva()
  assert.deepEqual(varias(g, ['sembrar', 'trigo'], ['esperar', 8], ['puede_recolectar']), [true, null, false])
  assert.deepEqual(varias(g, ['esperar', 1], ['puede_recolectar'], ['recolectar']), [null, true, true])
  assert.deepEqual(varias(g, ['sembrar', 'trigo'], ['esperar', 100], ['esperar', 100], ['esperar', 50], ['recolectar']), [true, null, null, null, false])
})

test('el frutal cuesta trigo y rinde según el suelo', () => {
  const g = nueva({ frutal: 2 })
  assert.equal(g.ejecutar('sembrar', ['frutal']).valor, false)
  g.estado.inventario.trigo = 2
  varias(g, ['sembrar', 'frutal'], ['esperar', 40], ['recolectar'])
  assert.equal(g.estado.inventario.fruta, (esFertil(1, 0, 0) ? 5 : 1) * 2)
  assert.throws(() => nueva().ejecutar('sembrar', ['frutal']), /desbloqueado/)
})

test('el maíz rinde más con vecinos maduros, también a través del borde', () => {
  const g = nueva({ maiz: 1 })
  g.estado.inventario.fruta = 3
  varias(g, ['sembrar', 'maiz'], ['mover', 'este'], ['sembrar', 'maiz'], ['mover', 'este'], ['sembrar', 'maiz'], ['esperar', 30])
  g.ejecutar('recolectar')
  assert.equal(g.estado.inventario.maiz, 3)
  varias(g, ['mover', 'oeste'], ['recolectar'])
  assert.equal(g.estado.inventario.maiz, 5)
})

test('el azafrán florece a destiempo y dura 12 ciclos', () => {
  const inicios = Array.from({ length: 60 }, (_, i) => ventana(3, i, { cultivo: 'azafran', plantado: i }))
  assert.ok(inicios.every(([a, b]) => b - a === 12 && a >= 20 && a <= 60))
  assert.ok(new Set(inicios.map(([a]) => a)).size > 15)
})

test('el LiDAR ve lo maduro a tres celdas, cruzando bordes', () => {
  const g = nueva({ lidar: 1 })
  Object.assign(g.estado, { tamano: 9, celdas: Array(81).fill(null) })
  for (const [x, y] of [[3, 0], [4, 0], [8, 8], [2, 2]]) g.estado.celdas[y * 9 + x] = { cultivo: 'trigo', plantado: -10 }
  assert.deepEqual(g.ejecutar('escanear'), { valor: [[3, 0], [8, 8]], ciclos: 2 })
})

test('las compras respetan el orden, el precio y el tope, y el terreno conserva lo sembrado', () => {
  const g = nueva()
  g.estado.inventario.trigo = 1000
  assert.equal(g.comprar('terreno'), false, 'depende del bucle')
  assert.equal(g.comprar('bucle'), true)
  assert.equal(g.comprar('bucle'), false)
  varias(g, ['mover', 'norte'], ['sembrar', 'trigo'])
  assert.equal(g.comprar('terreno'), true)
  assert.equal(g.estado.celdas.length, 16)
  assert.equal(g.ejecutar('recolectar').valor, false)
  assert.equal(g.estado.inventario.trigo, 1000 - 5 - 20)
})

test('todo el árbol se puede completar: cada coste se paga con cultivos ya abiertos', () => {
  const niveles = Object.fromEntries(IDS.map((id) => [id, 0])) as Record<Mejora, number>
  const hay = (r: Recurso) => {
    const c = Object.values(CULTIVOS).find((c) => c.recurso === r)!
    return c.requiere === null || niveles[c.requiere] > 0
  }
  for (let avance = true; avance; ) {
    avance = false
    for (const id of IDS) {
      const { padre, max, coste } = ARBOL[id]
      if (niveles[id] < max && (!padre || niveles[padre]) && Object.keys(coste(niveles[id])).every((r) => hay(r as Recurso))) {
        niveles[id]++
        avance = true
      }
    }
  }
  for (const id of IDS) assert.equal(niveles[id], ARBOL[id].max, id)
})

test('los datos del árbol son coherentes', () => {
  for (const c of [...Object.values(COMANDOS), ...Object.values(CONSTANTES)]) assert.ok(c.requiere === null || c.requiere in ARBOL)
  for (const id of IDS)
    for (let k = 0; k < ARBOL[id].max; k++)
      for (const [r, v] of Object.entries(ARBOL[id].coste(k))) assert.ok(RECURSOS.includes(r as Recurso) && Number.isInteger(v) && v > 0, `${id} ${k}`)
})

test('los argumentos incorrectos se explican', () => {
  const g = nueva()
  assert.throws(() => g.ejecutar('mover', ['arriba']), /Norte/)
  assert.throws(() => g.ejecutar('mover', []), /espera 1 argumento /)
  assert.throws(() => g.ejecutar('sembrar', ['constructor']), /cultivo/)
  assert.throws(() => g.ejecutar('esperar', [1.5]), /entero/)
})

test('50.000 órdenes al azar no rompen la granja', () => {
  const g = new Granja(estadoInicial(9))
  let s = 1
  const dado = (n: number) => (s = (s * 48271) % 2147483647) % n
  const cultivos = Object.keys(CULTIVOS)
  for (let k = 0; k < 50_000; k++) {
    const antes = g.estado.tick
    if (k % 5000 === 0) for (const r of RECURSOS) g.estado.inventario[r] += 3000 // para que llegue a comprarlo todo
    const orden = dado(20)
    if (orden === 0) g.comprar(IDS[dado(IDS.length)])
    else if (orden < 8) g.ejecutar('mover', [['norte', 'sur', 'este', 'oeste'][dado(4)]])
    else if (orden < 12) g.ejecutar('recolectar')
    else if (orden < 13) g.ejecutar('esperar', [1 + dado(12)])
    else {
      const cultivo = cultivos[dado(4)] as keyof typeof CULTIVOS
      const { requiere } = CULTIVOS[cultivo]
      if (!requiere || g.estado.mejoras[requiere]) g.ejecutar('sembrar', [cultivo])
    }
    const e = g.estado
    assert.ok(e.x >= 0 && e.x < e.tamano && e.y >= 0 && e.y < e.tamano && e.celdas.length === e.tamano ** 2 && e.tick >= antes)
    assert.ok(RECURSOS.every((r) => Number.isInteger(e.inventario[r]) && e.inventario[r] >= 0))
  }
  assert.ok(g.estado.tamano > 3 && g.estado.mejoras.azafran > 0, 'ha llegado lejos')
})
