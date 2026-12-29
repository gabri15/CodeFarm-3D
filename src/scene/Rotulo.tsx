import { useMemo } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'

interface Texto {
  texto: string
  color: string
  /** Como en CSS, con $ en el lugar del tamaño. */
  fuente: string
  /** Proporción ancho/alto. */
  ancho?: number
  borde?: string
}

const hechas = new Map<string, CanvasTexture>()

/** Textura con un texto pintado. Evita un motor de tipografía 3D para unos pocos letreros. */
export function texturaTexto(t: Texto): CanvasTexture {
  const clave = JSON.stringify(t)
  const hecha = hechas.get(clave)
  if (hecha) return hecha
  const lienzo = document.createElement('canvas')
  lienzo.height = 128
  lienzo.width = 128 * (t.ancho ?? 1)
  const textura = new CanvasTexture(lienzo)
  textura.colorSpace = SRGBColorSpace
  textura.anisotropy = 8
  const pintar = () => {
    const c = lienzo.getContext('2d')!
    c.clearRect(0, 0, lienzo.width, 128)
    c.font = t.fuente.replace('$', '88px')
    c.textAlign = 'center'
    c.textBaseline = 'middle'
    if (t.borde) {
      c.strokeStyle = t.borde
      c.lineWidth = 14
      c.lineJoin = 'round'
      c.strokeText(t.texto, lienzo.width / 2, 68)
    }
    c.fillStyle = t.color
    c.fillText(t.texto, lienzo.width / 2, 68)
    textura.needsUpdate = true
  }
  pintar()
  document.fonts.load(t.fuente.replace('$', '88px'), t.texto).then(pintar, () => {})
  hechas.set(clave, textura)
  return textura
}

/** Texto pintado en el suelo. */
export function Rotulo({ alto, position, giro = 0, ...t }: Texto & { alto: number; position: [number, number, number]; giro?: number }) {
  const mapa = useMemo(() => texturaTexto(t), [t.texto, t.color, t.fuente, t.ancho])
  return (
    <mesh position={position} rotation={[-Math.PI / 2, 0, giro]}>
      <planeGeometry args={[alto * (t.ancho ?? 1), alto]} />
      <meshBasicMaterial map={mapa} transparent depthWrite={false} polygonOffset polygonOffsetFactor={-2} toneMapped={false} />
    </mesh>
  )
}
