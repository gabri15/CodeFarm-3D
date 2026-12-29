import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { BufferGeometry, Data3DTexture, Vector2, Float32BufferAttribute, HalfFloatType, LinearFilter, LinearMipmapLinearFilter, Matrix4, Mesh, OrthographicCamera, RepeatWrapping, RGFormat, Scene, ShaderMaterial, Vector3, WebGLRenderTarget } from 'three'
import { reloj } from './util.ts'

/** Hacia dónde está el sol. Lo comparten las nubes, la luz y las sombras. */
export const SOL = new Vector3(-0.62, 0.56, 0.55).normalize()

const LADO = 56

/** Ruido celular 3D que se repite sin costuras: grumos grandes en R, detalle en G. */
function volumen() {
  const celdas = (f: number, semilla: number) => {
    const p = new Float32Array(f ** 3 * 3)
    let s = semilla
    for (let i = 0; i < p.length; i++) p[i] = (s = (s * 16807) % 2147483647) / 2147483647
    return (x: number, y: number, z: number) => {
      const [a, b, c] = [x * f, y * f, z * f]
      const [i, j, k] = [Math.floor(a), Math.floor(b), Math.floor(c)]
      let min = 9
      for (let dz = -1; dz < 2; dz++)
        for (let dy = -1; dy < 2; dy++)
          for (let dx = -1; dx < 2; dx++) {
            const q = ((((k + dz + f) % f) * f + ((j + dy + f) % f)) * f + ((i + dx + f) % f)) * 3
            const u = i + dx + p[q] - a
            const v = j + dy + p[q + 1] - b
            const w = k + dz + p[q + 2] - c
            min = Math.min(min, u * u + v * v + w * w)
          }
      return 1 - Math.min(1, Math.sqrt(min))
    }
  }
  const [a, b, c, d] = [celdas(3, 11), celdas(6, 47), celdas(12, 83), celdas(20, 131)]
  const datos = new Uint8Array(LADO ** 3 * 2)
  for (let z = 0, i = 0; z < LADO; z++)
    for (let y = 0; y < LADO; y++)
      for (let x = 0; x < LADO; x++, i += 2) {
        const [u, v, w] = [x / LADO, y / LADO, z / LADO]
        const medio = b(u, v, w)
        datos[i] = 255 * (a(u, v, w) * 0.62 + medio * 0.38)
        datos[i + 1] = 255 * (c(u, v, w) * 0.6 + d(u, v, w) * 0.4)
      }
  const t = new Data3DTexture(datos, LADO, LADO, LADO)
  t.format = RGFormat
  t.wrapS = t.wrapT = t.wrapR = RepeatWrapping
  t.magFilter = LinearFilter
  t.minFilter = LinearMipmapLinearFilter
  t.generateMipmaps = true
  t.unpackAlignment = 1
  t.needsUpdate = true
  return t
}

const triangulo = () => new BufferGeometry().setAttribute('position', new Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))

/**
 * Cielo y nubes con volumen. Se calculan recorriendo cada rayo a menos resolución que la
 * pantalla (son difusas, no se nota) y se usan de fondo.
 */
