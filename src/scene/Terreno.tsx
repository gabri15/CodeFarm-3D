import { useLayoutEffect, useMemo, useRef } from 'react'
import { BoxGeometry, BufferGeometry, Color, Float32BufferAttribute, IcosahedronGeometry, MeshStandardMaterial, Object3D, PlaneGeometry, type InstancedMesh } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { esFertil } from '../sim/granja.ts'
import { Rotulo } from './Rotulo.tsx'
import { azar, materialTierra } from './util.ts'

const ORILLA = 0.34
const HONDO = 0.95
const letra = { fuente: '700 $ "Iosevka Aile"', color: '#e9e4d6' }

const suave = (t: number) => t * t * (3 - 2 * t)
/** Ruido de valor en el plano, continuo entre celdas. */
function ruido(x: number, y: number) {
  const [i, j] = [Math.floor(x), Math.floor(y)]
  const [u, v] = [suave(x - i), suave(y - j)]
  const n = (a: number, b: number) => azar(a * 57.3 + b * 131.7)
  return (n(i, j) * (1 - u) + n(i + 1, j) * u) * (1 - v) + (n(i, j + 1) * (1 - u) + n(i + 1, j + 1) * u) * v
}

const TRAMOS = 26
const SURCOS = 5

/** La tierra con relieve de verdad: surcos, terrones y una linde hundida entre celdas. */
function suelo(n: number, semilla: number) {
  const partes: BufferGeometry[] = []
  const c = (n - 1) / 2
  const [clara, oscura, fertil, honda] = [new Color('#8a735c'), new Color('#5c4a3a'), new Color('#3f2f23'), new Color('#241a13')]
  const color = new Color()
  for (let cy = 0; cy < n; cy++)
    for (let cx = 0; cx < n; cx++) {
      const g = new PlaneGeometry(1, 1, TRAMOS, TRAMOS).rotateX(-Math.PI / 2)
      const p = g.attributes.position
      const tonos = new Float32Array(p.count * 3)
      const es = esFertil(semilla, cx, cy)
      for (let i = 0; i < p.count; i++) {
        const [lx, lz] = [p.getX(i), p.getZ(i)]
        const [wx, wz] = [lx + cx - c, lz + c - cy]
        const linde = suave(Math.min(1, (0.5 - Math.max(Math.abs(lx), Math.abs(lz))) / 0.05))
        const surco = 0.5 + 0.5 * Math.sin((lz + 0.5) * SURCOS * Math.PI * 2 + (ruido(wx * 2, wz * 2) - 0.5) * 1.6)
        const terron = ruido(wx * 9, wz * 9) * 0.6 + ruido(wx * 21, wz * 21) * 0.4
        p.setY(i, -0.07 + linde * (0.012 + surco ** 1.6 * 0.042 + terron * 0.022))
        const luz = linde * (0.35 + surco * 0.25 + terron * 0.55)
        color.lerpColors(es ? fertil : oscura, es ? oscura : clara, Math.min(1, luz * (es ? 0.7 : 1))).lerp(honda, 1 - Math.min(1, 0.25 + linde))
        color.toArray(tonos, i * 3)
      }
      g.translate(cx - c, 0, c - cy)
      g.setAttribute('color', new Float32BufferAttribute(tonos, 3))
      partes.push(g)
    }
  const g = mergeGeometries(partes)
  g.computeVertexNormals()
  return g
}

/** El corte del terreno: capas de tierra que se estrechan hacia abajo, con el fondo roto. */
function corte(n: number) {
  const lado = n + ORILLA * 2
  const paso = 0.09
  const por = Math.ceil(lado / paso)
  const CAPAS: [number, string][] = [[0, '#3a2d23'], [0.16, '#463629'], [0.2, '#6e5a47'], [0.45, '#64513f'], [0.5, '#8b7a63'], [0.72, '#7b6a55'], [0.78, '#5e564c'], [1, '#4b4640']]
  const filas = 16
  const v: number[] = []
  const t: number[] = []
  const idx: number[] = []
  const color = new Color()
  const otro = new Color()
  const borde = [[-1, 1, 1, 0], [1, 1, 0, -1], [1, -1, -1, 0], [-1, -1, 0, 1]]
  const columnas = por * 4
  for (let f = 0; f <= filas; f++)
    for (let k = 0; k <= columnas; k++) {
      const [sx, sz, dx, dz] = borde[Math.floor(k / por) % 4]
      const a = ((k % por) / por) * lado
      let x = (sx * lado) / 2 + dx * a
      let z = (sz * lado) / 2 + dz * a
      const h = f / filas
      const largo = HONDO * (0.72 + ruido(x * 1.3 + 40, z * 1.3) * 0.5 + ruido(x * 4 + 9, z * 4) * 0.2)
      const y = -0.1 - h * largo
      const mete = 1 - h ** 2.2 * (0.16 + 0.35 / n) - (ruido(x * 5 + y * 3, z * 5 + y * 7) - 0.5) * (0.05 / Math.sqrt(n)) * (f ? 1 : 0)
      x *= mete
      z *= mete
      v.push(x, y, z)
      const hh = Math.min(1, Math.max(0, h + (ruido(x * 2.2, z * 2.2) - 0.5) * 0.12))
      const j = Math.max(1, CAPAS.findIndex(([q]) => q >= hh))
      const [q0, c0] = CAPAS[j - 1]
      const [q1, c1] = CAPAS[j]
      color.set(c0).lerp(otro.set(c1), (hh - q0) / (q1 - q0)).multiplyScalar(0.82 + ruido(x * 12, y * 14 + z * 12) * 0.36)
      t.push(color.r, color.g, color.b)
      if (f < filas && k < columnas) {
        const q = f * (columnas + 1) + k
        idx.push(q, q + columnas + 1, q + 1, q + 1, q + columnas + 1, q + columnas + 2)
      }
    }
  const g = new BufferGeometry()
  g.setAttribute('position', new Float32BufferAttribute(v, 3))
  g.setAttribute('color', new Float32BufferAttribute(t, 3))
  g.setIndex(idx)
  g.computeVertexNormals()
  return g
}

