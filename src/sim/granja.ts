// Reglas del juego. Sin gráficos, sin navegador y sin azar que no salga de la
// semilla: el mismo programa con la misma semilla da siempre el mismo resultado.
import { ARBOL, IDS, type Coste, type Mejora, type Recurso } from './arbol.ts'

export type Cultivo = 'trigo' | 'frutal' | 'maiz' | 'azafran'
export interface Celda {
  cultivo: Cultivo
  plantado: number
}

export interface Estado {
  semilla: number
  tamano: number
  x: number
  y: number
  tick: number
  inventario: Record<Recurso, number>
  mejoras: Record<Mejora, number>
  celdas: (Celda | null)[]
}

export const CULTIVOS: Record<Cultivo, { maduraEn: number; sePasaEn: number; recurso: Recurso; coste: Coste; requiere: Mejora | null }> = {
  trigo: { maduraEn: 10, sePasaEn: 250, recurso: 'trigo', coste: {}, requiere: null },
  frutal: { maduraEn: 40, sePasaEn: Infinity, recurso: 'fruta', coste: { trigo: 2 }, requiere: 'frutal' },
  maiz: { maduraEn: 25, sePasaEn: 400, recurso: 'maiz', coste: { fruta: 1 }, requiere: 'maiz' },
  /** Madura entre 20 y 60 ciclos después de plantarlo; ver `ventana`. */
  azafran: { maduraEn: 20, sePasaEn: 32, recurso: 'azafran', coste: { maiz: 2 }, requiere: 'azafran' },
}
const DEMORA_AZAFRAN = 41

const DIRECCIONES: Record<string, [number, number]> = { norte: [0, 1], sur: [0, -1], este: [1, 0], oeste: [-1, 0] }

/** Constantes que ve el alumno en Python, y qué desbloqueo piden. */
export const CONSTANTES: Record<string, { valor: string; requiere: Mejora | null }> = {
  Norte: { valor: 'norte', requiere: null },
  Sur: { valor: 'sur', requiere: null },
  Este: { valor: 'este', requiere: null },
  Oeste: { valor: 'oeste', requiere: null },
  Trigo: { valor: 'trigo', requiere: null },
  Frutal: { valor: 'frutal', requiere: 'frutal' },
  Fruta: { valor: 'fruta', requiere: 'frutal' },
  Maiz: { valor: 'maiz', requiere: 'maiz' },
  Azafran: { valor: 'azafran', requiere: 'azafran' },
}

/** Funciones que ve el alumno. De aquí salen la referencia y el autocompletado. */
export const COMANDOS: Record<string, { firma: string; ciclos: string; ayuda: string; args: number; requiere: Mejora | null }> = {
  mover: { firma: 'mover(Este)', ciclos: '1', ayuda: 'Avanza una celda. Los bordes están conectados: al salir por uno se entra por el opuesto.', args: 1, requiere: null },
  sembrar: { firma: 'sembrar(Trigo)', ciclos: '1', ayuda: 'Siembra en la celda actual. Devuelve False si está ocupada o falta material.', args: 1, requiere: null },
  recolectar: { firma: 'recolectar()', ciclos: '1', ayuda: 'Recoge lo que haya. Un cultivo verde o pasado se pierde. Devuelve True si ha dado algo.', args: 0, requiere: null },
  esperar: { firma: 'esperar(5)', ciclos: 'n', ayuda: 'Deja pasar entre 1 y 100 ciclos.', args: 1, requiere: null },
  puede_recolectar: { firma: 'puede_recolectar()', ciclos: '0', ayuda: 'True si el cultivo está maduro y no se ha pasado.', args: 0, requiere: 'condicion' },
  es_fertil: { firma: 'es_fertil()', ciclos: '0', ayuda: 'True si el suelo es fértil.', args: 0, requiere: 'frutal' },
  pos_x: { firma: 'pos_x()', ciclos: '0', ayuda: 'Columna del robot, desde 0.', args: 0, requiere: 'sensores' },
  pos_y: { firma: 'pos_y()', ciclos: '0', ayuda: 'Fila del robot, desde 0.', args: 0, requiere: 'sensores' },
  tamano: { firma: 'tamano()', ciclos: '0', ayuda: 'Celdas por lado del terreno.', args: 0, requiere: 'sensores' },
  cultivo: { firma: 'cultivo()', ciclos: '0', ayuda: 'Lo que hay sembrado en la celda, o None.', args: 0, requiere: 'sensores' },
  edad: { firma: 'edad()', ciclos: '0', ayuda: 'Ciclos desde que se sembró, o None.', args: 0, requiere: 'sensores' },
  cantidad: { firma: 'cantidad(Trigo)', ciclos: '0', ayuda: 'Existencias de un recurso.', args: 1, requiere: 'consola' },
  ciclo: { firma: 'ciclo()', ciclos: '0', ayuda: 'Ciclos transcurridos en la granja.', args: 0, requiere: 'consola' },
  escanear: { firma: 'escanear()', ciclos: '2', ayuda: 'Barrido LiDAR. Lista de posiciones (x, y) con cultivo maduro a tres celdas o menos.', args: 0, requiere: 'lidar' },
}

