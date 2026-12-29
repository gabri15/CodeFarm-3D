import { useRef, type PointerEvent, type ReactNode } from 'react'
import { useAlmacen } from '../almacen.ts'
import type { Marco, PartidaGuardada } from '../partida.ts'
import { Icono } from './iconos.tsx'

export const ALTO_BARRA = 34
const IMAN = 26

/** Dónde está de verdad una ventana: si está acoplada, debajo de la otra. */
function situar(p: PartidaGuardada, id: string, vistas = new Set<string>()): Marco {
  const m = p.marco(id)
  if (!m.en || vistas.has(id) || !p.vista.abiertas.includes(m.en)) return m
  const padre = situar(p, m.en, vistas.add(id))
  return { ...m, x: padre.x, y: padre.y + (padre.plegada ? ALTO_BARRA : padre.alto) - 1 }
}

interface Props {
  id: string
  partida: PartidaGuardada
  nombre: string
  titulo: ReactNode
  /** Botones a la izquierda del título. */
  mandos?: ReactNode
  activa?: boolean
  alCerrar?: () => void
  children: ReactNode
}

/** Ventana flotante: se arrastra, se pliega, cambia de tamaño y se acopla debajo de otra. */
export function Ventana({ id, partida, nombre, titulo, mandos, activa, alCerrar, children }: Props) {
  const ref = useRef<HTMLElement>(null)
  const agarre = useRef<{ dx: number; dy: number } | null>(null)
  useAlmacen(partida, (v) => v.ventanas)
  const abiertas = useAlmacen(partida, (v) => v.abiertas)
  const marco = situar(partida, id)

  const poner = (m: Partial<Marco>) => partida.cambiar({ ventanas: { ...partida.vista.ventanas, [id]: { ...partida.marco(id), ...m } } })

  const mover = (e: PointerEvent) => {
    if (!agarre.current) return
    // La barra nunca sale de la pantalla: siempre se puede volver a coger.
    poner({
      en: undefined,
      x: Math.max(80 - marco.ancho, Math.min(innerWidth - 80, e.clientX - agarre.current.dx)),
      y: Math.max(0, Math.min(innerHeight - ALTO_BARRA, e.clientY - agarre.current.dy)),
    })
  }
  const soltar = () => {
    if (!agarre.current) return
    agarre.current = null
    const yo = partida.marco(id)
    const cuelgaDeMi = (otra: string): boolean => {
      const { en } = partida.marco(otra)
      return !!en && (en === id || cuelgaDeMi(en))
    }
    for (const otra of partida.vista.abiertas) {
      if (otra === id || cuelgaDeMi(otra) || partida.vista.abiertas.some((v) => v !== id && partida.marco(v).en === otra)) continue
      const m = situar(partida, otra)
      const fondo = m.y + (m.plegada ? ALTO_BARRA : m.alto)
      if (Math.abs(yo.x - m.x) < IMAN * 2 && Math.abs(yo.y - fondo) < IMAN) return poner({ en: otra, ancho: m.ancho })
    }
  }
  const guardarTamano = () => {
    const { offsetWidth: ancho, offsetHeight: alto } = ref.current!
    if (!marco.plegada && (ancho !== marco.ancho || alto !== marco.alto)) poner({ ancho, alto })
  }

  return (
    <section
      ref={ref}
      className={`ventana${marco.plegada ? ' plegada' : ''}${activa ? ' en-marcha' : ''}`}
      aria-label={nombre}
      style={{
        // min(): si la pantalla encoge, la ventana sigue a mano.
        left: `min(${marco.x}px, 100vw - 80px)`,
        top: `min(${marco.y}px, 100vh - ${ALTO_BARRA}px)`,
        width: marco.ancho,
        height: marco.plegada ? ALTO_BARRA : marco.alto,
        zIndex: abiertas.indexOf(id) + 1,
      }}
      onPointerDownCapture={() => abiertas.at(-1) !== id && partida.abrir(id)}
      onPointerUp={guardarTamano}
    >
      <header
        onPointerDown={(e) => {
          if ((e.target as HTMLElement).closest('button, input')) return
          e.currentTarget.setPointerCapture(e.pointerId)
          agarre.current = { dx: e.clientX - marco.x, dy: e.clientY - marco.y }
        }}
        onPointerMove={mover}
        onLostPointerCapture={soltar}
        onDoubleClick={(e) => !(e.target as HTMLElement).closest('button, input') && poner({ plegada: !marco.plegada })}
      >
        {mandos}
        <div className="titulo">{titulo}</div>
        <button title={marco.plegada ? 'Desplegar' : 'Minimizar'} aria-label={marco.plegada ? 'Desplegar' : 'Minimizar'} onClick={() => poner({ plegada: !marco.plegada })}>
          {marco.plegada ? Icono.desplegar : Icono.plegar}
        </button>
        {alCerrar && <button title="Cerrar" aria-label="Cerrar" onClick={alCerrar}>{Icono.cerrar}</button>}
      </header>
      {!marco.plegada && <div className="cuerpo">{children}</div>}
    </section>
  )
}

