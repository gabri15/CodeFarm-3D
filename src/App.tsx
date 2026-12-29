import { useCallback, useEffect, useRef, useState } from 'react'
import { useAlmacen } from './almacen.ts'
import { HITOS, type Hito } from './hitos.ts'
import { marcoInicial, PartidaGuardada } from './partida.ts'
import { Motor } from './python/motor.ts'
import { Escena } from './scene/Escena.tsx'
import { IDS, NOMBRE_RECURSO, RECURSOS, type Mejora } from './sim/arbol.ts'
import { abierto, CULTIVOS, esFertil } from './sim/granja.ts'
import { alcanza, Arbol } from './ui/Arbol.tsx'
import { Documentacion } from './ui/Documentacion.tsx'
import { Editor } from './ui/Editor.tsx'
import { Icono, IconoRecurso } from './ui/iconos.tsx'
import { Perfil } from './ui/Perfil.tsx'
import { EnLinea } from './ui/Texto.tsx'
import { Ventana } from './ui/Ventana.tsx'

const partida = new PartidaGuardada()
const motor = new Motor(partida.vista.estado)
let reiniciando = false // para que el guardado al salir no pise la partida nueva

const corto = (n: number) => (n < 10_000 ? n.toLocaleString('es') : n < 1e6 ? `${(n / 1000).toLocaleString('es', { maximumSignificantDigits: 3 })}k` : `${(n / 1e6).toLocaleString('es', { maximumSignificantDigits: 3 })}M`)

function Existencias() {
  const inventario = useAlmacen(motor, (v) => v.estado.inventario)
  const mejoras = useAlmacen(motor, (v) => v.estado.mejoras)
  return (
    <ul className="existencias">
      {RECURSOS.filter((r) => {
        const { requiere } = Object.values(CULTIVOS).find((c) => c.recurso === r)!
        return !requiere || mejoras[requiere]
      }).map((r) => (
        <li key={r} title={NOMBRE_RECURSO[r]}><IconoRecurso r={r} /><b>{corto(inventario[r])}</b></li>
      ))}
    </ul>
  )
}

function Salida() {
  const salida = useAlmacen(motor, (v) => v.salida)
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    ref.current?.scrollTo(0, ref.current.scrollHeight)
  }, [salida])
  return (
    <div ref={ref} className="salida" role="log">
      {salida.length ? salida.map((l) => <pre key={l.id}>{l.texto}</pre>) : <p>Aquí aparece lo que escribas con print().</p>}
    </div>
  )
}

function Fallo({ archivo }: { archivo: string }) {
  const fallo = useAlmacen(motor, (v) => (v.fallo?.archivo === archivo ? v.fallo : null))
  if (!fallo) return null
  return (
    <div className="fallo" role="alert">
      <p><b>Línea {fallo.linea}.</b> <EnLinea>{fallo.explicacion}</EnLinea></p>
      {fallo.original && <code>{fallo.original}</code>}
    </div>
  )
}

/** Reglas de los hitos. Se comprueban en cada acción, en cada compra y al terminar un programa. */
function vigilarHitos(ganar: (h: Hito) => void) {
  let inicio = 0
  let trigo = { ...motor.vista.estado.inventario }
  let recogido = partida.vista.recogido
  let huboFallo = false
  motor.alActuar = (paso, e) => {
    if (!inicio) inicio = e.tick - paso.ciclos
    if (e.tick - inicio >= 200) ganar('desatendido')
    if (paso.nombre === 'recolectar' && paso.valor) {
      const mas = Object.fromEntries(RECURSOS.map((r) => [r, Math.max(0, e.inventario[r] - trigo[r])]))
      recogido += mas.trigo + mas.fruta + mas.maiz + mas.azafran
      if (recogido >= 1000) ganar('mil')
      if (mas.fruta && esFertil(e.semilla, e.x, e.y)) ganar('fertil')
      if (mas.maiz && mas.maiz === 5 * e.mejoras.maiz) ganar('bloque')
      if (mas.azafran) ganar('flor')
    }
    if (e.tamano >= 5 && e.celdas.every(Boolean)) ganar('campo')
    trigo = e.inventario
  }
  motor.alTerminar = (fallo) => {
    inicio = 0
    if (fallo && !fallo.detenido) {
      huboFallo = true
      // El error se ve aunque su ventana estuviera tapada o plegada.
      const id = `py:${fallo.archivo}`
      partida.abrir(id, { ...partida.marco(id), plegada: false })
    } else if (!fallo) {
      ganar('ejecuta')
      const { archivos } = partida.vista
      if (Object.keys(archivos).some((a) => new RegExp(`^\\s*(from|import)\\s+${a}\\b`, 'm').test(archivos[motor.vista.principal]))) ganar('modular')
      if (huboFallo) ganar('depurado')
      huboFallo = false
    }
  }
  return () => recogido
}

