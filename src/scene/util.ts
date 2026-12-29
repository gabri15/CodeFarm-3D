import { useGLTF } from '@react-three/drei'
import { DoubleSide, MeshDepthMaterial, MeshStandardMaterial, RGBADepthPacking, Vector4, type BufferGeometry, type Material, type Mesh, type MeshStandardMaterialParameters } from 'three'

/** Azar repetible: el mismo dibujo cada vez. */
export const azar = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453
  return s - Math.floor(s)
}

const PIEZAS = ['cuerpo', 'muslo', 'tibia'] as const
const url = (n: string) => `${import.meta.env.BASE_URL}modelos/${n}.glb`

export function usePieza(nombre: (typeof PIEZAS)[number]): { geometry: BufferGeometry; material: MeshStandardMaterial } {
  const { scene } = useGLTF(url(nombre), false, false)
  let malla!: Mesh
  scene.traverse((o) => {
    if ((o as Mesh).isMesh) malla = o as Mesh
  })
  return { geometry: malla.geometry, material: malla.material as MeshStandardMaterial }
}
for (const p of PIEZAS) useGLTF.preload(url(p), false, false)

export const reloj = { value: 0 }

/** Por dónde anda el robot: su sitio ahora y los últimos que ha pisado. [x, z, cos, sen] y fuerza. */
export const RASTRO = 6
export const pisada = {
  sitio: { value: Array.from({ length: RASTRO }, () => new Vector4(0, 99, 1, 0)) },
  fuerza: { value: new Float32Array(RASTRO) },
}

const DEFORMA = (viento: number) => `
  vec4 mvPosition = instanceMatrix * vec4(transformed, 1.0);
  float altura = max(mvPosition.y, 0.0);
  vec2 pie = instanceMatrix[3].xz;
  // Aire: más cuanto más arriba.
  float ola = sin(uT * 1.4 + pie.x * 0.8 + pie.y * 0.5) + 0.45 * sin(uT * 3.6 + pie.x * 2.9 + pie.y);
  mvPosition.xz += vec2(ola, ola * 0.45) * pow(altura, 1.5) * ${viento.toFixed(3)};
  // El robot aparta los tallos hacia fuera y los tumba; al irse, se levantan.
  vec2 aparta = vec2(0.0);
  for (int i = 0; i < ${RASTRO}; i++) {
    vec2 eje = uSitio[i].zw;
    vec2 d = pie - uSitio[i].xy;
    vec2 q = d - eje * clamp(dot(d, eje), -0.42, 0.46);
    float r = length(q);
    aparta += (q / max(r, 0.02)) * uFuerza[i] * (1.0 - smoothstep(0.13, 0.40, r));
  }
  float tumba = min(length(aparta), 1.0);
  if (tumba > 0.001) {
    mvPosition.xz += normalize(aparta) * altura * tumba * 0.95;
    mvPosition.y -= altura * tumba * 0.58;
  }
  mvPosition = modelViewMatrix * mvPosition;
  gl_Position = projectionMatrix * mvPosition;`

function deformar(m: Material, viento: number, sombrear: boolean) {
  m.onBeforeCompile = (s) => {
    s.uniforms.uT = reloj
    s.uniforms.uSitio = pisada.sitio
    s.uniforms.uFuerza = pisada.fuerza
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\nuniform float uT; uniform vec4 uSitio[${RASTRO}]; uniform float uFuerza[${RASTRO}]; varying float vAltura;`)
      .replace('#include <project_vertex>', `${DEFORMA(viento)}\n  vAltura = altura;`)
    if (!sombrear) return
    // Normales hacia arriba: la mata se ilumina como un conjunto y no como mil láminas sueltas.
    s.vertexShader = s.vertexShader.replace('#include <beginnormal_vertex>', '#include <beginnormal_vertex>\n  objectNormal = normalize(mix(objectNormal, vec3(0.0, 1.0, 0.0), 0.55));')
    // Abajo llega menos luz.
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vAltura;')
      .replace('#include <color_fragment>', '#include <color_fragment>\n  diffuseColor.rgb *= mix(vec3(0.20, 0.17, 0.16), vec3(1.0), smoothstep(0.0, 0.34, vAltura));')
  }
  return m
}

/** Grano fino de tierra: varía el tono y el relieve por debajo de lo que alcanza la malla. */
export function materialTierra() {
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: 1, envMapIntensity: 0.12 })
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vSitio;').replace('#include <begin_vertex>', '#include <begin_vertex>\n  vSitio = position;')
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>
        varying vec3 vSitio;
        float dado(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
        float ruido(vec3 x) {
          vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
          return mix(mix(mix(dado(i), dado(i + vec3(1,0,0)), f.x), mix(dado(i + vec3(0,1,0)), dado(i + vec3(1,1,0)), f.x), f.y),
                     mix(mix(dado(i + vec3(0,0,1)), dado(i + vec3(1,0,1)), f.x), mix(dado(i + vec3(0,1,1)), dado(i + vec3(1,1,1)), f.x), f.y), f.z);
        }
        // Cada octava se apaga cuando es más fina que un píxel: si no, parpadea.
        float grano(vec3 p, float px) {
          return 0.5 + (ruido(p * 16.0) - 0.5) * 0.5 * (1.0 - smoothstep(0.25, 0.7, px * 16.0))
            + (ruido(p * 37.0) - 0.5) * 0.32 * (1.0 - smoothstep(0.25, 0.7, px * 37.0))
            + (ruido(p * 83.0) - 0.5) * 0.22 * (1.0 - smoothstep(0.25, 0.7, px * 83.0));
        }`)
      .replace('#include <color_fragment>', '#include <color_fragment>\n  vec3 px = dFdx(vSitio), py = dFdy(vSitio);\n  float fino = max(length(px), length(py));\n  float g0 = grano(vSitio, fino);\n  diffuseColor.rgb *= 0.45 + g0 * 1.1;')
      .replace('#include <normal_fragment_maps>', `
        // Relieve a partir del mismo grano.
        vec3 dpx = dFdx(-vViewPosition), dpy = dFdy(-vViewPosition);
        vec2 dg = vec2(grano(vSitio + px, fino) - g0, grano(vSitio + py, fino) - g0) * 0.045;
        vec3 r1 = cross(dpy, normal), r2 = cross(normal, dpx);
        float det = dot(dpx, r1);
        normal = normalize(abs(det) * normal - sign(det) * (dg.x * r1 + dg.y * r2));`)
  }
  return m
}

/** Material de planta y el que usa su sombra, con la misma deformación. */
export function materialPlanta(viento: number, extra: MeshStandardMaterialParameters = {}) {
  return {
    material: deformar(new MeshStandardMaterial({ roughness: 0.85, side: DoubleSide, envMapIntensity: 0.25, ...extra }), viento, true),
    sombra: deformar(new MeshDepthMaterial({ depthPacking: RGBADepthPacking, side: DoubleSide }), viento, false),
  }
}
