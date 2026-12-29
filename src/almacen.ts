import { useSyncExternalStore } from 'react'

/** Estado compartido fuera de React. Lo usan el motor de Python y la partida. */
export class Almacen<V> {
  vista: V
  private oyentes = new Set<() => void>()
  constructor(vista: V) {
    this.vista = vista
  }
  suscribir = (f: () => void) => {
    this.oyentes.add(f)
    return () => void this.oyentes.delete(f)
  }
  cambiar(parte: Partial<V>) {
    this.vista = { ...this.vista, ...parte }
    this.oyentes.forEach((f) => f())
  }
}

/** `elegir` debe devolver una parte de la vista, no un objeto nuevo. */
export function useAlmacen<V, T>(almacen: Almacen<V>, elegir: (v: V) => T): T {
  return useSyncExternalStore(almacen.suscribir, () => elegir(almacen.vista))
}