export function App() {
  const { archivos, abiertas, oscuro, acabado } = useAlmacen(partida, (v) => v)
  const fase = useAlmacen(motor, (v) => v.fase)
  const averia = useAlmacen(motor, (v) => v.averia)
  const quieto = useAlmacen(motor, (v) => v.quieto)
  const principal = useAlmacen(motor, (v) => v.principal)
  useAlmacen(motor, (v) => v.estado.mejoras) // para que aparezca lo que se desbloquea
  const hayCompra = useAlmacen(motor, (v) => IDS.some((id) => alcanza(v.estado, id)))
  const [arbol, setArbol] = useState(false)
  const [elegido, setElegido] = useState<Mejora | null>(null)
  const [avisos, setAvisos] = useState<Hito[]>([]) // de uno en uno: a veces se ganan dos a la vez
  const aviso = avisos[0]
  const ocupado = fase === 'corriendo' || fase === 'pausado'

  // Guardado, hitos y lo que ocurre al desbloquear algo.
  useEffect(() => {
    const ganar = (h: Hito) => {
      if (partida.vista.hitos.includes(h)) return
      partida.cambiar({ hitos: [...partida.vista.hitos, h] })
      setAvisos((a) => [...a, h])
    }
    const recogido = vigilarHitos(ganar)
    const guardar = () => {
      if (reiniciando) return
      partida.cambiar({ estado: motor.vista.estado, recogido: recogido() })
      partida.guardar()
    }
    let antes = motor.vista.estado.mejoras
    const baja = motor.suscribir(() => {
      const { mejoras: ahora, tamano } = motor.vista.estado
      if (ahora === antes) return
      const nueva = IDS.find((id) => ahora[id] === 1 && antes[id] === 0)
      antes = ahora
      if (nueva) partida.irA(nueva) // al volver del árbol, su documentación está abierta
      if (nueva === 'consola') partida.abrir('salida')
      if (nueva === 'python') ganar('completo')
      if (tamano === 10) ganar('maximo')
    })
    const cada = setInterval(guardar, 4000)
    addEventListener('pagehide', guardar)
    return () => {
      baja()
      clearInterval(cada)
      removeEventListener('pagehide', guardar)
    }
  }, [])
  useEffect(() => {
    if (!avisos.length) return
    const t = setTimeout(() => setAvisos((a) => a.slice(1)), 4000)
    return () => clearTimeout(t)
  }, [avisos])
  useEffect(() => {
    const tecla = (e: KeyboardEvent) => e.key === 'Escape' && setArbol(false)
    addEventListener('keydown', tecla)
    return () => removeEventListener('keydown', tecla)
  }, [])
  useEffect(() => void (document.documentElement.dataset.tema = oscuro ? 'oscuro' : 'claro'), [oscuro])

  const verArbol = useCallback((id?: Mejora) => {
    if (id) setElegido(id)
    setArbol(true)
  }, [])
  const cerrar = (id: string) => partida.cambiar({ abiertas: partida.vista.abiertas.filter((a) => a !== id) })
  const alternar = (id: string) => (abiertas.includes(id) ? cerrar(id) : partida.abrir(id))

  const crearArchivo = () => {
    let n = 1
    while (`f${n}` in archivos) n++
    const k = Object.keys(archivos).length % 7
    partida.cambiar({ archivos: { ...archivos, [`f${n}`]: '' } })
    partida.abrir(`py:f${n}`, { ...marcoInicial('py'), x: Math.min(368 + k * 34, innerWidth - 350), y: 96 + k * 40, alto: 210 })
  }
  const borrarArchivo = (nombre: string) => {
    if (archivos[nombre].trim() && !confirm(`¿Borrar ${nombre}.py? No se puede deshacer.`)) return
    const { [nombre]: _, ...resto } = archivos
    partida.cambiar({ archivos: resto, abiertas: abiertas.filter((a) => a !== `py:${nombre}`) })
  }
  const renombrar = (viejo: string, campo: HTMLInputElement) => {
    const nuevo = campo.value.trim()
    if (nuevo === viejo) return
    if (!/^[a-zA-Z_]\w*$/.test(nuevo) || nuevo in archivos) {
      campo.value = viejo // Python tiene que poder importarlo, y sin repetir nombre.
      return
    }
    const cambia = (id?: string) => (id === `py:${viejo}` ? `py:${nuevo}` : id)
    partida.cambiar({
      archivos: Object.fromEntries(Object.entries(archivos).map(([k, v]) => [k === viejo ? nuevo : k, v])),
      ventanas: Object.fromEntries(Object.entries({ ...partida.vista.ventanas, [`py:${viejo}`]: partida.marco(`py:${viejo}`) }).map(([k, m]) => [cambia(k), { ...m, en: cambia(m.en) }])),
      abiertas: abiertas.map((a) => cambia(a)!),
    })
  }
  const reiniciar = () => {
    if (!confirm('¿Empezar de cero? Se pierden la granja, los desbloqueos y los archivos.')) return
    reiniciando = true
    partida.empezarDeCero()
    location.reload()
  }

  const nombres = Object.keys(archivos)
  return (
    <>
      <Escena motor={motor} acabado={acabado} visible={!arbol} />

      {!arbol &&
        nombres.map((nombre) => {
          const suya = ocupado && principal === nombre
          return (
            abiertas.includes(`py:${nombre}`) && (
              <Ventana
                key={nombre}
                id={`py:${nombre}`}
                partida={partida}
                nombre={`${nombre}.py`}
                activa={suya}
                alCerrar={ocupado || nombres.length === 1 ? undefined : () => borrarArchivo(nombre)}
                mandos={
                  suya ? (
                    <>
                      <button className="parar" title="Detener" aria-label="Detener" onClick={() => motor.detener()}>{Icono.alto}</button>
                      {fase === 'corriendo' ? (
                        <button title="Pausar" aria-label="Pausar" onClick={() => motor.pausar()}>{Icono.pausa}</button>
                      ) : (
                        <>
                          <button className="correr" title="Seguir" aria-label="Seguir" onClick={() => motor.seguir()}>{Icono.play}</button>
                          <button title="Siguiente acción" aria-label="Siguiente acción" onClick={() => motor.paso()}>{Icono.paso}</button>
                        </>
                      )}
                    </>
                  ) : (
                    <>
                      <button className="correr" title="Ejecutar" aria-label="Ejecutar" disabled={fase !== 'listo'} onClick={() => motor.ejecutar(archivos, nombre)}>{Icono.play}</button>
                      <button title="Ejecutar paso a paso" aria-label="Ejecutar paso a paso" disabled={fase !== 'listo'} onClick={() => motor.ejecutar(archivos, nombre, true)}>{Icono.paso}</button>
                    </>
                  )
                }
                titulo={
                  <input
                    defaultValue={nombre}
                    size={nombre.length}
                    readOnly={ocupado}
                    aria-label="Nombre del archivo"
                    spellCheck={false}
                    onBlur={(e) => renombrar(nombre, e.currentTarget)}
                    onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
                  />
                }
              >
                <div className="taller">
                  <div className="lienzo">
                    <Editor motor={motor} archivo={nombre} codigo={archivos[nombre]} bloqueado={ocupado} alCambiar={(codigo) => partida.cambiar({ archivos: { ...partida.vista.archivos, [nombre]: codigo } })} />
                  </div>
                  <Fallo archivo={nombre} />
                </div>
              </Ventana>
            )
          )
        })}

      {!arbol && abiertas.includes('doc') && (
        <Ventana
          id="doc"
          partida={partida}
          nombre="Documentación"
          titulo="Documentación"
          alCerrar={() => cerrar('doc')}
          mandos={<button title="Atrás" aria-label="Atrás" onClick={() => partida.cambiar({ paginas: partida.vista.paginas.length > 1 ? partida.vista.paginas.slice(0, -1) : ['indice'] })}>{Icono.atras}</button>}
        >
          <Documentacion partida={partida} motor={motor} alArbol={verArbol} />
        </Ventana>
      )}
      {!arbol && abiertas.includes('salida') && (
        <Ventana id="salida" partida={partida} nombre="Salida" titulo="Salida" alCerrar={() => cerrar('salida')}><Salida /></Ventana>
      )}
      {!arbol && abiertas.includes('perfil') && (
        <Ventana id="perfil" partida={partida} nombre="Perfil" titulo="Perfil" alCerrar={() => cerrar('perfil')}><Perfil partida={partida} alReiniciar={reiniciar} /></Ventana>
      )}

      {arbol && (
        <Arbol
          motor={motor}
          elegido={elegido}
          alElegir={setElegido}
          alLeer={(id) => {
            partida.irA(id)
            setArbol(false)
          }}
        />
      )}

      <Existencias />
      <nav className="barra">
        {!arbol && (
          <>
            <button disabled={ocupado} onClick={crearArchivo}>Archivo nuevo</button>
            {abierto(motor.vista.estado, 'consola') && <button aria-pressed={abiertas.includes('salida')} onClick={() => alternar('salida')}>Salida</button>}
            <button aria-pressed={abiertas.includes('perfil')} onClick={() => alternar('perfil')}>Perfil</button>
            <button
              aria-pressed={abiertas.includes('doc')}
              onClick={() => {
                if (!abiertas.includes('doc')) partida.cambiar({ paginas: [...partida.vista.paginas, 'indice'] })
                alternar('doc')
              }}
            >
              Documentación
            </button>
          </>
        )}
        <button className={!arbol && hayCompra ? 'puede' : ''} onClick={() => setArbol(!arbol)}>{arbol ? 'Volver al terreno' : 'Desbloqueos'}</button>
      </nav>

      {fase === 'cargando' && <p className="estado" role="status">Cargando Python…</p>}
      {quieto && <p className="estado" role="status">El programa sigue en marcha, pero no hace nada. Suele ser un bucle que nunca cambia. Puedes detenerlo con ■.</p>}
      {fase === 'averia' && <p className="estado averia" role="alert">Python no ha podido arrancar. Recarga la página. <small>{averia}</small></p>}
      {aviso && (
        <div key={aviso} className="hito" role="status">
          <b>{HITOS[aviso].titulo}</b>
          <span>{HITOS[aviso].como}</span>
        </div>
      )}
    </>
  )
}
