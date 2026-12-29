import { useFrame } from '@react-three/fiber'
import { useMemo, useRef } from 'react'
import { BufferGeometry, Color, CylinderGeometry, Float32BufferAttribute, MathUtils, Object3D, SphereGeometry, type InstancedMesh } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import type { Motor } from '../python/motor.ts'
import { fase, ventana, type Cultivo, type Fase } from '../sim/granja.ts'
import { azar, materialPlanta } from './util.ts'

interface Sitio {
  x: number
  y: number
  z: number
  giro: number
  inclina: number
  escala: number
}

/** Una parte repetida de un cultivo: tallos, hojas, frutos… Todo va en una sola llamada de dibujo. */
interface Capa {
  cultivo: Cultivo
  porCelda: number
  geometria: BufferGeometry
  piel: ReturnType<typeof materialPlanta>
  sitio: (k: number, semilla: number) => Sitio
  /** Tamaño según lo crecido (0 a 1) y la fase. */
  escala: (crecido: number, f: Fase) => number
  /** Color según lo crecido y la fase. */
  tono: (crecido: number, f: Fase) => Color
}

const tinte = (hex: string) => new Color(hex)
const mezcla = new Color()
const entre = (a: Color, b: Color, t: number) => mezcla.lerpColors(a, b, t)
const blanco = tinte('#ffffff')
const seco = tinte('#7d6a55')

