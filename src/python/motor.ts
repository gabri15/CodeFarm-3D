// Lado de la página: habla con el Worker y guarda lo que la interfaz necesita pintar.
import { Almacen } from '../almacen.ts'
import { IDS, type Mejora } from '../sim/arbol.ts'
import type { Estado } from '../sim/granja.ts'
import type { Archivos, Fallo, Lugar } from './ejecutor.ts'
import { COMPRA, Marcha, MODO } from './marcha.ts'
import type { Aviso, Orden, Paso } from './worker.ts'

const MAX_LINEAS = 300
/** Sin noticias de un programa durante este tiempo, es que gira en vacío. */
const CALMA = 4000

export interface Vista {
  fase: 'cargando' | 'listo' | 'corriendo' | 'pausado' | 'averia'
  estado: Estado
  /** Archivo que se está ejecutando, o el último. */
  principal: string
  lugar: Lugar | null
  /** Lo último que ha hecho el robot. Es un objeto nuevo en cada acción. */
  paso: Paso | null
  salida: { id: number; texto: string }[]
  /** Por qué se ha parado el último programa, si no ha terminado bien. */
  fallo: Fallo | null
  /** Lleva un rato en marcha sin hacer nada: seguramente un bucle vacío. */
  quieto: boolean
  averia: string
}

export class Motor extends Almacen<Vista> {
  /** Se llaman en cada acción y al terminar. */
  alActuar?: (paso: Paso, estado: Estado) => void
  alTerminar?: (fallo: Fallo | null) => void
  private worker!: Worker
  private marcha!: Int32Array
  private interrupcion!: Uint8Array
  private rescate = 0
  private vigia = 0
  private contador = 0

  constructor(estado: Estado) {
    super({ fase: 'cargando', estado, principal: '', lugar: null, paso: null, salida: [], fallo: null, quieto: false, averia: '' })
    this.arrancar()
  }

  private enviar(orden: Orden) {
    this.worker.postMessage(orden)
  }

  private arrancar() {
    if (!globalThis.crossOriginIsolated) {
      this.cambiar({ fase: 'averia', averia: 'El servidor no envía las cabeceras COOP y COEP. Ver docs/ARQUITECTURA.md.' })
      return
    }
    this.marcha = new Int32Array(new SharedArrayBuffer(8))
    this.interrupcion = new Uint8Array(new SharedArrayBuffer(1))
    this.worker = new Worker(new URL('./worker.ts', import.meta.url), { type: 'module' })
    this.worker.onmessage = ({ data }: MessageEvent<Aviso>) => this.recibir(data)
    this.worker.onerror = (e) => this.cambiar({ fase: 'averia', averia: e.message })
    const base = new URL(`${import.meta.env.BASE_URL}pyodide/`, location.origin).href
    this.enviar({ tipo: 'iniciar', estado: this.vista.estado, marcha: this.marcha, interrupcion: this.interrupcion, base })
  }

  private vigilar() {
    clearTimeout(this.vigia)
    if (this.vista.quieto) this.cambiar({ quieto: false })
    if (this.vista.fase === 'corriendo') this.vigia = window.setTimeout(() => this.cambiar({ quieto: true }), CALMA)
  }

  private reiniciar(cambios: Partial<Vista> = {}) {
    this.worker.terminate()
    this.cambiar({ fase: 'cargando', lugar: null, ...cambios })
    this.vigilar()
    this.arrancar()
  }

  private recibir(aviso: Aviso) {
    this.atender(aviso)
    this.vigilar()
  }

  private atender(aviso: Aviso) {
    switch (aviso.tipo) {
      case 'listo':
        return this.cambiar({ fase: 'listo' })
      case 'averia':
        return this.cambiar({ fase: 'averia', averia: aviso.mensaje })
      case 'estado':
        this.cambiar({ estado: aviso.estado, lugar: aviso.lugar, paso: aviso.paso })
        if (aviso.paso) this.alActuar?.(aviso.paso, aviso.estado)
        return
      case 'imprimir':
        return this.cambiar({ salida: [...this.vista.salida, { id: this.contador++, texto: aviso.texto }].slice(-MAX_LINEAS) })
      case 'roto':
        clearTimeout(this.rescate)
        return this.reiniciar({
          fallo: { archivo: this.vista.principal, linea: 1, explicacion: 'Python se ha quedado sin memoria o sin pila y ha habido que reiniciarlo. La granja sigue como estaba.', original: aviso.mensaje, detenido: false },
        })
      case 'fin':
        clearTimeout(this.rescate)
        this.cambiar({ fase: 'listo', lugar: null, fallo: aviso.fallo?.detenido ? null : aviso.fallo })
        this.alTerminar?.(aviso.fallo)
    }
  }

  private mandar(modo: number) {
    Atomics.store(this.marcha, MODO, modo)
    Atomics.notify(this.marcha, MODO)
  }

  get ocupado() {
    return this.vista.fase === 'corriendo' || this.vista.fase === 'pausado'
  }

  ejecutar(archivos: Archivos, principal: string, pasoAPaso = false) {
    if (this.vista.fase !== 'listo') return
    this.interrupcion[0] = 0
    this.mandar(pasoAPaso ? Marcha.Pausa : Marcha.Sigue)
    this.cambiar({ fase: pasoAPaso ? 'pausado' : 'corriendo', principal, salida: [], fallo: null })
    this.enviar({ tipo: 'ejecutar', archivos, principal })
    this.vigilar()
  }

  pausar() {
    this.mandar(Marcha.Pausa)
    this.cambiar({ fase: 'pausado' })
    this.vigilar()
  }

  seguir() {
    this.mandar(Marcha.Sigue)
    this.cambiar({ fase: 'corriendo' })
    this.vigilar()
  }

  paso() {
    this.mandar(Marcha.UnPaso)
  }

  detener() {
    if (!this.ocupado) return
    this.interrupcion[0] = 2 // SIGINT: Python lanza KeyboardInterrupt
    this.mandar(Marcha.Sigue)
    clearTimeout(this.rescate)
    // Un `except:` del alumno puede tragarse la interrupción. Entonces se reinicia Python.
    this.rescate = window.setTimeout(() => this.reiniciar(), 1500)
  }

  comprar(mejora: Mejora) {
    if (this.ocupado) {
      Atomics.store(this.marcha, COMPRA, IDS.indexOf(mejora) + 1)
      Atomics.notify(this.marcha, MODO) // por si está en pausa
    } else if (this.vista.fase === 'listo') this.enviar({ tipo: 'comprar', mejora })
  }
}
