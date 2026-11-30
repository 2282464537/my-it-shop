import { Canvas } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer, OrbitControls } from '@react-three/drei'
import { Suspense, useEffect } from 'react'
import { Bloom, EffectComposer, SSAO, Vignette } from '@react-three/postprocessing'
import * as THREE from 'three'
import { FpsProbe } from './three/FpsProbe'
import { BenchmarkShowcase } from './three/parts/BenchmarkShowcase'
import { StudioLights } from './three/scene/StudioLights'
import { StudioRoom } from './three/scene/StudioRoom'
import { Workbench } from './three/scene/Workbench'
import { AssemblyDemo } from './ui/preview/AssemblyDemo'
import { PlacementDemo } from './ui/preview/PlacementDemo'
import { PlacementAnim } from './three/assembly/PlacementAnim'
import { PhoneRepairDemo } from './ui/preview/PhoneRepairDemo'
import { DragAssemblyDemo } from './ui/preview/DragAssemblyDemo'
import { PhoneRepair3D } from './three/assembly/PhoneRepair3D'
import { DragAssemblyStage } from './three/assembly/DragAssemblyStage'
import { useDragAssembly } from './three/assembly/dragStore'
import { DayLoopDemo } from './ui/preview/DayLoopDemo'
import { QuoteDemo } from './ui/preview/QuoteDemo'
import { QueueDemo } from './ui/preview/QueueDemo'
import { SettlementDemo } from './ui/preview/SettlementDemo'
import { PanelLab } from './ui/preview/PanelLab'
import { CurvePage } from './ui/preview/CurvePage'
import { KnowledgeBook } from './ui/knowledge/KnowledgeBook'
import { Hud } from './ui/layout/Hud'
import { FpsBadge } from './ui/layout/FpsBadge'
import { SettingsButton } from './ui/settings/SettingsButton'
import { useSettings } from './game/settings'
import { useEffectiveQuality } from './three/qualityStore'

type Vec3 = [number, number, number]

const VIEWS: Record<string, { pos: Vec3; target: Vec3; fov: number; openCase?: boolean }> = {
  hero: { pos: [0.35, 1.45, 2.0], target: [0.0, 0.9, -0.62], fov: 60 },
  gpu: { pos: [0.24, 0.97, -0.2], target: [-0.02, 0.795, -0.58], fov: 28 },
  g2: { pos: [0.25, 1.15, 0.85], target: [-0.02, 0.85, -0.6], fov: 34 },
  casegame: { pos: [0.42, 1.22, 0.9], target: [-0.55, 0.9, -0.62], fov: 34, openCase: true },
  case: { pos: [0.18, 1.16, -0.1], target: [-0.6, 0.92, -0.64], fov: 40, openCase: true },
  mb: { pos: [0.17, 1.2, -0.05], target: [0.17, 0.762, -0.56], fov: 28 },
  top: { pos: [0.0, 3.4, -0.55], target: [0.0, 0.7, -0.6], fov: 42 },
  stage: { pos: [0.72, 1.16, 1.0], target: [0.03, 0.92, -0.5], fov: 40 },
  drag: { pos: [1.0, 1.25, 1.55], target: [0.45, 0.9, -0.45], fov: 55 },
}

function readParams() {
  if (typeof window === 'undefined') return { view: 'hero', hud: true, debug: false }
  const p = new URLSearchParams(window.location.search)
  const ui = p.get('ui')
  return {
    view: p.get('view') ?? 'hero',
    lab: p.get('ui') === 'lab',
    curve: p.get('ui') === 'curve',
    assembly: p.get('ui') === 'assembly',
    placement: p.get('ui') === 'placement',
    repair: p.get('ui') === 'repair',
    drag: p.get('drag') === '1',
    settlement: p.get('ui') === 'settlement',
    // 裸链接（没有 ui/view 参数）直接进日循环；?ui=day 保持原入口，?view=hero 等截图路由不变
    day: ui === 'day' || (ui === null && p.get('view') === null),
    knowledge: p.get('ui') === 'knowledge',
    quote: p.get('ui') === 'quote',
    queueDemo: p.get('ui') === 'queue',
    hud: p.get('hud') !== '0',
    debug: p.get('debug') === '1',
    quality: p.get('quality'),
  }
}

