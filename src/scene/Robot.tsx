import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { AdditiveBlending, Color, MathUtils, MeshStandardMaterial, RingGeometry, Shape, ShapeGeometry, type Group, type Mesh, type MeshBasicMaterial } from 'three'
import type { Motor } from '../python/motor.ts'
import type { Paso } from '../python/worker.ts'
import { ACABADOS, type Acabado } from '../partida.ts'
import { pisada, RASTRO, usePieza } from './util.ts'

// Medidas en las unidades del modelo del cuerpo (1,9 de largo); ESCALA lo lleva a celdas.
const ESCALA = 0.52
const MUSLO = 0.66
const TIBIA = 0.66
const EN_PIE = 1.02
const CADERA_Y = 0.16
const PATAS = [
  { x: 0.64, z: 0.43, fase: 0 },
  { x: 0.64, z: -0.43, fase: 0.5 },
  { x: -0.63, z: 0.43, fase: 0.5 },
  { x: -0.63, z: -0.43, fase: 0 },
]
const GIRO: Record<string, number> = { este: 0, oeste: Math.PI, norte: Math.PI / 2, sur: -Math.PI / 2 }

/** Tiñe las partes claras y respeta las negras. */
function pintar(base: MeshStandardMaterial, acabado: Acabado) {
  const m = base.clone()
  m.metalness = 0.7
  m.roughness = 0.62
  m.envMapIntensity = 0.9
  if (acabado === 'serie') return m
  m.onBeforeCompile = (s) => {
    s.uniforms.uTinte = { value: new Color(ACABADOS[acabado].color) }
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uTinte;').replace(
      '#include <map_fragment>',
      `#include <map_fragment>
       float claro = dot(diffuseColor.rgb, vec3(0.333));
       diffuseColor.rgb = mix(diffuseColor.rgb, uTinte * smoothstep(0.0, 0.42, claro), smoothstep(0.05, 0.16, claro));`,
    )
  }
  m.metalness = 0.25
  return m
}

const marco = (() => {
  const cuadro = (r: number, e: number) => {
    const s = new Shape()
    s.moveTo(-r + e, -r)
    s.lineTo(r - e, -r).quadraticCurveTo(r, -r, r, -r + e)
    s.lineTo(r, r - e).quadraticCurveTo(r, r, r - e, r)
    s.lineTo(-r + e, r).quadraticCurveTo(-r, r, -r, r - e)
    s.lineTo(-r, -r + e).quadraticCurveTo(-r, -r, -r + e, -r)
    return s
  }
  const s = cuadro(0.5, 0.06)
  s.holes.push(cuadro(0.465, 0.04))
  return new ShapeGeometry(s, 4).rotateX(-Math.PI / 2)
})()
const anillo = new RingGeometry(0.965, 1, 72).rotateX(-Math.PI / 2)