const tiene = (o: object, k: unknown): k is string => typeof k === 'string' && Object.hasOwn(o, k)
const mezclar = (a: number) => {
  a = Math.imul(a ^ (a >>> 15), 0x2c1b3c6d)
  a = Math.imul(a ^ (a >>> 12), 0x297a2d39)
  return (a ^ (a >>> 15)) >>> 0
}

export function estadoInicial(semilla: number): Estado {
  return {
    semilla,
    tamano: 3,
    x: 0,
    y: 0,
    tick: 0,
    inventario: { trigo: 0, fruta: 0, maiz: 0, azafran: 0 },
    mejoras: Object.fromEntries(IDS.map((id) => [id, 0])) as Record<Mejora, number>,
    // La granja se hereda sembrada: lo primero que se hace es recoger.
    celdas: Array.from({ length: 9 }, () => ({ cultivo: 'trigo', plantado: -10 })),
  }
}

/** Suelo fértil: (x + b·y) mod m = r, con b, m y r sacados de la semilla. */
export function esFertil(semilla: number, x: number, y: number): boolean {
  const s = mezclar(semilla)
  const m = 3 + (s % 3)
  const b = 1 + ((s >>> 8) % (m - 1))
  return (x + b * y) % m === (s >>> 16) % m
}

/** Edad a la que madura una celda y edad a la que se pasa. */
export function ventana(semilla: number, indice: number, { cultivo, plantado }: Celda): [number, number] {
  const { maduraEn, sePasaEn } = CULTIVOS[cultivo]
  const demora = cultivo === 'azafran' ? mezclar(semilla + indice * 7919 + plantado * 104729) % DEMORA_AZAFRAN : 0
  return [maduraEn + demora, sePasaEn + demora]
}

export type Fase = 'creciendo' | 'maduro' | 'pasado'
export function fase(e: Pick<Estado, 'semilla' | 'tick'>, indice: number, celda: Celda): Fase {
  const [madura, pasa] = ventana(e.semilla, indice, celda)
  const edad = e.tick - celda.plantado
  return edad >= pasa ? 'pasado' : edad >= madura ? 'maduro' : 'creciendo'
}

/** Milisegundos que dura un ciclo en pantalla. No afecta al resultado. */
export const ritmo = (velocidad: number) => 420 * 0.72 ** velocidad

export const abierto = (e: Estado, id: Mejora | null) => id === null || e.mejoras[id] > 0

export type Valor = string | number | boolean | null | [number, number][]

export class Granja {
  estado: Estado
  constructor(estado: Estado) {
    this.estado = structuredClone(estado)
  }

  private indice(x = this.estado.x, y = this.estado.y) {
    const t = this.estado.tamano
    return ((y + t) % t) * t + ((x + t) % t)
  }

  private maduro(i: number, cultivo?: Cultivo) {
    const c = this.estado.celdas[i]
    return !!c && (!cultivo || c.cultivo === cultivo) && fase(this.estado, i, c) === 'maduro'
  }

  private pagar(coste: Coste): boolean {
    const inv = this.estado.inventario
    const partes = Object.entries(coste) as [Recurso, number][]
    if (partes.some(([r, n]) => inv[r] < n)) return false
    for (const [r, n] of partes) inv[r] -= n
    return true
  }

  comprar(id: Mejora): boolean {
    const e = this.estado
    const nodo = ARBOL[id]
    const nivel = e.mejoras[id]
    if (nivel >= nodo.max || !abierto(e, nodo.padre) || !this.pagar(nodo.coste(nivel))) return false
    e.mejoras[id]++
    if (id === 'terreno') {
      const antes = e.tamano
      const viejas = e.celdas
      e.tamano++
      e.celdas = Array.from({ length: e.tamano ** 2 }, (_, i) => {
        const x = i % e.tamano
        const y = Math.floor(i / e.tamano)
        return x < antes && y < antes ? viejas[y * antes + x] : null
      })
    }
    return true
  }