export default function App() {
  const { view, hud, debug, lab, curve, knowledge, assembly, placement, repair, drag, settlement, day, quote, queueDemo, quality: qualityParam } = readParams()
  const autoQuality = useEffectiveQuality()
  const quality = qualityParam === 'perf' ? 'perf' : qualityParam === 'high' ? 'high' : autoQuality
  const reducedMotion = useSettings((s) => s.reducedMotion)
  const highContrast = useSettings((s) => s.highContrast)
  useEffect(() => {
    document.documentElement.classList.toggle('reduce-motion', reducedMotion)
    document.documentElement.classList.toggle('high-contrast', highContrast)
  }, [reducedMotion, highContrast])
  if (lab) return <PanelLab />
  if (curve) return <CurvePage />
  if (knowledge) return <KnowledgeBook />
  const preset = VIEWS[drag ? 'drag' : view] ?? VIEWS.hero
  const stageUi = assembly || placement || repair || drag
  const dragVisible = useDragAssembly((s) => s.visible)

  return (
    <div className="app-shell">
      <Canvas
        shadows={quality === 'high'}
        dpr={quality === 'perf' ? 1 : [1, 1.5]}
        camera={{ position: preset.pos, fov: preset.fov, near: 0.03, far: 30 }}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.05
          gl.shadowMap.type = THREE.PCFSoftShadowMap
        }}
      >
        <color attach="background" args={['#171a1c']} />
        <fog attach="fog" args={['#171a1c', 3.6, 9]} />
        <StudioLights />
        <Suspense fallback={null}>
          <StudioRoom trayGpu={!dragVisible} />
          <Workbench />
          {!stageUi && !dragVisible && <BenchmarkShowcase openCase={preset.openCase} />}
          {(placement || (assembly && !drag)) && <PlacementAnim />}
          {(repair || day) && <PhoneRepair3D />}
          {(drag || day) && <DragAssemblyStage />}
          <ContactShadows
            position={[-0.1, 0.7535, -0.55]}
            scale={2.6}
            resolution={quality === 'perf' ? 256 : 512}
            far={0.5}
            blur={2.6}
            opacity={0.5}
            color="#1b1410"
          />
          <Environment resolution={256} frames={1} environmentIntensity={1.1}>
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
          minDistance={0.35}
          maxDistance={4.5}
          maxPolarAngle={1.5}
          enableDamping
          dampingFactor={0.08}
        />
        <FpsProbe />
        {quality === 'high' && (
          <EffectComposer multisampling={4} enableNormalPass>
            <SSAO
              intensity={26}
              radius={0.05}
              luminanceInfluence={0.55}
              worldDistanceThreshold={0.9}
              worldDistanceFalloff={0.6}
              worldProximityThreshold={0.3}
              worldProximityFalloff={0.1}
            />
            <Bloom intensity={0.12} luminanceThreshold={0.92} mipmapBlur />
            <Vignette eskil={false} offset={0.12} darkness={0.42} />
          </EffectComposer>
        )}
      </Canvas>
      {assembly && !drag && <AssemblyDemo />}
      {assembly && drag && <DragAssemblyDemo />}
      {placement && <PlacementDemo />}
      {repair && <PhoneRepairDemo />}
      {settlement && <SettlementDemo />}
      {day && <DayLoopDemo />}
      {quote && <div style={{ position: 'fixed', inset: '84px 0 0 0', display: 'grid', placeItems: 'center' }}><QuoteDemo /></div>}
      {queueDemo && <div style={{ position: 'fixed', top: 84, left: 24 }}><QueueDemo /></div>}
      {day && <div className="app-shell" style={{ pointerEvents: 'none' }} />}
      {hud && <Hud debug={debug} />}
      <FpsBadge showStats={debug} />
      <SettingsButton />
    </div>
  )
}