export function Robot({ motor, acabado }: { motor: Motor; acabado: Acabado }) {
  const cuerpo = usePieza('cuerpo')
  const muslo = usePieza('muslo')
  const tibia = usePieza('tibia')
  const mat = useMemo(() => ({ cuerpo: pintar(cuerpo.material, acabado), muslo: pintar(muslo.material, acabado), tibia: pintar(tibia.material, acabado) }), [cuerpo, muslo, tibia, acabado])

  const raiz = useRef<Group>(null)
  const torso = useRef<Group>(null)
  const muslos = useRef<(Group | null)[]>([])
  const tibias = useRef<(Group | null)[]>([])
  const aro = useRef<Mesh>(null)
  const barrido = useRef<Mesh>(null)
  const est = useRef({ paso: null as Paso | null, x0: 0, z0: 0, x1: 0, z1: 0, inicio: -1e9, ms: 1, tipo: '', x: NaN, z: 0, giro: 0, meta: 0, marcha: 0, zancada: 0 })

  // Todo se lee del motor en cada fotograma: React no interviene y no hay tirones.
  useFrame(({ clock }, dt) => {
    const s = est.current
    const { paso, estado } = motor.vista
    const c = (estado.tamano - 1) / 2
    const x = estado.x - c
    const z = c - estado.y
    const ahora = performance.now()
    if (Number.isNaN(s.x)) Object.assign(s, { x, z, x0: x, z0: z, x1: x, z1: z })
    if (paso && paso !== s.paso) {
      const lejos = Math.hypot(x - s.x, z - s.z) > 1.7
      // Al cruzar un borde entra por el lado contrario, sin atravesar el terreno.
      const [x0, z0] = lejos ? [x, z] : [s.x, s.z]
      Object.assign(s, { paso, x0, z0, x1: x, z1: z, inicio: ahora, ms: paso.ms, tipo: paso.nombre })
      if (lejos) Object.assign(s, { x, z })
      if (paso.nombre === 'mover') s.meta = GIRO[paso.arg as string] ?? s.meta
    } else if (!paso && (x !== s.x1 || z !== s.z1)) Object.assign(s, { x0: x, z0: z, x1: x, z1: z, x, z, tipo: '' }) // ha crecido el terreno

    const t = Math.min(1, (ahora - s.inicio) / s.ms)
    const nx = MathUtils.lerp(s.x0, s.x1, t)
    const nz = MathUtils.lerp(s.z0, s.z1, t)
    const avance = Math.hypot(nx - s.x, nz - s.z)
    s.x = nx
    s.z = nz
    s.marcha += avance * 1.05
    s.zancada = MathUtils.damp(s.zancada, avance / Math.max(dt, 0.001) > 0.2 ? 1 : 0, 14, dt)
    s.giro += (MathUtils.euclideanModulo(s.meta - s.giro + Math.PI, Math.PI * 2) - Math.PI) * (1 - Math.exp(-dt * Math.max(11, 3000 / s.ms)))
    raiz.current!.position.set(s.x, 0.01, s.z)
    raiz.current!.rotation.y = s.giro

    // Rastro para que el cultivo se aparte: el sitio actual y los que va dejando atrás.
    const { sitio, fuerza } = { sitio: pisada.sitio.value, fuerza: pisada.fuerza.value }
    if (Math.hypot(sitio[1].x - s.x, sitio[1].y - s.z) > 0.32) {
      for (let k = RASTRO - 1; k > 1; k--) {
        sitio[k].copy(sitio[k - 1])
        fuerza[k] = fuerza[k - 1]
      }
      sitio[1].copy(sitio[0])
      fuerza[1] = 1
    }
    sitio[0].set(s.x, s.z, Math.cos(s.giro), -Math.sin(s.giro))
    fuerza[0] = 1
    for (let k = 1; k < RASTRO; k++) fuerza[k] *= Math.exp(-dt * 1.7)

    // Al trabajar agacha el morro; parado, respira un poco.
    const baja = s.tipo === 'recolectar' || s.tipo === 'sembrar' ? Math.sin(Math.PI * t) : 0
    const h = EN_PIE - 0.1 * baja + Math.sin(s.marcha * Math.PI * 4) * 0.02 * s.zancada + Math.sin(clock.elapsedTime * 1.8) * 0.006
    const cabeceo = -0.17 * baja
    torso.current!.position.y = h - CADERA_Y
    torso.current!.rotation.z = cabeceo
    PATAS.forEach((q, k) => {
      const f = MathUtils.euclideanModulo(s.marcha + q.fase, 1)
      // Media vuelta apoyada y hacia atrás; la otra media, en el aire y hacia delante.
      const px = (f < 0.5 ? 0.24 - f * 0.96 : -0.24 + (f - 0.5) * 0.96) * s.zancada
      const py = (f < 0.5 ? 0 : Math.sin((f - 0.5) * 2 * Math.PI) * 0.22) * s.zancada
      const cadera = h + Math.sin(cabeceo) * q.x
      const alto = cadera - py
      const d = Math.min(MUSLO + TIBIA - 0.002, Math.hypot(px, alto))
      const abre = Math.acos((MUSLO ** 2 + d * d - TIBIA ** 2) / (2 * MUSLO * d))
      const rodilla = Math.PI - Math.acos((MUSLO ** 2 + TIBIA ** 2 - d * d) / (2 * MUSLO * TIBIA))
      muslos.current[k]!.position.y = cadera
      muslos.current[k]!.rotation.z = Math.atan2(px, alto) - abre
      tibias.current[k]!.rotation.z = rodilla
    })
    aro.current!.position.set(MathUtils.damp(aro.current!.position.x, x, 24, dt), 0.022, MathUtils.damp(aro.current!.position.z, z, 24, dt))

    const b = barrido.current!
    b.visible = s.tipo === 'escanear' && t < 1
    b.position.set(s.x, 0.4, s.z)
    b.scale.setScalar(0.2 + t * 3.4)
    ;(b.material as MeshBasicMaterial).opacity = (1 - t) * 0.9
  })

  return (
    <>
      <mesh ref={aro} geometry={marco}><meshBasicMaterial color="#ffffff" toneMapped={false} /></mesh>
      <mesh ref={barrido} geometry={anillo} visible={false}><meshBasicMaterial color="#2f6bff" transparent blending={AdditiveBlending} depthWrite={false} toneMapped={false} /></mesh>
      <group ref={raiz} scale={ESCALA}>
        <group ref={torso}>
          <mesh geometry={cuerpo.geometry} material={mat.cuerpo} castShadow receiveShadow />
        </group>
        {PATAS.map((q, k) => (
          <group key={k} ref={(g) => void (muslos.current[k] = g)} position={[q.x, EN_PIE, q.z]}>
            {/* El pivote del muslo es el centro del motor; el de la tibia, la rodilla. */}
            <group scale={[0.87, 0.87, 0.87 * Math.sign(q.z)]}>
              <mesh geometry={muslo.geometry} material={mat.muslo} position={[0.028, -0.345, 0]} castShadow receiveShadow />
            </group>
            <group ref={(g) => void (tibias.current[k] = g)} position-y={-MUSLO}>
              <group scale={[0.755, 0.755, 0.755 * Math.sign(q.z)]}>
                <mesh geometry={tibia.geometry} material={mat.tibia} position={[0, -0.4, 0]} castShadow receiveShadow />
              </group>
            </group>
          </group>
        ))}
      </group>
    </>
  )
}