/** Hoja plana, doblada hacia fuera y con punta. */
function hoja(largo: number, ancho: number, caida: number, tramos = 4) {
  const v: number[] = []
  const idx: number[] = []
  for (let i = 0; i <= tramos; i++) {
    const t = i / tramos
    const a = (ancho / 2) * Math.sin(Math.PI * Math.min(0.96, 0.18 + t * 0.82)) * (t === 1 ? 0.05 : 1)
    const y = largo * (t - caida * t * t)
    const z = largo * caida * 1.5 * t * t
    v.push(-a, y, z, a, y, z)
    if (i < tramos) {
      const b = i * 2
      idx.push(b, b + 1, b + 2, b + 1, b + 3, b + 2)
    }
  }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(v, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}
const sinUv = (g: BufferGeometry) => {
  g.deleteAttribute('uv')
  return g
}
const junta = (...g: BufferGeometry[]) => mergeGeometries(g.map(sinUv))
const planta = materialPlanta

const esparcido = (dispersion: number, inclina: number) => (k: number, s: number): Sitio => ({
  x: (azar(s + k * 3.1) - 0.5) * dispersion,
  y: 0,
  z: (azar(s + k * 7.7 + 11) - 0.5) * dispersion,
  giro: azar(s + k * 1.3 + 5) * 6.28,
  inclina: (azar(s + k * 2.9 + 23) - 0.5) * inclina,
  escala: 0.8 + azar(s + k * 5.3 + 31) * 0.4,
})

/** Cuatro plantas en las esquinas: por el centro de la celda pasa el robot. */
const esquinas = (k: number, s: number): Sitio => {
  const [x, z] = [[-0.34, -0.34], [0.34, -0.34], [-0.34, 0.34], [0.34, 0.34]][k % 4]
  return { x: x + (azar(s + k) - 0.5) * 0.07, y: 0, z: z + (azar(s + k + 4) - 0.5) * 0.07, giro: azar(s + k * 3) * 6.28, inclina: (azar(s + k * 5) - 0.5) * 0.12, escala: 0.88 + azar(s + k * 7) * 0.24 }
}

/** Coloca algo donde salen las dos mazorcas de cada caña. */
const enMazorca = (piezas: (k: number) => BufferGeometry[]) => [0.2, 3.3].flatMap((a, k) => piezas(k).map((g) => g.rotateZ(-0.28).translate(0.062, 0.46 + k * 0.13, 0).rotateY(a)))

/** Hunde un vértice sí y otro no: de lejos se leen los granos. */
function granos(g: SphereGeometry) {
  const p = g.attributes.position
  const n = g.parameters.widthSegments + 1
  for (let i = 0; i < p.count; i++) if ((Math.floor(i / n) + (i % n)) % 2) p.setXYZ(i, p.getX(i) * 0.86, p.getY(i), p.getZ(i) * 0.86)
  g.computeVertexNormals()
  return g
}

function crearCapas(): Capa[] {
  const verdeTrigo = tinte('#5d7f35')
  const oro = tinte('#cf9a35')
  const verdeHoja = tinte('#4c7431')
  const verdeMaiz = tinte('#4f7d2c')
  // El tronco va en una esquina y la copa, alta: el robot pasa por debajo.
  const copa = (k: number, s: number): Sitio => {
    const u = azar(s + k * 1.7) * 2 - 1
    const a = azar(s + k * 2.3 + 9) * 6.28
    const r = 0.33 * (0.55 + azar(s + k * 4.1 + 3) * 0.5)
    const p = Math.sqrt(1 - u * u)
    return { x: -0.2 + Math.cos(a) * p * r, y: 0.96 + u * r * 0.72, z: -0.2 + Math.sin(a) * p * r, giro: -a + Math.PI / 2, inclina: 0.5 - u * 1.1, escala: 0.8 + azar(s + k * 6.1) * 0.5 }
  }
  const rama = (giro: number, cae: number, alto: number) => new CylinderGeometry(0.012, 0.024, 0.34, 5).translate(0, 0.17, 0).rotateZ(cae).rotateY(giro).translate(0.03, alto, 0.03)
  const petalos = junta(...Array.from({ length: 6 }, (_, k) => hoja(0.15, 0.07, 0.42, 3).rotateY((k * Math.PI) / 3).translate(0, 0.1, 0)))
  const estambres = junta(...[0, 2.1, 4.2].map((a) => new CylinderGeometry(0.005, 0.004, 0.12, 3).translate(0, 0.17, 0).rotateZ(0.32).rotateY(a)))
  // Espiga con las barbas marcadas, no un huevo liso.
  const grano = Array.from({ length: 4 }, (_, k) => new SphereGeometry(0.5, 4, 3).scale(0.075 - k * 0.009, 0.155, 0.075 - k * 0.009).rotateY(k * 0.9).translate(0, 0.74 + k * 0.078, 0))
  const barbas = [0, 1.6, 3.1, 4.7].map((a) => hoja(0.22, 0.008, 0.12, 2).rotateX(0.2).rotateY(a).translate(0, 0.88, 0))
  return [
    {
      cultivo: 'trigo', porCelda: 90,
      geometria: junta(new CylinderGeometry(0.007, 0.011, 0.74, 3, 3).translate(0, 0.37, 0), ...grano, ...barbas, hoja(0.42, 0.026, 0.5, 3).translate(0, 0.1, 0)),
      piel: planta(0.06),
      sitio: esparcido(0.94, 0.24),
      escala: (c, f) => (f === 'pasado' ? 0.36 : 0.12 + 0.34 * c),
      tono: (c, f) => (f === 'pasado' ? seco : entre(verdeTrigo, oro, f === 'maduro' ? 1 : c ** 3 * 0.45)),
    },
    {
      cultivo: 'frutal', porCelda: 1,
      geometria: junta(new CylinderGeometry(0.03, 0.055, 0.8, 7, 4).translate(0, 0.4, 0), rama(0.6, -0.75, 0.6), rama(2.6, -0.7, 0.66), rama(4.4, -0.8, 0.62)),
      piel: planta(0, { color: '#5f4a39' }),
      sitio: (_, s) => ({ x: -0.32, y: 0, z: -0.32, giro: azar(s) * 0.5, inclina: 0.12, escala: 1 }),
      escala: (c) => 0.3 + 0.7 * c,
      tono: () => blanco,
    },
    {
      cultivo: 'frutal', porCelda: 320,
      geometria: sinUv(hoja(0.1, 0.05, 0.25, 2)),
      piel: planta(0.008),
      sitio: copa,
      escala: (c) => 0.3 + 0.7 * c,
      tono: () => verdeHoja,
    },
    {
      cultivo: 'frutal', porCelda: 9,
      geometria: sinUv(new SphereGeometry(0.05, 12, 9)),
      piel: planta(0.008, { roughness: 0.4, envMapIntensity: 0.7 }),
      sitio: (k, s) => ({ ...copa(k * 17 + 3, s), escala: 1 }),
      escala: (_, f) => (f === 'maduro' ? 1 : 0),
      tono: () => entre(tinte('#b5301b'), blanco, 0),
    },
    {
      cultivo: 'maiz', porCelda: 4,
      geometria: junta(new CylinderGeometry(0.013, 0.026, 1, 6, 5).translate(0, 0.5, 0), ...Array.from({ length: 9 }, (_, k) => hoja(0.44, 0.075, 0.6).rotateX(0.3).rotateY(k * 2.6).translate(0, 0.12 + k * 0.095, 0)), ...[0, 1.2, 2.5, 3.8, 5].map((a) => hoja(0.16, 0.012, 0.3, 2).rotateX(0.25).rotateY(a).translate(0, 0.98, 0)), ...enMazorca((k) => [0, 2.1, 4.2].map((a) => hoja(0.19, 0.075, 0.12, 3).translate(0, 0, 0.032).rotateY(a + k).translate(0, -0.13, 0)))),
      piel: planta(0.03),
      sitio: esquinas,
      escala: (c, f) => (f === 'pasado' ? 0.8 : 0.16 + 0.78 * c),
      tono: (_, f) => (f === 'pasado' ? seco : verdeMaiz),
    },
    {
      cultivo: 'maiz', porCelda: 4,
      geometria: junta(...enMazorca(() => [granos(new SphereGeometry(0.5, 12, 13)).scale(0.082, 0.27, 0.082)])),
      piel: planta(0.03, { roughness: 0.6 }),
      sitio: esquinas,
      escala: (_, f) => (f === 'maduro' ? 0.94 : 0),
      tono: () => entre(oro, tinte('#e0a21e'), 1),
    },
    {
      cultivo: 'azafran', porCelda: 14,
      geometria: junta(...[0, 1.3, 2.5, 3.8, 5].map((a) => hoja(0.24, 0.014, 0.4, 3).rotateY(a))),
      piel: planta(0.04),
      sitio: esparcido(0.84, 0.15),
      escala: (c, f) => (f === 'pasado' ? 0.7 : 0.3 + 0.7 * c),
      tono: (_, f) => (f === 'pasado' ? seco : verdeTrigo),
    },
    {
      cultivo: 'azafran', porCelda: 14,
      geometria: petalos,
      piel: planta(0.04, { roughness: 0.6 }),
      sitio: esparcido(0.84, 0.15),
      escala: (_, f) => (f === 'maduro' ? 1.15 : 0),
      tono: () => entre(tinte('#7a4bb8'), blanco, 0),
    },
    {
      cultivo: 'azafran', porCelda: 14,
      geometria: estambres,
      piel: planta(0.04, { roughness: 0.6 }),
      sitio: esparcido(0.84, 0.15),
      escala: (_, f) => (f === 'maduro' ? 1.15 : 0),
      tono: () => entre(tinte('#d9421c'), blanco, 0),
    },
  ]
}

const aux = new Object3D()

function Capa({ capa, motor, tamano: n }: { capa: Capa; motor: Motor; tamano: number }) {
  const ref = useRef<InstancedMesh>(null)
  const { porCelda: P } = capa
  const celdas = useMemo(() => ({ alto: new Float32Array(n * n), hecho: new Array<string>(n * n).fill(''), color: Array.from({ length: n * n }, () => new Color()), listo: false }), [n])
  useFrame((_, dt) => {
    const m = ref.current!
    const e = motor.vista.estado
    if (e.tamano !== n) return
    const c0 = (n - 1) / 2
    let toca = false
    for (let i = 0; i < n * n; i++) {
      const celda = e.celdas[i]?.cultivo === capa.cultivo ? e.celdas[i] : null
      let meta = 0
      if (celda) {
        const f = fase(e, i, celda)
        const crecido = Math.min(1, (e.tick - celda.plantado) / ventana(e.semilla, i, celda)[0])
        meta = capa.escala(crecido, f)
        celdas.color[i].lerp(capa.tono(crecido, f), celdas.alto[i] < 0.02 ? 1 : 1 - Math.exp(-dt * 8))
      }
      // Lo recogido desaparece deprisa; lo que crece va despacio.
      const alto = Math.abs(meta - celdas.alto[i]) < 0.002 ? meta : MathUtils.damp(celdas.alto[i], meta, celda ? 7 : 26, dt)
      const marca = `${alto.toFixed(3)}${celdas.color[i].getHexString()}`
      if (marca === celdas.hecho[i]) continue
      celdas.hecho[i] = marca
      celdas.alto[i] = alto
      toca = true
      for (let k = 0; k < P; k++) {
        const s = capa.sitio(k, i * 13.7)
        const t = Math.max(alto, 0.0001)
        aux.position.set((i % n) - c0 + s.x * (s.y ? t : 1), s.y * t, c0 - Math.floor(i / n) + s.z * (s.y ? t : 1))
        aux.rotation.set(s.inclina, s.giro, 0, 'YXZ')
        aux.scale.setScalar(t * s.escala)
        aux.updateMatrix()
        m.setMatrixAt(i * P + k, aux.matrix)
        m.setColorAt(i * P + k, celdas.color[i])
      }
    }
    if (toca) {
      m.instanceMatrix.needsUpdate = true
      if (m.instanceColor) m.instanceColor.needsUpdate = true
    }
  })
  return <instancedMesh ref={ref} args={[capa.geometria, capa.piel.material, n * n * P]} customDepthMaterial={capa.piel.sombra} frustumCulled={false} castShadow receiveShadow />
}

export function Cultivos({ motor, tamano }: { motor: Motor; tamano: number }) {
  const capas = useMemo(crearCapas, [])
  return capas.map((c, k) => <Capa key={`${k}-${tamano}`} capa={c} motor={motor} tamano={tamano} />)
}
