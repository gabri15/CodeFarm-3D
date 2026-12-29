import { useCallback, useEffect, useRef } from 'react'
import { useAlmacen } from '../almacen.ts'
import type { PartidaGuardada } from '../partida.ts'
import type { Motor } from '../python/motor.ts'
import { ARBOL, IDS, type Mejora, type Nodo } from '../sim/arbol.ts'
import { abierto, COMANDOS } from '../sim/granja.ts'
import { Coste } from './Arbol.tsx'
import { Codigo, Markdown } from './Texto.tsx'

const PAGINAS = Object.fromEntries(
  Object.entries(import.meta.glob<string>('../docs/*.md', { query: '?raw', import: 'default', eager: true })).map(([ruta, texto]) => [ruta.match(/(\w+)\.md$/)![1], texto]),
)
const CLASES: [Nodo['clase'], string][] = [['python', 'Python'], ['cultivo', 'Cultivos'], ['granja', 'Granja']]

export function Documentacion({ partida, motor, alArbol }: { partida: PartidaGuardada; motor: Motor; alArbol: (id?: Mejora) => void }) {
  const pagina = useAlmacen(partida, (v) => v.paginas.at(-1) ?? 'indice')
  const mejoras = useAlmacen(motor, (v) => v.estado.mejoras)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.parentElement?.scrollTo({ top: 0 })
  }, [pagina])
  const alIr = useCallback((p: string) => (p === 'arbol' ? alArbol() : partida.irA(p)), [partida, alArbol])
  const nodo = pagina in ARBOL ? ARBOL[pagina as Mejora] : null

  return (
    <div ref={ref} className="doc">
      {pagina === 'indice' ? (
        <>
          <h1>Documentación</h1>
          <ul className="indice">
            <li><button className="enlace" onClick={() => alIr('inicio')}>Primer programa</button></li>
            <li><button className="enlace" onClick={() => alIr('referencia')}>Referencia de funciones</button></li>
          </ul>
          {CLASES.map(([clase, titulo]) => (
            <section key={clase}>
              <h2>{titulo}</h2>
              <ul className="indice">
                {IDS.filter((id) => ARBOL[id].clase === clase).map((id) => (
                  <li key={id} className={mejoras[id] ? '' : 'bloqueada'}><button className="enlace" onClick={() => alIr(id)}>{ARBOL[id].nombre}</button></li>
                ))}
              </ul>
            </section>
          ))}
        </>
      ) : pagina === 'referencia' ? (
        <>
          <h1>Referencia de funciones</h1>
          <p>Las acciones consumen ciclos. Los sensores, no.</p>
          <dl className="referencia">
            {Object.values(COMANDOS).map((c) => (
              <div key={c.firma} className={abierto(motor.vista.estado, c.requiere) ? '' : 'bloqueada'}>
                <dt><Codigo enLinea>{c.firma}</Codigo><span>{c.ciclos === '0' ? 'sensor' : `${c.ciclos} ${c.ciclos === '1' ? 'ciclo' : 'ciclos'}`}</span></dt>
                <dd>{c.ayuda}</dd>
              </div>
            ))}
          </dl>
        </>
      ) : (
        <>
          {nodo && !mejoras[pagina as Mejora] && (
            <p className="candado">
              <span>Sin desbloquear</span> <Coste coste={nodo.coste(0)} />
              <button className="enlace" onClick={() => alArbol(pagina as Mejora)}>Ver en el árbol</button>
            </p>
          )}
          <Markdown alIr={alIr}>{PAGINAS[pagina] ?? '# Página no encontrada'}</Markdown>
        </>
      )}
    </div>
  )
}
