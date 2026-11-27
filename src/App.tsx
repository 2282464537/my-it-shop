import { Canvas } from '@react-three/fiber'
import { Environment, Lightformer, OrbitControls } from '@react-three/drei'
import { Suspense } from 'react'
import * as THREE from 'three'
import { FpsProbe } from './three/FpsProbe'
import { BenchmarkShowcase } from './three/parts/BenchmarkShowcase'
import { StudioLights } from './three/scene/StudioLights'
import { StudioRoom } from './three/scene/StudioRoom'
import { Workbench } from './three/scene/Workbench'
import { Hud } from './ui/layout/Hud'
import { FpsBadge } from './ui/layout/FpsBadge'

type Vec3 = [number, number, number]

const VIEWS: Record<string, { pos: Vec3; target: Vec3; fov: number }> = {
  hero: { pos: [0.24, 1.3, 0.95], target: [-0.02, 0.9, -0.6], fov: 31 },
  gpu: { pos: [0.3, 1.0, -0.1], target: [-0.05, 0.795, -0.6], fov: 30 },
  mb: { pos: [0.5, 1.02, -0.02], target: [0.16, 0.755, -0.56], fov: 30 },
  case: { pos: [0.2, 1.22, 0.28], target: [-0.58, 0.94, -0.62], fov: 36 },
}

function readParams() {
  if (typeof window === 'undefined') return { view: 'hero', hud: true, debug: false }
  const p = new URLSearchParams(window.location.search)
  return {
    view: p.get('view') ?? 'hero',
    hud: p.get('hud') !== '0',
    debug: p.get('debug') === '1',
  }
}

export default function App() {
  const { view, hud, debug } = readParams()
  const preset = VIEWS[view] ?? VIEWS.hero

  return (
    <div className="app-shell">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ position: preset.pos, fov: preset.fov, near: 0.03, far: 30 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.18
          gl.shadowMap.type = THREE.PCFSoftShadowMap
        }}
      >
        <color attach="background" args={['#171a1c']} />
        <fog attach="fog" args={['#171a1c', 3.6, 9]} />
        <StudioLights />
        <Suspense fallback={null}>
          <StudioRoom />
          <Workbench />
          <BenchmarkShowcase />
          <Environment resolution={256} frames={1} environmentIntensity={1.15}>
            <Lightformer form="rect" intensity={0.55} color="#e9edf2" position={[0, 4.2, 0]} scale={[12, 12, 1]} rotation={[Math.PI / 2, 0, 0]} />
            <Lightformer form="rect" intensity={0.45} color="#ffe9d0" position={[0, 1.6, 3.4]} scale={[7, 3, 1]} />
            <Lightformer form="rect" intensity={0.5} color="#d5dee8" position={[-4, 2, 0]} scale={[4, 3, 1]} rotation={[0, Math.PI / 2, 0]} />
            <Lightformer form="rect" intensity={2.6} color="#ffe8cf" position={[0.5, 3, -0.6]} scale={[4, 2, 1]} rotation={[Math.PI / 2, 0, 0]} />
            <Lightformer form="rect" intensity={1.4} color="#ffffff" position={[3, 2.2, 1.8]} scale={[3, 2, 1]} rotation={[0, -Math.PI / 3, 0]} />
          </Environment>
        </Suspense>
        <OrbitControls
          makeDefault
          target={preset.target}
          minDistance={0.4}
          maxDistance={4.5}
          maxPolarAngle={1.5}
          enableDamping
          dampingFactor={0.08}
        />
        <FpsProbe />
      </Canvas>
      {hud && <Hud />}
      <FpsBadge showStats={debug} />
    </div>
  )
}
