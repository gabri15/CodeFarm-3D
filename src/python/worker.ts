/// <reference lib="webworker" />
import type { PyodideInterface } from 'pyodide'
import { IDS, type Mejora } from '../sim/arbol.ts'
import { Granja, ritmo, type Estado } from '../sim/granja.ts'
import { ejecutar, type Accion, type Archivos, type Fallo, type Lugar } from './ejecutor.ts'
import { COMPRA, Marcha, MODO } from './marcha.ts'

export type Orden =
  | { tipo: 'iniciar'; estado: Estado; marcha: Int32Array; interrupcion: Uint8Array; base: string }
  | { tipo: 'ejecutar'; archivos: Archivos; principal: string }
  | { tipo: 'comprar'; mejora: Mejora }

export interface Paso extends Accion {
  /** Cuánto dura en pantalla. La animación ocupa justo ese tiempo, y por eso no va a tirones. */
  ms: number
}

export type Aviso =
  | { tipo: 'listo' }
  | { tipo: 'averia'; mensaje: string }
  | { tipo: 'estado'; estado: Estado; lugar: Lugar | null; paso: Paso | null }
  | { tipo: 'imprimir'; texto: string }
  | { tipo: 'fin'; fallo: Fallo | null }
  /** Python ha quedado inservible (sin memoria, por ejemplo). La página arranca otro. */
  | { tipo: 'roto'; mensaje: string }

const avisar = (a: Aviso) => postMessage(a)

let py: PyodideInterface
let granja: Granja
let marcha: Int32Array
let interrupcion: Uint8Array
let ultimo: Lugar | null = null

const publicar = (lugar: Lugar | null = null, paso: Paso | null = null) => avisar({ tipo: 'estado', estado: granja.estado, lugar, paso })

/** Compras hechas con el programa en marcha o en pausa. */
function atenderCompra() {
  const k = Atomics.exchange(marcha, COMPRA, 0)
  if (!k) return
  granja.comprar(IDS[k - 1])
  publicar(ultimo)
}

/** Frena Python para que se vea lo que hace. Aquí se cumplen la pausa y el paso a paso. */
function frenar(ms: number) {
  const hasta = performance.now() + ms
  while (!interrupcion[0]) {
    atenderCompra()
    const modo = Atomics.load(marcha, MODO)
    if (modo === Marcha.Pausa) {
      Atomics.wait(marcha, MODO, Marcha.Pausa)
    } else if (modo === Marcha.UnPaso) {
      Atomics.store(marcha, MODO, Marcha.Pausa)
      return
    } else {
      const falta = hasta - performance.now()
      if (falta <= 0) return
      Atomics.wait(marcha, MODO, Marcha.Sigue, falta)
    }
  }
}

onmessage = async ({ data }: MessageEvent<Orden>) => {
  switch (data.tipo) {
    case 'iniciar':
      granja = new Granja(data.estado)
      marcha = data.marcha
      interrupcion = data.interrupcion
      try {
        const { loadPyodide } = (await import(/* @vite-ignore */ `${data.base}pyodide.mjs`)) as typeof import('pyodide')
        py = await loadPyodide({ indexURL: data.base })
        py.setInterruptBuffer(interrupcion)
        avisar({ tipo: 'listo' })
      } catch (e) {
        avisar({ tipo: 'averia', mensaje: String(e) })
      }
      break
    case 'comprar':
      granja.comprar(data.mejora)
      publicar()
      break
    case 'ejecutar': {
      let fallo: Fallo | null
      try {
        fallo = ejecutar(py, granja, data.archivos, data.principal, {
          alActuar: (accion, lugar) => {
            ultimo = lugar
            // Esperar muchos ciclos no debe aburrir: como mucho cuenta por 4.
            const ms = ritmo(granja.estado.mejoras.velocidad) * Math.min(accion.ciclos, 4)
            publicar(lugar, { ...accion, ms })
            frenar(ms)
          },
          // El freno evita que un bucle de print() inunde la página.
          alImprimir: (texto) => {
            avisar({ tipo: 'imprimir', texto })
            frenar(5)
          },
        })
      } catch (e) {
        // La interrupción puede saltar fuera del código del alumno.
        if (!interrupcion[0] && !/KeyboardInterrupt/.test(String(e))) {
          publicar()
          return avisar({ tipo: 'roto', mensaje: String(e).split('\n')[0] })
        }
        fallo = { archivo: data.principal, linea: 1, explicacion: '', original: '', detenido: true }
      }
      interrupcion[0] = 0
      publicar()
      avisar({ tipo: 'fin', fallo })
    }
  }
}
