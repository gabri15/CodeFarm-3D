import assert from 'node:assert/strict'
import { readdirSync, readFileSync } from 'node:fs'
import { before, test } from 'node:test'
import { loadPyodide, type PyodideInterface } from 'pyodide'
import { ejecutar } from '../python/ejecutor.ts'
import { ARBOL, IDS, type Mejora } from '../sim/arbol.ts'
import { estadoInicial, Granja, type Estado } from '../sim/granja.ts'

const carpeta = new URL('.', import.meta.url)
const paginas = Object.fromEntries(
  readdirSync(carpeta).filter((f) => f.endsWith('.md')).map((f) => [f.slice(0, -3), readFileSync(new URL(f, carpeta), 'utf8').replaceAll('\r\n', '\n')]),
)

let py: PyodideInterface
before(async () => {
  py = await loadPyodide()
})

test('cada desbloqueo tiene su página, y los enlaces llevan a algún sitio', () => {
  for (const id of IDS) assert.ok(paginas[id], `falta ${id}.md`)
  for (const [id, texto] of Object.entries(paginas)) {
    assert.match(texto, /^# .+\n/, id)
    for (const [, destino] of texto.matchAll(/\]\(([^)]+)\)/g)) assert.ok(destino === 'arbol' || paginas[destino], `${id} enlaza a ${destino}`)
  }
})

const total = (e: Estado) => Object.values(e.inventario).reduce((a, b) => a + b)

test('los programas que no terminan producen aunque el terreno esté vacío', () => {
  for (const [id, texto] of Object.entries(paginas))
    for (const [, codigo] of texto.matchAll(/```python[^\n]*\n(while True:.*?)```/gs)) {
      const estado = estadoInicial(1)
      for (const m of IDS) estado.mejoras[m] = 1
      estado.celdas.fill(null)
      estado.inventario.trigo = 20
      const granja = new Granja(estado)
      ejecutar(py, granja, { main: codigo }, 'main', {
        alActuar: () => {
          if (granja.estado.tick > 300) throw new Error('tope')
        },
      })
      assert.ok(total(granja.estado) > total(estado), id)
    }
})

test('los ejemplos funcionan con lo que se tiene al llegar a esa página', () => {
  for (const [id, texto] of Object.entries(paginas)) {
    const abiertos: string[] = []
    for (let n: Mejora | null = id === 'inicio' ? null : (id as Mejora); n; n = ARBOL[n].padre) abiertos.push(n)
    // Tras `python` se indican los desbloqueos de otra rama que usa el ejemplo.
    for (const [, extra, codigo] of texto.matchAll(/```python *([^\n]*)\n(.*?)```/gs)) {
      const estado = estadoInicial(1)
      for (const m of [...abiertos, ...extra.split(' ').filter(Boolean)]) estado.mejoras[m as Mejora] = 1
      estado.inventario = { trigo: 99, fruta: 99, maiz: 99, azafran: 99 }
      const granja = new Granja(estado)
      const fallo = ejecutar(py, granja, { main: codigo }, 'main', {
        alActuar: () => {
          if (granja.estado.tick > 150) throw new Error('tope')
        },
      })
      assert.ok(!fallo || fallo.explicacion === 'tope', `${id}: ${fallo?.explicacion}\n${codigo}`)
    }
  }
})