  private cosecha(cultivo: Cultivo): number {
    const { semilla, x, y, mejoras } = this.estado
    switch (cultivo) {
      case 'trigo':
        return 1 + mejoras.rinde
      case 'frutal':
        return (esFertil(semilla, x, y) ? 5 : 1) * mejoras.frutal
      case 'maiz': {
        const vecinos = Object.values(DIRECCIONES).filter(([dx, dy]) => this.maduro(this.indice(x + dx, y + dy), 'maiz')).length
        return (1 + vecinos) * mejoras.maiz
      }
      case 'azafran':
        return mejoras.azafran
    }
  }

  /** Ejecuta un comando. `ciclos` es lo que ha costado; 0 en los sensores. */
  ejecutar(nombre: string, args: unknown[] = []): { valor: Valor; ciclos: number } {
    const e = this.estado
    const comando = COMANDOS[nombre]
    if (args.length !== comando.args)
      throw new Error(`${nombre}() espera ${comando.args} argumento${comando.args === 1 ? '' : 's'} y ha recibido ${args.length}.`)
    const i = this.indice()
    const celda = e.celdas[i]
    const accion = (valor: Valor, ciclos = 1) => {
      e.tick += ciclos
      return { valor, ciclos }
    }
    const sensor = (valor: Valor) => ({ valor, ciclos: 0 })
    const [arg] = args

    switch (nombre) {
      case 'mover': {
        if (!tiene(DIRECCIONES, arg)) throw new Error('mover() espera una dirección: Norte, Sur, Este u Oeste.')
        const [dx, dy] = DIRECCIONES[arg]
        e.x = (e.x + dx + e.tamano) % e.tamano
        e.y = (e.y + dy + e.tamano) % e.tamano
        return accion(null)
      }
      case 'sembrar': {
        if (!tiene(CULTIVOS, arg)) throw new Error('sembrar() espera un cultivo, por ejemplo Trigo.')
        const cultivo = arg as Cultivo
        if (!abierto(e, CULTIVOS[cultivo].requiere)) throw new Error(`El cultivo ${cultivo} no está desbloqueado.`)
        if (celda || !this.pagar(CULTIVOS[cultivo].coste)) return accion(false)
        e.celdas[i] = { cultivo, plantado: e.tick }
        return accion(true)
      }
      case 'recolectar': {
        if (!celda) return accion(false)
        const listo = this.maduro(i)
        if (listo) e.inventario[CULTIVOS[celda.cultivo].recurso] += this.cosecha(celda.cultivo)
        e.celdas[i] = null
        return accion(listo)
      }
      case 'esperar':
        if (!Number.isInteger(arg) || (arg as number) < 1 || (arg as number) > 100) throw new Error('esperar() espera un entero entre 1 y 100.')
        return accion(null, arg as number)
      case 'puede_recolectar':
        return sensor(this.maduro(i))
      case 'es_fertil':
        return sensor(esFertil(e.semilla, e.x, e.y))
      case 'pos_x':
        return sensor(e.x)
      case 'pos_y':
        return sensor(e.y)
      case 'tamano':
        return sensor(e.tamano)
      case 'cultivo':
        return sensor(celda?.cultivo ?? null)
      case 'edad':
        return sensor(celda && e.tick - celda.plantado)
      case 'ciclo':
        return sensor(e.tick)
      case 'cantidad':
        if (!tiene(e.inventario, arg)) throw new Error('cantidad() espera un recurso: Trigo, Fruta, Maiz o Azafran.')
        return sensor(e.inventario[arg as Recurso])
      case 'escanear': {
        const t = e.tamano
        const lejos = (a: number, b: number) => Math.min((a - b + t) % t, (b - a + t) % t)
        const hallados = e.celdas.flatMap((_, k): [number, number][] => {
          const [x, y] = [k % t, Math.floor(k / t)]
          return lejos(x, e.x) + lejos(y, e.y) <= 3 && this.maduro(k) ? [[x, y]] : []
        })
        return accion(hallados, 2)
      }
      default:
        throw new Error(`Comando desconocido: ${nombre}`)
    }
  }
}
