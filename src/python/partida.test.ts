// Juega la partida entera, de la primera cosecha al árbol completo, solo con programas de Python
// que usan lo que hay desbloqueado en cada momento. Si una regla o un precio la deja sin salida, falla.
import assert from 'node:assert/strict'
import { test } from 'node:test'
import { loadPyodide } from 'pyodide'
import { ARBOL, IDS, type Mejora, type Recurso } from '../sim/arbol.ts'
import { estadoInicial, Granja } from '../sim/granja.ts'
import { ejecutar } from './ejecutor.ts'

const PRIMERO = 'recolectar()\nmover(Este)\nrecolectar()\nmover(Este)\nrecolectar()\nmover(Norte)\nrecolectar()\nmover(Este)\nrecolectar()\nmover(Este)\nrecolectar()'
const BUCLE = 'while True:\n    recolectar()\n    sembrar(Trigo)\n    mover(Este)\n    esperar(1)'
const DIAGONAL = 'while True:\n    if puede_recolectar():\n        recolectar()\n    sembrar(Trigo)\n    mover(Este)\n    mover(Norte)'
/** Recorre el terreno; `siembra` decide qué va en cada celda. Con más de siete filas no se da abasto: el trigo se pasa. */
const barrido = (siembra: string) => `
while True:
    if puede_recolectar():
        recolectar()
    elif cultivo() != None:
        if cultivo() == Trigo and edad() > 250 or cultivo() == Maiz_ and edad() > 400 or cultivo() == Azafran_ and edad() > 72:
            recolectar()
    if cultivo() == None:
${siembra.replace(/^/gm, '        ')}
    mover(Este)
    if pos_x() == 0:
        mover(Norte)
        if pos_y() == 7:
            while pos_y() > 0:
                mover(Norte)`
const conFruta = barrido('if es_fertil():\n    sembrar(Frutal)\nelse:\n    sembrar(Trigo)')
const conMaiz = barrido('if es_fertil():\n    sembrar(Frutal)\nelif pos_y() < tamano() // 2:\n    sembrar(Maiz)\nelse:\n    sembrar(Trigo)')
const AZAFRAN = `
def cuidar():
    if puede_recolectar():
        recolectar()
    elif cultivo() != Azafran and cultivo() != None or cultivo() == Azafran and edad() > 72:
        recolectar()
    sembrar(Azafran)

while True:
    for paso in (Este, Oeste):
        for _ in range(4):
            cuidar()
            mover(paso)`

const PLAN: [string, Mejora[]][] = [
  [PRIMERO, ['bucle']],
  [BUCLE, ['velocidad', 'condicion']],
  [DIAGONAL, ['velocidad', 'operadores', 'sensores']],
  [barrido('sembrar(Trigo)'), ['terreno', 'frutal', 'rinde', 'velocidad', 'consola']],
  [conFruta, ['variables', 'terreno', 'rinde', 'para', 'funciones', 'velocidad', 'velocidad', 'terreno', 'listas', 'frutal', 'maiz']],
  [conMaiz, ['rinde', 'modulos', 'diccionarios', 'lidar', 'maiz', 'terreno', 'velocidad', 'frutal', 'azafran', 'terreno', 'velocidad', 'rinde']],
  [AZAFRAN, ['python', 'azafran']],
  [conMaiz, ['terreno', 'velocidad', 'maiz', 'terreno', 'frutal', 'rinde']],
  [AZAFRAN, ['azafran']],
  [conMaiz, ['maiz']],
  [AZAFRAN, ['azafran']],
]

test('la partida se completa solo con programas', async () => {
  const py = await loadPyodide()
  const granja = new Granja(estadoInicial(7))
  for (const [programa, compras] of PLAN)
    for (const id of compras) {
      const limite = granja.estado.tick + 20_000
      const alcanza = () => Object.entries(ARBOL[id].coste(granja.estado.mejoras[id])).every(([r, n]) => granja.estado.inventario[r as Recurso] >= n)
      // Los cultivos que aún no existen se comparan por su valor.
      const abierto = (nombre: string, m: Mejora) => (granja.estado.mejoras[m] ? nombre : `"${m}"`)
      const main = programa.replaceAll('Maiz_', abierto('Maiz', 'maiz')).replaceAll('Azafran_', abierto('Azafran', 'azafran'))
      while (!granja.comprar(id)) {
        const fallo = ejecutar(py, granja, { main }, 'main', {
          alActuar: () => {
            if (alcanza()) throw new Error('alcanza')
            if (granja.estado.tick > limite) throw new Error('atasco')
          },
        })
        assert.ok(!fallo || fallo.explicacion === 'alcanza', `${id}: ${fallo?.explicacion} ${JSON.stringify(granja.estado.inventario)}\n${main}`)
      }
    }
  for (const id of IDS) assert.equal(granja.estado.mejoras[id], ARBOL[id].max, id)
})
