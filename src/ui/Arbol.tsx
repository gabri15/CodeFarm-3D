import { useEffect, useState } from 'react'
import { useAlmacen } from '../almacen.ts'
import type { Motor } from '../python/motor.ts'
import { ARBOL, IDS, NOMBRE_RECURSO, type Coste as TipoCoste, type Mejora, type Recurso } from '../sim/arbol.ts'
import { abierto, type Estado } from '../sim/granja.ts'
import { IconoRecurso } from './iconos.tsx'
import { Codigo } from './Texto.tsx'

const ANCHO = 156
const ALTO = 88
const FICHA = { w: 144, h: 60 }

/** Posición de cada nodo: las hojas ocupan una columna y cada padre se centra sobre sus hijos. */
const PLANO = (() => {
  const en = new Map<Mejora | null, { x: number; y: number }>()
  let columna = 0
  const colocar = (id: Mejora | null, y: number): number => {
    const hijos = IDS.filter((h) => ARBOL[h].padre === id)
    const xs = hijos.map((h) => colocar(h, y + 1))
    const x = xs.length ? (xs[0] + xs.at(-1)!) / 2 : columna++
    en.set(id, { x, y })
    return x
  }
  colocar(null, 0)
  return { en, ancho: columna * ANCHO, alto: (Math.max(...[...en.values()].map((p) => p.y)) + 1) * ALTO }
})()
const centro = (id: Mejora | null) => {
  const { x, y } = PLANO.en.get(id)!
  return { x: x * ANCHO + ANCHO / 2, y: y * ALTO + FICHA.h / 2 + 4 }
}

const RECURSO_DE: Partial<Record<Mejora, Recurso>> = { rinde: 'trigo', frutal: 'fruta', maiz: 'maiz', azafran: 'azafran' }

export const Coste = ({ coste, tengo }: { coste: TipoCoste; tengo?: Estado['inventario'] }) => (
  <span className="coste">
    {(Object.entries(coste) as [Recurso, number][]).map(([r, n]) => (
      <span key={r} className={tengo && tengo[r] < n ? 'falta' : ''} title={NOMBRE_RECURSO[r]}><IconoRecurso r={r} /> {n.toLocaleString('es')}</span>
    ))}
  </span>
)

/** Se puede comprar ahora mismo. */
export const alcanza = (e: Estado, id: Mejora) => {
  const { padre, max, coste } = ARBOL[id]
  return e.mejoras[id] < max && abierto(e, padre) && Object.entries(coste(e.mejoras[id])).every(([r, n]) => e.inventario[r as Recurso] >= n)
}

export function Arbol({ motor, elegido, alElegir, alLeer }: { motor: Motor; elegido: Mejora | null; alElegir: (id: Mejora | null) => void; alLeer: (id: Mejora) => void }) {
  const mejoras = useAlmacen(motor, (v) => v.estado.mejoras)
  const inventario = useAlmacen(motor, (v) => v.estado.inventario)
  const [escala, setEscala] = useState(1)
  useEffect(() => {
    const medir = () => setEscala(Math.min(1.25, (innerWidth - 48) / PLANO.ancho, (innerHeight - 196) / PLANO.alto))
    medir()
    addEventListener('resize', medir)
    return () => removeEventListener('resize', medir)
  }, [])

  const estado = motor.vista.estado
  const clase = (id: Mejora) => {
    if (mejoras[id] >= ARBOL[id].max) return 'completa'
    if (!abierto(estado, ARBOL[id].padre)) return 'lejana'
    return `${mejoras[id] ? 'abierta' : 'cerrada'}${alcanza(estado, id) ? ' alcanza' : ''}`
  }
  const nodo = elegido && ARBOL[elegido]
  const nivel = elegido ? mejoras[elegido] : 0

  return (
    <div className="arbol">
      <div className="lienzo-arbol" style={{ width: PLANO.ancho * escala, height: PLANO.alto * escala }}>
        <div style={{ width: PLANO.ancho, height: PLANO.alto, scale: escala, transformOrigin: '0 0' }}>
          <svg width={PLANO.ancho} height={PLANO.alto} aria-hidden>
            {IDS.map((id) => {
              const a = centro(ARBOL[id].padre)
              const b = centro(id)
              const medio = b.y - ALTO / 2
              return <path key={id} className={abierto(estado, ARBOL[id].padre) ? '' : 'lejana'} d={`M${a.x} ${a.y + FICHA.h / 2}V${medio}H${b.x}V${b.y - FICHA.h / 2}`} />
            })}
          </svg>
          <div className="ficha raiz" style={{ left: centro(null).x, top: centro(null).y, width: FICHA.w, height: FICHA.h }}><Codigo enLinea>recolectar()</Codigo></div>
          {IDS.map((id) => {
            const p = centro(id)
            const { max, muestra, nombre } = ARBOL[id]
            const recurso = RECURSO_DE[id]
            return (
              <button
                key={id}
                className={`ficha ${clase(id)}`}
                style={{ left: p.x, top: p.y, width: FICHA.w, height: FICHA.h }}
                aria-pressed={elegido === id}
                aria-label={`${nombre}, nivel ${mejoras[id]} de ${max}`}
                onClick={() => alElegir(id)}
                onDoubleClick={() => motor.comprar(id)}
              >
                <span>
                  {recurso ? <IconoRecurso r={recurso} /> : ARBOL[id].clase === 'python' || id === 'lidar' ? <Codigo enLinea>{muestra}</Codigo> : <b>{nombre}</b>}
                  {max > 1 && <small>{mejoras[id]} de {max}</small>}
                </span>
                {mejoras[id] < max && <Coste coste={ARBOL[id].coste(mejoras[id])} tengo={abierto(estado, ARBOL[id].padre) ? inventario : undefined} />}
              </button>
            )
          })}
        </div>
      </div>

      <aside className="detalle" aria-live="polite">
        {nodo && elegido ? (
          <>
            <div>
              <h2>{nodo.nombre}{nodo.max > 1 && <small> nivel {nivel} de {nodo.max}</small>}</h2>
              <p>{nodo.efecto}</p>
            </div>
            <button className="btn sec" onClick={() => alLeer(elegido)}>Documentación</button>
            {nivel < nodo.max ? (
              <button className="btn" disabled={!alcanza(estado, elegido)} onClick={() => motor.comprar(elegido)}>
                {!abierto(estado, nodo.padre) ? `Antes: ${ARBOL[nodo.padre!].nombre}` : <>{nivel ? 'Mejorar' : 'Desbloquear'} <Coste coste={nodo.coste(nivel)} tengo={inventario} /></>}
              </button>
            ) : (
              <span className="hecho">{nodo.max > 1 ? 'Nivel máximo' : 'Desbloqueado'}</span>
            )}
          </>
        ) : (
          <p>Elige un nodo para ver qué añade. Los de marco amarillo los puedes pagar ya.</p>
        )}
      </aside>
    </div>
  )
}