export function Cielo({ lado }: { lado: number }) {
  const { gl, size, camera } = useThree()
  const cosas = useMemo(() => {
    const calcular = new ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { uInversa: { value: new Matrix4() }, uOjo: { value: new Vector3() }, uRuido: { value: volumen() }, uT: reloj, uSol: { value: SOL }, uLado: { value: 3 } },
      vertexShader: `uniform mat4 uInversa; varying vec3 vLejos;
        void main() { vec4 p = uInversa * vec4(position.xy, 1.0, 1.0); vLejos = p.xyz / p.w; gl_Position = vec4(position.xy, 0.0, 1.0); }`,
      fragmentShader: `precision highp sampler3D;
        uniform sampler3D uRuido; uniform vec3 uOjo, uSol; uniform float uT, uLado; varying vec3 vLejos;
        const float ALTA = -4.5, BAJA = -15.0;

        float densidad(vec3 p, bool fina) {
          float h = (p.y - BAJA) / (ALTA - BAJA);
          vec3 q = p + vec3(uT * 0.16, 0.0, uT * 0.05);
          float grande = texture(uRuido, q * vec3(0.0085, 0.013, 0.0085)).r;
          float media = texture(uRuido, q * 0.026 + 0.3).r;
          float forma = smoothstep(0.0, 0.25, h) * (1.0 - smoothstep(0.35, 1.0, h));
          float d = grande * 0.66 + media * 0.34 - 0.655 + forma * 0.24;
          if (fina && d > -0.06) d -= (1.0 - texture(uRuido, q * 0.075).g) * 0.10;
          return clamp(d * 7.0, 0.0, 1.0);
        }

        void main() {
          vec3 dir = normalize(vLejos - uOjo);
          float alza = max(dir.y, 0.0);
          vec3 horizonte = vec3(0.70, 0.78, 0.81);
          vec3 cielo = mix(horizonte, vec3(0.20, 0.38, 0.54), pow(smoothstep(0.0, 0.75, alza), 0.7));
          cielo += vec3(1.0, 0.72, 0.42) * 0.35 * pow(max(dot(dir, uSol), 0.0), 9.0);
          vec3 hondo = mix(vec3(0.16, 0.32, 0.45), horizonte, exp(dir.y * 7.0));
          vec3 color = dir.y > 0.0 ? cielo : hondo;

          if (dir.y < -0.015) {
            float ini = max(0.0, (ALTA - uOjo.y) / dir.y);
            float fin = min((BAJA - uOjo.y) / dir.y, ini + 90.0);
            float paso = (fin - ini) / 34.0;
            float t = ini + paso * fract(52.9829189 * fract(dot(gl_FragCoord.xy, vec2(0.06711056, 0.00583715))));
            float deja = 1.0; vec3 suma = vec3(0.0);
            for (int i = 0; i < 34; i++) {
              vec3 p = uOjo + dir * t;
              float d = densidad(p, true);
              if (d > 0.01) {
                float tapa = 0.0;
                for (int k = 1; k < 5; k++) tapa += densidad(p + uSol * float(k * k) * 0.55, false) * float(k);
                // El terreno también hace sombra sobre las nubes.
                vec2 s = abs(p.xz - uSol.xz / uSol.y * p.y) - uLado * 0.5;
                tapa += 5.0 * (1.0 - smoothstep(-1.2, 1.6, max(s.x, s.y)));
                float luz = exp(-tapa * 0.42);
                float h = (p.y - BAJA) / (ALTA - BAJA);
                vec3 c = mix(vec3(0.22, 0.33, 0.44), vec3(0.50, 0.60, 0.68), h) + vec3(1.0, 0.84, 0.64) * luz * 0.95;
                float a = 1.0 - exp(-d * paso * 1.15);
                float lejos = 1.0 - exp(-t * 0.014);
                suma += deja * a * mix(c, horizonte, lejos);
                deja *= 1.0 - a;
                if (deja < 0.02) break;
              }
              t += paso;
            }
            color = suma + color * deja;
          }
          gl_FragColor = vec4(color, 1.0);
        }`,
    })
    const destino = new WebGLRenderTarget(16, 16, { type: HalfFloatType, depthBuffer: false })
    const escena = new Scene()
    const cuadro = new Mesh(triangulo(), calcular)
    cuadro.frustumCulled = false
    escena.add(cuadro)
    const poner = new ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: { uFondo: { value: destino.texture }, uPaso: { value: new Vector2() } },
      vertexShader: 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
      fragmentShader: `uniform sampler2D uFondo; uniform vec2 uPaso; varying vec2 vUv;
        void main() {
          // Un desenfoque de un píxel borra el punteado del muestreo.
          vec3 c = vec3(0.0);
          for (int x = -1; x < 2; x++) for (int y = -1; y < 2; y++) c += texture2D(uFondo, vUv + vec2(x, y) * uPaso).rgb * (x == 0 ? 2.0 : 1.0) * (y == 0 ? 2.0 : 1.0);
          gl_FragColor = vec4(c / 16.0, 1.0);
        #include <colorspace_fragment>
        }`,
    })
    return { calcular, destino, escena, poner, fondo: triangulo(), camara: new OrthographicCamera() }
  }, [])
  const hecho = useRef({ t: -1, camara: new Matrix4() })
  useEffect(() => {
    const [w, h] = [Math.ceil(size.width * 0.5), Math.ceil(size.height * 0.5)]
    cosas.destino.setSize(w, h)
    cosas.poner.uniforms.uPaso.value.set(1 / w, 1 / h)
    hecho.current.t = -1
  }, [cosas, size])

  useFrame(() => {
    const { uniforms: u } = cosas.calcular
    camera.updateMatrixWorld()
    // Las nubes van despacio: con la cámara quieta bastan 20 imágenes por segundo.
    const h = hecho.current
    if (h.t >= 0 && reloj.value - h.t < 0.05 && h.camara.equals(camera.matrixWorld)) return
    h.t = reloj.value
    h.camara.copy(camera.matrixWorld)
    u.uInversa.value.multiplyMatrices(camera.matrixWorld, camera.projectionMatrixInverse)
    u.uOjo.value.setFromMatrixPosition(camera.matrixWorld)
    u.uLado.value = lado
    gl.setRenderTarget(cosas.destino)
    gl.render(cosas.escena, cosas.camara)
    gl.setRenderTarget(null)
  })
  return <mesh geometry={cosas.fondo} material={cosas.poner} renderOrder={-1000} frustumCulled={false} />
}
