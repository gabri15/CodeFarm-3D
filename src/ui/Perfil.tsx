import { useAlmacen } from '../almacen.ts'
import { HITOS, type Hito } from '../hitos.ts'
import { ACABADOS, type Acabado, type PartidaGuardada } from '../partida.ts'

export function Perfil({ partida, alReiniciar }: { partida: PartidaGuardada; alReiniciar: () => void }) {
  const p = useAlmacen(partida, (v) => v)
  const n = p.hitos.length
  return (
    <div className="doc perfil">
      <h1>Hitos <small>{n} de {Object.keys(HITOS).length}</small></h1>
      <ul className="hitos">
        {(Object.keys(HITOS) as Hito[]).map((h) => (
          <li key={h} className={p.hitos.includes(h) ? 'hecho' : ''}>
            <b>{HITOS[h].titulo}</b>
            <span>{HITOS[h].como}</span>
          </li>
        ))}
      </ul>
      <h2>Acabado del robot</h2>
      <div className="acabados">
        {(Object.keys(ACABADOS) as Acabado[]).map((a) => {
          const { nombre, hitos } = ACABADOS[a]
          return (
            <button key={a} className="btn sec" disabled={n < hitos} aria-pressed={p.acabado === a} onClick={() => partida.cambiar({ acabado: a })}>
              {nombre}{n < hitos && <small>{hitos} hitos</small>}
            </button>
          )
        })}
      </div>
      <h2>Aspecto</h2>
      <div className="acabados">
        <button className="btn sec" aria-pressed={!p.oscuro} onClick={() => partida.cambiar({ oscuro: false })}>Ventanas claras</button>
        <button className="btn sec" aria-pressed={p.oscuro} onClick={() => partida.cambiar({ oscuro: true })}>Ventanas oscuras</button>
      </div>
      <h2>Partida</h2>
      <p>Se guarda en este navegador. {p.recogido.toLocaleString('es')} unidades recolectadas.</p>
      <button className="btn sec" onClick={alReiniciar}>Empezar de cero</button>
    </div>
  )
}
