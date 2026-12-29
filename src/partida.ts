// La partida: granja, archivos, ventanas e hitos. Guardado local: no es de fiar para competir,
// porque se puede editar desde el navegador. Las marcas de verdad las validará un servidor.
import { Almacen } from './almacen.ts'
import type { Hito } from './hitos.ts'
import type { Archivos } from './python/ejecutor.ts'
import { estadoInicial, type Estado } from './sim/granja.ts'

const CLAVE = 'codefarm-v5'

export interface Marco {
  x: number
  y: number
  ancho: number
  alto: number
  plegada: boolean
  /** Ventana bajo la que está acoplada: se mueve con ella. */
  en?: string
}

export const ACABADOS = {
  serie: { nombre: 'De serie', color: '#ffffff', hitos: 0 },
  blanco: { nombre: 'Blanco', color: '#ffffff', hitos: 3 },
  naranja: { nombre: 'Naranja', color: '#ff7a1a', hitos: 6 },
  negro: { nombre: 'Negro', color: '#30343a', hitos: 9 },
}
export type Acabado = keyof typeof ACABADOS

export interface Partida {
  estado: Estado
  archivos: Archivos
  ventanas: Record<string, Marco>
  /** De la del fondo a la de delante. */
  abiertas: string[]
  /** Historial de la documentación; la última es la que se ve. */
  paginas: string[]
  hitos: Hito[]
  recogido: number
  acabado: Acabado
  oscuro: boolean
}

export const marcoInicial = (id: string): Marco => {
  const m = (x: number, y: number, ancho: number, alto: number): Marco => ({ x, y, ancho: Math.min(ancho, innerWidth - 24), alto, plegada: false })
  if (id === 'doc') return m(innerWidth - Math.min(430, innerWidth * 0.36) - 20, 84, Math.min(430, innerWidth * 0.36), Math.min(640, innerHeight - 110))
  if (id === 'salida') return m(24, innerHeight - 210, 330, 180)
  if (id === 'perfil') return m(innerWidth / 2 - 220, 110, 440, 520)
  return m(24, 96, 330, 250)
}

const nueva = (): Partida => ({
  estado: estadoInicial(crypto.getRandomValues(new Uint32Array(1))[0]),
  archivos: { main: 'recolectar()\nmover(Este)\nrecolectar()\n' },
  ventanas: {},
  abiertas: ['doc', 'py:main'],
  paginas: ['inicio'],
  hitos: [],
  recogido: 0,
  acabado: 'serie',
  oscuro: false,
})

function cargar(): Partida {
  try {
    const guardada = localStorage.getItem(CLAVE)
    if (guardada) return { ...nueva(), ...JSON.parse(guardada) }
  } catch {
    // Almacenamiento bloqueado o dañado: se empieza de cero.
  }
  return nueva()
}

export class PartidaGuardada extends Almacen<Partida> {
  constructor() {
    super(cargar())
  }

  guardar() {
    try {
      localStorage.setItem(CLAVE, JSON.stringify(this.vista))
    } catch {
      // Sin espacio o bloqueado: se puede seguir jugando sin guardar.
    }
  }

  empezarDeCero() {
    this.cambiar({ ...nueva(), oscuro: this.vista.oscuro })
    this.guardar()
  }

  marco(id: string): Marco {
    return this.vista.ventanas[id] ?? marcoInicial(id)
  }

  abrir(id: string, marco?: Marco) {
    this.cambiar({
      abiertas: [...this.vista.abiertas.filter((a) => a !== id), id],
      ventanas: marco ? { ...this.vista.ventanas, [id]: marco } : this.vista.ventanas,
    })
  }

  irA(pagina: string) {
    const { paginas } = this.vista
    if (paginas.at(-1) !== pagina) this.cambiar({ paginas: [...paginas, pagina].slice(-30) })
    this.abrir('doc')
  }
}