/** Piedras clavadas en el corte y terrones sueltos por encima. */
function Piedras({ n, lados }: { n: number; lados: BufferGeometry }) {
  const ref = useRef<InstancedMesh>(null)
  const enCorte = n * 14
  const cuantas = enCorte + n * n * 30
  const { geometria, material } = useMemo(() => ({ geometria: new IcosahedronGeometry(1, 0), material: new MeshStandardMaterial({ roughness: 0.95, flatShading: true }) }), [])
  useLayoutEffect(() => {
    const o = new Object3D()
    const color = new Color()
    for (let i = 0; i < cuantas; i++) {
      const corte = i < enCorte
      if (corte) o.position.fromBufferAttribute(lados.attributes.position, Math.floor((0.2 + 0.75 * azar(i)) * lados.attributes.position.count))
      else o.position.set((azar(i) - 0.5) * n, -0.03, (azar(i + 0.5) - 0.5) * n)
      o.rotation.set(azar(i + 1) * 6, azar(i + 2) * 6, azar(i + 3) * 6)
      const s = corte ? 0.02 + azar(i + 500) ** 3 * 0.075 : 0.007 + azar(i + 500) ** 4 * 0.022
      o.scale.set(s * 1.3, s * 0.8, s)
      o.updateMatrix()
      ref.current!.setMatrixAt(i, o.matrix)
      ref.current!.setColorAt(i, color.set(corte ? '#8d877c' : '#6b5847').multiplyScalar(0.7 + azar(i + 700) * 0.6))
    }
    ref.current!.instanceMatrix.needsUpdate = true
    ref.current!.instanceColor!.needsUpdate = true
  }, [n, cuantas, enCorte, lados])
  return <instancedMesh key={n} ref={ref} args={[geometria, material, cuantas]} castShadow receiveShadow />
}

/** Un bloque de campo cortado a cuchillo, con un perfil de acero donde van las coordenadas. */
export function Terreno({ tamano: n, semilla }: { tamano: number; semilla: number }) {
  const c = (n - 1) / 2
  const borde = n / 2 + ORILLA / 2
  const lado = n + ORILLA * 2
  const { tierra, acero } = useMemo(
    () => ({ tierra: materialTierra(), acero: new MeshStandardMaterial({ color: '#4d5354', roughness: 0.6, metalness: 0.2, envMapIntensity: 0.4 }) }),
    [],
  )
  const campo = useMemo(() => suelo(n, semilla), [n, semilla])
  const lados = useMemo(() => corte(n), [n])
  const perfil = useMemo(() => {
    const larga = (z: number) => new BoxGeometry(lado + 0.04, 0.15, ORILLA).translate(0, -0.035, z)
    const corta = (x: number) => new BoxGeometry(ORILLA, 0.15, n).translate(x, -0.035, 0)
    return mergeGeometries([larga(borde + 0.01), larga(-borde - 0.01), corta(borde + 0.01), corta(-borde - 0.01)])
  }, [n, lado, borde])
  return (
    <group>
      <mesh geometry={campo} material={tierra} receiveShadow />
      <mesh geometry={lados} material={tierra} castShadow receiveShadow />
      <mesh geometry={perfil} material={acero} castShadow receiveShadow />
      <Piedras n={n} lados={lados} />
      {Array.from({ length: n }, (_, k) => (
        <group key={k}>
          <Rotulo {...letra} texto={`${k}`} alto={0.27} position={[k - c, 0.044, borde + 0.01]} />
          <Rotulo {...letra} texto={`${k}`} alto={0.27} position={[-borde - 0.01, 0.044, c - k]} />
        </group>
      ))}
      <Rotulo {...letra} texto="N" alto={0.27} position={[0, 0.044, -borde - 0.01]} />
      <Rotulo {...letra} texto="E" alto={0.27} position={[borde + 0.01, 0.044, 0]} />
    </group>
  )
}
