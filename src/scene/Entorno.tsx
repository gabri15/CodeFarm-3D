import { Environment, Lightformer } from '@react-three/drei'
import { useFrame } from '@react-three/fiber'
import { Cielo, SOL } from './Cielo.tsx'
import { reloj } from './util.ts'

/** Sol bajo de tarde: mucha luz cálida, sombras largas y frías. */
export function Entorno({ lado }: { lado: number }) {
  useFrame((_, dt) => void (reloj.value += dt), -10)
  const r = lado * 0.78 + 1.4
  const [x, y, z] = SOL.clone().multiplyScalar(r * 3).toArray()
  return (
    <>
      <Cielo lado={lado} />
      <hemisphereLight args={['#b5cfe2', '#7d7364', 0.95]} />
      <directionalLight
        key={lado}
        position={[x, y, z]}
        color="#ffe6c2"
        intensity={3.9}
        castShadow
        shadow-mapSize={[4096, 4096]}
        shadow-normalBias={0.018}
        shadow-radius={2.2}
        shadow-camera-left={-r}
        shadow-camera-right={r}
        shadow-camera-top={r}
        shadow-camera-bottom={-r}
        shadow-camera-far={r * 6}
      />
      {/* Lo que reflejan las piezas metálicas. */}
      <Environment resolution={256} frames={1}>
        <color attach="background" args={['#5f7f94']} />
        <Lightformer form="rect" intensity={1.5} color="#cfe2ee" position={[0, 6, 0]} rotation-x={Math.PI / 2} scale={[9, 9, 1]} />
        <Lightformer form="rect" intensity={7} color="#ffd9a0" position={[-6, 4.5, 5]} target={[0, 0, 0]} scale={[2.5, 4, 1]} />
        <Lightformer form="rect" intensity={0.7} color="#ffffff" position={[0, -5, 0]} rotation-x={-Math.PI / 2} scale={[12, 12, 1]} />
      </Environment>
    </>
  )
}
