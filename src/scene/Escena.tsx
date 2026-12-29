import { OrbitControls, PerformanceMonitor, PerspectiveCamera } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { Suspense, useEffect, useMemo, useRef, useState } from 'react'
import { MathUtils, ACESFilmicToneMapping, Vector3, type PerspectiveCamera as Camara, type Sprite } from 'three'
import { useAlmacen } from '../almacen.ts'
import type { Acabado } from '../partida.ts'
import type { Motor } from '../python/motor.ts'
import type { Paso } from '../python/worker.ts'
import { RECURSOS } from '../sim/arbol.ts'
import { Cultivos } from './Cultivos.tsx'
import { Entorno } from './Entorno.tsx'
import { Robot } from './Robot.tsx'
import { texturaTexto } from './Rotulo.tsx'
import { Terreno } from './Terreno.tsx'

const FOV = 27

/** Encuadra el terreno entero. Al ampliarlo se aleja sin perder el ángulo que se haya elegido. */
function Encuadre({ tamano }: { tamano: number }) {
  const camara = useThree((s) => s.camera) as Camara
  const { width, height } = useThree((s) => s.size)
  const puesta = useRef<Camara | null>(null)
  useEffect(() => {
    const px = Math.min((width * 0.7) / (tamano * 1.3 + 1.6), (height * 0.76) / (tamano * 1.06 + 1.9))
    const d = height / (2 * Math.tan(MathUtils.degToRad(FOV / 2)) * px)
    if (puesta.current === camara) camara.position.setLength(d)
    else camara.position.copy(new Vector3().setFromSphericalCoords(d, 0.86, -0.42))
    puesta.current = camara
  }, [camara, width, height, tamano])
  return null
}

const CARTELES = 6

/** Lo que ha dado cada cosecha, flotando un momento sobre la celda. */
function Cosechas({ motor }: { motor: Motor }) {
  const refs = useRef<(Sprite | null)[]>([])
  const s = useRef({ paso: null as Paso | null, antes: motor.vista.estado.inventario, turno: 0, vida: new Float32Array(CARTELES) })
  useFrame((_, dt) => {
    const { paso, estado } = motor.vista
    const a = s.current
    if (paso !== a.paso) {
      a.paso = paso
      if (paso?.nombre === 'recolectar') {
        const mas = RECURSOS.reduce((n, r) => n + Math.max(0, estado.inventario[r] - a.antes[r]), 0)
        const k = a.turno++ % CARTELES
        const c = (estado.tamano - 1) / 2
        refs.current[k]!.material.map = texturaTexto({ texto: mas ? `+${mas}` : '0', color: mas ? '#ffffff' : '#ffb4a6', fuente: '700 $ Iosevka', ancho: 2, borde: '#171c20' })
        refs.current[k]!.position.set(estado.x - c, 0.95, c - estado.y)
        a.vida[k] = 1
      }
      a.antes = estado.inventario
    }
    refs.current.forEach((r, k) => {
      a.vida[k] = Math.max(0, a.vida[k] - dt * 1.4)
      r!.visible = a.vida[k] > 0
      r!.position.y += dt * 0.55
      r!.material.opacity = Math.min(1, a.vida[k] * 2.5)
    })
  })
  return Array.from({ length: CARTELES }, (_, k) => (
    <sprite key={k} ref={(r) => void (refs.current[k] = r)} scale={[0.9, 0.45, 1]} visible={false}>
      <spriteMaterial transparent depthTest={false} toneMapped={false} />
    </sprite>
  ))
}

export function Escena({ motor, acabado, visible }: { motor: Motor; acabado: Acabado; visible: boolean }) {
  const tamano = useAlmacen(motor, (v) => v.estado.tamano)
  const semilla = useAlmacen(motor, (v) => v.estado.semilla)
  const gl = useMemo(() => ({ toneMapping: ACESFilmicToneMapping, toneMappingExposure: 0.95 }), [])
  const [flojo, setFlojo] = useState(false) // si el equipo no llega, menos resolución
  return (
    <Canvas shadows dpr={flojo ? 1 : [1, 2]} className="escena" gl={gl} frameloop={visible ? 'always' : 'demand'} aria-label="Terreno en tres dimensiones. Arrastra para girar y usa la rueda para acercar.">
      <PerformanceMonitor onDecline={() => setFlojo(true)} />
      <PerspectiveCamera makeDefault fov={FOV} near={0.5} far={400} />
      <OrbitControls makeDefault enablePan={false} minDistance={5} maxDistance={60} minPolarAngle={0.15} maxPolarAngle={1.42} />
      <Encuadre tamano={tamano} />
      <Entorno lado={tamano} />
      <Terreno tamano={tamano} semilla={semilla} />
      <Cultivos motor={motor} tamano={tamano} />
      <Suspense fallback={null}>
        <Robot motor={motor} acabado={acabado} />
      </Suspense>
      <Cosechas motor={motor} />
    </Canvas>
  )
}
